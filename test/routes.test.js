// Route-level tests.
//
// authz.test.js is static: it reads the source. This file boots the app and makes real
// requests, because the properties worth protecting are behavioural — who can read what,
// and what a login actually returns. The database is a throwaway one named by DB_NAME;
// setup runs the repository's own seed script so the fixtures are the documented ones.

const { describe, it, before, after, test } = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const path = require("node:path");

const DB_STRING = process.env.DB_STRING;
const DB_NAME = process.env.DB_NAME;
const SKIP = DB_STRING && DB_NAME ? false : "DB_STRING and DB_NAME are not set; route tests need a MongoDB";

const ADMIN = { email: "admin@demo.local", password: "demo-password-route-tests" };

if (SKIP) {
  // Without this the block below simply does not appear in the report, and a suite that
  // quietly ran less than it claims is the failure mode worth avoiding.
  test("route tests require a database", { skip: SKIP }, () => {});
}

let app;
let request;

describe("the API over HTTP", { skip: SKIP }, () => {
  before(async () => {
    if (!SKIP) {
      const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
        modulusLength: 2048,
        publicKeyEncoding: { type: "spki", format: "pem" },
        privateKeyEncoding: { type: "pkcs8", format: "pem" },
      });
      process.env.JWT_PRIVATE_KEY = privateKey;
      process.env.JWT_PUBLIC_KEY = publicKey;
      process.env.SEED_PASSWORD = ADMIN.password;

      // The seed script writes the school year, sections, subjects and an admin account.
      execFileSync(process.execPath, [path.join(__dirname, "..", "seed.js")], {
        env: { ...process.env, SEED_FORCE: "1" },
        stdio: "pipe",
      });

      app = require("../server");
      request = require("supertest");
    }
  });

  after(async () => {
    if (SKIP) return;
    const { closeDB } = require("../config/database");
    if (typeof closeDB === "function") await closeDB();
  });

  it("refuses a login with the wrong password", async () => {
    const res = await request(app)
      .post("/api/v1/users/login")
      .send({ email: ADMIN.email, password: "not the password" });

    assert.equal(res.body.success, false);
    assert.equal(res.body.token, undefined);
  });

  it("issues a bearer token on a correct login", async () => {
    const res = await request(app)
      .post("/api/v1/users/login")
      .send(ADMIN);

    assert.equal(res.body.success, true);
    assert.match(res.body.token, /^Bearer /, "the scheme is part of the stored token");
  });

  it("does not serve posts to an anonymous caller", async () => {
    const res = await request(app).get("/api/v1/posts");
    assert.equal(res.status, 401);
  });

  it("serves posts to a signed-in caller", async () => {
    const login = await request(app).post("/api/v1/users/login").send(ADMIN);
    const res = await request(app)
      .get("/api/v1/posts")
      .set("Authorization", login.body.token);

    assert.equal(res.status, 200);
    // The handler used to answer 200 while its body said the fetch had failed, which a
    // status-only assertion cannot see.
    assert.equal(res.body.success, true, `body said: ${JSON.stringify(res.body).slice(0, 120)}`);
    assert.ok(Array.isArray(res.body.posts));
    assert.equal(typeof res.body.orgPostsCount, "number");
  });

  it("does not let a student approve a borrowing request", async () => {
    const login = await request(app)
      .post("/api/v1/users/login")
      .send({ email: "student01@demo.local", password: ADMIN.password });

    assert.equal(login.body.success, true, "the seeded student should be able to sign in");

    const res = await request(app)
      .patch("/api/v1/inventory")
      .set("Authorization", login.body.token)
      .send({ mode: "approve", _id: "000000000000000000000000" });

    assert.equal(res.status, 403);
    assert.match(res.body.msg, /cannot perform/);
  });

  it("does not serve announcements to an anonymous caller", async () => {
    const res = await request(app).get("/api/v1/announcements");
    assert.equal(res.status, 401);
  });

  it("gives an anonymous caller the fields the sign-in screen needs", async () => {
    const res = await request(app)
      .get("/api/v1/data")
      .query({ dataToFetch: JSON.stringify(["sections"]) });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it("refuses an anonymous caller the stored filename lists", async () => {
    const res = await request(app)
      .get("/api/v1/data")
      .query({ dataToFetch: JSON.stringify(["uploadsFilenames", "postsImagesFilenames"]) });

    assert.equal(res.status, 403);
    assert.match(res.body.msg, /uploadsFilenames/);
  });

  it("redirects an anonymous caller away from /user", async () => {
    const res = await request(app).get("/api/v1/user");
    assert.equal(res.status, 302);
    assert.match(res.headers.location, /auth/);
  });
});
