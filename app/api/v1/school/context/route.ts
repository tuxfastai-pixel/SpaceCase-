import { peosPreviewHeaders } from "../../../../../platform/peos/previewHeaders";
import { handleSchoolContextRequest } from "../../../../../domains/school-context/http";
import { PostgresSchoolContextRepository } from "../../../../../domains/school-context/postgresRepository";
import { readServerEnvironment } from "../../../../../platform/config/env";
import { getDatabasePool } from "../../../../../platform/db/pool";
import { HttpPeosGateway } from "../../../../../platform/peos/httpGateway";
import { resolvePeosAuthorization } from "../../../../../platform/session/peosAuthorization";
import { PeosSessionResolver } from "../../../../../platform/session/peosSessionResolver";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const environment = readServerEnvironment();
  if (!environment.PEOS_BASE_URL) {
    return Response.json({ error: "PEOS_UNAVAILABLE" }, { status: 503 });
  }

  const authorization = resolvePeosAuthorization(request);
  if (!authorization) {
    return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const deploymentToken = process.env.VERCEL_ENV === "preview"
    ? request.headers.get("x-vercel-oidc-token")
    : null;
  const trustedRequest = new Request(request, {
    headers: new Headers(request.headers),
  });
  const trustedFetch: typeof fetch = (input, init) => fetch(input, {
    ...init,
    redirect: "error",
    headers: {
      ...Object.fromEntries(new Headers(init?.headers).entries()),
      ...peosPreviewHeaders(deploymentToken, environment.PEOS_BASE_URL),
    },
  });
  const sessionResolver = new PeosSessionResolver(environment.PEOS_BASE_URL, trustedFetch);
  const peos = new HttpPeosGateway(environment.PEOS_BASE_URL, authorization, trustedFetch);
  // Resolve PEOS authority before opening a product database connection. New
  // accounts can reach the welcome state even before a school workspace exists.
  const repository = {
    getSchoolWorkspace: (schoolId: string) => new PostgresSchoolContextRepository(getDatabasePool()).getSchoolWorkspace(schoolId),
    getClassWorkspaces: (schoolId: string, classIds: string[]) => new PostgresSchoolContextRepository(getDatabasePool()).getClassWorkspaces(schoolId, classIds),
  };

  try {
    return await handleSchoolContextRequest(trustedRequest, sessionResolver, peos, repository, environment.SPACECASE_WORKSPACE_MODE);
  } catch (error) {
    // Never log connection strings, upstream response bodies or session tokens.
    const code = error && typeof error === "object" && "code" in error && typeof error.code === "string" && /^[A-Z0-9_]{2,40}$/.test(error.code) ? error.code : "UNKNOWN";
    console.error("SpaceCase school workspace load failed", { code });
    return Response.json({ error: "SCHOOL_CONTEXT_UNAVAILABLE" }, { status: 503 });
  }
}
