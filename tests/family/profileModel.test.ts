import test from 'node:test';import assert from 'node:assert/strict';
import {emptyFamily,familyDraft} from '../../domains/family/contracts';
import {appendFamilyChild} from '../../app/family/onboarding/profileModel';
test('adding a child preserves the saved parent, existing children and school references without mutating them',()=>{
 const saved=emptyFamily();saved.parent.givenName='Demo';saved.children[0].givenName='First';saved.children[0].schoolReference='TEST-1';saved.address='Test address';
 const original=structuredClone(saved),added=appendFamilyChild(saved)!;
 assert.deepEqual(saved,original);assert.equal(added.profile.children.length,2);assert.deepEqual(added.profile.children[0],original.children[0]);assert.deepEqual(added.profile.parent,original.parent);assert.equal(added.profile.address,original.address);
 assert.notEqual(added.childId,saved.children[0].id);assert.equal(added.profile.children[1].id,added.childId);assert.equal(added.profile.children[1].schoolReference,'');assert.equal(familyDraft.safeParse(added.profile).success,true);
});
test('several additions keep distinct child identifiers and refuse the existing storage limit without dropping anyone',()=>{
 let profile=emptyFamily();while(profile.children.length<5)profile=appendFamilyChild(profile)!.profile;
 const before=structuredClone(profile);assert.equal(new Set(profile.children.map(c=>c.id)).size,5);assert.equal(appendFamilyChild(profile),null);assert.deepEqual(profile,before);
});
