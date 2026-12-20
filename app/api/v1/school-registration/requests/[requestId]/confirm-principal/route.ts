import { z } from "zod";
import { peosProxy, sameOrigin } from "@/platform/admin/peosProxy";
import { createAuthClient } from "@/platform/auth/supabase";
import { boundedText } from "@/platform/http/boundedText";
import { resolvePeosAuthorization } from "@/platform/session/peosAuthorization";

const bodySchema = z.object({revision:z.number().int().positive(),confirmed:z.literal(true)}).strict();
export async function POST(request:Request,{params}:{params:Promise<{requestId:string}>}) {
  if (!sameOrigin(request)) return Response.json({error:"FORBIDDEN"},{status:403});
  if (!resolvePeosAuthorization(request)) return Response.json({error:"UNAUTHENTICATED"},{status:401});
  const id = z.string().uuid().safeParse((await params).requestId);
  let body;
  try { body = bodySchema.parse(JSON.parse(await boundedText(request,256))); }
  catch { return Response.json({error:"INVALID_INPUT"},{status:400}); }
  if (!id.success) return Response.json({error:"INVALID_INPUT"},{status:400});
  const {data,error}=await (await createAuthClient()).auth.getSession();
  if(error||!data.session)return Response.json({error:"UNAUTHENTICATED"},{status:401});
  // Derive the external identity token server-side, never from a caller-supplied header.
  return peosProxy(request,`/v1/school-registration/requests/${id.data}/confirm-principal`,body,{"x-psg-identity-token":data.session.access_token});
}
