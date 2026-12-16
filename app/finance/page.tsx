import {parentInboxEnabled} from '../../platform/communications/authority';
import {participationEnabled} from '../../platform/family/participationHttp';
import { peosPreviewHeaders } from "../../platform/peos/previewHeaders";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { currentSession } from "../../platform/auth/currentSession";
import { PEOS_SESSION_COOKIE } from "../../platform/session/peosAuthorization";
import { financeSchools } from "../../platform/finance/peosAuthorization";
import {familyPlansEnabled} from "../../platform/family/activityPlanHttp";
import {paymentProofsEnabled} from "../../platform/family/proofConfig";
import AuditHistory from "./AuditHistory";
import FinanceClient from "./FinanceClient";
import s from "./finance.module.css";
export const metadata = { title: "School finance | SpaceCase" };
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ school?: string }>;
}) {
  if (!(await currentSession())) redirect("/login");
  const token = (await cookies()).get(PEOS_SESSION_COOKIE)?.value;
  if (!token) {
    return (
      <main>
        <h1>Finance session required</h1>
        <p>Your school session is missing. Sign in again before accessing financial information.</p>
        <a href="/login">Sign in</a>
      </main>
    );
  }
  let directory;
  try {
    const deploymentToken = process.env.VERCEL_ENV === "preview"
      ? (await headers()).get("x-vercel-oidc-token")
      : null;
    const trustedFetch: typeof fetch = (input, init) => fetch(input, {
      ...init,
      headers: {
        ...Object.fromEntries(new Headers(init?.headers).entries()),
        ...peosPreviewHeaders(deploymentToken),
      },
    });
    directory = await financeSchools(`Bearer ${token}`, trustedFetch);
  } catch {
    return (
      <main>
        <h1>Finance access could not be checked</h1>
        <p>Refresh or use your intended school account.</p>
        <a href="/dashboard">My workspace</a>
      </main>
    );
  }
  if (!directory.schools.length)
    return (
      <main>
        <h1>School finance access required</h1>
        <p>
          Your current account has no active principal or finance assignment.
          School administration access alone does not grant financial access.
        </p>
        <a href="/dashboard">My workspace</a>
      </main>
    );
  const q = await searchParams,
    initial = directory.schools.some((s) => s.id === q.school)
      ? q.school!
      : directory.schools[0].id;
  const selected = directory.schools.find(s => s.id === initial)!;
  const enabled = process.env.SPACECASE_FINANCE_WORKSPACE_ENABLED === "true" &&
    process.env.SPACECASE_WORKSPACE_MODE !== "authority_only";
  if (selected.actions.includes("finance.audit.review") && !selected.actions.includes("finance.transactions.read")) {
    return <main className={s.page}>
      <div className={s.content}>
      <h1>Finance audit reviewer</h1>
      <p>{selected.displayName} · View only. No exports or payment approvals.</p>
      {directory.schools.length > 1 && <nav aria-label="Finance schools">
        {directory.schools.map(s => <p key={s.id}><a href={`/finance?school=${s.id}`}
          aria-current={s.id === initial ? "page" : undefined}>{s.displayName}</a></p>)}
      </nav>}
      {enabled ? <AuditHistory schoolId={initial} schoolName={selected.displayName}/> :
        <p>Financial audit access is not enabled on this deployment.</p>}
      </div>
    </main>;
  }
  const reviewerSchools = directory.schools.filter(s => s.actions.includes("finance.audit.review"));
  return <>
    {reviewerSchools.length > 0 && <nav aria-label="Read-only finance audit access">
      {reviewerSchools.map(s => <p key={s.id}><a href={`/finance?school=${s.id}`}>Audit trail: {s.displayName}</a></p>)}
    </nav>}
    <FinanceClient
      schools={directory.schools.filter(s => s.actions.includes("finance.transactions.read"))}
      initialSchool={initial}
      enabled={
        process.env.SPACECASE_FINANCE_WORKSPACE_ENABLED === "true" &&
        process.env.SPACECASE_WORKSPACE_MODE !== "authority_only"
      }
      directoryTruncated={directory.truncated}
      parentInboxEnabled={parentInboxEnabled()} familyActivityPlansEnabled={familyPlansEnabled()} participationEnabled={participationEnabled()}
      paymentProofsEnabled={paymentProofsEnabled()}
      familyFinanceEnabled={process.env.SPACECASE_FAMILY_FINANCE_ENABLED === "true"}
      activityRegisterEnabled={process.env.SPACECASE_ACTIVITY_REGISTER_ENABLED === "true"}
      intakeEnabled={process.env.SPACECASE_FINANCE_INTAKE_ENABLED === "true"}
    />
  </>;
}
