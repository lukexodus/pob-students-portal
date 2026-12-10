#!/usr/bin/env node
/**
 * Seed a synthetic demo dataset: one school year, one section, one admin,
 * one teacher and twelve demo students.
 *
 * There is no real student data in this repository and none should ever be
 * added. Every name below is a placeholder.
 *
 *   DB_STRING=mongodb://127.0.0.1:27017 node seed.js
 *
 * The script refuses to touch a non-local database unless SEED_FORCE=1, because
 * a misconfigured DB_STRING should never be able to write demo rows to a
 * school's real data.
 */
const bcrypt = require("bcrypt");
const { connectToDB } = require("./config/database");

const SCHOOL_YEAR = process.env.SEED_SCHOOL_YEAR || "SY2025-2026";
const SECTION = "7-aristotle";
const SUBJECT = "generalMathematics";
const PASSWORD = process.env.SEED_PASSWORD || "demo1234";

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

function assertLocalDatabase() {
  const uri = process.env.DB_STRING || "";
  if (!uri) {
    console.error("DB_STRING is not set. Example: mongodb://127.0.0.1:27017");
    process.exit(1);
  }
  const isLocal =
    LOCAL_HOSTS.some((host) => uri.includes(`//${host}`) || uri.includes(`@${host}`)) ||
    uri.includes("//mongo:") ||
    uri.includes("@mongo:");

  if (!isLocal && process.env.SEED_FORCE !== "1") {
    console.error("Refusing to seed a non-local database.");
    console.error(`  DB_STRING points somewhere else: ${uri.replace(/\/\/.*@/, "//***@")}`);
    console.error("  If this is really a disposable demo database, re-run with SEED_FORCE=1.");
    process.exit(1);
  }
}

const DEMO_STUDENTS = Array.from({ length: 12 }, (_, index) => {
  const n = String(index + 1).padStart(2, "0");
  return {
    firstName: "Demo",
    lastName: `Student${n}`,
    email: `student${n}@demo.local`,
    lrn: `0000000000${n}`,
  };
});

async function upsertUser(usersCollection, hash, spec) {
  const existing = await usersCollection.findOne({ email: spec.email }, { projection: { _id: 1 } });
  const _id = existing ? existing._id : undefined;

  const doc = {
    firstName: spec.firstName,
    lastName: spec.lastName,
    role: spec.role,
    email: spec.email,
    hash,
    logoutRequired: false,
    alpha2: spec.alpha2,
    schoolYear: SCHOOL_YEAR,
    schoolYears: [SCHOOL_YEAR],
    hasProfilePic: false,
    approved: true,
  };
  if (spec.role === "student") {
    doc.lrn = spec.lrn;
    doc.section = SECTION;
  } else if (spec.role === "admin" || spec.role === "superadmin") {
    doc.nonTeaching = Boolean(spec.nonTeaching);
    doc.isCustodian = false;
    doc.subjectClasses = spec.subjectClasses || {};
    if (spec.adviseeSection) doc.adviseeSection = spec.adviseeSection;
  }

  const result = await usersCollection.findOneAndUpdate(
    { email: spec.email },
    { $set: doc },
    { upsert: true, returnDocument: "after" }
  );
  return result.value ? result.value._id : _id;
}

async function main() {
  assertLocalDatabase();

  const db = await connectToDB();
  const variables = db.collection("variables");
  const users = db.collection("users");
  const sections = db.collection(`${SCHOOL_YEAR}.sections`);
  const attendanceSettings = db.collection(`${SCHOOL_YEAR}.attendance.settings`);

  const hash = await bcrypt.hash(PASSWORD, 10);

  await variables.updateOne(
    { name: "schoolYear" },
    { $set: { name: "schoolYear", value: SCHOOL_YEAR } },
    { upsert: true }
  );
  await variables.updateOne(
    { name: "schoolYears" },
    { $set: { name: "schoolYears", value: [SCHOOL_YEAR] } },
    { upsert: true }
  );
  await variables.updateOne(
    { name: "sections" },
    { $set: { name: "sections", value: require("./sections_pob.json") } },
    { upsert: true }
  );
  await variables.updateOne(
    { name: "subjects" },
    { $set: { name: "subjects", value: require("./subjects_pob.json") } },
    { upsert: true }
  );

  // categories and places are read during login; without them the payload
  // throws on a null document. Seed a small representative set.
  await variables.updateOne(
    { name: "categories" },
    {
      $set: {
        name: "categories",
        value: [
          { value: "furnitures", name: "Furnitures and fixtures" },
          { value: "labEquipment", name: "Lab equipment" },
          { value: "computerHardwareAndPeripherals", name: "Computer hardware and peripherals" },
        ],
      },
    },
    { upsert: true }
  );
  await variables.updateOne(
    { name: "places" },
    {
      $set: {
        name: "places",
        value: [
          { value: "adminOffice", name: "Admin Office" },
          { value: "library", name: "Library" },
          { value: "storageArea", name: "Storage Area" },
        ],
      },
    },
    { upsert: true }
  );

  const teacherId = await upsertUser(users, hash, {
    firstName: "Demo",
    lastName: "Teacher",
    role: "admin",
    email: "teacher@demo.local",
    alpha2: "DT",
    adviseeSection: SECTION,
    subjectClasses: { [SECTION]: [SUBJECT] },
  });

  await upsertUser(users, hash, {
    firstName: "Demo",
    lastName: "Admin",
    role: "superadmin",
    email: "admin@demo.local",
    alpha2: "DA",
    nonTeaching: true,
  });

  const studentRefs = [];
  for (const student of DEMO_STUDENTS) {
    const id = await upsertUser(users, hash, {
      firstName: student.firstName,
      lastName: student.lastName,
      role: "student",
      email: student.email,
      alpha2: "DS",
      lrn: student.lrn,
    });
    studentRefs.push({
      _id: id,
      firstName: student.firstName,
      lastName: student.lastName,
      lrn: student.lrn,
      alpha2: "DS",
      hasProfilePic: false,
    });
  }

  await sections.updateOne(
    { section: SECTION },
    {
      $set: {
        section: SECTION,
        adviser: teacherId,
        subjects: [{ subject: SUBJECT, teacher: teacherId }],
        students: studentRefs,
      },
    },
    { upsert: true }
  );

  await attendanceSettings.updateOne(
    { name: "initialized" },
    { $set: { name: "initialized", value: false } },
    { upsert: true }
  );

  console.log("");
  console.log(`Seeded ${SCHOOL_YEAR} · section ${SECTION}`);
  console.log(`  admin    admin@demo.local     ${PASSWORD}`);
  console.log(`  teacher  teacher@demo.local   ${PASSWORD}`);
  console.log(`  student  student01@demo.local ${PASSWORD}`);
  console.log(`  students student01..12@demo.local`);
  console.log("");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
