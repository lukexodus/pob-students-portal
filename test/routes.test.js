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

  it("keeps a student inside their own section's requirements", async () => {
    const login = await request(app)
      .post("/api/v1/users/login")
      .send({ email: "student01@demo.local", password: ADMIN.password });

    // The seeded section differs between these two repositories, so it is read from the
    // login response rather than assumed here.
    const ownSection = login.body.user.section;
    assert.ok(ownSection, "the seeded student should carry a section");

    const otherSection = await request(app)
      .get("/api/v1/requirements")
      .query({ section: "not-a-real-section", subject: "math", mode: "student" })
      .set("Authorization", login.body.token);

    assert.equal(otherSection.status, 403);
    assert.match(otherSection.body.msg, /own section/);

    const mine = await request(app)
      .get("/api/v1/requirements")
      .query({ section: ownSection, subject: "math", mode: "student" })
      .set("Authorization", login.body.token);

    assert.notEqual(mine.status, 403, "the student's own section must not be refused");
  });

  it("lets teaching staff read any section, including one that holds nothing", async () => {
    // teacher@demo.local is an admin who teaches; admin@demo.local is a superadmin, which
    // this endpoint does not serve.
    const login = await request(app)
      .post("/api/v1/users/login")
      .send({ email: "teacher@demo.local", password: ADMIN.password });

    // mode: "list" is a real branch. The section does not exist, so this also covers the
    // getter that used to throw a TypeError when the document was missing.
    const res = await request(app)
      .get("/api/v1/requirements")
      .query({ section: "no-such-section", subject: "math", mode: "list" })
      .set("Authorization", login.body.token);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true, `body said: ${JSON.stringify(res.body).slice(0, 120)}`);
    assert.deepEqual(res.body.requirementDocs, []);
  });

  it("keeps a student to their own attendance record", async () => {
    const login = await request(app)
      .post("/api/v1/users/login")
      .send({ email: "student01@demo.local", password: ADMIN.password });

    const someoneElse = "507f1f77bcf86cd799439011";
    const date = new Date().toISOString();

    const other = await request(app)
      .get("/api/v1/attendance/record")
      .query({ _id: someoneElse, date })
      .set("Authorization", login.body.token);

    assert.equal(other.status, 403);
    assert.match(other.body.msg, /own attendance record/);

    const own = await request(app)
      .get("/api/v1/attendance/record")
      .query({ _id: login.body.user._id, date })
      .set("Authorization", login.body.token);

    assert.notEqual(own.status, 403, "the student's own record must not be refused");
  });

  it("answers a role this endpoint does not serve, instead of leaving the request open", async () => {
    // admin@demo.local is a superadmin: neither branch of /requirements applies to it, and
    // before the guard the request simply never completed.
    const login = await request(app).post("/api/v1/users/login").send(ADMIN);

    const res = await request(app)
      .get("/api/v1/requirements")
      .query({ section: "no-such-section", subject: "math", mode: "list" })
      .set("Authorization", login.body.token);

    assert.equal(res.status, 403);
    assert.match(res.body.msg, /teaching staff and students/);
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
