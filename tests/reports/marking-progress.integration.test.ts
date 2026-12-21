import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import sharp from "sharp";
import { schoolDate } from "../../domains/attendance/contracts";
import {
  createAssessment, mutateAssessment, readAssessment, readPhoto, uploadPage, type AssessmentScope,
} from "../../domains/assessment/service";
import { readProgressReport } from "../../domains/reports/service";
import { configureWorkspace } from "../../domains/workspace/service";
import { normalizePhoto, type PhotoStore } from "../../platform/assessment/storage";

test("a manually approved synthetic page flows into progress; only the current correction is visible", {
  skip: !process.env.CI || !process.env.DATABASE_URL,
}, async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const learner = randomUUID();
  const otherLearner = randomUUID();
  const scope: AssessmentScope = {
    actor: randomUUID(), school: randomUUID(), classId: randomUUID(), learnerIds: [learner, otherLearner],
  };
  const id = randomUUID();
  const pageId = randomUUID();
  const q1 = randomUUID();
  const q2 = randomUUID();
  const timezone = "Africa/Johannesburg";
  const roster = {
    class: { id: scope.classId, name: "Synthetic class", academicYear: 2026 },
    learners: [
      { personId: learner, givenName: "Test", familyName: "Learner One", admissionNumber: "TEST-01" },
      { personId: otherLearner, givenName: "Test", familyName: "Learner Two", admissionNumber: "TEST-02" },
    ],
  };
  const objects = new Map<string, Buffer>();
  let photoReads = 0;
  const store: PhotoStore = {
    async put(key, bytes) { objects.set(key, Buffer.from(bytes)); },
    async get(key) {
      photoReads++;
      const bytes = objects.get(key);
      if (!bytes) throw new Error("Missing synthetic photo");
      return Buffer.from(bytes);
    },
  };
  const start = schoolDate(timezone, new Date());
  const progress = (actor = scope.actor, learnerId = learner) => {
    const now = new Date();
    return readProgressReport(pool, actor, scope.school, scope.classId, roster, {
      learnerId, start, end: schoolDate(timezone, now),
    }, now);
  };
  const submission = async () => {
    const detail = await readAssessment(pool, scope, id);
    assert.equal(detail.submissions.length, 1);
    return detail.submissions[0];
  };
  const approve = async (marks1: number, marks2: number) => {
    let current = await submission();
    await mutateAssessment(pool, scope, id, {
      action: "SAVE_REVIEW", submissionId: current.id, revision: current.revision,
      scores: [
        { questionId: q1, marks: marks1, feedback: "Synthetic review note", reviewed: true },
        { questionId: q2, marks: marks2, feedback: "", reviewed: true },
      ],
    });
    assert.deepEqual((await progress()).results, []);
    current = await submission();
    await mutateAssessment(pool, scope, id, {
      action: "APPROVE", submissionId: current.id, revision: current.revision, acknowledged: true,
    });
  };

  try {
    await configureWorkspace(pool, scope.actor, scope.school, [scope.classId], { timezone, academicYearLabel: "2026" });
    await createAssessment(pool, scope, {
      id, title: "Synthetic arithmetic", subject: "Maths", instructions: "Synthetic memorandum only",
      rubric: [
        { id: q1, label: "1", prompt: "1 + 1", expectedAnswer: "2", maxMarks: 3 },
        { id: q2, label: "2", prompt: "2 + 2", expectedAnswer: "4", maxMarks: 5 },
      ],
    });
    await mutateAssessment(pool, scope, id, { action: "OPEN", revision: 1 });
    const photo = await normalizePhoto(await sharp({
      create: { width: 128, height: 160, channels: 3, background: "#ffffff" },
    }).jpeg().toBuffer());
    await uploadPage(pool, scope, id, pageId, photo, store);
    assert.equal(objects.size, 1);
    assert.deepEqual(await readPhoto(pool, scope, id, pageId, store), photo.bytes);
    await mutateAssessment(pool, scope, id, {
      action: "MATCH", pageId, revision: 1, learnerId: learner, pageNumber: 1,
    });
    let current = await submission();
    await mutateAssessment(pool, scope, id, {
      action: "CONFIRM_PAGES", submissionId: current.id, revision: current.revision,
    });
    assert.deepEqual((await progress()).results, []);

    await approve(2, 3);
    const first = (await progress()).results;
    assert.equal(first.length, 1);
    assert.deepEqual([first[0].total, first[0].maximum], [5, 8]);

    current = await submission();
    await mutateAssessment(pool, scope, id, {
      action: "REOPEN", submissionId: current.id, revision: current.revision, reason: "Correct synthetic mark",
    });
    assert.deepEqual((await progress()).results, []);
    current = await submission();
    await mutateAssessment(pool, scope, id, {
      action: "CONFIRM_PAGES", submissionId: current.id, revision: current.revision,
    });
    await approve(3, 3);
    const corrected = (await progress()).results;
    assert.equal(corrected.length, 1);
    assert.deepEqual([corrected[0].total, corrected[0].maximum], [6, 8]);
    assert.notEqual(corrected[0].id, first[0].id);
    assert.equal(corrected[0].title, "Synthetic arithmetic");
    assert.equal(JSON.stringify(corrected).includes("Synthetic review note"), false);
    assert.deepEqual((await progress(scope.actor, otherLearner)).results, []);
    assert.deepEqual((await progress(randomUUID())).results, []);
    assert.equal(photoReads, 1, "marking and reporting must not send the JPEG anywhere");
  } finally {
    try {
      await pool.query("UPDATE assessment.submissions SET current_result_id=NULL WHERE assessment_id=$1", [id]);
      await pool.query("DELETE FROM assessment.result_events WHERE submission_id IN (SELECT id FROM assessment.submissions WHERE assessment_id=$1)", [id]);
      await pool.query("DELETE FROM assessment.results WHERE submission_id IN (SELECT id FROM assessment.submissions WHERE assessment_id=$1)", [id]);
      await pool.query("DELETE FROM assessment.pages WHERE assessment_id=$1", [id]);
      await pool.query("DELETE FROM assessment.submissions WHERE assessment_id=$1", [id]);
      await pool.query("DELETE FROM assessment.assessments WHERE id=$1", [id]);
      await pool.query("DELETE FROM school_ops.class_workspaces WHERE peos_school_id=$1", [scope.school]);
      await pool.query("DELETE FROM school_ops.school_workspaces WHERE peos_school_id=$1", [scope.school]);
      await pool.query("DELETE FROM audit.product_audit_events WHERE school_id=$1", [scope.school]);
    } finally {
      objects.clear();
      await pool.end();
    }
  }
});
