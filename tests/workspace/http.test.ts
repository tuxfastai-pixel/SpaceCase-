import assert from "node:assert/strict";
import test from "node:test";
import {principalSetupProxy} from "../../platform/admin/peosProxy";
import {canEditSchoolSetup} from "../../platform/admin/schoolSetupAccess";
import {workspaceRequest} from "../../platform/admin/workspaceHttp";
test("workspace configuration rejects cross-origin and unsigned requests before storage access",async()=>{
 const old=process.env.SPACECASE_PUBLIC_URL;process.env.SPACECASE_PUBLIC_URL="https://school.example";
 try{
  const body=JSON.stringify({timezone:"UTC",academicYearLabel:"2026"});
  const cross=await workspaceRequest(new Request("https://school.example/api/workspace",{method:"POST",headers:{origin:"https://other.example"},body}),"12345678-1234-4234-8234-123456789012");
  assert.equal(cross.status,403);
  const unsigned=await workspaceRequest(new Request("https://school.example/api/workspace",{method:"POST",headers:{origin:"https://school.example"},body}),"12345678-1234-4234-8234-123456789012");
  assert.equal(unsigned.status,401);assert.equal(unsigned.headers.get("cache-control"),"no-store");
 }finally{if(old===undefined)delete process.env.SPACECASE_PUBLIC_URL;else process.env.SPACECASE_PUBLIC_URL=old;}
});

test("a signed-in account with Principal authority for a different school cannot configure product storage",async()=>{
 const school="12345678-1234-4234-8234-123456789012", other="22345678-1234-4234-8234-123456789012";
 const directory=[{id:school,displayName:"Synthetic A",principal:false},{id:other,displayName:"Synthetic B",principal:true}];
 assert.equal(canEditSchoolSetup(directory,school),false);
 assert.equal(canEditSchoolSetup(directory,other),true);
 assert.equal(canEditSchoolSetup([],school),false);
 const oldUrl=process.env.SPACECASE_PUBLIC_URL,oldPeos=process.env.PEOS_BASE_URL;const realFetch=globalThis.fetch;
 process.env.SPACECASE_PUBLIC_URL="https://school.example";process.env.PEOS_BASE_URL="https://peos.example";const urls:string[]=[];
 globalThis.fetch=(async(url:URL|RequestInfo)=>{
  urls.push(String(url));
  if(String(url).endsWith("/v1/sessions/introspect"))return Response.json({session:{sessionId:"session",personId:"person",issuedAt:"2026-10-19T00:00:00Z",expiresAt:"2026-10-20T00:00:00Z"}});
  if(String(url).endsWith("/v1/admin/schools"))return Response.json({schools:directory});
  assert.fail("Denied requests must not reach the class directory or a write");
 }) as typeof fetch;
 try{
  const result=await workspaceRequest(new Request("https://school.example/api/workspace",{method:"POST",headers:{origin:"https://school.example",authorization:"Bearer test-session"},body:JSON.stringify({timezone:"UTC",academicYearLabel:"2026"})}),"12345678-1234-4234-8234-123456789012");
  assert.equal(result.status,403);
  assert.deepEqual(await result.json(),{error:"SCHOOL_PRINCIPAL_REQUIRED"});
  assert.deepEqual(urls,["https://peos.example/v1/sessions/introspect","https://peos.example/v1/admin/schools"]);
  for (const [method,path] of [["PATCH",`/v1/admin/schools/${school}`],["PUT",`/v1/admin/schools/${school}/profile`]]) {
   const response=await principalSetupProxy(new Request("https://school.example/api/setup",{method,headers:{origin:"https://school.example",authorization:"Bearer test-session"},body:"{}"}),school,path);
   assert.equal(response.status,403);
   assert.deepEqual(await response.json(),{error:"SCHOOL_PRINCIPAL_REQUIRED"});
  }
  assert.deepEqual(urls.slice(2),["https://peos.example/v1/admin/schools","https://peos.example/v1/admin/schools"]);
 }finally{
  globalThis.fetch=realFetch;
  if(oldUrl===undefined)delete process.env.SPACECASE_PUBLIC_URL;else process.env.SPACECASE_PUBLIC_URL=oldUrl;
  if(oldPeos===undefined)delete process.env.PEOS_BASE_URL;else process.env.PEOS_BASE_URL=oldPeos;
 }
});
