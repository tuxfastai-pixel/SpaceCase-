import {z} from "zod";
import {registrationProxy} from "@/platform/onboarding/registrationProxy";

export async function POST(request:Request,{params}:{params:Promise<{requestId:string}>}) {
  const id=z.string().uuid().safeParse((await params).requestId);
  if(!id.success)return Response.json({error:"INVALID_INPUT"},{status:400});
  return registrationProxy(request,`/v1/spacecase/founder/registrations/${id.data}/activate`);
}
