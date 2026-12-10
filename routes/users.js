const router = require("express").Router();
const passport = require("passport");
const utils = require("../lib/utils");
const { connectToDB } = require("../config/database");
const { ObjectId } = require("mongodb");
const {
  getSchoolYear,
  getSections,
  getSubjects,
  getCategories,
  getPlaces,
  getSchoolDays,
} = require("../lib/services");
const { syncHandler } = require("../lib/middlewares");
const { generateCode } = require("../lib/utils");
const nodemailer = require("nodemailer");
require("dotenv").config();
const { isTokenExpired } = require("../lib/utils");
const qr = require("qr-image");
const fs = require("fs");
const path = require("path");

let mailTransporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "garshs.portal@gmail.com",
    pass: process.env.EMAIL_PASSWORD,
  },
});

router.post("/login", async (req, res, next) => {
  console.log("post /login");
  try {
    const db = await connectToDB();
    const usersCollection = db.collection("users");

    const userResult = await usersCollection.findOneAndUpdate(
      { email: req.body.email },
      { $set: { logoutRequired: false } },
      { returnNewDocument: true }
    );
    const user = userResult.value;

    if (!user) {
      res.json({ success: false, msg: "Could not find user" });
      return;
    } else if (user.role !== "student" && user.approved === false) {
      res.json({ success: false, msg: "Account is not yet approved" });
      return;
    } else {
      const isValid = await utils.validPassword(req.body.password, user.hash);
      delete user.logoutRequired;

      if (isValid) {
        const jwt = utils.issueJWT(user);

        let response = { success: true, role: user.role, mode: "login" };
        if (user.role === "student") {
          const sectionsCollection = db.collection(
            `${user.schoolYear}.sections`
          );
          const sectionDoc = await sectionsCollection.findOne(
            { section: user.section },
            { projection: { subjects: 1, _id: 0 } }
          );

          if (!sectionDoc) {
            console.error("Failed to fetch subjects.");
            res.json({ success: false, msg: "An error occured" });
            return;
          }
          let subjectsList = [];
          if (sectionDoc.subjects) {
            subjectsList = sectionDoc.subjects;
          }
          response = { ...response, subjects: subjectsList };
        }
        if (user.role === "student" || user.approved === true) {
          delete user.hash;
          delete user.approved;
          response = {
            ...response,
            user,
            map: {
              sections: await getSections(),
              subjects: await getSubjects(),
              categories: await getCategories(),
              places: await getPlaces(),
            },
            token: jwt.token,
            expiresIn: jwt.expires,
          };
        }

        res.status(200).json(response);
      } else {
        res.json({ success: false, msg: "You entered the wrong password" });
      }
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false, msg: "An error occured" });
    next(err);
  }
});

