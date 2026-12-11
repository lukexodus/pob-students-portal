const test = require("node:test");
const assert = require("node:assert");

const { mayReadSection, mayReadOwnRecord } = require("../lib/readScope.js");

const student = { _id: "s1", role: "student", section: "11-krypton" };
const teacher = { _id: "t1", role: "admin", section: "12-gold" };
const caretaker = { _id: "c1", role: "admin", nonTeaching: true };
const root = { _id: "r1", role: "superadmin" };
const sectionless = { _id: "s9", role: "student" };

test("a student reads their own section", () => {
  assert.equal(mayReadSection(student, "11-krypton"), true);
});

test("a student does not read another section", () => {
  assert.equal(mayReadSection(student, "12-gold"), false);
});

test("a student with no section on their account matches nothing", () => {
  assert.equal(mayReadSection(sectionless, "11-krypton"), false);
});

test("a missing section is refused rather than widened", () => {
  assert.equal(mayReadSection(student, undefined), false);
  assert.equal(mayReadSection(student, null), false);
});

test("staff read any section", () => {
  assert.equal(mayReadSection(teacher, "11-krypton"), true);
  assert.equal(mayReadSection(caretaker, "11-krypton"), true);
  assert.equal(mayReadSection(root, "11-krypton"), true);
});

test("a student reads their own record", () => {
  assert.equal(mayReadOwnRecord(student, "s1"), true);
});

test("a student does not read another student's record", () => {
  assert.equal(mayReadOwnRecord(student, "s2"), false);
});

test("a missing id is refused rather than widened", () => {
  assert.equal(mayReadOwnRecord(student, undefined), false);
});

test("staff read any record", () => {
  assert.equal(mayReadOwnRecord(teacher, "s2"), true);
  assert.equal(mayReadOwnRecord(caretaker, "s2"), true);
});
