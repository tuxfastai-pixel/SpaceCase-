import {z} from "zod";
import {peosPreviewHeaders} from "../peos/previewHeaders";
import {headers as nextHeaders} from "next/headers";
import { readServerEnvironment } from "../config/env";
import { canEditSchoolSetup } from "./schoolSetupAccess";
import { resolvePeosAuthorization } from "../session/peosAuthorization";

export const INVITATION_COOKIE = "spacecase_invitation";
export function sameOrigin(request: Request) {
  const origin = readServerEnvironment().SPACECASE_PUBLIC_URL;
  return Boolean(origin && request.headers.get("origin") === new URL(origin).origin);
}

export async function peosProxy(request: Request, path: string, body?: unknown, extraHeaders: Record<string, string> = {}, timeoutMs = 15_000) {
  const env = readServerEnvironment();
  if (request.method !== "GET" && !sameOrigin(request)) return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  const authorization = resolvePeosAuthorization(request);
  if (!authorization) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!env.PEOS_BASE_URL) return Response.json({ error: "PEOS_UNAVAILABLE" }, { status: 503 });
  try {
    const deploymentToken = process.env.VERCEL_ENV === "preview" ? (await nextHeaders()).get("x-vercel-oidc-token") : null;
    const response = await fetch(new URL(path, env.PEOS_BASE_URL), {
      method: request.method, headers: { authorization, accept: "application/json", "content-type": "application/json", ...extraHeaders, ...peosPreviewHeaders(deploymentToken,env.PEOS_BASE_URL) },
      body: body === undefined ? undefined : JSON.stringify(body), redirect:"error", cache: "no-store", signal: AbortSignal.timeout(timeoutMs),
    });
    return Response.json(await response.json(), { status: response.status, headers: { "cache-control": "no-store" } });
  } catch { return Response.json({ error: "PEOS_UNAVAILABLE" }, { status: 503 }); }
}

export async function adminSchools(authorization: string, fetchImpl:typeof fetch=fetch) {
  const env = readServerEnvironment();
  if (!env.PEOS_BASE_URL) throw new Error("PEOS_UNAVAILABLE");
  const response = await fetchImpl(new URL("/v1/admin/schools", env.PEOS_BASE_URL), {
    headers: { authorization, ...peosPreviewHeaders(null, env.PEOS_BASE_URL) }, redirect:"error", cache: "no-store", signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("WORKSPACE_AUTHORITY_UNAVAILABLE");
  const data = z.object({schools:z.array(z.object({id:z.string().uuid(),displayName:z.string(),principal:z.boolean().default(false)}))}).parse(await response.json());
  return data.schools;
}

export function setupPeosHeaders(request: Request): Record<string, string> {
  const token = process.env.VERCEL_ENV === "preview" ? request.headers.get("x-vercel-oidc-token") : null;
  return peosPreviewHeaders(token);
}

export async function setupSchoolDirectory(request: Request, authorization: string) {
  return adminSchools(authorization, (input, init) => fetch(input, {
    ...init,
    headers: { ...Object.fromEntries(new Headers(init?.headers).entries()), ...setupPeosHeaders(request) },
  }));
}

/** School directory authority is supplemental; PEOS must enforce write authority as well. */
export async function principalSetupProxy(request: Request, schoolId: string, path: string) {
  const reply = (error: string, status: number) =>
    Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
  if (!sameOrigin(request)) return reply("FORBIDDEN", 403);
  const authorization = resolvePeosAuthorization(request);
  if (!authorization) return reply("UNAUTHENTICATED", 401);
  try {
    if (!canEditSchoolSetup(await setupSchoolDirectory(request, authorization), schoolId.toLowerCase())) {
      return reply("SCHOOL_PRINCIPAL_REQUIRED", 403);
    }
  } catch {
    return reply("PEOS_UNAVAILABLE", 503);
  }
  return peosProxy(request, path, await request.json().catch(() => null));
}
