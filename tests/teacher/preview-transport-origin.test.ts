import assert from "node:assert/strict";
import test from "node:test";
import {peosPreviewHeaders} from "../../platform/peos/previewHeaders";

const target="https://peos-example.vercel.app";
const env:NodeJS.ProcessEnv={NODE_ENV:"test",VERCEL_ENV:"preview",PEOS_BASE_URL:target,PEOS_PREVIEW_PROTECTION_BYPASS:"dummy-transport-test-only",PEOS_PREVIEW_TRANSPORT_ORIGIN:target};
test("preview transport uses existing server secret only for the exact pinned HTTPS origin",()=>{
 assert.deepEqual(peosPreviewHeaders("dummy-token",target,env),{"x-vercel-trusted-oidc-idp-token":"dummy-token","x-vercel-protection-bypass":"dummy-transport-test-only"});
 for(const url of ["https://different.example","http://peos-example.vercel.app","https://user:pass@peos-example.vercel.app","invalid"]){
  assert.deepEqual(peosPreviewHeaders(null,url,env),{});
 }
 assert.deepEqual(peosPreviewHeaders(null,target,{...env,PEOS_PREVIEW_TRANSPORT_ORIGIN:undefined}),{});
});
test("production and development never include preview transport secrets",()=>{
 for(const VERCEL_ENV of ["production","development",undefined])assert.deepEqual(peosPreviewHeaders("dummy-token",target,{...env,VERCEL_ENV}),{});
});
