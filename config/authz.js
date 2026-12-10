/**
 * Declared access policy, endpoint by endpoint.
 *
 * `test/authz.test.js` cross-checks this table against `scripts/route-inventory.js`,
 * which parses `routes/*.js`. The pair enforces one property in both directions:
 * a route is either protected by a passport strategy in the code, or it is listed
 * here with a written reason. An endpoint added without `passport.authenticate`
 * fails the suite unless someone justifies it in this file.
 *
 * Only exceptions are listed. Everything absent from this table is expected to
 * require authentication, so the table stays short and each entry means something.
 *
 * `review: "open"` marks a route that is reachable anonymously but has no
 * pre-session reason to be. It is recorded as debt rather than described as intent.
 */
const PUBLIC_ROUTES = {
  "POST /api/v1/users/login": {
    policy: "public",
    reason: "Sign-in cannot require a token. reCAPTCHA verification and credential checks run inside the handler.",
  },
  "POST /api/v1/users/register": {
    policy: "public",
    reason: "Account creation happens before a session exists.",
  },
  "POST /api/v1/users/request-reset-password": {
    policy: "public",
    reason: "Reachable precisely because the caller cannot authenticate.",
  },
  "POST /api/v1/users/reset-password": {
    policy: "public",
    reason: "Completes the reset started above, still without a session.",
  },
  "POST /api/v1/verify-recaptcha-token": {
    policy: "public",
    reason: "Called by the sign-in form before a session exists.",
  },
  "GET /api/v1/announcements": {
    policy: "public",
    review: "open",
    reason: "No passport strategy: returns announcements to any caller. The client attaches the token on every request once signed in, so nothing needs this to be open.",
  },
  "GET /api/v1/data": {
    policy: "public",
    review: "open",
    reason: "No passport strategy: returns a collection to any caller.",
  },
  "GET /api/v1/events": {
    policy: "public",
    review: "open",
    reason: "No passport strategy: returns a collection to any caller.",
  },
  "GET /api/v1/lesson": {
    policy: "public",
    review: "open",
    reason: "No passport strategy: returns a lesson document to any caller.",
  },
  "GET /api/v1/lessons": {
    policy: "public",
    review: "open",
    reason: "No passport strategy: returns the lesson collection to any caller.",
  },
  "GET /api/v1/post": {
    policy: "public",
    review: "open",
    reason: "No passport strategy: returns a post document to any caller.",
  },
  "GET /api/v1/posts": {
    policy: "public",
    review: "open",
    reason: "No passport strategy: returns the post collection to any caller. Posts carry student authorship.",
  },
};

function policyFor(method, path) {
  return PUBLIC_ROUTES[`${method.toUpperCase()} ${path}`] || { policy: "authenticated" };
}

module.exports = { PUBLIC_ROUTES, policyFor };
