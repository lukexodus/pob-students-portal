// Access-policy gate.
//
// The API has one property worth defending mechanically: you cannot add an
// endpoint that skips authentication without also writing down why. The route
// inventory parses the source, this test compares it with config/authz.js, and
// the suite fails if the two disagree in either direction.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const { listRoutes } = require("../scripts/route-inventory.js");
const { PUBLIC_ROUTES } = require("../config/authz.js");

const key = (route) => `${route.method} ${route.path}`;

test("the inventory actually parses the route files", () => {
  const routes = listRoutes();
  const covered = new Set(routes.map((r) => r.source));
  const files = fs
    .readdirSync(path.join(__dirname, "..", "routes"))
    .filter((f) => f.endsWith(".js"))
    .map((f) => `routes/${f}`);

  assert.deepEqual(
    files.filter((f) => !covered.has(f)),
    [],
    "these route files contributed no routes to the inventory, so the gate would pass vacuously"
  );
});

test("no endpoint is reachable anonymously without being declared", () => {
  const undeclared = listRoutes()
    .filter((route) => !route.authenticated && !PUBLIC_ROUTES[key(route)])
    .map(key);

  assert.deepEqual(
    undeclared,
    [],
    "add passport.authenticate to the handler, or declare the route in config/authz.js with a reason"
  );
});

test("no declaration outlives the route it describes", () => {
  const routes = new Map(listRoutes().map((route) => [key(route), route]));
  const problems = [];

  for (const declared of Object.keys(PUBLIC_ROUTES)) {
    const route = routes.get(declared);
    if (!route) {
      problems.push(`${declared}: declared public, but no such route exists`);
    } else if (route.authenticated) {
      problems.push(`${declared}: declared public, but the code now requires authentication`);
    }
  }

  assert.deepEqual(problems, []);
});

test("every public route states a reason", () => {
  const silent = Object.entries(PUBLIC_ROUTES)
    .filter(([, entry]) => !entry.reason || entry.reason.trim().length < 20)
    .map(([route]) => route);

  assert.deepEqual(silent, []);
});

test("the registry holds nothing but public exceptions", () => {
  const wrong = Object.entries(PUBLIC_ROUTES)
    .filter(([, entry]) => entry.policy !== "public")
    .map(([route]) => route);

  assert.deepEqual(wrong, [], "the table lists exceptions; anything requiring authentication is simply absent");
});
