import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { workspaceDestination } from "../../platform/auth/workspaceDestination";

const read = (path: string) => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const tracking = "/onboarding/school#registration-requests";

test("unassigned applicants can track an existing request from onboarding or dashboard", async () => {
  assert.equal(await workspaceDestination(async () => ({ founder: false }), async () => []), null);
  assert.ok(read("app/onboarding/page.tsx").includes(tracking));
  assert.match(read("app/SupportEntry.tsx"), /"\/dashboard"/);
  assert.ok(read("app/SupportEntry.tsx").includes(tracking));
});

test("existing school assignments retain their workspace and registration tracking entry", async () => {
  const authority = async () => ({ founder: false });
  const principal = await workspaceDestination(authority, async () => [{ principal: true }]);
  const admin = await workspaceDestination(authority, async () => [{ principal: false }]);
  assert.equal(principal, "/principal");
  assert.equal(admin, "/admin");
  const footer = read("app/SupportEntry.tsx");
  for (const route of [principal, admin]) assert.ok(footer.includes(JSON.stringify(route)));
  assert.match(read("app/layout.tsx"), /<SupportEntry\s*\/>/);
  assert.match(read("app/onboarding/school/page.tsx"), /if\(!await currentSession\(\)\)redirect\('\/login'\)/);
  assert.ok(read("app/onboarding/school/SchoolRegistration.tsx").includes("id='registration-requests'"));
});
