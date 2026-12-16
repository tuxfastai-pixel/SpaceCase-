import assert from "node:assert/strict";
import test from "node:test";
import {canEditSchoolSetup} from "../../platform/admin/schoolSetupAccess";
import {workspaceRequest} from "../../platform/admin/workspaceHttp";
import {appearanceHandler} from "../../platform/appearance/http";

const school="b61854ce-71d8-46cd-9399-5973572a9954";
const other="eb36d684-da93-422e-b32c-d7443a4397a0";
const actor="3193bd42-3bbe-47f2-b066-dde737a16c59";
const roleDirectory=[{id:school,principal:false,displayName:"Test school"},{id:other,principal:true,displayName:"Other test school"}];
const headers={authorization:"Bearer fixture-token"};

test("School Setup editing requires Principal authority for exactly the selected school",()=>{
  assert.equal(canEditSchoolSetup(roleDirectory,school),false);
  assert.equal(canEditSchoolSetup(roleDirectory,other),true);
  assert.equal(canEditSchoolSetup([{id:school}],school),false);
  assert.equal(canEditSchoolSetup([],school),false);
});

test("a School Administrator cannot update workspace configuration even with a Principal role elsewhere",async()=>{
  const response=await workspaceRequest(new Request("https://spacecase.test/api/workspace",{method:"POST",headers,body:"not parsed"}),school,{
    getPeosBase:()=> "https://peos.test",
    sameOrigin:()=>true,
    resolveSession:async()=>({personId:actor}),
    schoolDirectory:async()=>roleDirectory,
  });
  assert.equal(response.status,403);
  assert.deepEqual(await response.json(),{error:"SCHOOL_PRINCIPAL_REQUIRED"});
});

test("School Administrators cannot upload or remove the official logo",async()=>{
  let poolAccesses=0;
  const route=appearanceHandler({
    session:async()=>({personId:actor}), origin:()=>true, operational:()=>true,
    admin:async()=>roleDirectory, pool:()=>{poolAccesses++;throw Error("unexpected write");},
  });
  const url=`https://spacecase.test/api/v1/appearance?kind=logo&view=admin&school=${school}`;
  for(const method of ["PUT","DELETE"]){
    const response=await route(new Request(url,{method,headers}));
    assert.equal(response.status,403);
    assert.deepEqual(await response.json(),{error:"SCHOOL_PRINCIPAL_REQUIRED"});
  }
  assert.equal(poolAccesses,0);
});
