/**
 * Route inventory: every endpoint the API exposes, and whether it requires
 * authentication.
 *
 * Parsed statically from routes/*.js rather than from the express router stack,
 * because the mount prefixes live in source and a static parse cannot drift with
 * an express internals change. test/authz.test.js asserts that every route found
 * here has a declared policy in config/authz.js.
 */
const fs = require("fs");
const path = require("path");

const ROUTES_DIR = path.join(__dirname, "..", "routes");
const HTTP = ["get", "post", "put", "patch", "delete"];

function mountPrefixes() {
  const index = fs.readFileSync(path.join(ROUTES_DIR, "index.js"), "utf8");
  const prefixes = { index: "" };
  const re = /router\.use\(\s*["']([^"']+)["']\s*,\s*require\(\s*["']\.\/([\w-]+)["']\s*\)/g;
  let match;
  while ((match = re.exec(index)) !== null) {
    prefixes[match[2]] = match[1];
  }
  return prefixes;
}

function listRoutes() {
  const prefixes = mountPrefixes();
  const routes = [];

  for (const file of fs.readdirSync(ROUTES_DIR).filter((f) => f.endsWith(".js"))) {
    const name = file.replace(/\.js$/, "");
    const prefix = prefixes[name] || "";
    const source = fs.readFileSync(path.join(ROUTES_DIR, file), "utf8");

    const blockPattern = new RegExp(`router\\.(${HTTP.join("|")})\\(\\s*["']([^"']+)["']`, "g");
    let match;
    while ((match = blockPattern.exec(source)) !== null) {
      const method = match[1].toUpperCase();
      const routePath = match[2];

      // the middleware chain is the text between this declaration and the next one
      const tail = source.slice(match.index);
      const nextDeclaration = tail.slice(match[0].length).search(new RegExp(`router\\.(${HTTP.join("|")})\\(`));
      const chain = nextDeclaration === -1 ? tail : tail.slice(0, match[0].length + nextDeclaration);

      const strategy = chain.match(/passport\.authenticate\(\s*["']([\w]+)["']/);

      routes.push({
        method,
        path: `/api/v1${prefix}${routePath}`.replace(/\/+/g, "/"),
        source: `routes/${file}`,
        line: source.slice(0, match.index).split("\n").length,
        authenticated: /passport\.authenticate\(/.test(chain),
        strategy: strategy ? strategy[1] : null,
      });
    }
  }

  return routes.sort((a, b) => (a.path === b.path ? a.method.localeCompare(b.method) : a.path.localeCompare(b.path)));
}

// Express matches the first declaration for a method and path, so a second one is dead
// code that looks alive. Worth failing on rather than discovering later.
function duplicateRoutes(routes = listRoutes()) {
  const seen = new Map();
  for (const route of routes) {
    const key = `${route.method} ${route.path}`;
    seen.set(key, (seen.get(key) || 0) + 1);
  }
  return [...seen].filter(([, count]) => count > 1).map(([key, count]) => `${key} (x${count})`);
}

module.exports = { listRoutes, duplicateRoutes };

if (require.main === module) {
  const routes = listRoutes();
  console.log(JSON.stringify(routes, null, 2));
  const open = routes.filter((r) => !r.authenticated);
  console.error(`\n${routes.length} routes, ${open.length} without passport.authenticate`);
  for (const r of open) console.error(`  ${r.method} ${r.path}`);
}
