/** Server-only deployment transport. This never replaces PEOS user authorization. */
export function peosPreviewHeaders(deploymentToken:string|null,baseUrl=process.env.PEOS_BASE_URL,env:NodeJS.ProcessEnv=process.env):Record<string,string>{
 if(env.VERCEL_ENV!=="preview")return {};
 const result:Record<string,string>=deploymentToken?{"x-vercel-trusted-oidc-idp-token":deploymentToken}:{};
 const bypass=env.PEOS_PREVIEW_PROTECTION_BYPASS?.trim();
 const allowed=env.PEOS_PREVIEW_TRANSPORT_ORIGIN?.trim();
 if(!bypass||!allowed||!baseUrl)return result;
 try{
  const target=new URL(baseUrl),pinned=new URL(allowed);
  if(target.protocol==="https:"&&pinned.protocol==="https:"&&pinned.origin===allowed&&target.origin===pinned.origin&&!target.username&&!target.password)
   result["x-vercel-protection-bypass"]=bypass;
 }catch{/* No fallback for malformed or unpinned origins. */}
 return result;
}
export function peosPreviewHeadersForRequest(request:Request):Record<string,string>{
 return peosPreviewHeaders(process.env.VERCEL_ENV==="preview"?request.headers.get("x-vercel-oidc-token"):null);
}
