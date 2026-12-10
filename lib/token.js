const fs = require("fs");
const jsonwebtoken = require("jsonwebtoken");

try {
  require("dotenv").config();
} catch (err) {
  // dotenv is optional when this module is imported by tests.
}

// Key material is configuration, never source. See SECURITY-postmortem-2026-12.md.
function loadKey(inlineEnv, pathEnv, label) {
  const inline = process.env[inlineEnv];
  if (inline && inline.includes("BEGIN")) {
    return inline.replace(/\\n/g, "\n");
  }
  const keyPath = process.env[pathEnv];
  if (keyPath && fs.existsSync(keyPath)) {
    return fs.readFileSync(keyPath, "utf8");
  }
  throw new Error(
    `${label} is not configured. Set ${inlineEnv} (PEM contents) or ${pathEnv} (path to a PEM file). ` +
      `Keys are never read from the repository; see .env.example.`
  );
}

const PRIV_KEY = loadKey("JWT_PRIVATE_KEY", "JWT_PRIVATE_KEY_PATH", "JWT private key");
const PUB_KEY = loadKey("JWT_PUBLIC_KEY", "JWT_PUBLIC_KEY_PATH", "JWT public key");

function issueJWT(user, expiresIn = 60 * 60 * 24 * 7) {
  const payload = {
    sub: user._id,
    iat: Date.now(),
    role: user.role,
  };

  const signedToken = jsonwebtoken.sign(payload, PRIV_KEY, {
    expiresIn: expiresIn,
    algorithm: "RS256",
  });

  return {
    token: "Bearer " + signedToken,
    expires: expiresIn,
  };
}

function isTokenExpired(token) {
  try {
    const decoded = jsonwebtoken.verify(token, PUB_KEY, {
      algorithms: ["RS256"],
    });
    if (decoded.exp < Date.now() / 1000) {
      return true;
    }
    return false;
  } catch (err) {
    console.error(err);
    return true;
  }
}

module.exports = { loadKey, PRIV_KEY, PUB_KEY, issueJWT, isTokenExpired };