router.post("/register", async (req, res, next) => {
  console.log("post /register");
  const hashedPassword = await utils.genPassword(req.body.password);
  const role = req.body.role;

  const newUser = {
    firstName: req.body.firstName,
    lastName: req.body.lastName,
    role: role,
    email: req.body.email,
    hash: hashedPassword,
    logoutRequired: false,
    alpha2: generateCode(req.body.firstName),
    schoolYear: await getSchoolYear(),
    schoolYears: [await getSchoolYear()],
    hasProfilePic: false,
  };

  if (role === "student") {
    newUser.lrn = req.body.lrn;
    newUser.section = req.body.section;
  } else if (role === "admin") {
    if (req.body.adviseeSection) {
      newUser.adviseeSection = req.body.adviseeSection;
    }
    newUser.nonTeaching = req.body.nonTeaching;
    newUser.isCustodian = req.body.isCustodian;
    newUser.subjectClasses = req.body.subjectClasses;
  } else if (role === "parent") {
  }

  try {
    const sections = await getSections();

    const db = await connectToDB();

    const sectionsCollection = db.collection(
      `${await getSchoolYear()}.sections`
    );
    if (role === "admin" && !newUser.nonTeaching) {
      console.log("Checking availability of subject classes...");
      for (const section of Object.keys(newUser.subjectClasses)) {
        const findSubjectClassResult = await sectionsCollection.findOne(
          {
            section: section,
            "subjects.subject": { $in: [...newUser.subjectClasses[section]] },
          },
          { projection: { _id: 1 } }
        );
        if (findSubjectClassResult) {
          res.json({
            success: false,
            msg: `A teacher already teaches one of the subjects you inputted at ${
              sections.find((doc) => doc.value === section).name
            }`,
          });
          return;
        }
      }

      if (newUser.adviseeSection) {
        console.log("Checking adviser... (sections)");
        const findAdminResult = await sectionsCollection.findOne(
          { section: newUser.adviseeSection },
          { projection: { _id: 0, adviser: 1 } }
        );

        if (findAdminResult) {
          if (findAdminResult.adviser) {
            res.json({
              success: false,
              msg: `${findAdminResult.adviser.firstName} ${
                findAdminResult.adviser.lastName
              } is already the adviser of ${
                sections.find((doc) => doc.value === newUser.adviseeSection)
                  .name
              }.`,
            });
            return;
          }
        }
      }
    }

    const usersCollection = db.collection("users");
    if (role === "student") {
      const LRNsCollection = db.collection("LRNs");
      // const findLRNResult = await LRNsCollection.findOne(
      //   { _id: newUser.lrn },
      //   { projection: { _id: 1 } }
      // );

      // if (!findLRNResult) {
      //   res.json({
      //     success: false,
      //     msg: "LRN is not registered in the school. If this is a mistake, please inform the school admins.",
      //   });
      //   return;
      // }

      const findUserResult = await usersCollection.findOne(
        { lrn: newUser.lrn },
        {
          projection: { _id: 1 },
        }
      );

      if (findUserResult) {
        res.json({
          success: false,
          msg: "An account is already registered with the inputted LRN",
        });
        return;
      }

      const insertResult = await LRNsCollection.insertOne({ _id: newUser.lrn });

      if (!insertResult.insertedId) {
        res.json({ success: false, msg: "An error occured" });
        console.log("failed to add LRN");
        return;
      }
    }
    const findUserResult = await usersCollection.findOne(
      { email: newUser.email },
      {
        projection: { _id: 1 },
      }
    );

    if (findUserResult) {
      res.json({
        success: false,
        msg: "An account is already registered with the inputted email",
      });
      return;
    }

    console.log("Adding user...");

    if (role !== "student") {
      newUser.approved = false;
    }

    const insertResult = await usersCollection.insertOne(newUser);
    const id = insertResult.insertedId;

    const subjectsCollection = db.collection(
      `${await getSchoolYear()}.subjects`
    );
    if (id) {
      if (role === "student") {
        const qrSvg = qr.image(String(id), { type: "svg" });
        qrSvg.pipe(
          fs.createWriteStream(
            path.resolve(`./client/public/user/qrcodes/${String(id)}.svg`)
          )
        );

        const attendanceSettingsCollection = db.collection(
          `${newUser.schoolYear}.attendance.settings`
        );

        const initializedDoc = await attendanceSettingsCollection.findOne(
          { name: "initialized" },
          { projection: { value: 1, _id: 0 } }
        );
        const isInitialized = initializedDoc.value;

        if (isInitialized) {
          const rangeDoc = await attendanceSettingsCollection.findOne(
            { name: "range" },
            { projection: { value: 1, _id: 0 } }
          );
          const range = rangeDoc.value;

          const schoolDays = await getSchoolDays(newUser.schoolYear, range);

          const attendanceCollection = db.collection(
            `${newUser.schoolYear}.attendance`
          );

          const insertResult = await attendanceCollection.insertOne({
            userId: id,
            attendance: schoolDays.map((schoolDay) => {
              return { title: "absent", start: schoolDay };
            }),
          });

          if (!insertResult.insertedId) {
            res.json({ success: false, msg: "An error occured" });
            console.log("Failed to initialize attendance records");
            return;
          }
        }
      }

      let subjectsList = [];
      if (role === "student") {
        const upsertResult = await sectionsCollection.updateOne(
          { section: newUser.section },
          {
            $push: {
              students: {
                _id: id,
                firstName: newUser.firstName,
                lastName: newUser.lastName,
              },
            },
            $setOnInsert: {
              gradeLevel: parseInt(newUser.section.match(/^\d+/)[0]),
              subjects: [],
            },
          },
          { upsert: true }
        );
        if (!upsertResult.modifiedCount && !upsertResult.upsertedCount) {
          console.error("Failed to add student id to section document");
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        const findAndUpdateResult = await sectionsCollection.findOneAndUpdate(
          { section: newUser.section },
          { $inc: { studentsNum: 1 } },
          { projection: { subjects: 1, _id: 0 } }
        );
        const sectionDoc = findAndUpdateResult.value;
        subjectsList = sectionDoc.subjects;
        const subjects = sectionDoc.subjects.map((subject) => subject.subject);
        let errorOccured = false;
        for (const subject of subjects) {
          const upsert2Result = await subjectsCollection.updateOne(
            { subject: subject },
            { $push: { involved: id }, $setOnInsert: { subject: subject } },
            { upsert: true }
          );
          if (!upsert2Result.modifiedCount && !upsert2Result.upsertedCount) {
            console.log("Failed to add student user to subjects collection");
            res.json({ success: false, msg: "An error occured" });
            errorOccured = true;
            break;
          }
        }
        if (errorOccured) {
          return;
        }
        for (const subject of subjects) {
          const requirementsCollection = db.collection(
            `${await getSchoolYear()}.${
              newUser.section
            }.${subject}.requirements`
          );
          const updateResult = await requirementsCollection.updateMany(
            {},
            {
              $push: {
                statusReport: {
                  _id: id,
                  firstName: newUser.firstName,
                  lastName: newUser.lastName,
                  passed: false,
                  confirmedPassed: false,
                },
              },
            }
          );
          if (!updateResult.modifiedCount) {
            console.log(`Student not added to requirements in ${subject}`);
          }

          const activitiesCollection = db.collection(
            `${await getSchoolYear()}.${newUser.section}.${subject}.activities`
          );
          const updateActivitiesResult = await activitiesCollection.updateMany(
            { trackScores: true },
            {
              $push: {
                scoresReport: {
                  _id: id,
                  firstName: newUser.firstName,
                  lastName: newUser.lastName,
                  score: 0,
                },
              },
            }
          );
          if (!updateActivitiesResult.modifiedCount) {
            console.log(`Student not added to activities in ${subject}`);
          }
        }
      }

      delete newUser.hash;
      delete newUser.logoutRequired;
      const jwt = utils.issueJWT({ ...newUser, _id: id });

      let response = { success: true, role, mode: "register" };
      if (role === "student") {
        response = {
          ...response,
          user: { ...newUser, _id: id },
          map: {
            sections: await getSections(),
            subjects: await getSubjects(),
            categories: await getCategories(),
            places: await getPlaces(),
          },
          token: jwt.token,
          expiresIn: jwt.expires,
          subjects: subjectsList,
        };
      }

      res.status(200).json(response);
    } else {
      res.json({ success: false, msg: "An error occured" });
    }
  } catch (err) {
    res.json({ success: false, msg: "An error occured" });
    next(err);
  }
});

router.get(
  "/lrn",
  passport.authenticate("admins", { session: false, failureRedirect: "/auth" }),
  syncHandler,
  async (req, res, next) => {
    try {
      const db = await connectToDB();
      const LRNsCollection = db.collection("LRNs");

      console.log("(LRNs) fetch");

      const cursor = LRNsCollection.find({});
      const LRNs = await cursor.toArray();

      if (!Array.isArray(LRNs)) {
        console.error(`Error ${LRNs?.code}: ${LRNs?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      if (LRNs.length !== 0) {
        res.json({ success: true, msg: "LRNs fetched", LRNs: LRNs });
      } else {
        res.json({ success: false, msg: "No LRNs found" });
      }
    } catch (err) {
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.post(
  "/lrn",
  passport.authenticate("admins", { session: false, failureRedirect: "/auth" }),
  syncHandler,
  async (req, res, next) => {
    console.log("post /lrn");
    const LRNs = JSON.parse(req.body.LRNs);

    try {
      const db = await connectToDB();
      const LRNsCollection = db.collection("LRNs");

      const insertResult = await LRNsCollection.insertMany(LRNs, {
        ordered: false,
      });
      const insertedCount = insertResult.insertedCount;

      if (insertedCount !== 0) {
        res.json({ success: true, msg: "LRNs added" });
      } else {
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      if (err.code === 11000) {
        res.json({
          success: true,
          msg: "Some of the LRNs inputted are already registered",
          LRNs: LRNs,
        });
      } else {
        console.error(err);
        res.json({ success: false, msg: "An error occured" });
      }
    }
  }
);

router.delete(
  "/lrn",
  passport.authenticate("admins", { session: false, failureRedirect: "/auth" }),
  syncHandler,
  async (req, res, next) => {
    console.log("delete /lrn");
    const LRNsDocs = JSON.parse(req.query.LRNs);
    const LRNs = LRNsDocs.map((LRNDoc) => LRNDoc._id);

    try {
      const db = await connectToDB();
      const LRNsCollection = db.collection("LRNs");

      const deleteResult = await LRNsCollection.deleteMany({
        _id: { $in: LRNs },
      });
      res.json({
        success: true,
        msg: `${deleteResult.deletedCount} LRNs were deleted.`,
      });
    } catch (err) {
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.get(
  "/requests",
  passport.authenticate("admins", { session: false, failureRedirect: "/auth" }),
  syncHandler,
  async (req, res, next) => {
    try {
      const db = await connectToDB();
      const usersCollection = db.collection("users");

      console.log("(requests) fetch");

      const cursor = usersCollection.find(
        { approved: false },
        { projection: { hash: 0, logoutRequired: 0 } }
      );
      const accounts = await cursor.toArray();

      if (!Array.isArray(accounts)) {
        console.error(`Error ${accounts?.code}: ${accounts?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      if (accounts.length !== 0) {
        res.json({
          success: true,
          msg: "Account requests fetched",
          accounts: accounts,
        });
      } else {
        res.json({
          success: false,
          msg: "No pending account requests",
          count: 0,
        });
      }
    } catch (err) {
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.patch(
  "/requests",
  passport.authenticate("admins", { session: false, failureRedirect: "/auth" }),
  syncHandler,
  async (req, res, next) => {
    console.log("patch /requests");
    try {
      const sections = await getSections();

      const db = await connectToDB();
      const usersCollection = db.collection("users");
      const sectionsCollection = db.collection(
        `${await getSchoolYear()}.sections`
      );
      const userID = new ObjectId(req.body._id);
      const role = req.body.role;
      const nonTeaching = req.body.nonTeaching;
      const subjects = req.body?.subjects;

      const userDoc = await usersCollection.findOne({ _id: userID });

      if (role === "admin" && !nonTeaching) {
        for (const section of Object.keys(userDoc.subjectClasses)) {
          const findSubjectClassResult = await sectionsCollection.findOne(
            {
              section: section,
              "subjects.subject": { $in: [...userDoc.subjectClasses[section]] },
            },
            { projection: { _id: 1 } }
          );
          if (findSubjectClassResult) {
            res.json({
              success: false,
              msg: `A teacher already teaches one of the specified subject at ${
                sections.find((doc) => doc.value === section).name
              }. This request cannot be approved.`,
            });
            return;
          }
        }

        if (userDoc.adviseeSection) {
          const adviseeSectionObject = await sectionsCollection.findOne(
            { section: userDoc.adviseeSection },
            { projection: { _id: 0, adviser: 1 } }
          );

          if (adviseeSectionObject?.adviser) {
            res.json({
              success: false,
              msg: `${adviseeSectionObject.adviser.firstName} ${
                adviseeSectionObject.adviser.lastName
              } is already the adviser of ${
                sections.find((doc) => doc.value === userDoc.adviseeSection)
                  .name
              }. This request cannot be approved.`,
            });
            return;
          }
        }

        let errorOccured = false;
        const subjectsCollection = db.collection(
          `${await getSchoolYear()}.subjects`
        );
        for (let subject of subjects) {
          const addToSubjectsResult = await subjectsCollection.updateOne(
            { subject: subject },
            { $push: { involved: userID }, $setOnInsert: { subject: subject } },
            { upsert: true }
          );
          if (
            !addToSubjectsResult.modifiedCount &&
            !addToSubjectsResult.upsertedCount
          ) {
            console.log("Failed to add admin user to subjects collection");
            res.json({ success: false, msg: "An error occured" });
            errorOccured = true;
            break;
          }
        }
        if (errorOccured) {
          return;
        }

        // Updates logoutRequired fields of involved users
        const logoutRequiredUserIds = new Set();
        const involvedUserIds = new Set();
        // const cursor = sectionsCollection.find(
        //   { section: { $in: Object.keys(userDoc.subjectClasses) } },
        //   { projection: { students: 1 } }
        // );
        // const sectionsDocs = await cursor.toArray();

        const sectionDocs = await sectionsCollection
          .aggregate([
            {
              $match: { section: { $in: Object.keys(userDoc.subjectClasses) } },
            },
            { $project: { students: { _id: 1 } } },
          ])
          .toArray();

        if (!Array.isArray(sectionDocs)) {
          console.error(`Error ${sectionDocs?.code}: ${sectionDocs?.errmsg}`);
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        for (let sectionDoc of sectionDocs) {
          if (sectionDoc.students) {
            for (let _id of sectionDoc.students.map(
              (studentObj) => studentObj._id
            )) {
              logoutRequiredUserIds.add(_id);
              involvedUserIds.add(_id);
            }
          }
        }

        const involvedUserIdsList = Array.from(involvedUserIds);

        if (involvedUserIdsList.length !== 0) {
          const addToSubjects2Result = await subjectsCollection.updateMany(
            { subject: { $in: subjects } },
            { $push: { involved: { $each: involvedUserIdsList } } }
          );

          if (!addToSubjects2Result.matchedCount) {
            console.log(
              "Failed to add involved users to subjects collection (subject docs not initialized)"
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }
        }

        if (userDoc.adviseeSection) {
          const findAndUpdateSectionResult =
            await sectionsCollection.findOneAndUpdate(
              { section: userDoc.adviseeSection },
              {
                $set: {
                  adviser: {
                    _id: userID,
                    firstName: userDoc.firstName,
                    lastName: userDoc.lastName,
                  },
                },
              },
              {
                upsert: true,
                returnNewDocument: true,
                projection: { _id: 0, students: 1 },
              }
            );
          let adviseeSectionObject = findAndUpdateSectionResult.value;
          if (
            findAndUpdateSectionResult.lastErrorObject.updatedExisting &&
            !adviseeSectionObject
          ) {
            console.error("Error updating sections collection (adviser)");
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          if (findAndUpdateSectionResult.lastErrorObject.upserted) {
            // adviseeSectionObject = await sectionsCollection.findOne(
            //   { section: userDoc.adviseeSection },
            //   { projection: { students: 1 } }
            // );

            const sectionDocs = await sectionsCollection
              .aggregate([
                { $match: { section: userDoc.adviseeSection } },
                { $limit: 1 },
                { $project: { students: { _id: 1 } } },
              ])
              .toArray();

            if (!Array.isArray(sectionDocs)) {
              console.error(`Error ${sectionDocs.code}: ${sectionDocs.errmsg}`);
              res.json({ success: false, msg: "An error occured" });
              return;
            }

            adviseeSectionObject = sectionDocs[0];
          }

          if (adviseeSectionObject?.students) {
            for (let id of adviseeSectionObject.students.map(
              (studentObj) => studentObj._id
            )) {
              logoutRequiredUserIds.add(id);
            }
          }
        }

        const updateResult = await usersCollection.updateMany(
          { _id: { $in: Array.from(logoutRequiredUserIds) } },
          { $set: { logoutRequired: true } }
        );

        if (!updateResult.matchedCount && !updateResult.modifiedCount) {
          console.log("No users involved in the subjects and in the section");
        }

        for (const section of Object.keys(userDoc.subjectClasses)) {
          let subjectClasses = [];

          // db.variables.updateMany(
          //   { field: "value" },
          //   { $set: { "docField.$[elem].subDocField": [1] } },
          //   { arrayFilters: [{ "elem.subDocField": { $in: ["item", "item"] } }] }
          // )

          const variablesCollection = db.collection("variables");
          const subjectDocs = await variablesCollection
            .aggregate([
              {
                $match: {
                  name: "subjects",
                },
              },
              {
                $project: {
                  _id: 0,
                  name: 1,
                  value: {
                    $filter: {
                      input: "$value",
                      as: "subject",
                      cond: {
                        $in: [
                          "$$subject.value",
                          userDoc.subjectClasses[section],
                        ],
                      },
                    },
                  },
                },
              },
            ])
            .toArray();

          if (!Array.isArray(subjectDocs)) {
            console.error(`Error ${subjectDocs.code}: ${subjectDocs.errmsg}`);
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          const subjectDoc = subjectDocs[0];

          console.log("subjectDoc", subjectDocs);
          for (const subject of userDoc.subjectClasses[section]) {
            subjectClasses.push({
              subject: subject,
              subjectTeacher: {
                _id: userID,
                firstName: userDoc.firstName,
                lastName: userDoc.lastName,
              },
              semesters: subjectDoc.value.find((doc) => doc.value === subject)
                .semesters,
            });
          }
          const upsertResult = await sectionsCollection.updateOne(
            { section: section },
            {
              $set: { gradeLevel: parseInt(section.match(/^\d+/)[0]) },
              $push: { subjects: { $each: subjectClasses } },
              $setOnInsert: { achievements: [] },
            },
            { upsert: true }
          );

          if (!upsertResult.upsertedCount && !upsertResult.modifiedCount) {
            console.error(
              "Error updating sections collection (subject classes)"
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }
        }
      }

      const updateAdminResult = await usersCollection.updateOne(
        { _id: userID },
        { $set: { approved: true } }
      );

      if (updateAdminResult.modifiedCount) {
        const qrSvg = qr.image(String(userID), { type: "svg" });
        qrSvg.pipe(
          fs.createWriteStream(
            path.resolve(`./client/public/user/qrcodes/${String(userID)}.svg`)
          )
        );

        if (userDoc.isCustodian && userDoc.isCustodian === true) {
          const inventoryCollection = db.collection("inventory");
          const updatePersonInChargeResult =
            await inventoryCollection.updateMany(
              {},
              {
                $push: {
                  personInCharge: {
                    _id: userDoc._id,
                    firstName: userDoc.firstName,
                    lastName: userDoc.lastName,
                  },
                },
              }
            );

          if (!updatePersonInChargeResult.modifiedCount) {
            console.log(
              "Failed to add custodian as person in charge of school equipment"
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }
        }

        const attendanceSettingsCollection = db.collection(
          `${userDoc.schoolYear}.attendance.settings`
        );

        const initializedDoc = await attendanceSettingsCollection.findOne(
          { name: "initialized" },
          { projection: { value: 1, _id: 0 } }
        );
        const isInitialized = initializedDoc.value;

        if (isInitialized) {
          const rangeDoc = await attendanceSettingsCollection.findOne(
            { name: "range" },
            { projection: { value: 1, _id: 0 } }
          );

          const range = rangeDoc.value;

          const schoolDays = await getSchoolDays(userDoc.schoolYear, {
            start: range.start,
            end: range.end,
          });

          const attendanceCollection = db.collection(
            `${userDoc.schoolYear}.attendance`
          );

          const insertResult = await attendanceCollection.insertOne({
            userId: userID,
            attendance: schoolDays.map((schoolDay) => {
              return { title: "absent", start: schoolDay };
            }),
          });

          if (!insertResult.insertedId) {
            res.json({ success: false, msg: "An error occured" });
            console.log("Failed to initialize attendance records");
            return;
          }
        }

        res.json({ success: true, msg: "Account successfully approved" });
      } else {
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.delete(
  "/requests/:_id",
  passport.authenticate("admins", { session: false, failureRedirect: "/auth" }),
  syncHandler,
  async (req, res, next) => {
    console.log("delete /requests/:_id");
    try {
      const db = await connectToDB();
      const usersCollection = db.collection("users");

      const deleteResult = await usersCollection.deleteOne({
        _id: new ObjectId(req.params._id),
      });

      if (deleteResult.deletedCount) {
        res.json({ success: true, msg: "Account successfully rejected" });
      } else {
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.get(
  "/users",
  passport.authenticate("admins", { session: false, failureRedirect: "/auth" }),
  syncHandler,
  async (req, res, next) => {
    const category = req.query.category;
    const mode = req.query.mode;

    console.log("(users) fetch");

    try {
      const db = await connectToDB();
      const usersCollection = db.collection("users");
      let query = { approved: true };

      if (category === "all") {
        console.log("all category");
      } else if (category === "admin") {
        query = { ...query, role: "admin" };
      } else if (category === "admins") {
        query = { ...query, role: { $in: ["admin", "superadmin"] } };
      } else if (category === "parent") {
        query = { ...query, role: "parent" };
      } else if (category === "student") {
        query = { role: "student" };
      }

      let projection;
      if (mode && mode === "inventory") {
        projection = {
          firstName: 1,
          lastName: 1,
          _id: 1,
          role: 1,
          isCustodian: 1,
        };
      } else {
        projection = { hash: 0, approved: 0, logoutRequired: 0 };
      }

      const cursor = usersCollection.find(query, { projection: projection });
      const usersList = await cursor.toArray();

      if (!Array.isArray(usersList)) {
        console.error(`Error ${usersList?.code}: ${usersList?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      if (usersList.length !== 0) {
        res.json({ success: true, users: usersList });
      } else {
        res.json({ success: false, msg: "No users found" });
      }
    } catch (err) {
      console.log("Error fetching users.");
      console.error(err);
      res.json({ success: false, msg: "Error fetching users" });
    }
  }
);

router.delete(
  "/users",
  passport.authenticate("superadmin", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    console.log("delete /users");
    const category = req.query.category;
    let targetObjectIdsList = [];

    try {
      const db = await connectToDB();
      const usersCollection = db.collection("users");
      const sectionsCollection = db.collection(
        `${await getSchoolYear()}.sections`
      );
      const subjectsCollection = db.collection(
        `${await getSchoolYear()}.subjects`
      );
      if (category === "student") {
        const idsList = JSON.parse(req.query.ids);
        targetObjectIdsList = idsList.map((id) => new ObjectId(id));
        const sectionsTabulationIds = JSON.parse(req.query.sectionsTabulation);
        const sections = Object.keys(sectionsTabulationIds);
        const sectionsTabulationObjectIds = {};
        for (const section of sections) {
          sectionsTabulationObjectIds[section] = sectionsTabulationIds[
            section
          ].map((idString) => new ObjectId(idString));
        }
        const updateResult = await sectionsCollection.updateMany(
          { section: { $in: sections } },
          {
            $pull: { students: { _id: { $in: targetObjectIdsList } } },
          }
        );

        if (!updateResult.modifiedCount) {
          console.log("Failed to remove user/s from sections collections");
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        const updateStudentsNumResult = await sectionsCollection
          .aggregate([
            { $match: { students: { $exists: true } } },
            { $addFields: { studentsNum: { $size: "$students" } } },
            { $merge: { into: `${await getSchoolYear()}.sections` } },
          ])
          .toArray();

        if (!Array.isArray(updateStudentsNumResult)) {
          console.error(
            `Error ${updateStudentsNumResult.code}: ${updateStudentsNumResult.errmsg}`
          );
          console.log("Failed to update studentsNum");
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        const subjects = [];
        const cursor = sectionsCollection.find(
          { section: { $in: sections } },
          { projection: { subjects: 1, section: 1, _id: 0 } }
        );
        const sectionsTabulationSubjects = {};
        const sectionObjectsList = await cursor.toArray();
        if (!Array.isArray(sectionObjectsList)) {
          console.error(
            `Error ${sectionObjectsList?.code}: ${sectionObjectsList?.errmsg}`
          );
          res.json({ success: false, msg: "An error occured" });
          return;
        }
        for (const sectionObject of sectionObjectsList) {
          sectionObject.subjects.forEach((subject) => {
            if (!subjects.includes(subject.subject)) {
              subjects.push(subject.subject);
            }
          });

          sectionsTabulationSubjects[sectionObject.section] =
            sectionObject.subjects.map((subjectObj) => subjectObj.subject);
        }

        const update2Result = await subjectsCollection.updateMany(
          { subject: { $in: subjects } },
          { $pull: { involved: { $in: targetObjectIdsList } } }
        );
        // if (sectionObjectsList.length === 0) {
        //     res.json({success: false, msg: "Failed to removed student users from the subjects collection"})
        //     return
        // }

        let noStudentsRemovedFromRequirements = true;
        let noStudentsRemovedFromActivities = true;
        for (const section of sections) {
          for (const subject of sectionsTabulationSubjects[section]) {
            const requirementsCollection = db.collection(
              `${await getSchoolYear()}.${section}.${subject}.requirements`
            );
            const objectIds = sectionsTabulationObjectIds[section];
            const updateResult = await requirementsCollection.updateMany(
              { statusReport: { $elemMatch: { _id: { $in: objectIds } } } },
              { $pull: { statusReport: { _id: { $in: objectIds } } } }
            );
            if (updateResult.modifiedCount) {
              noStudentsRemovedFromRequirements = false;
            }

            const activitiesCollection = db.collection(
              `${await getSchoolYear()}.${section}.${subject}.activities`
            );
            const updateActivitiesResult =
              await activitiesCollection.updateMany(
                { scoresReport: { $elemMatch: { _id: { $in: objectIds } } } },
                { $pull: { scoresReport: { _id: { $in: objectIds } } } }
              );
            if (updateActivitiesResult.modifiedCount) {
              noStudentsRemovedFromActivities = false;
            }
          }
        }

        if (noStudentsRemovedFromRequirements) {
          console.log("No students removed from the requirements");
        }

        if (noStudentsRemovedFromActivities) {
          console.log("No students removed from the activities");
        }

        for (const section of sections) {
          const reportCardsCollection = db.collection(
            `${await getSchoolYear()}.${section}.reportCards`
          );
          const deleteReportCardResult = await reportCardsCollection.deleteMany(
            { studentId: { $in: targetObjectIdsList } }
          );
        }
      } else if (category === "admin") {
        const involvedObjectIdsList = [];
        const sectionsTabulationSubjects = JSON.parse(
          req.query.sectionsTabulation
        );
        const sections = Object.keys(sectionsTabulationSubjects);
        const subjects = JSON.parse(req.query.subjects);
        const usersDocs = JSON.parse(req.query.usersDocs);
        const someAreAdvisers = JSON.parse(req.query.someAreAdvisers);

        for (let userDoc of usersDocs) {
          const objectId = new ObjectId(userDoc._id);

          targetObjectIdsList.push(objectId);
        }

        if (someAreAdvisers) {
          const update2Result = await sectionsCollection.updateMany(
            { "adviser._id": { $in: targetObjectIdsList } },
            { $unset: { adviser: 1 } }
          );
          if (!update2Result.matchedCount && !update2Result.modifiedCount) {
            console.log("Failed to remove admins as advisers");
            res.json({ success: false, msg: "An error occured" });
            return;
          }
        }

        if (subjects.length !== 0) {
          const updateResult = await sectionsCollection.updateMany(
            {
              subjects: {
                $elemMatch: {
                  "subjectTeacher._id": { $in: targetObjectIdsList },
                },
              },
            },
            {
              $pull: {
                subjects: {
                  "subjectTeacher._id": { $in: targetObjectIdsList },
                },
              },
            }
          );
          if (!updateResult.matchedCount && !updateResult.modifiedCount) {
            console.log("Failed to remove admins as subject teachers");
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          const cursor = sectionsCollection.find(
            {
              section: { $in: sections },
            },
            { projection: { students: 1 } }
          );
          const sectionsObjects = await cursor.toArray();

          if (!Array.isArray(sectionsObjects)) {
            console.error(
              `Error ${sectionsObjects?.code}: ${sectionsObjects?.errmsg}`
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          for (let sectionObject of sectionsObjects) {
            if (sectionObject.students) {
              for (const studentDoc of sectionObject.students) {
                if (!involvedObjectIdsList.includes(studentDoc._id)) {
                  involvedObjectIdsList.push(studentDoc._id);
                }
              }
            }
          }

          const update3Result = await subjectsCollection.updateMany(
            { subject: { $in: subjects } },
            { $pull: { involved: { $in: targetObjectIdsList } } }
          );
          if (!update3Result.matchedCount && !update3Result.modifiedCount) {
            console.log(
              "Failed to remove target users from subjects collection"
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          console.log("involvedObjectIdsList", involvedObjectIdsList);

          const update4Result = await usersCollection.updateMany(
            { _id: { $in: involvedObjectIdsList } },
            { $set: { logoutRequired: true } }
          );

          if (!update4Result.modifiedCount) {
            console.log("Failed to require logout from involved users");
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          for (const section of Object.keys(sectionsTabulationSubjects)) {
            for (const subject of sectionsTabulationSubjects[section]) {
              const requirementsCollectionExists = await db
                .listCollections({
                  name: `${await getSchoolYear()}.${section}.${subject}.requirements`,
                })
                .hasNext();

              if (requirementsCollectionExists) {
                const requirementsCollection = db.collection(
                  `${await getSchoolYear()}.${section}.${subject}.requirements`
                );
                const dropResult = await requirementsCollection.drop();
                if (!dropResult) {
                  console.log("Failed to remove requirements");
                  res.json({ success: false, msg: "An error occured" });
                  return;
                }
              }

              const activitiesCollectionExists = await db
                .listCollections({
                  name: `${await getSchoolYear()}.${section}.${subject}.activities`,
                })
                .hasNext();

              if (activitiesCollectionExists) {
                const activitiesCollection = db.collection(
                  `${await getSchoolYear()}.${section}.${subject}.activities`
                );
                const dropActivitiesCollectionResult =
                  await activitiesCollection.drop();
                if (!dropActivitiesCollectionResult) {
                  console.log("Failed to remove activities");
                  res.json({ success: false, msg: "An error occured" });
                  return;
                }
              }
            }
          }
        }

        const postsCollection = db.collection(`posts`);
        const deletePostsResult = await postsCollection.deleteMany({
          "author._id": { $in: targetObjectIdsList },
        });
      }

      const userProfilesCollection = db.collection(`users.profile`);
      const deleteProfilesResult = await userProfilesCollection.deleteMany({
        userId: { $in: targetObjectIdsList },
      });

      const attendanceCollection = db.collection(
        `${req.user.schoolYear}.attendance`
      );
      const deleteAttendanceRecordsResult =
        await attendanceCollection.deleteMany({
          userId: { $in: targetObjectIdsList },
        });

      const deleteResult = await usersCollection.deleteMany({
        _id: { $in: targetObjectIdsList },
      });

      if (deleteResult.deletedCount) {
        res.json({ success: true, msg: "Account/s deleted successfully" });
      } else {
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.post(
  "/profile",
  passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
  syncHandler,
  async (req, res, next) => {
    console.log("post /profile");
    let { formState } = req.body;
    const { type } = req.body;
    const user = req.user;

    console.log("(profile) post", type);
    console.log(req.body);

    try {
      const db = await connectToDB();
      const profileCollection = db.collection("users.profile");

      console.log(
        { userId: user._id },
        { $set: { ...formState, type } },
        { upsert: 1 }
      );

      const upsertResult = await profileCollection.updateOne(
        { userId: user._id, type },
        { $set: { ...formState, type } },
        { upsert: true }
      );

      console.log("upsertResult", upsertResult);

      res.json({ success: true, msg: "Profile updated" });
    } catch (err) {
      console.error(err);
      res.json({
        success: false,
        msg: "An error occured",
      });
    }
  }
);

router.get(
  "/profile",
  passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
  syncHandler,
  async (req, res, next) => {
    const mode = req.query?.mode;
    const userId = req.query?._id;

    console.log("(profile) fetch", userId);

    try {
      const db = await connectToDB();
      const profileCollection = db.collection("users.profile");
      let query = {};
      let projection = { _id: 0, userId: 0 };
      let userDoc;
      if (userId) {
        let role = req.user.role;
        if (req.user.role === "admin") {
          if (req.user.nonTeaching) {
            role = "adminNonTeaching";
          } else {
            role = "adminTeaching";
          }
        }
        query = { userId: new ObjectId(userId), [role]: true };

        const usersCollection = db.collection("users");
        userDoc = await usersCollection.findOne(
          { _id: new ObjectId(userId) },
          {
            projection: {
              firstName: 1,
              lastName: 1,
              section: 1,
              adviseeSection: 1,
              hasProfilePic: 1,
              ext: 1,
              _id: 0,
            },
          }
        );
      } else {
        query = { userId: req.user._id };
      }

      let userData = await profileCollection
        .find(query, { projection })
        .toArray();

      if (!Array.isArray(userData)) {
        console.error(`Error ${userData?.code}: ${userData?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      if (userData) {
        if (userId) {
          console.log("userDoc", userDoc);
          userData = [...userData, { type: "basic", ...userDoc }];
        }
        res.json({ success: true, userData, msg: "User data fetched" });
      }
    } catch (err) {
      console.log("Error fetching user data");
      console.error(err);
      res.json({ success: false, msg: "Error fetching user data" });
    }
  }
);

router.post("/reset-password", async (req, res, next) => {
  console.log("post /reset-password");
  const { token, id, newPassword } = req.body;
  const newHashedPassword = await utils.genPassword(newPassword);

  if (isTokenExpired(token)) {
    res.json({
      success: false,
      msg: "Reset password link has expired. Please issue another password reset request.",
    });
    return;
  }

  try {
    const db = await connectToDB();
    const usersCollection = db.collection("users");

    const updateResult = await usersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { hash: newHashedPassword } }
    );
    if (updateResult.modifiedCount) {
      res.json({ success: true, msg: "Password has been reset" });
    } else {
      res.json({ success: false, msg: "An error occured" });
    }
  } catch (err) {
    res.json({ success: false, msg: "An error occured" });
    console.error(err);
  }
});

router.post("/request-reset-password", async (req, res, next) => {
  console.log("post /request-reset-password");
  try {
    const db = await connectToDB();
    const usersCollection = db.collection("users");
    const email = req.body.email;

    const findOneResult = await usersCollection.findOne(
      { email: email },
      { projection: { _id: 1, role: 1, approved: 1 }, returnNewDocument: true }
    );

    let user = findOneResult;

    if (!user) {
      res.json({ success: false, msg: "Could not find user" });
      return;
    } else if (user.role !== "student" && user.approved === false) {
      res.json({ success: false, msg: "Account is not yet approved" });
      return;
    } else {
      const jwt = utils.issueJWT(user, 60 * 60 * 24);
      // token: jwt.token,
      // expiresIn: jwt.expires,

      const options = {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
      };

      const currentDate = new Date();

      let mailData = {
        from: "garshs.portal@gmail.com",
        to: email,
        subject: "GARSHS Portal | Account Password Reset",
        text: `You have requested to reset your password on ${currentDate.toLocaleString(
          "en-US",
          options
        )}.

To reset your password please use the link below:
${process.env.CLIENT_URL}/user/reset-password?token=${jwt.token.substring(
          7
        )}&id=${String(user._id)}
        
This link will expire after 24 hours.
        
Please do not share this link with other people to protect your account.`,
      };

      mailTransporter.sendMail(mailData, (err) => {
        if (err) {
          console.log("Failed to send email");
          console.error(err);
        } else {
          console.log("Email has been sent");
        }
      });

      res.status(200).json({
        success: true,
        msg: "Reset password instruction has been sent to your email.",
      });
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false, msg: "An error occured" });
    next(err);
  }
});

router.get(
  "/user",
  passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
  syncHandler,
  async (req, res, next) => {
    const { fields, _id } = req.query;

    console.log("(user) fetch");

    try {
      const db = await connectToDB();
      const usersCollection = db.collection("users");

      let projection = {};
      if (fields) {
        for (const field of fields) {
          projection[field] = 1;
        }
      } else {
        projection = { email: 0, hash: 0 };
      }

      const user = await usersCollection.findOne(
        { _id: new ObjectId(_id) },
        { projection: projection }
      );

      if (user) {
        res.json({ success: true, user });
      } else {
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.log("Error fetching user data");
      console.error(err);
      res.json({ success: false, msg: "Error fetching user data" });
    }
  }
);

router.delete(
  "/user",
  passport.authenticate("user", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    console.log("delete /user");
    let targetObjectIdsList = [];
    const userId = new ObjectId(req.user._id);
    targetObjectIdsList.push(userId);

    try {
      const db = await connectToDB();
      const usersCollection = db.collection("users");

      const sectionsCollection = db.collection(
        `${await getSchoolYear()}.sections`
      );
      const subjectsCollection = db.collection(
        `${await getSchoolYear()}.subjects`
      );

      if (req.user.role === "student") {
        const updateResult = await sectionsCollection.updateOne(
          { section: req.user.section },
          {
            $pull: { students: { _id: userId } },
          }
        );

        if (!updateResult.modifiedCount) {
          console.log("Failed to remove user from sections collection");
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        const updateStudentsNumResult = await sectionsCollection
          .aggregate([
            { $match: { students: req.user.section } },
            { $addFields: { studentsNum: { $size: "$students" } } },
            { $merge: { into: `${await getSchoolYear()}.sections` } },
          ])
          .toArray();

        if (!Array.isArray(updateStudentsNumResult)) {
          console.error(
            `Error ${updateStudentsNumResult.code}: ${updateStudentsNumResult.errmsg}`
          );
          console.log("Failed to update studentsNum");
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        const subjects = [];
        const cursor = sectionsCollection.find(
          { section: req.user.section },
          { projection: { subjects: 1, section: 1, _id: 0 } }
        );
        const sectionsTabulationSubjects = {};
        const sectionObjectsList = await cursor.toArray();
        if (!Array.isArray(sectionObjectsList)) {
          console.error(
            `Error ${sectionObjectsList?.code}: ${sectionObjectsList?.errmsg}`
          );
          res.json({ success: false, msg: "An error occured" });
          return;
        }
        for (const sectionObject of sectionObjectsList) {
          sectionObject.subjects.forEach((subject) => {
            if (!subjects.includes(subject.subject)) {
              subjects.push(subject.subject);
            }
          });

          sectionsTabulationSubjects[sectionObject.section] =
            sectionObject.subjects.map((subjectObj) => subjectObj.subject);
        }

        const update2Result = await subjectsCollection.updateMany(
          { subject: { $in: subjects } },
          { $pull: { involved: { $in: targetObjectIdsList } } }
        );

        let noStudentsRemovedFromRequirements = true;
        let noStudentsRemovedFromActivities = true;

        for (const subject of sectionsTabulationSubjects[req.user.section]) {
          const requirementsCollection = db.collection(
            `${await getSchoolYear()}.${
              req.user.section
            }.${subject}.requirements`
          );
          const updateResult = await requirementsCollection.updateMany(
            {
              statusReport: { $elemMatch: { _id: userId } },
            },
            { $pull: { statusReport: { _id: userId } } }
          );
          if (updateResult.modifiedCount) {
            noStudentsRemovedFromRequirements = false;
          }

          const activitiesCollection = db.collection(
            `${await getSchoolYear()}.${req.user.section}.${subject}.activities`
          );
          const updateActivitiesResult = await activitiesCollection.updateMany(
            {
              scoresReport: { $elemMatch: { _id: userId } },
            },
            { $pull: { scoresReport: { _id: userId } } }
          );
          if (updateActivitiesResult.modifiedCount) {
            noStudentsRemovedFromActivities = false;
          }
        }

        if (noStudentsRemovedFromRequirements) {
          console.log("No students removed from the requirements");
        }

        if (noStudentsRemovedFromActivities) {
          console.log("No students removed from the activities");
        }

        const reportCardsCollection = db.collection(
          `${await getSchoolYear()}.${req.user.section}.reportCards`
        );
        const deleteReportCardResult = await reportCardsCollection.deleteOne({
          studentId: userId,
        });
      } else if (req.user.role === "admin") {
        const involvedObjectIdsList = [];
        involvedObjectIdsList.push(userId);

        if (req.user.adviseeSection) {
          const update2Result = await sectionsCollection.updateOne(
            { "adviser._id": userId },
            { $unset: { adviser: 1 } }
          );
          if (!update2Result.matchedCount && !update2Result.modifiedCount) {
            console.log("Failed to remove admin as adviser");
            res.json({ success: false, msg: "An error occured" });
            return;
          }
        }

        const subjects = [];
        let sections;

        if (!req.user.nonTeaching) {
          sections = Object.keys(req.user.subjectClasses);
          for (const section of sections) {
            for (const subject of req.user.subjectClasses[section]) {
              if (!subjects.includes(subject)) {
                subjects.push(subject);
              }
            }
          }
        }

        if (subjects.length !== 0) {
          const updateResult = await sectionsCollection.updateMany(
            {
              subjects: {
                $elemMatch: {
                  "subjectTeacher._id": userId,
                },
              },
            },
            {
              $pull: {
                subjects: {
                  "subjectTeacher._id": userId,
                },
              },
            }
          );
          if (!updateResult.matchedCount && !updateResult.modifiedCount) {
            console.log("Failed to remove admin as subject teacher");
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          const cursor = sectionsCollection.find(
            {
              section: { $in: sections },
            },
            { projection: { students: 1 } }
          );
          const sectionsObjects = await cursor.toArray();
          if (!Array.isArray(sectionsObjects)) {
            console.error(
              `Error ${sectionsObjects?.code}: ${sectionsObjects?.errmsg}`
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }
          for (let sectionObject of sectionsObjects) {
            if (sectionObject.students) {
              for (const studentDoc of sectionObject.students) {
                if (!involvedObjectIdsList.includes(studentDoc._id)) {
                  involvedObjectIdsList.push(studentDoc._id);
                }
              }
            }
          }

          const update3Result = await subjectsCollection.updateMany(
            { subject: { $in: subjects } },
            { $pull: { involved: { $in: targetObjectIdsList } } }
          );
          if (!update3Result.matchedCount && !update3Result.modifiedCount) {
            console.log(
              "Failed to remove target users from subjects collection"
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          console.log("involvedObjectIdsList", involvedObjectIdsList);

          const update4Result = await usersCollection.updateMany(
            { _id: { $in: involvedObjectIdsList } },
            { $set: { logoutRequired: true } }
          );
          if (!update4Result.modifiedCount) {
            console.log("Failed to require logout from involved users");
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          for (const section of Object.keys(req.user.subjectClasses)) {
            for (const subject of req.user.subjectClasses[section]) {
              const requirementsCollectionExists = await db
                .listCollections({
                  name: `${await getSchoolYear()}.${section}.${subject}.requirements`,
                })
                .hasNext();

              if (requirementsCollectionExists) {
                const requirementsCollection = db.collection(
                  `${await getSchoolYear()}.${section}.${subject}.requirements`
                );
                const dropResult = await requirementsCollection.drop();
                if (!dropResult) {
                  console.log("Failed to remove requirements");
                  res.json({ success: false, msg: "An error occured" });
                  return;
                }
              }

              const activitiesCollectionExists = await db
                .listCollections({
                  name: `${await getSchoolYear()}.${section}.${subject}.activities`,
                })
                .hasNext();

              if (activitiesCollectionExists) {
                const activitiesCollection = db.collection(
                  `${await getSchoolYear()}.${section}.${subject}.activities`
                );
                const dropActivitiesCollectionResult =
                  await activitiesCollection.drop();
                if (!dropActivitiesCollectionResult) {
                  console.log("Failed to remove activities");
                  res.json({ success: false, msg: "An error occured" });
                  return;
                }
              }
            }
          }
        }
      } else if (req.user.role === "superadmin") {
      }

      const attendanceCollection = db.collection(
        `${req.user.schoolYear}.attendance`
      );
      const deleteAttendanceRecordsResult =
        await attendanceCollection.deleteOne({
          userId: userId,
        });

      if (req.user.hasProfilePic) {
        fs.unlink(
          path.resolve(`./client/public/user/${req.user._id}.${req.user.ext}`),
          (err) => {
            if (err) {
              console.error(err);
              return;
            }
          }
        );
      }

      const postsCollection = db.collection(`posts`);
      const deletePostsResult = await postsCollection.deleteMany({
        "author._id": userId,
      });

      const userProfilesCollection = db.collection(`users.profile`);
      const deleteProfilesResult = await userProfilesCollection.deleteMany({
        userId: userId,
      });

      if (
        (req.user.isCustodian && req.user.isCustodian === true) ||
        req.user.role === "superadmin"
      ) {
        const inventoryCollection = db.collection("inventory");
        const removePersonInChargeResult = await inventoryCollection.updateMany(
          { "personInCharge._id": userId },
          { $pull: { personInCharge: { _id: userId } } }
        );
        if (!removePersonInChargeResult.modifiedCount) {
          console.error("Cannot remove user from personInCharge of items");
        }
      }

      const deleteResult = await usersCollection.deleteOne({
        _id: userId,
      });

      if (deleteResult.deletedCount) {
        res.json({ success: true, msg: "Account deleted successfully" });
      } else {
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

module.exports = router;
