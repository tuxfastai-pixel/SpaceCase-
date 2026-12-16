import { financeAuditReviewerGet } from "@/platform/finance/workspaceHttp";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  return financeAuditReviewerGet(request);
}
