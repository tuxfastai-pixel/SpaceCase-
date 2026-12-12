import test from 'node:test';import assert from 'node:assert/strict';
import {homeDestination} from '../../platform/navigation/homeDestination';
test('Home retains the workspace context on nested tools',()=>{
 for(const [path,target] of [['/parent/inbox','/parent'],['/family/connections','/parent'],['/classes/school/class/attendance','/dashboard'],['/teacher','/dashboard'],['/admin/families/school','/dashboard'],['/principal','/dashboard'],['/finance','/dashboard'],['/founder/registrations','/dashboard'],['/operations','/dashboard']])assert.equal(homeDestination(path),target);
});
test('shared pages resolve the assigned workspace without trusting a role-like prefix',()=>{
 for(const path of ['/notices','/support','/login','/','/administrator','/parenthood','https://example.invalid/admin'])assert.equal(homeDestination(path),'/dashboard');
});
