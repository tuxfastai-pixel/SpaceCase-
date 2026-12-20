import assert from "node:assert/strict";
import test from "node:test";
import {randomUUID} from "node:crypto";
import {assessmentAuthority} from "../../platform/assessment/http";
import {teacherDayRequest} from "../../platform/teacher-day/http";

test("assessment and Today use protected Preview transport without replacing teacher authority",async()=>{
 const actor=randomUUID(),schoolId=randomUUID(),classId=randomUUID();
 const params={schoolId,classId};
 const fetchBefore=globalThis.fetch;
 const envKeys=["VERCEL_ENV","PEOS_BASE_URL","SPACECASE_WORKSPACE_MODE","PEOS_PREVIEW_PROTECTION_BYPASS"] as const;
 const previous=envKeys.map(key=>process.env[key]);
 process.env.VERCEL_ENV="preview";
 process.env.PEOS_BASE_URL="https://peos.example";
 process.env.SPACECASE_WORKSPACE_MODE="operational";
 delete process.env.PEOS_PREVIEW_PROTECTION_BYPASS;
 const calls:string[]=[];
 let assigned=true, rosterDenied=false;
 const request=(signed=true)=>new Request("https://school.example/api/class",{
  headers:{"x-vercel-oidc-token":"deployment-fixture","x-vercel-protection-bypass":"untrusted-incoming-header",
   ...(signed?{authorization:"Bearer teacher-fixture"}:{})},
 });
 globalThis.fetch=async(input,init)=>{
  const url=new URL(String(input));
  calls.push(url.pathname);
  assert.equal(url.origin,"https://peos.example");
  const h=new Headers(init?.headers);
  assert.equal(h.get("authorization"),"Bearer teacher-fixture");
  assert.equal(h.get("x-vercel-trusted-oidc-idp-token"),process.env.VERCEL_ENV==="preview"?"deployment-fixture":null);
  assert.equal(h.get("x-vercel-protection-bypass"),null);
  if(url.pathname==="/v1/sessions/introspect")return Response.json({session:{sessionId:"session",personId:actor,issuedAt:"2026-12-20T12:00:00Z",expiresAt:"2026-12-20T18:00:00Z"}});
  if(url.pathname.endsWith("/teacher-context"))return Response.json({personId:actor,schoolId,classIds:assigned?[classId]:[],active:true});
  if(url.pathname.endsWith("/roster"))return rosterDenied?Response.json({}, {status:403}):Response.json({class:{id:classId,name:"Synthetic class",academicYear:2026},learners:[],nextOffset:null});
  assert.fail("Unexpected PEOS endpoint");
 };
 const checks=["/v1/sessions/introspect",`/v1/people/${actor}/teacher-context`,`/v1/schools/${schoolId}/classes/${classId}/roster`];
 try{
  assert.deepEqual((await assessmentAuthority(request(),params)).scope,{actor,school:schoolId,classId,learnerIds:[]});
  assert.deepEqual(calls.splice(0),checks);
  rosterDenied=true;
  const response=await teacherDayRequest(request(),params);
  assert.equal(response.status,403);
  assert.deepEqual(await response.json(),{error:"CLASS_ACCESS_REQUIRED"});
  assert.deepEqual(calls.splice(0),checks);

  assigned=false;
  await assert.rejects(assessmentAuthority(request(),params),{code:"CLASS_ACCESS_REQUIRED"});
  assert.equal((await teacherDayRequest(request(),params)).status,403);
  assert.deepEqual(calls.splice(0),[...checks.slice(0,2),...checks.slice(0,2)]);
  assert.equal((await teacherDayRequest(request(false),params)).status,401);
  assert.deepEqual(calls,[]);

  process.env.VERCEL_ENV="production";
  assigned=true; rosterDenied=false;
  await assessmentAuthority(request(),params);
  assert.deepEqual(calls,checks);
 }finally{
  globalThis.fetch=fetchBefore;
  envKeys.forEach((key,index)=>{const value=previous[index];if(value===undefined)delete process.env[key];else process.env[key]=value;});
 }
});
