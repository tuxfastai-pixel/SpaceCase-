import { principalSetupProxy } from "@/platform/admin/peosProxy";
type Context = { params: Promise<{ schoolId: string }> };
export async function PATCH(request: Request, context: Context) {
  const { schoolId } = await context.params;
  return principalSetupProxy(request, schoolId, `/v1/admin/schools/${encodeURIComponent(schoolId)}`);
}
