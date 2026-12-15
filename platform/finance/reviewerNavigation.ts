import type { FinanceAction } from "./peosAuthorization";

type FinanceSchool = { id: string; actions: readonly FinanceAction[] };

/** Navigation only; every audit read still requires a fresh scoped authorization. */
export async function listAuditReviewerSchools(
  enabled: boolean,
  token: string | undefined,
  readSchools: (authorization: string) => Promise<readonly FinanceSchool[]>,
): Promise<string[]> {
  if (!enabled || !token) return [];
  try {
    const schools = await readSchools(`Bearer ${token}`);
    return schools
      .filter(s => s.actions.includes("finance.audit.review") && !s.actions.includes("finance.transactions.read"))
      .map(s => s.id);
  } catch {
    // Finance discovery must not prevent staff from opening their Admin workspace.
    return [];
  }
}

export function auditReviewerHref(schoolId: string, reviewerSchoolIds: readonly string[]): string | null {
  return schoolId && reviewerSchoolIds.includes(schoolId)
    ? `/finance?school=${encodeURIComponent(schoolId)}`
    : null;
}
