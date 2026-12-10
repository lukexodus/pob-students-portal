const fs = require("fs");
const path = require("path");
const JwtStrategy = require("passport-jwt").Strategy;
const ExtractJwt = require("passport-jwt").ExtractJwt;
const { connectToDB } = require("./database");
const ObjectId = require("mongodb").ObjectId;

require("dotenv").config();

function loadPublicKey() {
  const inline = process.env.JWT_PUBLIC_KEY;
  if (inline && inline.includes("BEGIN")) {
    return inline.replace(/\\n/g, "\n");
  }
  const keyPath = process.env.JWT_PUBLIC_KEY_PATH;
  if (keyPath && fs.existsSync(keyPath)) {
    return fs.readFileSync(keyPath, "utf8");
  }
  throw new Error(
    "JWT public key is not configured. Set JWT_PUBLIC_KEY (PEM contents) or JWT_PUBLIC_KEY_PATH."
  );
}

const PUB_KEY = loadPublicKey();

const options = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  secretOrKey: PUB_KEY,
  algorithms: ["RS256"],
};

module.exports = (passport) => {
  passport.use(
    "user",
    new JwtStrategy(options, async (payload, done) => {
      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const user = await usersCollection.findOne({
          _id: new ObjectId(payload.sub),
        });

        if (user) {
          return done(null, user);
        } else {
          return done(null, false);
        }
      } catch (err) {
        done(err, null);
      }
    })
  );

  passport.use(
    "student",
    new JwtStrategy(options, async (payload, done) => {
      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const user = await usersCollection.findOne({
          _id: new ObjectId(payload.sub),
        });

        if (user && user.role === "student") {
          return done(null, user);
        } else {
          return done(null, false);
        }
      } catch (err) {
        done(err, null);
      }
    })
  );

  passport.use(
    "member",
    new JwtStrategy(options, async (payload, done) => {
      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const user = await usersCollection.findOne({
          _id: new ObjectId(payload.sub),
        });

        if (user && (user.role === "student" || user.role === "admin")) {
          return done(null, user);
        } else {
          return done(null, false);
        }
      } catch (err) {
        done(err, null);
      }
    })
  );

  passport.use(
    "parent",
    new JwtStrategy(options, async (payload, done) => {
      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const user = await usersCollection.findOne({
          _id: new ObjectId(payload.sub),
        });

        if (user && user.role === "parent") {
          return done(null, user);
        } else {
          return done(null, false);
        }
      } catch (err) {
        done(err, null);
      }
    })
  );

  passport.use(
    "admin",
    new JwtStrategy(options, async (payload, done) => {
      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const user = await usersCollection.findOne({
          _id: new ObjectId(payload.sub),
        });

        if (user && user.role === "admin" && user.approved === true) {
          return done(null, user);
        } else {
          return done(null, false);
        }
      } catch (err) {
        done(err, null);
      }
    })
  );

  passport.use(
    "superadmin",
    new JwtStrategy(options, async (payload, done) => {
      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const user = await usersCollection.findOne({
          _id: new ObjectId(payload.sub),
        });

        if (user && user.role === "superadmin") {
          return done(null, user);
        } else {
          return done(null, false);
        }
      } catch (err) {
        done(err, null);
      }
    })
  );

  passport.use(
    "admins",
    new JwtStrategy(options, async (payload, done) => {
      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const user = await usersCollection.findOne({
          _id: new ObjectId(payload.sub),
        });

        if (user && (user.role === "admin" || user.role === "superadmin")) {
          return done(null, user);
        } else {
          return done(null, false);
        }
      } catch (err) {
        done(err, null);
      }
    })
  );

  passport.use(
    "teaching",
    new JwtStrategy(options, async (payload, done) => {
      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const user = await usersCollection.findOne({
          _id: new ObjectId(payload.sub),
        });

        if (user && user.role === "admin" && !user.nonTeaching) {
          return done(null, user);
        } else {
          return done(null, false);
        }
      } catch (err) {
        done(err, null);
      }
    })
  );

  passport.use(
    "nonTeaching",
    new JwtStrategy(options, async (payload, done) => {
      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const user = await usersCollection.findOne({
          _id: new ObjectId(payload.sub),
        });

        if (user && user.role === "admin" && user.nonTeaching) {
          return done(null, user);
        } else {
          return done(null, false);
        }
      } catch (err) {
        done(err, null);
      }
    })
  );

  passport.use(
    "educators",
    new JwtStrategy(options, async (payload, done) => {
      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const user = await usersCollection.findOne({
          _id: new ObjectId(payload.sub),
        });

        if (
          user &&
          ((user.role === "admin" && !user.nonTeaching) ||
            user.role === "superadmin")
        ) {
          return done(null, user);
        } else {
          return done(null, false);
        }
      } catch (err) {
        done(err, null);
      }
    })
  );
};
