import assert from "node:assert/strict";
import test from "node:test";
import { auditReviewerHref, listAuditReviewerSchools } from "../../platform/finance/reviewerNavigation";

test("returning admin sees Audit trail only for the school with an active read-only grant", async () => {
  const schools = await listAuditReviewerSchools(true, "fixture-token", async (authorization) => {
    assert.equal(authorization, "Bearer fixture-token");
    return [
      { id: "reviewer-school", actions: ["finance.audit.review"] },
      { id: "admin-only-school", actions: [] },
      { id: "principal-school", actions: ["finance.audit.read", "finance.transactions.read"] },
      { id: "mixed-school", actions: ["finance.audit.review", "finance.transactions.read"] },
    ];
  });
  assert.deepEqual(schools, ["reviewer-school"]);
  assert.equal(auditReviewerHref("reviewer-school", schools), "/finance?school=reviewer-school");
  for (const id of ["admin-only-school", "principal-school", "mixed-school", "", "other-school"]) {
    assert.equal(auditReviewerHref(id, schools), null);
  }
});

test("no link without a session, with Finance disabled, after revocation, or if authority cannot be checked", async () => {
  let calls = 0;
  const unavailable = async () => { calls++; throw new Error("Authority unavailable"); };
  assert.deepEqual(await listAuditReviewerSchools(false, "fixture-token", unavailable), []);
  assert.deepEqual(await listAuditReviewerSchools(true, undefined, unavailable), []);
  assert.equal(calls, 0);
  assert.deepEqual(await listAuditReviewerSchools(true, "fixture-token", unavailable), []);
  assert.equal(calls, 1);
  const revoked = await listAuditReviewerSchools(true, "fixture-token", async () => []);
  assert.equal(auditReviewerHref("previous-reviewer-school", revoked), null);
});
