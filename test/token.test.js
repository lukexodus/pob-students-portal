// Regression tests for the JWT signing contract.
//
// Context: SECURITY-postmortem-2026-12.md. A private key was committed to this
// repository, so "any key other than the configured one is rejected" is the
// property that must never regress again.

const test = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");

function newKeyPair() {
  return crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
}

const configured = newKeyPair();
const foreign = newKeyPair();

// Keys must exist before lib/token is required: it loads them at import time
// and refuses to start without them.
process.env.JWT_PRIVATE_KEY = configured.privateKey;
process.env.JWT_PUBLIC_KEY = configured.publicKey;
delete process.env.JWT_PRIVATE_KEY_PATH;
delete process.env.JWT_PUBLIC_KEY_PATH;

const jsonwebtoken = require("jsonwebtoken");
const { issueJWT, isTokenExpired, loadKey } = require("../lib/token");

const USER = { _id: "507f1f77bcf86cd799439011", role: "admin" };
const raw = (token) => token.replace(/^Bearer /, "");

test("issueJWT returns a Bearer token that verifies with the configured key", () => {
  const { token, expires } = issueJWT(USER);
  assert.match(token, /^Bearer /);
  assert.equal(expires, 60 * 60 * 24 * 7);

  const decoded = jsonwebtoken.verify(raw(token), configured.publicKey, {
    algorithms: ["RS256"],
  });
  assert.equal(decoded.sub, USER._id);
  assert.equal(decoded.role, "admin");
});

test("a token signed by a different keypair is rejected", () => {
  // This is the exact class of bug from the postmortem: with the private key,
  // anyone can mint an admin session. A foreign key must never be accepted.
  const forged = jsonwebtoken.sign({ sub: USER._id, role: "admin" }, foreign.privateKey, {
    algorithm: "RS256",
    expiresIn: 3600,
  });

  assert.throws(() =>
    jsonwebtoken.verify(forged, configured.publicKey, { algorithms: ["RS256"] })
  );
  assert.equal(isTokenExpired(forged), true);
});

test("an HS256 token using the public key as the HMAC secret is rejected", () => {
  // Algorithm-confusion attack: sign as HMAC with the (public) RSA key.
  const confused = jsonwebtoken.sign({ sub: USER._id, role: "admin" }, configured.publicKey, {
    algorithm: "HS256",
  });

  assert.throws(() =>
    jsonwebtoken.verify(confused, configured.publicKey, { algorithms: ["RS256"] })
  );
});

test("an unsigned alg:none token is rejected", () => {
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const unsigned = `${b64({ alg: "none", typ: "JWT" })}.${b64({
    sub: USER._id,
    role: "admin",
  })}.`;

  assert.throws(() =>
    jsonwebtoken.verify(unsigned, configured.publicKey, { algorithms: ["RS256"] })
  );
});

test("an expired token is reported as expired", () => {
  const expired = jsonwebtoken.sign(
    { sub: USER._id, role: "admin", exp: Math.floor(Date.now() / 1000) - 60 },
    configured.privateKey,
    { algorithm: "RS256" }
  );

  assert.equal(isTokenExpired(expired), true);
});

test("a valid token is not reported as expired", () => {
  assert.equal(isTokenExpired(raw(issueJWT(USER).token)), false);
});

test("loadKey refuses to start without configuration", () => {
  assert.throws(
    () => loadKey("KEY_THAT_IS_NOT_SET", "PATH_THAT_IS_NOT_SET", "test key"),
    /is not configured/
  );
});
