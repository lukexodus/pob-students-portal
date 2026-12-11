const test = require("node:test");
const assert = require("node:assert");

const { mayMode, mayActFor } = require("../lib/inventoryPolicy.js");

const student = { _id: "s1", role: "student" };
const teacher = { _id: "t1", role: "admin" };
const caretaker = { _id: "c1", role: "admin", nonTeaching: true };

test("a student may borrow, return and cancel", () => {
  for (const mode of ["borrow", "return", "cancel"]) {
    assert.equal(mayMode(student, mode), true, mode);
  }
});

test("a student may not approve a request, including their own", () => {
  assert.equal(mayMode(student, "approve"), false);
});

test("staff may approve", () => {
  assert.equal(mayMode(teacher, "approve"), true);
  assert.equal(mayMode(caretaker, "approve"), true);
});

test("an unreviewed mode is refused rather than passed through", () => {
  assert.equal(mayMode(student, "transfer"), false);
  assert.equal(mayMode(teacher, "transfer"), false);
});

test("a read request with no mode is allowed", () => {
  assert.equal(mayMode(student, undefined), true);
});

test("a student may only act on their own loan", () => {
  assert.equal(mayActFor(student, "s1"), true);
  assert.equal(mayActFor(student, "s2"), false);
  assert.equal(mayActFor(student, String("s1")), true);
});

test("staff may act on any loan", () => {
  assert.equal(mayActFor(teacher, "s2"), true);
  assert.equal(mayActFor(caretaker, "s2"), true);
});

test("omitting the borrower means the caller", () => {
  assert.equal(mayActFor(student, undefined), true);
  assert.equal(mayActFor(student, null), true);
});
