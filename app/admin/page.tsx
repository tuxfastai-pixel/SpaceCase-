import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { currentSession } from "@/platform/auth/currentSession";
import { financeSchools } from "@/platform/finance/peosAuthorization";
import { listAuditReviewerSchools } from "@/platform/finance/reviewerNavigation";
import { peosPreviewHeaders } from "@/platform/peos/previewHeaders";
import { PEOS_SESSION_COOKIE } from "@/platform/session/peosAuthorization";
import AdminClient from "./AdminClient";

export const metadata = { title: "School administration | SpaceCase" };
export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ school?: string }> }) {
  if (!await currentSession()) redirect("/login");

  const { school } = await searchParams;
  const token = (await cookies()).get(PEOS_SESSION_COOKIE)?.value;
  const financeEnabled = process.env.SPACECASE_FINANCE_WORKSPACE_ENABLED === "true"
    && process.env.SPACECASE_WORKSPACE_MODE !== "authority_only";
  const auditReviewerSchoolIds = await listAuditReviewerSchools(financeEnabled, token, async (authorization) => {
    const deploymentToken = process.env.VERCEL_ENV === "preview"
      ? (await headers()).get("x-vercel-oidc-token") : null;
    const trustedFetch: typeof fetch = (input, init) => fetch(input, {
      ...init,
      headers: {
        ...Object.fromEntries(new Headers(init?.headers).entries()),
        ...peosPreviewHeaders(deploymentToken),
      },
    });
    return (await financeSchools(authorization, trustedFetch)).schools;
  });

  return <AdminClient initialSchool={school} auditReviewerSchoolIds={auditReviewerSchoolIds} />;
}
