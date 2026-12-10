const passport = require("passport");

// Runs the "user" strategy when a token is present, and continues either way.
// For endpoints that serve both anonymous and signed-in callers: the handler decides
// what an anonymous caller may see rather than rejecting the request outright.
function optionalUser(req, res, next) {
  passport.authenticate("user", { session: false }, (err, user) => {
    if (err) return next(err);
    if (user) req.user = user;
    next();
  })(req, res, next);
}

module.exports = { optionalUser };
