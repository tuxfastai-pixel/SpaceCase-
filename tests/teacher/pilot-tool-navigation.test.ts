import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import test from "node:test";
import {classToolNavigation,type AssignedClass} from "../../app/dashboard/workspaceModel";

const school="10000000-0000-4000-8000-000000000001";
const anotherSchool="10000000-0000-4000-8000-000000000002";
const first:AssignedClass={classId:"20000000-0000-4000-8000-000000000001",name:"Dummy class A",workspaceConfigured:true,localSettings:{}};
const second:AssignedClass={...first,classId:"20000000-0000-4000-8000-000000000002",name:"Dummy class B"};
const expected=["","attendance","planner","assessments","homework","observations","reports"];

test("each pilot teacher tool links to a real route in the selected school and class",()=>{
 const a=classToolNavigation(school,first,true), b=classToolNavigation(anotherSchool,second,true);
 assert.deepEqual(a.tools.map(x=>x.path),expected);
 for (const [schoolId, classId, result] of [[school, first.classId, a],[anotherSchool, second.classId, b]] as const){
  const prefix=`/classes/${schoolId}/${classId}`;
  assert.deepEqual(result.tools.map(t=>t.href),expected.map(p=>p?`${prefix}/${p}`:prefix));
  assert.equal(result.scanHref,`${prefix}/assessments?scan=1`);
 }
 for (const p of expected) assert.ok(existsSync(`app/classes/[schoolId]/[classId]${p?"/"+p:""}/page.tsx`),`Missing teacher tool route: ${p}`);
});

test("incomplete school or class setup leaves only the roster active, never the scanner",()=>{
 for (const [schoolReady,classReady] of [[false,true],[true,false],[false,false]]){
  const result=classToolNavigation(school,{...first,workspaceConfigured:classReady},schoolReady);
  assert.equal(result.ready,false);
  assert.equal(result.scanHref,null);
  assert.deepEqual(result.tools.filter(t=>t.href).map(t=>t.path),[""]);
 }
});
