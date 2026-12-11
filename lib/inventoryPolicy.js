// One endpoint serves borrowers and custodians, so the mode in the body decides what the
// caller is asking for — and the strategy on the route can only say "signed in". These are
// the two questions worth answering before any database work happens:
//
//   mayMode(caller, mode)              is this mode available to this role at all?
//   mayActFor(caller, borrowingUserId) may this caller act on someone else's loan?
//
// Borrowing, returning and cancelling are the borrower's own business; approving a request
// is the custodian's. Acting on behalf of another borrower is likewise not a student power.

const STAFF_MODES = new Set(["approve"]);
const SELF_MODES = new Set(["borrow", "return", "cancel"]);

function isStaff(caller) {
  const role = caller && caller.role;
  return role === "admin" || role === "superadmin";
}

function mayMode(caller, mode) {
  if (mode === undefined || mode === null || mode === "") return true; // read-only branches
  if (SELF_MODES.has(mode)) return true;
  if (STAFF_MODES.has(mode)) return isStaff(caller);
  return false; // unknown mode: refuse rather than fall through to a branch nobody reviewed
}

function mayActFor(caller, borrowingUserId) {
  if (!borrowingUserId) return true;
  if (isStaff(caller)) return true;
  const own = caller && caller._id ? String(caller._id) : null;
  return own !== null && String(borrowingUserId) === own;
}

module.exports = { mayMode, mayActFor, isStaff, STAFF_MODES, SELF_MODES };
