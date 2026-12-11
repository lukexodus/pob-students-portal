// Reads of school data are scoped by role, and a passport strategy cannot express it:
// "student" and "admin" both pass the same strategy, but only one of them may read another
// section's requirements or another student's attendance record.
//
// These two predicates are the whole rule. Staff — admin or superadmin, teaching or not —
// read anything; a student reads their own section and their own record. A student whose
// account carries no section matches nothing, which fails closed.

function isStaff(caller) {
  const role = caller && caller.role;
  return role === "admin" || role === "superadmin";
}

function mayReadSection(caller, section) {
  if (isStaff(caller)) return true;
  if (!caller || !caller.section || section === undefined || section === null) return false;
  return String(section) === String(caller.section);
}

function mayReadOwnRecord(caller, targetId) {
  if (isStaff(caller)) return true;
  if (!caller || !caller._id || targetId === undefined || targetId === null) return false;
  return String(targetId) === String(caller._id);
}

module.exports = { mayReadSection, mayReadOwnRecord, isStaff };
