import test from "node:test";
import assert from "node:assert/strict";
import { activationResult, detailSchema, principalConsentResult, requestSummary, blankProfile, labels } from "../../platform/onboarding/registration";

const id="9d254b4b-e3d6-4a4d-8e44-d2fe10273c72";
const schoolId="789a388c-01c3-4aac-bbaf-700461b2eb47";
const base={id,schoolName:"Synthetic school",applicantRole:"PRINCIPAL",status:"IN_REVIEW",revision:2,
 reviewMessage:"",createdAt:"2026-12-17T17:00:00.000Z",updatedAt:"2026-12-17T17:00:00.000Z"};
test("old intake API responses remain valid with activation disabled",()=>{
  assert.equal(requestSummary.parse(base).activationEnabled,undefined);
  const detail=detailSchema.parse({request:{...base,principalEmail:"test@example.test",profile:blankProfile,requesterPersonId:id},
    possibleExistingSchools:[],grantsAuthority:false});
  assert.equal(detail.activationEnabled,undefined);
});
test("confirmation cannot be represented as a grant and activation returns an exact school",()=>{
  assert.equal(principalConsentResult.safeParse({confirmed:true,grantsAuthority:true}).success,false);
  assert.equal(activationResult.safeParse({schoolId:"https://example.test",status:"ACTIVATED"}).success,false);
  const active=requestSummary.parse({...base,status:"ACTIVATED",activatedSchoolId:schoolId});
  assert.equal(active.activatedSchoolId,schoolId);
  assert.equal(labels[active.status],"Activated");
});
