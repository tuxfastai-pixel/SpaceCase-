import {peosPreviewHeaders} from "../../../../platform/peos/previewHeaders";
export const dynamic="force-dynamic";
export async function GET(request:Request){
  const origin="https://spacecase-school-activation-rehearsal-tuxfastai-3244s-projects.vercel.app";
  const backend="https://peos-school-activation-rehearsal-16kysecy5.vercel.app";
  if(process.env.VERCEL_ENV!=="preview" || new URL(request.url).origin!==origin ||
     process.env.SPACECASE_PUBLIC_URL!==origin || process.env.PEOS_BASE_URL!==backend) return new Response(null,{status:404});
  const identity=request.headers.get("x-vercel-oidc-token");
  const opts={headers:{"cache-control":"no-store"}};
  if(!identity) return Response.json({connection:"missing_deployment_identity"},opts);
  try{
    const response=await fetch(new URL("/api/health",backend),{headers:peosPreviewHeaders(identity),redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(4500)});
    const error=response.headers.get("x-vercel-error");
    return Response.json({connection:response.ok?"passed":"blocked",status:response.status,cause:error==="TRUSTED_SOURCES_ENVIRONMENT_MISMATCH"?"environment_mismatch":error?"vercel_protection":null},opts);
  }catch{return Response.json({connection:"unavailable"},opts);}
}