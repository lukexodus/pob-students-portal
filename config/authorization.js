// Mutations guarded only by the generic "user" strategy.
//
// "user" means any signed-in account, so a mutation behind it either scopes its write to
// req.user and cannot touch anyone else, or it needs a decision. This table records which
// case each one is, with the evidence, and test/authz.test.js fails when a new mutation
// appears without an entry. Roles here come from config/passport.js: admins covers admin and
// superadmin, teaching covers admins who are not nonTeaching.
//
// Verdicts:
//   self-service      the handler only ever writes to req.user
//   ownership-scoped  the query is filtered by req.user, so the caller can only touch their own row
//   unresolved        no scoping found; needs a decision about who may perform it

const VERDICTS = ["self-service", "ownership-scoped", "unresolved"];

const USER_STRATEGY_MUTATIONS = {
  "PATCH /api/v1/attendance/record": {
    verdict: "unresolved",
    reason: "Writes to `${req.user.schoolYear}.attendance` for an _id taken from the request body, and the handler checks no role. A signed-in student can rewrite attendance.",
  },
  "PATCH /api/v1/inventory": {
    verdict: "unresolved",
    reason: "Targets an _id from the request body and also carries the borrowing flow (borrowingUserId, mail to the custodian), so it may legitimately serve students as well as staff. Choosing a strategy needs that answer first.",
  },
  "PATCH /api/v1/requirements": {
    verdict: "ownership-scoped",
    reason: "The update is filtered by `statusReport: { $elemMatch: { _id: req.user._id } }`, so a caller can only change their own status entry.",
  },
  "POST /api/v1/profile-pic": {
    verdict: "self-service",
    reason: "Writes the uploaded file and the hasProfilePic flag to req.user only.",
  },
  "DELETE /api/v1/profile-pic": {
    verdict: "self-service",
    reason: "Unlinks the file named after req.user._id.",
  },
  "POST /api/v1/users/profile": {
    verdict: "self-service",
    reason: "Updates the user document identified by req.user._id.",
  },
  "DELETE /api/v1/users/user": {
    verdict: "self-service",
    reason: "Deletes the caller's own account: the target is built as new ObjectId(req.user._id), never taken from the request.",
  },
};

module.exports = { USER_STRATEGY_MUTATIONS, VERDICTS };
