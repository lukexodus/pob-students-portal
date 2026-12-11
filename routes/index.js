const router = require("express").Router();
const passport = require("passport");
const { connectToDB } = require("../config/database");
const {
  getSections,
  getSubjects,
  getCategories,
  getPlaces,
  getStudentsNum,
  getPostsImagesFilenames,
  getSchoolYear,
} = require("../lib/services");
require("dotenv").config();
const { syncHandler } = require("../lib/middlewares");
const { optionalUser } = require("../lib/optionalAuth");
const { selectDataFields } = require("../lib/dataRequest");
const { mayMode, mayActFor } = require("../lib/inventoryPolicy");
const { mayReadSection } = require("../lib/readScope");
const { ObjectId } = require("mongodb");
const qr = require("qr-image");
const fs = require("fs");
const path = require("path");
const {
  getFileExtension,
  extractFileName,
  getCurrentDateTimeString,
  createDirectoryIfNotExist,
  appendUserDemographics,
  getCountOfDatesInRange,
} = require("../lib/utils");
const axios = require("axios");
const nodemailer = require("nodemailer");
let mailTransporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "garshs.portal@gmail.com",
    pass: process.env.EMAIL_PASSWORD,
  },
});

const multer = require("multer");

try {
  router.use("/users", require("./users"));
  router.use("/attendance", require("./attendance"));

  router.get("/data", optionalUser, async (req, res, next) => {
    const dataToFetch = JSON.parse(req.query.dataToFetch);
    const { fields, denied } = selectDataFields(dataToFetch, Boolean(req.user));

    if (denied.length) {
      return res.status(403).json({
        success: false,
        msg: `Authentication required for: ${denied.join(", ")}`,
      });
    }

    const response = { success: true };
    console.log("(data) fetch", req.query);

    try {
      for (const item of fields) {
        if (item === "sections") {
          response.sections = await getSections();
        } else if (item === "subjects") {
          response.subjects = await getSubjects();
        } else if (item === "places") {
          response.places = await getPlaces();
        } else if (item === "categories") {
          response.categories = await getCategories();
        } else if (item === "uploadsFilenames") {
          response.uploadsFilenames = await getUploadsFilenames();
        } else if (item === "postsImagesFilenames") {
          response.postsImagesFilenames = await getPostsImagesFilenames();
        }
      }

      console.log("response", response);

      res.json(response);
    } catch (err) {
      console.error(err);
      console.log("Error getting data (/data)");
      res.json({ success: false, msg: "An error occured" });
    }
  });

  router.get(
    "/user",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      try {
        const user = req.user;
        delete user.hash;
        delete user.logoutRequired;
        res.json({ success: true, user: user });
      } catch (err) {
        console.log("Error getting user");
        res.json({ success: false, msg: "Error getting user" });
      }
    }
  );

  router.post(
    "/announcements",
    passport.authenticate("admins", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("post /announcements");
      const {
        title,
        details,
        scope,
        pin,
        indefinite,
        startDateTime,
        endDateTime,
        section,
        subject,
      } = req.body;
      let author = req.body.author;
      author = { ...author, _id: new ObjectId(author._id) };

      const currentDate = new Date();

      let doc = {
        title,
        scope,
        pin,
        indefinite,
        author,
        createdDateTime: currentDate,
      };
      if (details) {
        doc.details = details;
      }
      if (!indefinite) {
        const startDate = new Date(startDateTime);
        const endDate = new Date(endDateTime);

        doc.startDateTime = startDate;
        doc.endDateTime = endDate;
      }
      if (scope === "subjectClass") {
        doc.section = section;
        doc.subject = subject;
      }

      if (scope === "adviseeSection") {
        doc.section = req.user.adviseeSection;
      }

      try {
        const db = await connectToDB();
        const announcementCollection = db.collection(`announcements`);
        const insertResult = await announcementCollection.insertOne(doc);

        if (insertResult.insertedId) {
          res.json({ success: true, msg: "Announcement added" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.error(err);
        console.log("Error adding announcement");
        res.json({ success: false, msg: "Error adding announcement" });
      }
    }
  );

  router.get(
    "/announcements",
    passport.authenticate("user", { session: false }),
    async (req, res, next) => {
    try {
      const mode = req.query.mode;

      console.log("(announcements) fetch");

      const db = await connectToDB();
      let user;
      if (mode !== "global") {
        user = req.user;
      }

      let role;
      let studentSection;
      let adviseeSection;

      if (user) {
        role = user.role;
        studentSection = user.section;
        adviseeSection = user.adviseeSection;
      }
      const section = req.query?.section;
      const subject = req.query?.subject;
      let nonTeaching;
      let userSection;
      if (role === "admin") {
        nonTeaching = user.nonTeaching;
        userSection = adviseeSection;
      } else if (role === "student") {
        userSection = studentSection;
      }

      const currentDate = new Date();

      let effectivityOrQuery = [
        { indefinite: true },
        {
          $and: [
            { startDateTime: { $lte: currentDate } },
            { endDateTime: { $gte: currentDate } },
          ],
        },
      ];
      let scopeInQuery = [];
      let query = { $or: effectivityOrQuery, scope: { $in: scopeInQuery } };
      if (mode === "main") {
        scopeInQuery.push("school");
        if (role === "student" || (role === "admin" && !nonTeaching)) {
          scopeInQuery.push("adviseeSection");
          query = {
            $or: [
              { $or: effectivityOrQuery, scope: "school" },
              {
                $or: effectivityOrQuery,
                scope: "adviseeSection",
                section: userSection,
              },
            ],
          };
        }
      } else if (mode === "subjectClass") {
        scopeInQuery.push("subjectClass");
        query = { ...query, section: section, subject: subject };
      } else if (mode === "global") {
        scopeInQuery.push("school");
      }

      const announcementsCollection = db.collection(`announcements`);
      const cursor = announcementsCollection.find(query);
      const announcements = await cursor.toArray();

      if (Array.isArray(announcements)) {
        res.json({
          success: true,
          msg: "Announcements fetched",
          announcements,
        });
      } else {
        console.error(`Error ${announcements?.code}: ${announcements?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.log("Error fetching announcement");
      console.error(err);
      res.json({ success: false, msg: "Error fetching announcement" });
    }
  });

  router.delete(
    "/announcements",
    passport.authenticate("admins", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("delete /announcements");
      const _id = req.query._id;
      const userId = req.user._id;

      try {
        const db = await connectToDB();
        const announcementsCollection = db.collection(`announcements`);
        const deleteResult = await announcementsCollection.deleteOne({
          _id: new ObjectId(_id),
          "author._id": new ObjectId(userId),
        });

        if (deleteResult.deletedCount) {
          res.json({ success: true, msg: "Announcement deleted" });
        } else {
          res.json({ success: false, msg: "Announcement already deleted" });
        }
      } catch (err) {
        console.log("Error deleting announcement");
        console.error(err);
        res.json({ success: false, msg: "Error deleting announcement" });
      }
    }
  );

  router.post(
    "/requirements",
    passport.authenticate("teaching", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("post /requirements");
      const {
        requirement,
        details,
        deadlineDateTime,
        announceDateTime,
        section,
        subject,
      } = req.body;

      const doc = {
        requirement,
        deadlineDateTime: new Date(deadlineDateTime),
        announceDateTime: new Date(announceDateTime),
        passedNum: 0,
      };
      if (details) {
        doc.details = details;
      }

      createDirectoryIfNotExist(
        `./client/public/requirements/${req.user.schoolYear}/${section}/${subject}`
      );

      try {
        const db = await connectToDB();
        const sectionsCollection = db.collection(
          `${req.user.schoolYear}.sections`
        );
        // const sectionDoc = await sectionsCollection.findOne(
        //   { section: section },
        //   { projection: { students: 1, _id: 0 } }
        // );

        const sectionDocs = await sectionsCollection
          .aggregate([
            { $match: { section: section } },
            { $limit: 1 },
            { $project: { students: { _id: 1 } } },
          ])
          .toArray();

        if (!Array.isArray(sectionDocs)) {
          console.error(`Error ${sectionDocs?.code}: ${sectionDocs?.errmsg}`);
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        const sectionDoc = sectionDocs[0];
        let studentIds = [];
        if (sectionDoc.students) {
          studentIds = sectionDoc.students.map((studentObj) => studentObj._id);
        }

        const usersCollection = db.collection("users");
        const cursor = usersCollection.find(
          { _id: { $in: studentIds } },
          { projection: { firstName: 1, lastName: 1, _id: 1 } }
        );
        const students = await cursor.toArray();
        if (!Array.isArray(students)) {
          console.error(`Error ${students?.code}: ${students?.errmsg}`);
          res.json({ success: false, msg: "An error occured" });
          return;
        }
        const studentsWithInitialScores = students.map((student) => {
          return {
            ...student,
            passed: false,
            confirmedPassed: false,
            links: [],
            files: [],
          };
        });

        doc.statusReport = studentsWithInitialScores;

        const requirementsCollection = db.collection(
          `${req.user.schoolYear}.${section}.${subject}.requirements`
        );
        const insertResult = await requirementsCollection.insertOne(doc);

        if (insertResult.insertedId) {
          res.json({ success: true, msg: "Requirement added" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.error(err);
        console.log("Error adding requirement");
        res.json({ success: false, msg: "Error adding requirement" });
      }
    }
  );

  router.get(
    "/requirements",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      const user = req.user;
      const { mode, subject, section, requirementId, requirementIds, status } =
        req.query;

      console.log("(requirements) status", mode, status);

      // The section comes from the query string, so it is checked against the caller before
      // the collection name is built from it. See lib/readScope.js.
      if (!mayReadSection(req.user, section)) {
        return res.status(403).json({
          success: false,
          msg: "You can only read your own section's requirements.",
        });
      }

      // The branches below serve teaching staff and students only. Any other caller — a
      // superadmin, a non-teaching admin — matched nothing and the request was left open,
      // which the client sees as a hang. Answer instead.
      if (!(user.role === "admin" && !user.nonTeaching) && user.role !== "student") {
        return res.status(403).json({
          success: false,
          msg: "This endpoint serves teaching staff and students.",
        });
      }

      try {
        const db = await connectToDB();
        const requirementsCollection = db.collection(
          `${req.user.schoolYear}.${section}.${subject}.requirements`
        );

        const studentsNum = await getStudentsNum(req.user.schoolYear, section);

        let projection = {};
        let query = {};
        if (user.role === "admin" && !user.nonTeaching) {
          if (mode === "previewAll") {
            projection.statusReport = 0;
            if (status === "incomplete") {
              query = { passedNum: { $ne: studentsNum } };
            } else if (status === "completed") {
              query = { passedNum: studentsNum };
            }
          } else if (mode === "statusReport") {
            const requirementDoc = await requirementsCollection.findOne(
              { _id: new ObjectId(requirementId) },
              { projection: { statusReport: 1, _id: 0 } }
            );

            if (requirementDoc) {
              res.json({
                success: true,
                msg: "Requirement fetched",
                requirementDoc,
              });
              return;
            } else {
              console.log("Failed to fetch requirementDoc");
              res.json({ success: false, msg: "An error occured" });
            }
          } else if (mode === "statusReports") {
            console.log("requirementIds", requirementIds);
            const requirementObjectIds = requirementIds.map(
              (id) => new ObjectId(id)
            );

            const requirementDocs = await requirementsCollection
              .find(
                { _id: { $in: requirementObjectIds } },
                {
                  projection: {
                    requirement: 1,
                    statusReport: 1,
                    deadlineDateTime: 1,
                  },
                }
              )
              .toArray();

            if (Array.isArray(requirementDocs)) {
              res.json({
                success: true,
                msg: "Requirements data fetched",
                requirementDocs,
              });
            } else {
              console.log("Failed to fetch requirementDocs");
              console.error(
                `Error ${requirementDocs?.code}: ${requirementDocs?.errmsg}`
              );
              res.json({ success: false, msg: "An error occured" });
            }
          } else if (mode === "list") {
            const requirementDocs = await requirementsCollection
              .find({}, { projection: { requirement: 1 } })
              .toArray();

            if (Array.isArray(requirementDocs)) {
              res.json({
                success: true,
                msg: "Requirements list fetched",
                requirementDocs,
              });
            } else {
              console.log("Failed to fetch requirements list");
              console.error(
                `Error ${requirementDocs?.code}: ${requirementDocs?.errmsg}`
              );
              res.json({ success: false, msg: "An error occured" });
              return;
            }
          }
        } else if (user.role === "student") {
          if (status === "unfinished") {
            query.statusReport = {
              $elemMatch: { _id: req.user._id, confirmedPassed: false },
            };
          } else if (status === "finished") {
            query.statusReport = {
              $elemMatch: { _id: req.user._id, confirmedPassed: true },
            };
          } else if (mode === "attachments") {
            const requirementDoc = await requirementsCollection.findOne(
              {
                _id: new ObjectId(requirementId),
                statusReport: { $elemMatch: { _id: req.user._id } },
              },
              { projection: { "statusReport.$": 1, _id: 0 } }
            );

            if (!requirementDoc) {
              console.log("requirementDoc not found");
              res.json({ success: false, msg: "An error occured" });
              return;
            }

            res.json({ success: true, requirementDoc });
            return;
          }
          projection = {
            "statusReport.$": 1,
            requirement: 1,
            deadlineDateTime: 1,
            announceDateTime: 1,
            passedNum: 1,
            details: 1,
          };
        }

        if (
          (user.role === "admin" &&
            !user.nonTeaching &&
            mode === "previewAll") ||
          user.role === "student"
        ) {
          const cursor = requirementsCollection.find(query, {
            projection: projection,
          });
          const requirements = await cursor.toArray();

          if (cursor && Array.isArray(requirements)) {
            res.json({
              success: true,
              msg: "Requirements fetched",
              requirements,
              studentsNum,
            });
          } else {
            console.error(
              `Error ${requirements?.code}: ${requirements?.errmsg}`
            );
            res.json({ success: false, msg: "An error occured" });
          }
        }
      } catch (err) {
        console.log("Error fetching requirements");
        console.error(err);
        res.json({ success: false, msg: "Error fetching requirements" });
      }
    }
  );

  const requirementFilesStorage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(
        null,
        path.resolve(
          `./client/public/requirements/${req.user.schoolYear}/${req.body.section}/${req.body.subject}`
        )
      );
    },
    filename: function (req, file, cb) {
      cb(
        null,
        `${extractFileName(
          file.originalname
        )}_${getCurrentDateTimeString()}.${getFileExtension(file.originalname)}`
      );
    },
  });

  const uploadRequirementFiles = multer({
    storage: requirementFilesStorage,
    limits: { fieldSize: 100 * 1024 * 1024 },
  });

  router.patch(
    "/requirements",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    uploadRequirementFiles.array("files"),
    async (req, res, next) => {
      console.log("patch /requirements");
      const {
        requirementId,
        userIds,
        mode,
        subject,
        section,
        passedDateTime,
        filesToBeDeleted,
        links,
      } = req.body;

      try {
        if (req instanceof multer.MulterError) {
          res.json({ success: false, msg: req.message });
          return;
        }

        const db = await connectToDB();

        const requirementsCollection = db.collection(
          `${req.user.schoolYear}.${section}.${subject}.requirements`
        );
        const requirementObjectId = new ObjectId(requirementId);

        if (mode === "setAsPassed") {
          let setObject = {
            "statusReport.$.passed": true,
            "statusReport.$.passedDateTime": new Date(passedDateTime),
          };

          if (links) {
            setObject = { ...setObject, "statusReport.$.links": links };
          }

          let files = [];
          if (req.files && Array.isArray(req.files) && req.files.length !== 0) {
            files = req.files.map((obj) => obj.filename);
          }

          if (files.length !== 0) {
            setObject = { ...setObject, "statusReport.$.files": files };
          }

          const updateResult = await requirementsCollection.updateOne(
            {
              _id: requirementObjectId,
              statusReport: { $elemMatch: { _id: req.user._id } },
            },
            {
              $set: setObject,
            }
          );

          if (updateResult.modifiedCount) {
            res.json({ success: true, msg: "Requirement updated" });
          } else {
            res.json({ success: false, msg: "An error occured" });
          }
        } else if (mode === "editAttachments") {
          let files = [];
          if (req.files && Array.isArray(req.files) && req.files.length !== 0) {
            files = req.files.map((obj) => obj.filename);
          }

          let updateQuery = {
            $set: {
              "statusReport.$.links":
                links && links.length !== 0 ? JSON.parse(links) : [],
            },
          };

          if (files.length !== 0) {
            updateQuery = {
              ...updateQuery,
              $push: { "statusReport.$.files": { $each: files } },
            };
          }

          const updateResult = await requirementsCollection.updateOne(
            {
              _id: requirementObjectId,
              statusReport: { $elemMatch: { _id: req.user._id } },
            },
            updateQuery
          );

          let filesToBeDeletedList = [];

          if (filesToBeDeleted) {
            filesToBeDeletedList = JSON.parse(filesToBeDeleted);
          }

          if (filesToBeDeleted && filesToBeDeletedList.length !== 0) {
            const removeFilesResult = await requirementsCollection.updateOne(
              {
                _id: requirementObjectId,
                statusReport: { $elemMatch: { _id: req.user._id } },
              },
              {
                $pull: {
                  "statusReport.$.files": { $in: filesToBeDeletedList },
                },
              }
            );

            for (const filename of filesToBeDeletedList) {
              fs.unlink(
                path.resolve(
                  `./client/public/requirements/${req.user.schoolYear}/${section}/${subject}/${filename}`
                ),
                (err) => {
                  if (err) {
                    console.error(err);
                    console.log(`Failed to delete file ${filename}`);
                    res.json({ success: false, msg: "An error occured" });
                    return;
                  }
                }
              );
            }

            if (!removeFilesResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              return;
            }
          }
          res.json({ success: true, msg: "Requirement files updated" });
        } else if (mode === "confirmAsPassed") {
          const userObjectIds = userIds.map((userId) => new ObjectId(userId));

          const updateResult = await requirementsCollection.updateOne(
            { _id: requirementObjectId },
            {
              $set: {
                "statusReport.$[elem].passed": true,
                "statusReport.$[elem].confirmedPassed": true,
              },
            },
            { arrayFilters: [{ "elem._id": { $in: userObjectIds } }] }
          );

          if (updateResult.modifiedCount) {
            res.json({ success: true, msg: "Requirement updated" });
            const updateResult2 = await requirementsCollection.updateOne(
              { _id: requirementObjectId },
              { $inc: { passedNum: userObjectIds.length } }
            );
            if (!updateResult2.modifiedCount) {
              console.log(
                `Failed to update passedNum (number of students (to be) updated: ${userObjectIds.length})`
              );
              res.json({ success: false, msg: "An error occured" });
            }
          } else {
            res.json({ success: false, msg: "An error occured" });
          }
        } else if (mode === "unsubmit") {
          const requirementDoc = await requirementsCollection.findOne(
            {
              _id: new ObjectId(requirementId),
              statusReport: { $elemMatch: { _id: req.user._id } },
            },
            { projection: { "statusReport.$": 1, _id: 0 } }
          );

          if (!requirementDoc) {
            console.log("requirementDoc not found");
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          const updateResult = await requirementsCollection.updateOne(
            {
              _id: new ObjectId(requirementId),
              statusReport: { $elemMatch: { _id: req.user._id } },
            },
            {
              $set: {
                "statusReport.$.passed": false,
                "statusReport.$.confirmedPassed": false,
                "statusReport.$.links": [],
                "statusReport.$.files": [],
              },
              $unset: {
                "statusReport.$.passedDateTime": 1,
              },
            }
          );

          if (
            requirementDoc.statusReport[0].files &&
            requirementDoc.statusReport[0].files.length !== 0
          ) {
            for (const filename of requirementDoc.statusReport[0].files) {
              fs.unlink(
                path.resolve(
                  `./client/public/requirements/${section}/${subject}/${filename}`
                ),
                (err) => {
                  if (err) {
                    console.error(err);
                    console.log(`Failed to delete file ${filename}`);
                    res.json({ success: false, msg: "An error occured" });
                    return;
                  }
                }
              );
            }
          }

          if (updateResult.modifiedCount) {
            res.json({ success: true, msg: "Requirement unsubmitted" });
          } else {
            res.json({ success: false, msg: "An error occured" });
          }
        }
      } catch (err) {
        console.log("Error updating requirement");
        console.error(err);
        res.json({ success: false, msg: "Error updating requirement" });
      }
    }
  );

  router.delete(
    "/requirements",
    passport.authenticate("teaching", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("delete /requirements");
      const { subject, section, requirementId } = req.query;

      try {
        const db = await connectToDB();

        const requirementsCollection = db.collection(
          `${req.user.schoolYear}.${section}.${subject}.requirements`
        );

        const requirementDoc = await requirementsCollection.findOne(
          { _id: new ObjectId(requirementId) },
          { projection: { _id: 0, statusReport: 1 } }
        );
        const statusReportList = requirementDoc.statusReport;
        const files = [];
        for (let statusReport of statusReportList) {
          if (statusReport.files && Array.isArray(statusReport.files)) {
            for (const filename of statusReport.files) {
              if (!files.includes(filename)) {
                files.push(filename);
              }
            }
          }
        }

        for (const filename of files) {
          fs.unlink(
            path.resolve(
              `./client/public/requirements/${req.user.schoolYear}/${section}/${subject}/${filename}`
            ),
            (err) => {
              if (err) {
                console.error(err);
                console.log(`Failed to delete file ${filename}`);
                res.json({ success: false, msg: "An error occured" });
                return;
              }
            }
          );
        }

        const deleteResult = await requirementsCollection.deleteOne({
          _id: new ObjectId(requirementId),
        });

        if (deleteResult.deletedCount) {
          res.json({ success: true, msg: "Requirement deleted" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.error(err);
        console.log("Error deleting requirement");
        res.json({ success: false, msg: "Error deleting requirement" });
      }
    }
  );

  router.post(
    "/inventory",
    passport.authenticate("admins", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("post /inventory");
      const {
        item,
        category,
        personInCharge,
        placeToFind,
        totalItemsNum,
        duration,
        description,
        underMaintenanceNum,
        inRepairNum,
        damagedNum,
        lostNum,
      } = req.body;
      let doc = {
        item,
        category,
        personInCharge: personInCharge.map((personObj) => {
          return { ...personObj, _id: new ObjectId(personObj._id) };
        }),
        placeToFind,
        totalItemsNum,
        borrowedItemsNum: 0,
        borrowers: [],
        duration,
        underMaintenanceNum: underMaintenanceNum || 0,
        inRepairNum: inRepairNum || 0,
        damagedNum: damagedNum || 0,
        lostNum: lostNum || 0,
      };

      if (description) {
        doc.description = description;
      }

      const currentDate = new Date();

      try {
        const db = await connectToDB();
        const inventoryCollection = db.collection("inventory");

        const usersCollection = db.collection("users");

        const userDocs = await usersCollection
          .find(
            { _id: { $in: doc.personInCharge.map((_) => _._id) } },
            { projection: { email: 1 } }
          )
          .toArray();

        if (!Array.isArray(userDocs)) {
          console.error("Failed to fetch user emails");
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        for (const personInChargeDoc of doc.personInCharge) {
          personInChargeDoc.email = userDocs.find((_) =>
            _._id.equals(personInChargeDoc._id)
          ).email;
        }

        const insertResult = await inventoryCollection.insertOne(doc);

        const inventoryHistoryCollection = db.collection(`inventory.history`);

        let user = {
          firstName: req.user.firstName,
          lastName: req.user.lastName,
          _id: req.user._id,
          role: req.user.role,
        };

        user = appendUserDemographics(user, req.user);

        const insertHistoryResult = await inventoryHistoryCollection.insertOne({
          mode: "add",
          item: { _id: insertResult.insertedId, item: doc.item },
          user,
          date: currentDate,
        });

        const id = insertResult.insertedId;
        if (id && insertHistoryResult.insertedId) {
          const qrSvg = qr.image(String(id), { type: "svg" });
          qrSvg.pipe(
            fs.createWriteStream(
              path.resolve(`./client/public/qrcodes/${String(id)}.svg`)
            )
          );
          res.json({ success: true, msg: "Item added" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error adding item");
        console.error(err);
        res.json({ success: false, msg: "Error adding item" });
      }
    }
  );

  router.get(
    "/inventory",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      const mode = req.query.mode;
      const category = req.query?.category;
      const _id = req.query?._id;

      console.log("(inventory) fetch");

      try {
        const db = await connectToDB();
        const inventoryCollection = db.collection("inventory");

        if (mode === "one") {
          const inventoryItem = await inventoryCollection.findOne({
            _id: new ObjectId(_id),
          });
          if (inventoryItem) {
            res.json({ success: true, inventoryItem });
            return;
          } else {
            res.json({ success: false, msg: "Item not found" });
            return;
          }
        } else if (mode === "all") {
          const cursor = inventoryCollection.find({});
          const inventoryItems = await cursor.toArray();
          if (!Array.isArray(inventoryItems)) {
            console.error(
              `Error ${inventoryItems?.code}: ${inventoryItems?.errmsg}`
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }
          if (inventoryItems.length === 0) {
            console.log("No inventory items found");
          }
          res.json({ success: true, inventoryItems });
        } else if (mode === "category") {
          const cursor = inventoryCollection.find(
            { category: category },
            {
              projection: {
                description: 0,
                underMaintenanceNum: 0,
                inRepairNum: 0,
                lostNum: 0,
                damagedNum: 0,
              },
            }
          );
          const inventoryItems = await cursor.toArray();
          if (!Array.isArray(inventoryItems)) {
            console.error(
              `Error ${inventoryItems?.code}: ${inventoryItems?.errmsg}`
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }
          res.json({ success: true, inventoryItems });
        } else if (mode === "status") {
          const inventoryItem = await inventoryCollection.findOne(
            {
              _id: new ObjectId(_id),
            },
            {
              projection: {
                description: 1,
                underMaintenanceNum: 1,
                inRepairNum: 1,
                lostNum: 1,
                damagedNum: 1,
              },
            }
          );
          if (inventoryItem) {
            res.json({ success: true, inventoryItem });
            return;
          } else {
            res.json({ success: false, msg: "Item not found" });
            return;
          }
        } else if (mode === "borrowed") {
          const cursor = inventoryCollection.find({
            borrowers: { $elemMatch: { _id: req.user._id } },
          });
          const inventoryItems = await cursor.toArray();
          if (!Array.isArray(inventoryItems)) {
            console.error(
              `Error ${inventoryItems?.code}: ${inventoryItems?.errmsg}`
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }
          if (inventoryItems.length === 0) {
            console.log("No inventory items found");
          }
          res.json({ success: true, inventoryItems });
        } else if (mode === "requests") {
          const cursor = inventoryCollection.find({
            personInCharge: {
              $elemMatch: { _id: req.user._id },
            },
            borrowers: { $ne: [] },
          });
          const inventoryItems = await cursor.toArray();
          if (!Array.isArray(inventoryItems)) {
            console.error(
              `Error ${inventoryItems?.code}: ${inventoryItems?.errmsg}`
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }
          if (inventoryItems.length === 0) {
            console.log("No inventory items found");
          }
          res.json({ success: true, inventoryItems });
        }
      } catch (err) {
        console.log("Error fetching items");
        console.error(err);
        res.json({ success: false, msg: "Error fetching items" });
      }
    }
  );

  router.delete(
    "/inventory",
    passport.authenticate("admins", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("delete /inventory");
      const _id = req.query._id;
      const item = req.query.item;

      const currentDate = new Date();

      try {
        const db = await connectToDB();
        const inventoryCollection = db.collection("inventory");

        const inventoryItem = await inventoryCollection.findOne(
          { _id: new ObjectId(_id) },
          { projection: { personInCharge: 1 } }
        );
        if (!inventoryItem) {
          res.json({ success: false, msg: "Item has already been deleted" });
          return;
        }

        if (
          !inventoryItem.personInCharge.find((_) => {
            return _._id.equals(req.user._id);
          })
        ) {
          res.json({
            success: false,
            msg: "You are no longer a person in charge of this item. Deletion failed. If this is a mistake, please inform the other admins.",
          });
          return;
        }

        const deleteResult = await inventoryCollection.deleteOne({
          _id: new ObjectId(_id),
        });

        const inventoryHistoryCollection = db.collection(`inventory.history`);

        let user = {
          firstName: req.user.firstName,
          lastName: req.user.lastName,
          _id: req.user._id,
          role: req.user.role,
        };

        user = appendUserDemographics(user, req.user);

        const insertHistoryResult = await inventoryHistoryCollection.insertOne({
          mode: "remove",
          item: { _id: inventoryItem._id, item: item },
          user,
          date: currentDate,
        });

        if (deleteResult.deletedCount && insertHistoryResult.insertedId) {
          res.json({ success: true, msg: "Item deleted" });
          fs.unlink(
            path.resolve(`./client/public/qrcodes/${String(_id)}.svg`),
            (err) => {
              if (err) {
                console.error(err);
                return;
              }
            }
          );
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error deleting item");
        console.error(err);
        res.json({ success: false, msg: "Error deleting item" });
      }
    }
  );

  router.put(
    "/inventory",
    passport.authenticate("admins", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("put /inventory");
      const {
        _id,
        item,
        personInCharge,
        placeToFind,
        category,
        duration,
        totalItemsNum,
        underMaintenanceNum,
        inRepairNum,
        lostNum,
        damagedNum,
        description,
      } = req.body;
      const userId = req.user._id;

      let doc = {
        item,
        category,
        personInCharge,
        placeToFind,
        duration,
        totalItemsNum,
        underMaintenanceNum: underMaintenanceNum || 0,
        inRepairNum: inRepairNum || 0,
        lostNum: lostNum || 0,
        damagedNum: damagedNum || 0,
      };

      if (description) {
        doc.description = description;
      }

      console.log("put: /inventory");

      const itemId = new ObjectId(_id);

      try {
        const db = await connectToDB();
        const inventoryCollection = db.collection("inventory");

        const inventoryItem = await inventoryCollection.findOne(
          { _id: itemId },
          {
            projection: {
              borrowedItemsNum: 1,
              "personInCharge._id": 1,
              _id: 0,
              borrowers: 1,
            },
          }
        );

        if (!inventoryItem) {
          console.log("Error fetching inventoryItem");
          res.json({
            success: false,
            msg: "An error occured.",
          });
          return;
        }

        let personIsInCharge = false;
        if (inventoryItem) {
          personIsInCharge = inventoryItem.personInCharge.find((_, i) => {
            return _._id.equals(userId);
          });
          if (!personIsInCharge) {
            res.json({
              success: false,
              msg: "You are not a person in charge of this item. Update failed. If this is a mistake, please inform the other admins.",
            });
            return;
          }
        } else {
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        const borrowedItemsNum = inventoryItem.borrowedItemsNum;

        if (totalItemsNum < borrowedItemsNum) {
          res.json({
            success: false,
            msg: `${borrowedItemsNum} items are currently borrowed. Total number cannot be lower than ${borrowedItemsNum}.`,
          });
          return;
        }

        doc.personInCharge = doc.personInCharge.map((_) => {
          return { ..._, _id: new ObjectId(_._id) };
        });
        doc.borrowers = inventoryItem.borrowers;
        doc.borrowedItemsNum = inventoryItem.borrowedItemsNum;

        const updateResult = await inventoryCollection.replaceOne(
          { _id: itemId },
          doc
        );

        if (updateResult.modifiedCount) {
          res.json({ success: true, msg: "Item updated" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error updating item");
        console.error(err);
        res.json({ success: false, msg: "Error updating item" });
      }
    }
  );

  router.patch(
    "/inventory",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res) => {
      console.log("patch /inventory");
      // TODO: add borrowed items, but deadline is untouched
      const mode = req.body.mode;
      const _id = req.body._id;
      const borrowingUserId = req.body?.borrowingUserId;

      // itemsToBorrowNum: represents both the number of items
      // to be borrowed or the number of items to be returned
      const itemsToBorrowNum = req.body?.itemsToBorrowNum;

      console.log("patch /inventory", mode);

      // The route can only say "signed in". Whether this caller may approve a request, or
      // act on someone else's loan, is decided here — see lib/inventoryPolicy.js.
      if (!mayMode(req.user, mode)) {
        return res.status(403).json({
          success: false,
          msg: `Your role cannot perform: ${mode}`,
        });
      }

      if (!mayActFor(req.user, borrowingUserId)) {
        return res.status(403).json({
          success: false,
          msg: "You can only act on your own borrowing.",
        });
      }

      const currentDate = new Date();
      // currentDate.setDate(currentDate.getDate() - 1);

      let inventoryItemDoc;
      let insertHistoryResult;

      const options = {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
      };

      let mailData = {
        from: "garshs.portal@gmail.com",
      };

      try {
        const db = await connectToDB();
        const inventoryCollection = db.collection("inventory");
        const usersCollection = db.collection("users");
        const inventoryHistoryCollection = db.collection(`inventory.history`);

        if (mode === "borrow") {
          // Assumption: Borrowing is always done by the requesting user
          const inventoryItem = await inventoryCollection.findOne(
            { _id: new ObjectId(_id), "borrowers._id": req.user._id },
            { projection: { _id: 0, "borrowers.$": 1 } }
          );

          if (inventoryItem) {
            res.json({
              success: false,
              msg: `${
                inventoryItem.borrowers[0].approved
                  ? "Your recent borrow request has already been approved."
                  : "You currently have a borrow request."
              }. Please refresh the page.`,
            });
            return;
          }

          const findOneAndUpdateResult =
            await inventoryCollection.findOneAndUpdate(
              {
                _id: new ObjectId(_id),
              },
              {
                $addToSet: {
                  borrowers: {
                    _id: req.user._id,
                    firstName: req.user.firstName,
                    lastName: req.user.lastName,
                    approved: false,
                    itemsToBorrowNum,
                    date: currentDate,
                  },
                },
              },
              {
                returnNewDocument: true,
                projection: { _id: 0, item: 1, "personInCharge._id": 1 },
              }
            );

          if (
            findOneAndUpdateResult.lastErrorObject.updatedExisting &&
            !findOneAndUpdateResult.value
          ) {
            console.error("Error approving borrow request");
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          inventoryItemDoc = findOneAndUpdateResult.value;

          let borrowingUser = {
            firstName: req.user.firstName,
            lastName: req.user.lastName,
            _id: req.user._id,
            role: req.user.role,
          };

          borrowingUser = appendUserDemographics(borrowingUser, req.user);

          insertHistoryResult = await inventoryHistoryCollection.insertOne({
            mode: "borrow",
            item: { item: inventoryItemDoc.item, _id: new ObjectId(_id) },
            borrowingUser,
            date: currentDate,
            itemsToBorrowNum,
          });

          const userDocs = await usersCollection
            .find(
              {
                _id: {
                  $in: inventoryItemDoc.personInCharge.map((obj) => obj._id),
                },
              },
              { projection: { _id: 0, email: 1 } }
            )
            .toArray();

          if (!Array.isArray(userDocs)) {
            console.log("Error fetching userDocs");
            res.json({
              success: false,
              msg: "An error occured.",
            });
            return;
          }

          const emails = userDocs.map((obj) => obj.email);
          mailData.to = emails;
          mailData.subject = `${req.user.firstName} ${
            req.user.lastName
          } requested to borrow ${itemsToBorrowNum} item/s of ${
            inventoryItemDoc.item
          } on ${currentDate.toLocaleString("en-US", options)}`;
          mailData.text = `To process the borrow request you can go to this link ${process.env.CLIENT_URL}/dashboard/inventory`;
        } else if (mode === "borrowAdd") {
          const inventoryItem = await inventoryCollection.findOne(
            {
              _id: new ObjectId(_id),
              borrowers: {
                $elemMatch: {
                  _id: req.user._id,
                },
              },
            },
            { projection: { _id: 1, "borrowers.$": 1 } }
          );

          if (!inventoryItem) {
            res.json({
              success: false,
              msg: "You have already returned the items. Please refresh the page.",
            });
            return;
          }

          if (inventoryItem.borrowers[0].additionalRequestNum) {
            res.json({
              success: false,
              msg: "You currently have an additional borrow request. Please refresh the page.",
            });
            return;
          }

          const findOneAndUpdateResult =
            await inventoryCollection.findOneAndUpdate(
              {
                _id: new ObjectId(_id),
                "borrowers._id": req.user._id,
              },
              {
                $set: {
                  "borrowers.$.additionalRequestNum": itemsToBorrowNum,
                  "borrowers.$.additionalRequestDate": currentDate,
                },
              },
              {
                returnNewDocument: true,
                projection: { _id: 0, item: 1, "personInCharge._id": 1 },
              }
            );

          inventoryItemDoc = findOneAndUpdateResult.value;

          // Assumption: Borrowing is always done by the requesting user

          let borrowingUser = {
            firstName: req.user.firstName,
            lastName: req.user.lastName,
            _id: req.user._id,
            role: req.user.role,
          };

          borrowingUser = appendUserDemographics(borrowingUser, req.user);

          insertHistoryResult = await inventoryHistoryCollection.insertOne({
            mode: "borrowAdd",
            item: { item: inventoryItemDoc.item, _id: new ObjectId(_id) },
            borrowingUser,
            date: currentDate,
            itemsToBorrowNum,
          });

          const userDocs = await usersCollection
            .find(
              {
                _id: {
                  $in: inventoryItemDoc.personInCharge.map((obj) => obj._id),
                },
              },
              { projection: { _id: 0, email: 1 } }
            )
            .toArray();

          if (!userDocs || !Array.isArray(userDocs)) {
            console.log("Error fetching userDocs");
            res.json({
              success: false,
              msg: "An error occured.",
            });
            return;
          }

          const emails = userDocs.map((obj) => obj.email);
          mailData.to = emails;
          mailData.subject = `${req.user.firstName} ${
            req.user.lastName
          } requested to borrow additional ${itemsToBorrowNum} item/s of ${
            inventoryItemDoc.item
          } on ${currentDate.toLocaleString("en-US", options)}`;
          mailData.text = `To process the borrow request you can go to this link ${process.env.CLIENT_URL}/dashboard/inventory`;
        } else if (mode === "return") {
          const remarks = req.body?.remarks;
          inventoryItemDoc = await inventoryCollection.findOne(
            {
              _id: new ObjectId(_id),
              borrowers: {
                $elemMatch: { _id: new ObjectId(borrowingUserId) },
              },
            },
            {
              projection: {
                _id: 0,
                item: 1,
                "borrowers.$": 1,
                "personInCharge._id": 1,
              },
            }
          );

          if (!inventoryItemDoc) {
            res.json({
              success: false,
              msg: "You have already returned the items. Please refresh the page.",
            });
            return;
          }

          if (
            !inventoryItemDoc.personInCharge.find((_) =>
              _._id.equals(req.user._id)
            )
          ) {
            res.json({
              success: false,
              msg: "You are no longer a person in charge of this item. Please refresh the page. If this is a mistake, please inform the other admins.",
            });
            return;
          }

          const itemsBorrowedNum =
            inventoryItemDoc.borrowers[0].itemsToBorrowNum;

          if (itemsToBorrowNum > itemsBorrowedNum) {
            res.json({
              success: false,
              msg: "The number of items requested to be returned is greater than the number of items currently borrowed. Please refresh the page.",
            });
            return;
          }

          let returnAll = false;

          if (itemsBorrowedNum === itemsToBorrowNum) {
            returnAll = true;
            const removeBorrowRequestResult =
              await inventoryCollection.updateOne(
                {
                  _id: new ObjectId(_id),
                },
                {
                  $pull: {
                    borrowers: { _id: new ObjectId(borrowingUserId) },
                  },
                }
              );

            if (!removeBorrowRequestResult.modifiedCount) {
              console.error("Failed to remove user from item borrowers");
              res.json({ success: false, msg: "An error occured" });
              return;
            }
          }

          // Decrement equipment borrowed items num
          const decrementBorrowedItemsNumResult =
            await inventoryCollection.updateOne(
              {
                _id: new ObjectId(_id),
              },
              {
                $inc: {
                  borrowedItemsNum: -itemsToBorrowNum,
                },
              }
            );

          if (!decrementBorrowedItemsNumResult.modifiedCount) {
            console.error("Error decrementing borrowedItemsNum");
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          if (!returnAll) {
            // Decrement equipment borrowed items num under the borrower

            const decrementItemsToBorrowNumResult =
              await inventoryCollection.updateOne(
                {
                  _id: new ObjectId(_id),
                  "borrowers._id": new ObjectId(borrowingUserId),
                },
                {
                  $inc: {
                    "borrowers.$.itemsToBorrowNum": -itemsToBorrowNum,
                  },
                }
              );

            if (!decrementItemsToBorrowNumResult.modifiedCount) {
              console.error("Error decrementing itemsToBorrowNum");
              res.json({ success: false, msg: "An error occured" });
              return;
            }
          }

          // Assumption: Returning is always done by the managing user
          let managingUser = {
            firstName: req.user.firstName,
            lastName: req.user.lastName,
            _id: req.user._id,
            role: req.user.role,
          };

          managingUser = appendUserDemographics(managingUser, req.user);

          const borrowingUserDoc = await usersCollection.findOne(
            { _id: new ObjectId(borrowingUserId) },
            {
              projection: {
                _id: 1,
                firstName: 1,
                lastName: 1,
                role: 1,
                section: 1,
                nonTeaching: 1,
                isCustodian: 1,
                adviseeSection: 1,
                email: 1,
                lrn: 1,
              },
            }
          );

          if (!borrowingUserDoc) {
            console.log("Error fetching borrowingUserDoc");
            res.json({
              success: false,
              msg: "An error occured.",
            });
            return;
          }

          let borrowingUser = {
            firstName: borrowingUserDoc.firstName,
            lastName: borrowingUserDoc.lastName,
            _id: borrowingUserDoc._id,
            role: borrowingUserDoc.role,
            email: borrowingUserDoc.email,
          };

          if (borrowingUserDoc.lrn) {
            borrowingUser.lrn = borrowingUserDoc.lrn;
          }

          borrowingUser = appendUserDemographics(
            borrowingUser,
            borrowingUserDoc
          );

          const historyDoc = {
            mode: "return",
            item: { item: inventoryItemDoc.item, _id: new ObjectId(_id) },
            managingUser,
            borrowingUser,
            date: currentDate,
            itemsToBorrowNum,
            previouslyBorrowedNum: itemsBorrowedNum,
            dateBorrowed: inventoryItemDoc.borrowers[0].date,
            dueDate: inventoryItemDoc.borrowers[0].dueDate,
            schoolYear: await getSchoolYear(),
          };

          if (remarks) {
            historyDoc.remarks = remarks;
          }

          insertHistoryResult = await inventoryHistoryCollection.insertOne(
            historyDoc
          );

          const userDocs = await usersCollection
            .find(
              {
                _id: {
                  $in: inventoryItemDoc.personInCharge.map((obj) => obj._id),
                },
              },
              { projection: { _id: 0, email: 1 } }
            )
            .toArray();

          if (!userDocs || !Array.isArray(userDocs)) {
            console.log("Error fetching userDocs");
            res.json({
              success: false,
              msg: "An error occured.",
            });
            return;
          }

          const emails = userDocs.map((obj) => obj.email);
          mailData.to = emails;
          mailData.subject = `${req.user.firstName} ${
            req.user.lastName
          } returned ${itemsToBorrowNum} item/s of ${
            inventoryItemDoc.item
          } on ${currentDate.toLocaleString("en-US", options)}`;
          mailData.text = `To review borrow request statuses you can go to this link ${process.env.CLIENT_URL}/dashboard/inventory`;
        } else if (mode === "cancel") {
          const inventoryItemDocInitial = await inventoryCollection.findOne(
            {
              _id: new ObjectId(_id),
              borrowers: {
                $elemMatch: { _id: req.user._id },
              },
            },
            {
              projection: {
                _id: 0,
                "borrowers.$": 1,
                "personInCharge._id": 1,
              },
            }
          );

          if (!inventoryItemDocInitial) {
            res.json({
              success: false,
              msg: "Borrow request has already been cancelled or rejected by an admin. Please refresh the page.",
            });
            return;
          }

          if (inventoryItemDocInitial.borrowers[0].approved) {
            res.json({
              success: false,
              msg: "Borrow request has already been approved. Please refresh the page.",
            });
            return;
          }

          const itemsBorrowedNum =
            inventoryItemDocInitial.borrowers[0].itemsToBorrowNum;

          const findOneAndUpdateResult =
            await inventoryCollection.findOneAndUpdate(
              {
                _id: new ObjectId(_id),
              },
              {
                $pull: {
                  borrowers: { _id: req.user._id },
                },
              },
              { returnNewDocument: true, projection: { _id: 1, item: 1 } }
            );

          if (
            findOneAndUpdateResult.lastErrorObject.updatedExisting &&
            !findOneAndUpdateResult.value
          ) {
            console.error("Error canceling borrow request");
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          inventoryItemDoc = findOneAndUpdateResult.value;

          // Assumption: Canceling is always done by the requesting user

          let borrowingUser = {
            firstName: req.user.firstName,
            lastName: req.user.lastName,
            _id: req.user._id,
            role: req.user.role,
          };

          borrowingUser = appendUserDemographics(borrowingUser, req.user);

          insertHistoryResult = await inventoryHistoryCollection.insertOne({
            mode: "cancel",
            item: { item: inventoryItemDoc.item, _id: new ObjectId(_id) },
            borrowingUser,
            date: currentDate,
            itemsToBorrowNum: itemsBorrowedNum,
          });

          const userDocs = await usersCollection
            .find(
              {
                _id: {
                  $in: inventoryItemDocInitial.personInCharge.map(
                    (obj) => obj._id
                  ),
                },
              },
              { projection: { _id: 0, email: 1 } }
            )
            .toArray();

          if (!userDocs || !Array.isArray(userDocs)) {
            console.log("Error fetching userDocs");
            res.json({
              success: false,
              msg: "An error occured.",
            });
            return;
          }

          const emails = userDocs.map((obj) => obj.email);
          mailData.to = emails;
          mailData.subject = `${req.user.firstName} ${
            req.user.lastName
          } cancelled his/her request to borrow ${itemsBorrowedNum} item/s of ${
            inventoryItemDoc.item
          } on ${currentDate.toLocaleString("en-US", options)}`;
          mailData.text = `To review borrow request statuses you can go to this link ${process.env.CLIENT_URL}/dashboard/inventory`;
        } else if (mode === "cancelAdd") {
          const inventoryItemDocInitial = await inventoryCollection.findOne(
            {
              _id: new ObjectId(_id),
              borrowers: {
                $elemMatch: { _id: req.user._id },
              },
            },
            {
              projection: {
                _id: 0,
                "borrowers.$": 1,
                "personInCharge._id": 1,
              },
            }
          );

          if (!inventoryItemDocInitial) {
            res.json({
              success: false,
              msg: "You have already returned the items. Please refresh the page.",
            });
            return;
          }

          const additionalRequestNum =
            inventoryItemDocInitial.borrowers[0].additionalRequestNum;

          if (!additionalRequestNum) {
            res.json({
              success: false,
              msg: "Borrow request has been already been processed by another admin or cancelled by the user. Please refresh the page.",
            });
            return;
          }

          const findOneAndUpdateResult =
            await inventoryCollection.findOneAndUpdate(
              {
                _id: new ObjectId(_id),
                "borrowers._id": req.user._id,
              },
              {
                $unset: {
                  "borrowers.$.additionalRequestNum": 1,
                  "borrowers.$.additionalRequestDate": 1,
                },
              },
              { returnNewDocument: true, projection: { _id: 1, item: 1 } }
            );

          if (
            findOneAndUpdateResult.lastErrorObject.updatedExisting &&
            !findOneAndUpdateResult.value
          ) {
            console.error("Error canceling additional borrow request");
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          inventoryItemDoc = findOneAndUpdateResult.value;

          // Assumption: Canceling is always done by the requesting user

          let borrowingUser = {
            firstName: req.user.firstName,
            lastName: req.user.lastName,
            _id: req.user._id,
            role: req.user.role,
          };

          borrowingUser = appendUserDemographics(borrowingUser, req.user);

          insertHistoryResult = await inventoryHistoryCollection.insertOne({
            mode: "cancelAdd",
            item: { item: inventoryItemDoc.item, _id: new ObjectId(_id) },
            borrowingUser,
            date: currentDate,
            itemsToBorrowNum: additionalRequestNum,
          });

          const userDocs = await usersCollection
            .find(
              {
                _id: {
                  $in: inventoryItemDocInitial.personInCharge.map(
                    (obj) => obj._id
                  ),
                },
              },
              { projection: { _id: 0, email: 1 } }
            )
            .toArray();

          if (!userDocs || !Array.isArray(userDocs)) {
            console.log("Error fetching userDocs");
            res.json({
              success: false,
              msg: "An error occured.",
            });
            return;
          }

          const emails = userDocs.map((obj) => obj.email);
          mailData.to = emails;
          mailData.subject = `${req.user.firstName} ${
            req.user.lastName
          } cancelled his/her request to borrow additional ${additionalRequestNum} item/s of ${
            inventoryItemDoc.item
          } on ${currentDate.toLocaleString("en-US", options)}`;
          mailData.text = `To review borrow request statuses you can go to this link ${process.env.CLIENT_URL}/dashboard/inventory`;
        } else if (mode === "approve") {
          if (req.user.role === "admin" || req.user.role === "superadmin") {
            const inventoryItemDocInitial = await inventoryCollection.findOne(
              {
                _id: new ObjectId(_id),
                borrowers: {
                  $elemMatch: { _id: new ObjectId(borrowingUserId) },
                },
              },
              {
                projection: {
                  _id: 0,
                  "borrowers.$": 1,
                  totalItemsNum: 1,
                  borrowedItemsNum: 1,
                  "personInCharge._id": 1,
                  duration: 1,
                },
              }
            );

            if (!inventoryItemDocInitial) {
              res.json({
                success: false,
                msg: "Borrow request has been already been rejected by another admin or cancelled by the user. Please refresh the page.",
              });
              return;
            }

            if (
              !inventoryItemDocInitial.personInCharge.find((_) =>
                _._id.equals(req.user._id)
              )
            ) {
              res.json({
                success: false,
                msg: "You are no longer a person in charge of this item. Please refresh the page. If this is a mistake, please inform the other admins.",
              });
              return;
            }

            if (inventoryItemDocInitial.borrowers[0].approved) {
              res.json({
                success: false,
                msg: "Borrow request has been already been approved. Please refresh the page.",
              });
              return;
            }

            const borrowingUser = inventoryItemDocInitial.borrowers[0];

            if (borrowingUser.approved) {
              res.json({
                success: false,
                msg: "Borrow request has already been approved by another admin. Please refresh the page.",
              });
              return;
            }

            if (
              borrowingUser.itemsToBorrowNum >
              inventoryItemDocInitial.totalItemsNum -
                inventoryItemDocInitial.borrowedItemsNum
            ) {
              res.json({
                success: false,
                msg: "There are less available items than the requested number of items to be borrowed. Request cannot be approved.",
              });
              return;
            }

            const dueDate = new Date();
            dueDate.setDate(
              dueDate.getDate() + inventoryItemDocInitial.duration
            );

            const findOneAndUpdateResult =
              await inventoryCollection.findOneAndUpdate(
                {
                  _id: new ObjectId(_id),
                  borrowers: {
                    $elemMatch: { _id: new ObjectId(borrowingUserId) },
                  },
                },
                {
                  $set: {
                    "borrowers.$.approved": true,
                    "borrowers.$.dueDate": dueDate,
                  },
                  $inc: {
                    borrowedItemsNum: borrowingUser.itemsToBorrowNum,
                    timesBorrowed: 1,
                  },
                },
                {
                  returnNewDocument: true,
                  projection: { item: 1 },
                }
              );

            if (
              findOneAndUpdateResult.lastErrorObject.updatedExisting &&
              !findOneAndUpdateResult.value
            ) {
              console.error("Error approving borrow request");
              res.json({ success: false, msg: "An error occured" });
              return;
            }

            inventoryItemDoc = findOneAndUpdateResult.value;

            // const updateBorrowedItemsNumResult =
            //   await inventoryCollection.updateOne(
            //     {
            //       _id: new ObjectId(_id),
            //     },
            //     {
            //       $inc: {
            //         borrowedItemsNum: borrowingUser.itemsToBorrowNum,
            //       },
            //     }
            //   );

            // if (!updateBorrowedItemsNumResult.modifiedCount) {
            //   console.error("Error incrementing borrowedItemsNum");
            //   res.json({ success: false, msg: "An error occured" });
            //   return;
            // }

            let managingUser = {
              firstName: req.user.firstName,
              lastName: req.user.lastName,
              _id: req.user._id,
              role: req.user.role,
            };

            managingUser = appendUserDemographics(managingUser, req.user);

            const borrowingUserDoc = await usersCollection.findOne(
              { _id: new ObjectId(borrowingUserId) },
              {
                projection: {
                  _id: 1,
                  firstName: 1,
                  lastName: 1,
                  role: 1,
                  section: 1,
                  nonTeaching: 1,
                  isCustodian: 1,
                  adviseeSection: 1,
                  email: 1,
                  lrn: 1,
                },
              }
            );

            if (!borrowingUserDoc) {
              console.log("Error fetching borrowing user doc");
              res.json({ success: false, msg: "An error occured" });
              return;
            }

            let borrowingUserObj = {
              firstName: borrowingUserDoc.firstName,
              lastName: borrowingUserDoc.lastName,
              _id: borrowingUserDoc._id,
              role: borrowingUserDoc.role,
              email: borrowingUserDoc.email,
            };

            if (borrowingUserDoc.lrn) {
              borrowingUserObj.lrn = borrowingUserDoc.lrn;
            }

            borrowingUserObj = appendUserDemographics(
              borrowingUserObj,
              borrowingUserDoc
            );

            insertHistoryResult = await inventoryHistoryCollection.insertOne({
              mode: "approve",
              item: { item: inventoryItemDoc.item, _id: new ObjectId(_id) },
              borrowingUser: borrowingUserObj,
              managingUser,
              date: currentDate,
              itemsToBorrowNum: borrowingUser.itemsToBorrowNum,
              dueDate: dueDate,
              dateBorrowed: inventoryItemDocInitial.borrowers[0].date,
              schoolYear: await getSchoolYear(),
            });

            mailData.to = borrowingUserDoc.email;
            mailData.subject = `${req.user.firstName} ${
              req.user.lastName
            } approved your request to borrow ${
              borrowingUser.itemsToBorrowNum
            } items of ${inventoryItemDoc.item} on ${currentDate.toLocaleString(
              "en-US",
              options
            )}`;
            mailData.text = `To manage your borrowed/borrowing item/s you can go to this link ${process.env.CLIENT_URL}/dashboard/inventory}`;
          } else {
            res.json({
              sucess: false,
              msg: "User must be an admin to approve or reject a request",
            });
            return;
          }
        } else if (mode === "approveAdd") {
          if (req.user.role === "admin" || req.user.role === "superadmin") {
            const inventoryItemDocInitial = await inventoryCollection.findOne(
              {
                _id: new ObjectId(_id),
                borrowers: {
                  $elemMatch: {
                    _id: new ObjectId(borrowingUserId),
                    approved: true,
                    additionalRequestNum: { $exists: true },
                  },
                },
              },
              {
                projection: {
                  _id: 0,
                  "borrowers.$": 1,
                  totalItemsNum: 1,
                  borrowedItemsNum: 1,
                  "personInCharge._id": 1,
                },
              }
            );

            if (!inventoryItemDocInitial) {
              res.json({
                success: false,
                msg: "Borrow request has been already been processed by another admin or cancelled by the user. Please refresh the page.",
              });
              return;
            }

            if (
              !inventoryItemDocInitial.personInCharge.find((_) =>
                _._id.equals(req.user._id)
              )
            ) {
              res.json({
                success: false,
                msg: "You are no longer a person in charge of this item. Please refresh the page. If this is a mistake, please inform the other admins.",
              });
              return;
            }

            const borrowingUser = inventoryItemDocInitial.borrowers[0];

            if (
              borrowingUser.additionalRequestNum >
              inventoryItemDocInitial.totalItemsNum -
                inventoryItemDocInitial.borrowedItemsNum
            ) {
              res.json({
                success: false,
                msg: "There are less available items than the requested number of items to be borrowed. Request cannot be approved. Please refresh the page.",
              });
              return;
            }

            const findOneAndUpdateResult =
              await inventoryCollection.findOneAndUpdate(
                {
                  _id: new ObjectId(_id),
                  borrowers: {
                    $elemMatch: {
                      _id: new ObjectId(borrowingUserId),
                      approved: true,
                      additionalRequestNum: { $exists: true },
                    },
                  },
                },
                {
                  $inc: {
                    borrowedItemsNum: borrowingUser.additionalRequestNum,
                    "borrowers.$.itemsToBorrowNum":
                      borrowingUser.additionalRequestNum,
                  },
                  $unset: {
                    "borrowers.$.additionalRequestNum": 1,
                  },
                },
                {
                  returnNewDocument: true,
                  projection: { item: 1 },
                }
              );

            if (
              findOneAndUpdateResult.lastErrorObject.updatedExisting &&
              !findOneAndUpdateResult.value
            ) {
              console.error("Error approving borrow request");
              res.json({ success: false, msg: "An error occured" });
              return;
            }

            inventoryItemDoc = findOneAndUpdateResult.value;

            let managingUser = {
              firstName: req.user.firstName,
              lastName: req.user.lastName,
              _id: req.user._id,
              role: req.user.role,
            };

            managingUser = appendUserDemographics(managingUser, req.user);

            const borrowingUserDoc = await usersCollection.findOne(
              { _id: new ObjectId(borrowingUserId) },
              {
                projection: {
                  _id: 1,
                  firstName: 1,
                  lastName: 1,
                  role: 1,
                  section: 1,
                  nonTeaching: 1,
                  isCustodian: 1,
                  adviseeSection: 1,
                  email: 1,
                  lrn: 1,
                },
              }
            );

            if (!borrowingUserDoc) {
              console.log("Error fetching borrowing user doc");
              res.json({ success: false, msg: "An error occured" });
              return;
            }

            let borrowingUserObj = {
              firstName: borrowingUserDoc.firstName,
              lastName: borrowingUserDoc.lastName,
              _id: borrowingUserDoc._id,
              role: borrowingUserDoc.role,
              email: borrowingUserDoc.email,
            };

            if (borrowingUserDoc.lrn) {
              borrowingUserObj.lrn = borrowingUserDoc.lrn;
            }

            borrowingUserObj = appendUserDemographics(
              borrowingUserObj,
              borrowingUserDoc
            );

            insertHistoryResult = await inventoryHistoryCollection.insertOne({
              mode: "approveAdd",
              item: { item: inventoryItemDoc.item, _id: new ObjectId(_id) },
              borrowingUser: borrowingUserObj,
              managingUser,
              date: currentDate,
              itemsToBorrowNum: borrowingUser.additionalRequestNum,
              dateBorrowed:
                inventoryItemDocInitial.borrowers[0].additionalRequestDate,
              dueDate: inventoryItemDocInitial.borrowers[0].dueDate,
              schoolYear: await getSchoolYear(),
            });

            mailData.to = borrowingUserDoc.email;
            mailData.subject = `${req.user.firstName} ${
              req.user.lastName
            } approved your request to borrow additional ${
              borrowingUser.itemsToBorrowNum
            } items of ${inventoryItemDoc.item} on ${currentDate.toLocaleString(
              "en-US",
              options
            )}`;
            mailData.text = `To manage your borrowed/borrowing item/s you can go to this link ${process.env.CLIENT_URL}/dashboard/inventory}`;
          } else {
            res.json({
              sucess: false,
              msg: "User must be an admin to approve or reject a request",
            });
            return;
          }
        } else if (mode === "reject") {
          if (req.user.role === "admin" || req.user.role === "superadmin") {
            const inventoryItemDocInitial = await inventoryCollection.findOne(
              {
                _id: new ObjectId(_id),
                borrowers: {
                  $elemMatch: { _id: new ObjectId(borrowingUserId) },
                },
              },
              {
                projection: {
                  _id: 0,
                  "borrowers.$": 1,
                  "personInCharge._id": 1,
                },
              }
            );

            if (!inventoryItemDocInitial) {
              res.json({
                success: false,
                msg: "Borrow request has already been processed by another admin or cancelled by the user. Please refresh the page.",
              });
              return;
            }

            if (
              !inventoryItemDocInitial.personInCharge.find((_) =>
                _._id.equals(req.user._id)
              )
            ) {
              res.json({
                success: false,
                msg: "You are no longer a person in charge of this item. Please refresh the page. If this is a mistake, please inform the other admins.",
              });
              return;
            }

            if (inventoryItemDocInitial.borrowers[0].approved) {
              res.json({
                success: false,
                msg: "Borrow request has been already been approved. Please refresh the page.",
              });
              return;
            }

            const borrowingUser = inventoryItemDocInitial.borrowers[0];

            const findOneAndUpdateResult =
              await inventoryCollection.findOneAndUpdate(
                {
                  _id: new ObjectId(_id),
                },
                {
                  $pull: {
                    borrowers: { _id: new ObjectId(borrowingUserId) },
                  },
                },
                {
                  returnNewDocument: true,
                  projection: { _id: 1, item: 1 },
                }
              );

            inventoryItemDoc = findOneAndUpdateResult.value;

            let managingUser = {
              firstName: req.user.firstName,
              lastName: req.user.lastName,
              _id: req.user._id,
              role: req.user.role,
            };

            managingUser = appendUserDemographics(managingUser, req.user);

            const borrowingUserDoc = await usersCollection.findOne(
              { _id: new ObjectId(borrowingUserId) },
              {
                projection: {
                  _id: 1,
                  firstName: 1,
                  lastName: 1,
                  role: 1,
                  section: 1,
                  nonTeaching: 1,
                  isCustodian: 1,
                  adviseeSection: 1,
                  email: 1,
                },
              }
            );

            if (!borrowingUserDoc) {
              console.log("Error fetching borrowing user doc");
              res.json({ success: false, msg: "An error occured" });
              return;
            }

            let borrowingUserObj = {
              firstName: borrowingUserDoc.firstName,
              lastName: borrowingUserDoc.lastName,
              _id: borrowingUserDoc._id,
              role: borrowingUserDoc.role,
            };

            borrowingUserObj = appendUserDemographics(
              borrowingUserObj,
              borrowingUserDoc
            );

            insertHistoryResult = await inventoryHistoryCollection.insertOne({
              mode: "reject",
              item: { item: inventoryItemDoc.item, _id: new ObjectId(_id) },
              borrowingUser: borrowingUserObj,
              managingUser,
              date: currentDate,
              itemsToBorrowNum: borrowingUser.itemsToBorrowNum,
            });

            mailData.to = borrowingUserDoc.email;
            mailData.subject = `${req.user.firstName} ${
              req.user.lastName
            } rejected your request to borrow ${
              borrowingUser.itemsToBorrowNum
            } item/s of ${
              inventoryItemDoc.item
            } on ${currentDate.toLocaleString("en-US", options)}`;
            mailData.text = `To manage your borrowed/borrowing item/s you can go to this link ${process.env.CLIENT_URL}/dashboard/inventory}`;
          } else {
            res.json({
              sucess: false,
              msg: "User must be an admin to approve or reject a request",
            });
            return;
          }
        } else if (mode === "rejectAdd") {
          if (req.user.role === "admin" || req.user.role === "superadmin") {
            const inventoryItemDocInitial = await inventoryCollection.findOne(
              {
                _id: new ObjectId(_id),
                borrowers: {
                  $elemMatch: {
                    _id: new ObjectId(borrowingUserId),
                    approved: true,
                    additionalRequestNum: { $exists: true },
                  },
                },
              },
              {
                projection: {
                  _id: 0,
                  "borrowers.$": 1,
                  "personInCharge._id": 1,
                },
              }
            );

            if (!inventoryItemDocInitial) {
              res.json({
                success: false,
                msg: "Borrow request has already been processed by another admin or cancelled by the user. Please refresh the page.",
              });
              return;
            }

            if (
              !inventoryItemDocInitial.personInCharge.find((_) =>
                _._id.equals(req.user._id)
              )
            ) {
              res.json({
                success: false,
                msg: "You are no longer a person in charge of this item. Please refresh the page. If this is a mistake, please inform the other admins.",
              });
              return;
            }

            const borrowingUser = inventoryItemDocInitial.borrowers[0];

            const findOneAndUpdateResult =
              await inventoryCollection.findOneAndUpdate(
                {
                  _id: new ObjectId(_id),
                  borrowers: {
                    $elemMatch: {
                      _id: new ObjectId(borrowingUserId),
                      additionalRequestNum: { $exists: true },
                    },
                  },
                },
                {
                  $unset: {
                    "borrowers.$.additionalRequestNum": 1,
                  },
                },
                {
                  returnNewDocument: true,
                  projection: { _id: 1, item: 1 },
                }
              );

            inventoryItemDoc = findOneAndUpdateResult.value;

            let managingUser = {
              firstName: req.user.firstName,
              lastName: req.user.lastName,
              _id: req.user._id,
              role: req.user.role,
            };

            managingUser = appendUserDemographics(managingUser, req.user);

            const borrowingUserDoc = await usersCollection.findOne(
              { _id: new ObjectId(borrowingUserId) },
              {
                projection: {
                  _id: 1,
                  firstName: 1,
                  lastName: 1,
                  role: 1,
                  section: 1,
                  nonTeaching: 1,
                  isCustodian: 1,
                  adviseeSection: 1,
                  email: 1,
                },
              }
            );

            if (!borrowingUserDoc) {
              console.log("Error fetching borrowing user doc");
              res.json({ success: false, msg: "An error occured" });
              return;
            }

            let borrowingUserObj = {
              firstName: borrowingUserDoc.firstName,
              lastName: borrowingUserDoc.lastName,
              _id: borrowingUserDoc._id,
              role: borrowingUserDoc.role,
            };

            borrowingUserObj = appendUserDemographics(
              borrowingUserObj,
              borrowingUserDoc
            );

            insertHistoryResult = await inventoryHistoryCollection.insertOne({
              mode: "rejectAdd",
              item: { item: inventoryItemDoc.item, _id: new ObjectId(_id) },
              borrowingUser: borrowingUserObj,
              managingUser,
              date: currentDate,
              itemsToBorrowNum: borrowingUser.additionalRequestNum,
            });

            mailData.to = borrowingUserDoc.email;
            mailData.subject = `${req.user.firstName} ${
              req.user.lastName
            } rejected your request to borrow additional ${
              borrowingUser.itemsToBorrowNum
            } item/s of ${
              inventoryItemDoc.item
            } on ${currentDate.toLocaleString("en-US", options)}`;
            mailData.text = `To manage your borrowed/borrowing item/s you can go to this link ${process.env.CLIENT_URL}/dashboard/inventory}`;
          } else {
            res.json({
              sucess: false,
              msg: "User must be an admin to approve or reject a request",
            });
            return;
          }
        }

        if (inventoryItemDoc && insertHistoryResult.insertedId) {
          mailTransporter.sendMail(mailData, (err) => {
            if (err) {
              console.log("Failed to send email");
              console.error(err);
            } else {
              console.log("Email has been sent");
            }
          });

          res.json({ success: true });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error borrowing/returning item");
        console.error(err);
        res.json({ success: false, msg: "Error borrowing/returning item" });
      }
    }
  );

  router.get(
    "/inventory/overview",
    passport.authenticate("admin", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("(inventory/overview) fetch", req.query);

      const { previousDataRange, customDates } = req.query;
      const query = { mode: "approve" };

      const currentDate = new Date();

      let startDate;
      let endDate;

      if (customDates) {
        console.log("customDates", customDates);
        const customStartDate = new Date(customDates.from);
        const customEndDate = new Date(
          customDates.to ? customDates.to : customDates.from
        );
        customStartDate.setDate(
          customStartDate.getDate() -
            getCountOfDatesInRange(customStartDate, customEndDate)
        );
        customStartDate.setHours(8, 0, 0, 0);
        customEndDate.setHours(8, 0, 0, 0);
        customEndDate.setDate(customEndDate.getDate() + 1);
        query.date = { $gte: customStartDate, $lt: customEndDate };

        customEndDate.setDate(customEndDate.getDate() - 1);
        startDate = customStartDate.toISOString().split("T")[0];
        endDate = customEndDate.toISOString().split("T")[0];
        customEndDate.setDate(customEndDate.getDate() + 1);
      } else if (
        !customDates &&
        previousDataRange &&
        [0, 1, 7, 30].includes(parseInt(previousDataRange))
      ) {
        if (previousDataRange === "0") {
          // Today
          const startDateObj = new Date(currentDate);
          const endDateObj = new Date(currentDate);
          endDateObj.setDate(endDateObj.getDate() + 1);
          startDateObj.setDate(startDateObj.getDate() - 1);
          endDateObj.setHours(8, 0, 0, 0);
          startDateObj.setHours(8, 0, 0, 0);
          query.date = { $gte: startDateObj, $lt: endDateObj };

          endDateObj.setDate(endDateObj.getDate() - 1);
          startDate = startDateObj.toISOString().split("T")[0];
          endDate = endDateObj.toISOString().split("T")[0];
          endDateObj.setDate(endDateObj.getDate() + 1);
        } else if (previousDataRange === "1") {
          const startDateObj = new Date(currentDate);
          const endDateObj = new Date(currentDate);
          startDateObj.setDate(startDateObj.getDate() - 2);
          endDateObj.setHours(8, 0, 0, 0);
          startDateObj.setHours(8, 0, 0, 0);
          query.date = { $gte: startDateObj, $lt: endDateObj };

          endDateObj.setDate(endDateObj.getDate() - 1);
          startDate = startDateObj.toISOString().split("T")[0];
          endDate = endDateObj.toISOString().split("T")[0];
          endDateObj.setDate(endDateObj.getDate() + 1);
        } else if (previousDataRange === "7") {
          // Last 7 days
          const startDateObj = new Date(currentDate);
          const endDateObj = new Date(currentDate);
          startDateObj.setDate(startDateObj.getDate() - 7 * 2);
          endDateObj.setHours(8, 0, 0, 0);
          startDateObj.setHours(8, 0, 0, 0);
          query.date = { $gte: startDateObj, $lt: endDateObj };

          endDateObj.setDate(endDateObj.getDate() - 1);
          startDate = startDateObj.toISOString().split("T")[0];
          endDate = endDateObj.toISOString().split("T")[0];
          endDateObj.setDate(endDateObj.getDate() + 1);
        } else if (previousDataRange === "30") {
          // Last 30 days
          const startDateObj = new Date(currentDate);
          const endDateObj = new Date(currentDate);
          startDateObj.setDate(startDateObj.getDate() - 30 * 2);
          endDateObj.setHours(8, 0, 0, 0);
          startDateObj.setHours(8, 0, 0, 0);
          query.date = { $gte: startDateObj, $lt: endDateObj };

          endDateObj.setDate(endDateObj.getDate() - 1);
          startDate = startDateObj.toISOString().split("T")[0];
          endDate = endDateObj.toISOString().split("T")[0];
          endDateObj.setDate(endDateObj.getDate() + 1);
        }
      } else {
        console.log("Invalid query");
        res.json({ success: false, msg: "Invalid query" });
        return;
      }

      console.log("query", query);

      try {
        const db = await connectToDB();
        const inventoryHistoryCollection = db.collection(`inventory.history`);

        const historyRecords = await inventoryHistoryCollection
          .find(query, { projection: { borrowers: 0 } })
          .toArray();
        if (Array.isArray(historyRecords)) {
          res.json({ success: true, historyRecords, startDate, endDate });
        } else {
          console.log("Failed to fetch history records");
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error fetching inventory overview");
        console.error(err);
        res.json({ success: false, msg: "Error fetching inventory overview" });
      }
    }
  );

  router.get(
    "/inventory/item",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      const { _id } = req.query;

      try {
        const db = await connectToDB();
        const inventoryCollection = db.collection("inventory");

        const itemDocs = await inventoryCollection
          .aggregate([
            { $match: { _id: new ObjectId(_id) } },
            { $limit: 1 },
            {
              $project: {
                personInCharge: { _id: 1, email: 1, firstName: 1, lastName: 1 },
              },
            },
          ])
          .toArray();

        if (!Array.isArray(itemDocs)) {
          console.error(`Error ${itemDocs?.code}: ${itemDocs?.errmsg}`);
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        if (itemDocs.length !== 0) {
          res.json({
            success: true,
            personInCharge: itemDocs[0].personInCharge,
          });
        } else {
          console.log("Item can't be found");
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error fetching item data");
        console.error(err);
        res.json({ success: false, msg: "Error fetching inventory overview" });
      }
    }
  );

  router.get(
    "/inventory/history",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      const { mode, previousLastId, itemId } = req.query;

      console.log("(inventory/history) fetch", req.query);

      let query;
      if (mode === "inventoryList") {
        query = { mode: { $in: ["add", "remove"] } };
      } else if (mode === "borrowedItems") {
        query = {
          mode: {
            $in: [
              "borrow",
              "cancel",
              "return",
              "approve",
              "reject",
              "borrowAdd",
              "cancelAdd",
              "approveAdd",
              "rejectAdd",
            ],
          },
          "borrowingUser._id": req.user._id,
        };
      } else if (mode === "manage") {
        query = {
          mode: {
            $in: [
              "borrow",
              "cancel",
              "return",
              "approve",
              "reject",
              "borrowAdd",
              "cancelAdd",
              "approveAdd",
              "rejectAdd",
            ],
          },
        };
      } else if (mode === "item") {
        query = {
          "item._id": new ObjectId(itemId),
          mode: {
            $in: [
              "add",
              "borrow",
              "cancel",
              "return",
              "approve",
              "reject",
              "borrowAdd",
              "cancelAdd",
              "approveAdd",
              "rejectAdd",
            ],
          },
        };
      }

      if (previousLastId) {
        query._id = { $lt: new ObjectId(previousLastId) };
      }

      console.log("query", query);

      try {
        const db = await connectToDB();
        const inventoryHistoryCollection = db.collection(`inventory.history`);
        const historyRecords = await inventoryHistoryCollection
          .find(query)
          .sort({ date: -1 })
          .limit(10)
          .toArray();

        if (Array.isArray(historyRecords)) {
          res.json({ success: true, historyRecords });
        } else {
          console.error(
            `Error ${historyRecords?.code}: ${historyRecords?.errmsg}`
          );
          res.json({ success: false, msg: "Failed to fetch history records" });
        }
      } catch (err) {
        console.log("Error fetching inventory history");
        console.error(err);
        res.json({ success: false, msg: "Error fetching inventory history" });
      }
    }
  );

  router.post(
    "/activities",
    passport.authenticate("teaching", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("post /activities");
      const {
        activity,
        details,
        startDateTime,
        endDateTime,
        trackScores,
        type,
        subject,
        section,
        totalScore,
      } = req.body;

      let doc = {
        activity,
        startDateTime: new Date(startDateTime),
        endDateTime: new Date(endDateTime),
        trackScores,
        type,
      };
      if (details) {
        doc = { ...doc, details };
      }
      if (trackScores) {
        doc = { ...doc, totalScore };
      }

      try {
        const db = await connectToDB();

        if (trackScores) {
          const sectionsCollection = db.collection(
            `${req.user.schoolYear}.sections`
          );

          const sectionDocs = await sectionsCollection
            .aggregate([
              { $match: { section: section } },
              { $limit: 1 },
              { $project: { students: { _id: 1 } } },
            ])
            .toArray();

          if (!Array.isArray(sectionDocs)) {
            console.error(`Error ${sectionDocs.code}: ${sectionDocs.errmsg}`);
            res.json({ success: false, msg: "An error occured" });
            return;
          }

          const sectionDoc = sectionDocs[0];
          let studentIds = [];
          if (sectionDoc.students) {
            studentIds = sectionDoc.students.map(
              (studentObj) => studentObj._id
            );
          }

          const usersCollection = db.collection("users");
          const cursor = usersCollection.find(
            { _id: { $in: studentIds } },
            { projection: { firstName: 1, lastName: 1, _id: 1 } }
          );
          const students = await cursor.toArray();
          if (!Array.isArray(students)) {
            console.error(`Error ${students?.code}: ${students?.errmsg}`);
            res.json({ success: false, msg: "An error occured" });
            return;
          }
          const studentsWithInitialScores = students.map((student) => {
            return { ...student, score: 0 };
          });

          doc.scoresReport = studentsWithInitialScores;
        }

        const activitiesCollection = db.collection(
          `${req.user.schoolYear}.${section}.${subject}.activities`
        );
        const insertResult = await activitiesCollection.insertOne(doc);

        if (insertResult.insertedId) {
          res.json({ success: true, msg: "Activity added" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.error(err);
        console.log("Error adding activity");
        res.json({ success: false, msg: "Error adding activity" });
      }
    }
  );

  router.get(
    "/activities",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      const user = req.user;
      const { mode, subject, section, activityId, status, activityIds } =
        req.query;

      console.log("(activities) status", mode, status);

      const currentDate = new Date();

      try {
        const db = await connectToDB();
        const activitiesCollection = db.collection(
          `${req.user.schoolYear}.${section}.${subject}.activities`
        );
        const studentsNum = await getStudentsNum(req.user.schoolYear, section);

        let projection = {};
        let query = {};
        let query2 = {};
        let projection2 = {};
        if (user.role === "admin" && !user.nonTeaching) {
          if (mode === "previewAll") {
            projection.scoresReport = 0;
            if (status === "upcoming") {
              query = { endDateTime: { $gte: currentDate } };
            } else if (status === "past") {
              query = { endDateTime: { $lt: currentDate } };
            }
          } else if (mode === "scoresReport") {
            const activityDoc = await activitiesCollection.findOne(
              { _id: new ObjectId(activityId) },
              { projection: { scoresReport: 1, _id: 0 } }
            );

            if (activityDoc) {
              res.json({
                success: true,
                msg: "Activity fetched",
                activityDoc,
              });
            } else {
              res.json({ success: false, msg: "An error occured" });
            }
          } else if (mode === "scoreReports") {
            console.log("activityIds", activityIds);
            const activityObjectIds = activityIds.map((id) => new ObjectId(id));

            const activityDocs = await activitiesCollection
              .find(
                { _id: { $in: activityObjectIds } },
                {
                  projection: {
                    activity: 1,
                    scoresReport: 1,
                  },
                }
              )
              .toArray();

            if (Array.isArray(activityDocs)) {
              res.json({
                success: true,
                activityDocs,
              });
            } else {
              console.log("Failed to fetch activityDocs");
              console.error(
                `Error ${activityDocs?.code}: ${activityDocs?.errmsg}`
              );
              res.json({ success: false, msg: "An error occured" });
            }
          } else if (mode === "list") {
            const activityDocs = await activitiesCollection
              .find({ trackScores: true }, { projection: { activity: 1 } })
              .toArray();

            if (Array.isArray(activityDocs)) {
              res.json({
                success: true,
                msg: "Activities list fetched",
                activityDocs,
              });
            } else {
              console.log("Failed to fetch activites list");
              console.error(
                `Error ${activityDocs?.code}: ${activityDocs?.errmsg}`
              );
              res.json({ success: false, msg: "An error occured" });
            }
          }
        } else if (user.role === "student") {
          query = {
            trackScores: false,
          };
          query2 = {
            trackScores: true,
            scoresReport: {
              $elemMatch: { _id: req.user._id },
            },
          };
          if (status === "upcoming") {
            query = { ...query, endDateTime: { $gte: currentDate } };
            query2 = { ...query2, endDateTime: { $gte: currentDate } };
          } else if (status === "past") {
            query = { ...query, endDateTime: { $lt: currentDate } };
            query2 = { ...query2, endDateTime: { $lt: currentDate } };
          }

          projection = {
            activity: 1,
            startDateTime: 1,
            endDateTime: 1,
            trackScores: 1,
            details: 1,
            type: 1,
            totalScore: 1,
            _id: 1,
          };
          projection2 = { ...projection, "scoresReport.$": 1 };
        }

        if (
          (user.role === "admin" &&
            !user.nonTeaching &&
            mode === "previewAll") ||
          user.role === "student"
        ) {
          let activities = await activitiesCollection
            .find(query, {
              projection: projection,
            })
            .toArray();

          if (Array.isArray(activities)) {
            if (user.role === "student") {
              const activitiesWithScores = await activitiesCollection
                .find(query2, {
                  projection: projection2,
                })
                .toArray();

              if (!Array.isArray(activitiesWithScores)) {
                console.error(
                  `Error ${activitiesWithScores?.code}: ${activitiesWithScores?.errmsg}`
                );
                res.json({ success: false, msg: "An error occured" });
                return;
              }

              activities = [...activities, ...activitiesWithScores];
            }

            res.json({
              success: true,
              msg: "Activities fetched",
              activities,
              studentsNum,
            });
          } else {
            console.error(`Error ${activities?.code}: ${activities?.errmsg}`);
            res.json({ success: false, msg: "An error occured" });
          }
        }
      } catch (err) {
        console.log("Error fetching activities");
        console.error(err);
        res.json({ success: false, msg: "Error fetching activities" });
      }
    }
  );

  router.delete(
    "/activities",
    passport.authenticate("teaching", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("delete /activities");
      const _id = req.query._id;
      const userId = req.user._id;
      const subject = req.query.subject;
      const section = req.query.section;

      try {
        const db = await connectToDB();
        const activitiesCollection = db.collection(
          `${req.user.schoolYear}.${section}.${subject}.activities`
        );
        const deleteResult = await activitiesCollection.deleteOne({
          _id: new ObjectId(_id),
        });

        if (deleteResult.deletedCount) {
          res.json({ success: true, msg: "Activity deleted" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error deleting activity");
        console.error(err);
        res.json({ success: false, msg: "Error deleting activity" });
      }
    }
  );

  router.patch(
    "/activities",
    passport.authenticate("teaching", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("patch /activities");
      const { scoresState, activityId, subject, section } = req.body;

      try {
        const db = await connectToDB();

        const activitiesCollection = db.collection(
          `${req.user.schoolYear}.${section}.${subject}.activities`
        );

        let error = false;
        let lastStudentId;

        for (const studentId of Object.keys(scoresState)) {
          const updateResult = await activitiesCollection.updateOne(
            {
              _id: new ObjectId(activityId),
              scoresReport: { $elemMatch: { _id: new ObjectId(studentId) } },
            },
            { $set: { "scoresReport.$.score": scoresState[studentId] } }
          );

          if (!updateResult.matchedCount) {
            error = true;
            lastStudentId = studentId;
            break;
          }
        }

        if (!error) {
          res.json({ success: true, msg: "Scores updated" });
        } else {
          res.json({ success: false, msg: "An error occured" });
          console.log(
            `Error updating score of student with id ${lastStudentId}`
          );
        }
      } catch (err) {
        console.log("Error updating scores");
        console.error(err);
        res.json({ success: false, msg: "Error updating scores" });
      }
    }
  );

  router.post(
    "/events",
    passport.authenticate("admins", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("post /events");
      const { title, details, start, end } = req.body;

      console.log("post event", req.body);

      const doc = {
        title,
        start: new Date(start),
        author: {
          _id: req.user._id,
          firstName: req.user.firstName,
          lastName: req.user.lastName,
        },
      };

      if (end) {
        doc.end = new Date(end);
      }

      if (details) {
        doc.details = details;
      }

      try {
        const db = await connectToDB();
        const eventsCollection = db.collection("events");

        const insertResult = await eventsCollection.insertOne(doc);

        if (insertResult.insertedId) {
          res.json({ success: true, msg: "Event added" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error adding event");
        console.error(err);
        res.json({ success: false, msg: "Error adding event" });
      }
    }
  );

  router.get(
    "/events",
    passport.authenticate("user", { session: false }),
    async (req, res, next) => {
    const { start, end } = req.query;

    try {
      const db = await connectToDB();
      const eventsCollection = db.collection("events");

      const events = await eventsCollection
        .find({
          $or: [
            {
              $and: [
                { start: { $gte: new Date(start) } },
                { start: { $lte: new Date(end) } },
              ],
            },
            {
              $and: [
                { end: { $gte: new Date(start) } },
                { end: { $lte: new Date(end) } },
              ],
            },
            {
              start: { $lte: new Date(start) },
              end: { $gte: new Date(start) },
            },
          ],
        })
        .toArray();

      if (!Array.isArray(events)) {
        console.error(`Error ${events?.code}: ${events?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      res.json({ success: true, events });
    } catch (err) {
      console.log("Failed to fetch events");
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  });

  router.delete(
    "/events",
    passport.authenticate("admins", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("delete /events");
      const { _id } = req.query;

      try {
        const db = await connectToDB();
        const eventsCollection = db.collection("events");

        const deleteResult = await eventsCollection.deleteOne({
          _id: new ObjectId(_id),
        });

        if (deleteResult.deletedCount) {
          res.json({ success: true, msg: "Event deleted" });
        } else {
          res.json({ success: false, msg: "Event already deleted" });
        }
      } catch (err) {
        console.log("Error deleting event");
        console.error(err);
        res.json({ success: false, msg: "Error deleting event" });
      }
    }
  );

  const imageFilter = function (req, file, cb) {
    if (!file.originalname.match(/\.(jpg|JPG|jpeg|JPEG|png|PNG|gif|GIF)$/)) {
      console.log("uploaded file not an image");
      return cb(new Error("Only image files are allowed"), false);
    }
    cb(null, true);
  };

  const userPicStorage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, path.resolve("./client/public/user"));
    },
    filename: function (req, file, cb) {
      cb(
        null,
        `${String(req.user._id)}.${getFileExtension(file.originalname)}`
      );
    },
  });
  const postsImagesStorage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, path.resolve("./client/public/posts/images"));
    },
    filename: function (req, file, cb) {
      cb(null, file.originalname);
    },
  });

  const uploadPostImages = multer({
    storage: postsImagesStorage,
    fileFilter: imageFilter,
    limits: { fieldSize: 100 * 1024 * 1024 },
  });

  router.post(
    "/posts",
    passport.authenticate("admins", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    uploadPostImages.array("images"),
    async (req, res, next) => {
      console.log("post /posts");
      if (req instanceof multer.MulterError) {
        res.json({ success: false, msg: req.message });
        return;
      }

      const { body, postAs } = req.body;

      let orgPost;
      let postAsValue;

      if (ObjectId.isValid(postAs)) {
        postAsValue = postAs;
        orgPost = false;
      } else {
        postAsValue = JSON.parse(postAs);
        orgPost = true;
      }

      let author = {
        _id: req.user._id,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        hasProfilePic: req.user.hasProfilePic,
      };

      if (req.user.ext) {
        author = { ...author, ext: req.user.ext };
      }

      let doc = {
        body,
        createdDateTime: new Date(),
        postAs: postAsValue,
        likes: [],
        comments: [],
        author,
      };

      try {
        const db = await connectToDB();
        const trackCollection = db.collection("track");
        if (req.files && Array.isArray(req.files) && req.files.length !== 0) {
          const imagesFilenames = req.files.map((obj) => obj.filename);
          doc = { ...doc, images: imagesFilenames };

          console.log("imagesFilenames", imagesFilenames);

          const insertFilenamesResult = await trackCollection.updateOne(
            { name: "postsImagesFilenames" },
            { $push: { value: { $each: imagesFilenames } } }
          );

          if (!insertFilenamesResult.modifiedCount) {
            res.json({ success: false, msg: "An error occured" });
            console.log("Failed to add filenames to be tracked");
            return;
          }
        } else {
          doc = { ...doc, images: [] };
        }

        const postsCollection = db.collection("posts");

        const insertResult = await postsCollection.insertOne(doc);

        if (insertResult.insertedId) {
          if (orgPost) {
            const updateCountResult = await trackCollection.updateOne(
              { name: "orgsPostsCount" },
              { $inc: { "value.$[elem].count": 1 } },
              { arrayFilters: [{ "elem.name.short": postAsValue.short }] }
            );
            if (!updateCountResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log(
                "(Add post) Failed to update org posts count",
                updateCountResult
              );
              return;
            }
          }
          const post = await postsCollection.findOne({
            _id: insertResult.insertedId,
          });
          res.json({ success: true, msg: "Post added", post });
        } else {
          console.error("no inserted error");
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error adding post");
        console.error(err);
        res.json({ success: false, msg: "Error adding post" });
      }
    }
  );

  router.get(
    "/posts",
    passport.authenticate("user", { session: false }),
    async (req, res, next) => {
    let author = req?.query?.author;
    const previousLastId = req?.query?.previousLastId;

    console.log("(posts) fetch", req.query);

    let query = {};

    if (author) {
      if (ObjectId.isValid(author)) {
        author = new ObjectId(author);
        query = { ...query, postAs: author };
      } else {
        query = { ...query, "postAs.short": author };
      }
    }

    if (previousLastId) {
      query = { ...query, _id: { $lt: new ObjectId(previousLastId) } };
    }

    try {
      const db = await connectToDB();
      const postsCollection = db.collection(`posts`);
      const posts = await postsCollection
        .find(query)
        .sort({ createdDateTime: -1 })
        .limit(10)
        .toArray();

      if (!Array.isArray(posts)) {
        console.error(`Error ${posts?.code}: ${posts?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      const trackCollection = db.collection(`track`);
      const orgPostsCount = await trackCollection.findOne(
        { name: "orgsPostsCount" },
        { projection: { value: 1, _id: 0 } }
      );

      if (posts) {
        console.log("posts", posts.length, query);
        res.json({
          success: true,
          msg: "Posts fetched",
          posts,
          // The tracking document may not exist yet, and this used to throw on a fresh
          // database, so the endpoint answered 200 with a failure body.
          orgPostsCount: orgPostsCount?.value ?? 0,
        });
      } else {
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.log("Error fetching posts");
      console.error(err);
      res.json({ success: false, msg: "Error fetching posts" });
    }
  });

  router.delete(
    "/posts",
    passport.authenticate("admins", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("delete /events");
      const _id = req.query._id;
      const userId = req.user._id;

      try {
        const db = await connectToDB();
        const postsCollection = db.collection(`posts`);

        const postDoc = await postsCollection.findOne(
          { _id: new ObjectId(_id) },
          { projection: { _id: 0, images: 1, postAs: 1 } }
        );
        if (!postDoc) {
          res.json({ success: true, msg: "Post already deleted" });
          return;
        }

        let orgPost;
        if (
          typeof postDoc.postAs === "string" &&
          ObjectId.isValid(postDoc.postAs)
        ) {
          orgPost = false;
        } else {
          orgPost = true;
        }

        for (const imageFilename of postDoc.images) {
          fs.unlink(
            path.resolve(`./client/public/posts/images/${imageFilename}`),
            (err) => {
              if (err) {
                console.error(err);
                res.json({ success: false, msg: "An error occured" });
                console.log(`Failed to delete post image ${imageFilename}`);
                return;
              }
            }
          );
        }

        let trackCollection;
        if (
          orgPost ||
          (postDoc.images &&
            Array.isArray(postDoc.images) &&
            postDoc.images.length !== 0)
        ) {
          trackCollection = db.collection(`track`);
        }
        if (postDoc.images && postDoc.images.length !== 0) {
          const updateResult = await trackCollection.updateOne(
            { name: "postsImagesFilenames" },
            { $pull: { value: { $in: postDoc.images } } }
          );

          if (!updateResult.modifiedCount) {
            res.json({ success: false, msg: "An error occured" });
            console.log("Failed to remove image filenames from track");
            return;
          }
        }

        const deleteResult = await postsCollection.deleteOne({
          _id: new ObjectId(_id),
          "author._id": new ObjectId(userId),
        });

        if (deleteResult.deletedCount) {
          if (orgPost) {
            const updateCountResult = await trackCollection.updateOne(
              { name: "orgsPostsCount" },
              { $inc: { "value.$[elem].count": -1 } },
              { arrayFilters: [{ "elem.name.short": postDoc.postAs.short }] }
            );
            if (!updateCountResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log("(Delete post) Failed to update org posts count");
              return;
            }
          }
          res.json({ success: true, msg: "Post deleted" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error deleting post");
        console.error(err);
        res.json({ success: false, msg: "An error occured" });
      }
    }
  );

  router.patch(
    "/posts",
    passport.authenticate("admins", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    uploadPostImages.array("images"),
    async (req, res, next) => {
      console.log("patch /posts");
      const { body, postAs, _id } = req.body;
      let { imagesToBeDeleted } = req.body;

      imagesToBeDeleted = JSON.parse(imagesToBeDeleted);

      let postAsValue;
      if (ObjectId.isValid(postAs)) {
        postAsValue = postAs;
      } else {
        postAsValue = JSON.parse(postAs);
      }

      try {
        const db = await connectToDB();

        let imagesFilenames;

        if (req.files && Array.isArray(req.files) && req.files.length !== 0) {
          imagesFilenames = req.files.map((obj) => obj.filename);

          const trackCollection = db.collection("track");

          console.log("imagesFilenames", imagesFilenames);

          const insertFilenamesResult = await trackCollection.updateOne(
            { name: "postsImagesFilenames" },
            { $push: { value: { $each: imagesFilenames } } }
          );

          if (!insertFilenamesResult.modifiedCount) {
            res.json({ success: false, msg: "An error occured" });
            console.log("Failed to add filenames to be tracked");
            return;
          }
        }

        const postsCollection = db.collection(`posts`);

        let query = { _id: new ObjectId(_id) };

        let update = { $set: { body: body, postAs: postAsValue } };

        let updateResultPush;
        let updateResultPull;
        let updateResult;
        let pushAndPull = false;

        if (
          imagesToBeDeleted &&
          imagesToBeDeleted.length !== 0 &&
          imagesFilenames &&
          imagesFilenames.length !== 0
        ) {
          pushAndPull = true;
          const updatePull = {
            ...update,
            $pull: { images: { $in: imagesToBeDeleted } },
          };
          updateResultPull = await postsCollection.updateOne(query, updatePull);

          const updatePush = {
            ...update,
            $push: { images: { $each: imagesFilenames } },
          };
          updateResultPush = await postsCollection.updateOne(query, updatePush);
        } else if (imagesToBeDeleted && imagesToBeDeleted.length !== 0) {
          update = { ...update, $pull: { images: { $in: imagesToBeDeleted } } };
        } else if (imagesFilenames && imagesFilenames.length !== 0) {
          update = { ...update, $push: { images: { $each: imagesFilenames } } };
        }

        if (!pushAndPull) {
          updateResult = await postsCollection.updateOne(query, update);
        }

        if (imagesToBeDeleted && imagesToBeDeleted.length !== 0) {
          for (const imageFilename of imagesToBeDeleted) {
            fs.unlink(
              path.resolve(`./client/public/posts/images/${imageFilename}`),
              (err) => {
                if (err) {
                  console.error(err);
                  res.json({ success: false, msg: "An error occured" });
                  console.log(`Failed to delete post image ${imageFilename}`);
                  return;
                }
              }
            );
          }

          const trackCollection = db.collection(`track`);
          const updateTrackResult = await trackCollection.updateOne(
            { name: "postsImagesFilenames" },
            { $pull: { value: { $in: imagesToBeDeleted } } }
          );

          if (!updateTrackResult.modifiedCount) {
            res.json({ success: false, msg: "An error occured" });
            console.log("Failed to remove image filenames from track");
            return;
          }
        }

        res.json({ success: true, msg: "Post updated successfully" });
      } catch (err) {
        console.log("Error updating post");
        console.error(err);
        res.json({ success: false, msg: "Error updating post" });
      }
    }
  );

  const uploadUser = multer({
    storage: userPicStorage,
    fileFilter: imageFilter,
  });

  router.post(
    "/profile-pic",
    passport.authenticate("user", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    uploadUser.single("imageFile"),
    async function (req, res) {
      console.log("post /profile-pic");
      if (req instanceof multer.MulterError) {
        res.json({ success: false, msg: req.message });
        return;
      } else if (!req.file) {
        res.json({ success: false, msg: "Please upload a file" });
        return;
      }

      const ext = getFileExtension(req.file.originalname);

      try {
        const db = await connectToDB();
        const usersCollection = db.collection("users");
        const updateUserResult = await usersCollection.updateOne(
          { _id: req.user._id },
          {
            $set: {
              hasProfilePic: true,
              ext,
            },
          }
        );

        let sectionsCollection;
        if (req.user.role === "student") {
          sectionsCollection = db.collection(`${req.user.schoolYear}.sections`);
          const updateSectionResult = await sectionsCollection.updateOne(
            { section: req.user.section, "students._id": req.user._id },
            {
              $set: { "students.$.hasProfilePic": true, "students.$.ext": ext },
            }
          );
          if (!updateSectionResult.modifiedCount) {
            console.log(
              "Failed to update hasProfilePic and ext of student in section"
            );
            res.json({ success: false, message: "An error occured" });
            return;
          }
        } else if (req.user.role === "admin" && !req.user.nonTeaching) {
          console.log("update teaching admin runned");

          sectionsCollection = db.collection(`${req.user.schoolYear}.sections`);
          const updateSectionResult = await sectionsCollection.updateMany(
            { "subjects.subjectTeacher._id": req.user._id },
            {
              $set: {
                "subjects.$[elem].subjectTeacher.hasProfilePic": true,
                "subjects.$[elem].subjectTeacher.ext": ext,
              },
            },
            {
              arrayFilters: [{ "elem.subjectTeacher._id": req.user._id }],
            }
          );

          if (!updateSectionResult.modifiedCount) {
            console.log(
              "Failed to update hasProfilePic and ext of teaching admin in the sections"
            );
            res.json({ success: false, message: "An error occured" });
            return;
          }

          if (req.user.adviseeSection) {
            const updateSectionResult = await sectionsCollection.updateOne(
              { section: req.user.adviseeSection },
              { $set: { "adviser.hasProfilePic": true, "adviser.ext": ext } }
            );

            if (!updateSectionResult.modifiedCount) {
              console.log(
                "Failed to update hasProfilePic and ext of adviser in section"
              );
              res.json({ success: false, message: "An error occured" });
              return;
            }
          }
        }

        if (updateUserResult.modifiedCount) {
          res.json({
            success: true,
            msg: "Profile picture uploaded. Relogin required.",
            logoutRequired: true,
          });
        } else {
          res.json({ success: false, msg: "An error occured (update failed)" });
        }
      } catch (err) {
        console.log("Failed to add profile picture");
        console.error(err);
        res.json({ success: false, msg: "An error occured" });
      }
    }
  );

  router.delete(
    "/profile-pic",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      console.log("delete /profile-pic");
      const user = req.user;

      try {
        fs.unlink(
          path.resolve(
            `./client/public/user/${String(user._id)}.${req.user.ext}`
          ),
          (err) => {
            if (err) {
              console.error(err);
              return;
            }
          }
        );

        const db = await connectToDB();
        const usersCollection = db.collection("users");

        const updateResult = await usersCollection.updateOne(
          {
            _id: req.user._id,
          },
          { $set: { hasProfilePic: false }, $unset: { ext: 1 } }
        );

        if (!updateResult.modifiedCount) {
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        let sectionsCollection;
        if (req.user.role === "student") {
          sectionsCollection = db.collection(`${req.user.schoolYear}.sections`);
          const updateSectionResult = await sectionsCollection.updateOne(
            { section: req.user.section, "students._id": req.user._id },
            {
              $set: {
                "students.$.hasProfilePic": false,
              },
              $unset: { "students.$.ext": 1 },
            }
          );
          if (!updateSectionResult.modifiedCount) {
            console.log(
              "Failed to update hasProfilePic and ext of student in section"
            );
            res.json({ success: false, message: "An error occured" });
            return;
          }
        } else if (req.user.role === "admin" && !req.user.nonTeaching) {
          sectionsCollection = db.collection(`${req.user.schoolYear}.sections`);
          const updateSectionResult = await sectionsCollection.updateMany(
            {
              subjects: { $elemMatch: { "subjectTeacher._id": req.user._id } },
            },
            {
              $set: { "subjects.$.subjectTeacher.hasProfilePic": false },
              $unset: { "subjects.$.subjectTeacher.ext": 1 },
            }
          );
          if (!updateSectionResult.modifiedCount) {
            console.log(
              "Failed to update hasProfilePic and ext of teaching admin in the sections"
            );
            res.json({ success: false, message: "An error occured" });
            return;
          }

          if (req.user.adviseeSection) {
            sectionsCollection = db.collection(
              `${req.user.schoolYear}.sections`
            );
            const updateSectionResult = await sectionsCollection.updateOne(
              { section: req.user.adviseeSection },
              {
                $set: { "adviser.hasProfilePic": false },
                $unset: { "adviser.ext": 1 },
              }
            );
            if (!updateSectionResult.modifiedCount) {
              console.log(
                "Failed to update hasProfilePic and ext of adviser in section"
              );
              res.json({ success: false, message: "An error occured" });
              return;
            }
          }
        }

        res.json({
          success: true,
          msg: "Profile picture removed",
          logoutRequired: true,
        });
      } catch (err) {
        console.log("Error deleting profile picture");
        console.error(err);
        res.json({ success: false, msg: "Error deleting profile picture" });
      }
    }
  );

  router.get(
    "/post",
    passport.authenticate("user", { session: false }),
    async (req, res, next) => {
    const _id = req.query._id;

    try {
      const db = await connectToDB();
      const postsCollection = db.collection(`posts`);
      const post = await postsCollection.findOne({ _id: new ObjectId(_id) });

      if (post) {
        // console.log("post", post);
        res.json({
          success: true,
          msg: "Post fetched",
          post,
        });
      } else {
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.log("Error fetching post");
      console.error(err);
      res.json({ success: false, msg: "Error fetching post" });
    }
  });

  router.get(
    "/sections",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      console.log("(sections) fetch");

      try {
        const db = await connectToDB();
        const sectionsCollection = db.collection(
          `${req.user.schoolYear}.sections`
        );

        const sections = await sectionsCollection
          .find({}, { projection: { subjects: 0, students: 0 } })
          .toArray();

        if (!Array.isArray(sections)) {
          console.error(`Error ${sections?.code}: ${sections?.errmsg}`);
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        res.json({
          success: true,
          sections,
          msg: "Sections fetched successfully",
        });
      } catch (err) {
        console.log("Error fetching sections data");
        console.error(err);
        res.json({ success: false, msg: "Error fetching sections data" });
      }
    }
  );

  router.get(
    "/section",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      const section = req.query.section;
      console.log("(section data) fetch");

      try {
        const db = await connectToDB();
        const sectionsCollection = db.collection(
          `${req.user.schoolYear}.sections`
        );

        const sectionDoc = await sectionsCollection.findOne(
          { section },
          { projection: { subjects: 1, students: 1 } }
        );

        res.json({
          success: true,
          section: sectionDoc,
          msg: "Section data fetched successfully",
        });
      } catch (err) {
        console.log("Error fetching section data");
        console.error(err);
        res.json({ success: false, msg: "Error fetching section data" });
      }
    }
  );

  router.post("/verify-recaptcha-token", async (req, res) => {
    const { reCAPTCHA_TOKEN } = req.body;
    const secret = process.env.RECAPTCHA_SECRET_KEY;

    if (!secret) {
      console.error("RECAPTCHA_SECRET_KEY is not configured");
      return res
        .status(500)
        .json({ success: false, msg: "Verification is unavailable" });
    }

    try {
      const response = await axios.post(
        "https://www.google.com/recaptcha/api/siteverify",
        new URLSearchParams({ secret, response: reCAPTCHA_TOKEN }).toString(),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
      );

      const verified = Boolean(response.data && response.data.success);

      return res.json({
        success: verified,
        message: verified ? "Verified" : "Rejected",
        verificationInfo: response.data,
      });
    } catch (err) {
      console.error(err.message);
      return res.json({
        success: false,
        msg: "Error verifying that you are not a robot",
      });
    }
  });

  router.get(
    "/students",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      const { section } = req.query;
      console.log("(students) fetch", req.query);

      try {
        const db = await connectToDB();
        const sectionsCollection = db.collection(
          `${req.user.schoolYear}.sections`
        );
        const sectionDoc = await sectionsCollection.findOne(
          { section },
          { projection: { students: 1, _id: 0 } }
        );

        const students = sectionDoc.students;

        if (sectionDoc) {
          res.json({ success: true, msg: "Students fetched", students });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        res.json({ success: false, msg: "An error occured" });
        console.log("Failed to fetch students");
        console.error(err);
      }
    }
  );

  router.get(
    "/subjects",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      const { section, _id } = req.query;
      console.log("(subjects) fetch", req.query);

      try {
        const db = await connectToDB();
        const sectionsCollection = db.collection(
          `${req.user.schoolYear}.sections`
        );
        const sectionDoc = await sectionsCollection.findOne(
          { section, students: { $elemMatch: { _id: new ObjectId(_id) } } },
          { projection: { subjects: 1, _id: 0, "students.$": 1, adviser: 1 } }
        );

        console.log("sectionDoc", sectionDoc);
        const subjects = sectionDoc.subjects;

        if (sectionDoc) {
          res.json({
            success: true,
            msg: "Subjects fetched",
            subjects,
            student: sectionDoc.students[0],
            adviser: sectionDoc?.adviser ? sectionDoc.adviser : null,
          });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        res.json({ success: false, msg: "An error occured" });
        console.log("Failed to fetch subjects");
        console.error(err);
      }
    }
  );

  router.get(
    "/report-card",
    passport.authenticate("user", { session: false, failureRedirect: "/auth" }),
    syncHandler,
    async (req, res, next) => {
      const { _id, section } = req.query;
      console.log("(report-card) fetch", req.query);

      if (req.user.role === "admin" && req.user.nonTeaching) {
        res.json({ success: false, msg: "Unauthorized" });
        return;
      } else if (req.user.role === "student" && _id !== String(req.user._id)) {
        res.json({ success: false, msg: "Unauthorized" });
        return;
      }

      try {
        const db = await connectToDB();

        const reportCardsCollection = db.collection(
          `${req.user.schoolYear}.${section}.reportCards`
        );

        const reportCardDoc = await reportCardsCollection.findOne({
          studentId: new ObjectId(_id),
        });

        let reportCard;

        if (reportCardDoc) {
          reportCard = reportCardDoc.reportCard;
        } else {
          reportCard = null;
        }

        console.log("reportCard", reportCard);

        res.json({ success: true, msg: "Report card fetched", reportCard });
      } catch (err) {
        res.json({ success: false, msg: "An error occured" });
        console.log("Failed to fetch report card");
        console.error(err);
      }
    }
  );

  router.post(
    "/report-card",
    passport.authenticate("teaching", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("post /report-card");
      const user = req.user;
      const { studentId, reportCard, section } = req.body;

      try {
        const db = await connectToDB();
        const reportCardsCollection = db.collection(
          `${user.schoolYear}.${section}.reportCards`
        );

        const upsertResult = await reportCardsCollection.updateOne(
          { studentId: new ObjectId(studentId) },
          { $set: { reportCard: reportCard } },
          { upsert: true }
        );

        if (!upsertResult.modifiedCount && !upsertResult.upsertedCount) {
          res.json({ success: false, msg: "An error occured" });
        } else {
          res.json({ success: true, msg: "Report card updated" });
        }
      } catch (err) {
        console.log("Failed to post report card");
        res.json({ success: false, msg: "An error occured" });
        next(err);
      }
    }
  );

  const lessonAttachmentsStorage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, path.resolve("./client/public/lessons/attachments"));
    },
    filename: function (req, file, cb) {
      cb(
        null,
        `${extractFileName(
          file.originalname
        )}_${getCurrentDateTimeString()}.${getFileExtension(file.originalname)}`
      );
    },
  });

  const uploadLessonAttachments = multer({
    storage: lessonAttachmentsStorage,
    limits: { fieldSize: 100 * 1024 * 1024 },
  });

  router.post(
    "/lessons",
    passport.authenticate("teaching", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    uploadLessonAttachments.array("attachments"),
    async (req, res, next) => {
      console.log("post /lessons");
      if (req instanceof multer.MulterError) {
        res.json({ success: false, msg: req.message });
        return;
      }

      const { title, subject, body } = req.body;

      let author = {
        _id: req.user._id,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        hasProfilePic: req.user.hasProfilePic,
      };

      if (req.user.ext) {
        author = { ...author, ext: req.user.ext };
      }

      let doc = {
        title,
        body,
        subject: subject,
        author,
      };

      if (req.files && Array.isArray(req.files) && req.files.length !== 0) {
        const lessonAttachmentsFilenames = req.files.map((obj) => obj.filename);
        doc = { ...doc, attachments: lessonAttachmentsFilenames };
      } else {
        doc = { ...doc, attachments: [] };
      }

      try {
        const db = await connectToDB();
        const lessonsCollections = db.collection(`${subject}.lessons`);

        const insertResult = await lessonsCollections.insertOne(doc);

        if (insertResult.insertedId) {
          res.json({ success: true, msg: "Lesson added" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error adding lesson");
        console.error(err);
        res.json({ success: false, msg: "Error adding lesson" });
      }
    }
  );

  router.get(
    "/lessons",
    passport.authenticate("user", { session: false }),
    async (req, res, next) => {
    const { subject } = req.query;

    try {
      const db = await connectToDB();
      const lessonsCollection = db.collection(`${subject}.lessons`);
      const lessons = await lessonsCollection
        .find({}, { projection: { title: 1, author: 1 } })
        .toArray();

      if (Array.isArray(lessons)) {
        res.json({
          success: true,
          msg: "Lessons fetched",
          lessons,
        });
      } else {
        console.error(`Error ${lessons?.code}: ${lessons?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.log("Error fetching lessons");
      console.error(err);
      res.json({ success: false, msg: "Error fetching lessons" });
    }
  });
  router.get(
    "/lesson",
    passport.authenticate("user", { session: false }),
    async (req, res, next) => {
    const { subject, _id } = req.query;

    console.log("(lesson) fetch", req.query);

    try {
      const db = await connectToDB();
      const lessonsCollection = db.collection(`${subject}.lessons`);
      const lesson = await lessonsCollection.findOne({
        _id: new ObjectId(_id),
      });

      if (lesson) {
        res.json({
          success: true,
          msg: "Lessons fetched",
          lesson,
        });
      } else {
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.log("Error fetching lesson");
      console.error(err);
      res.json({ success: false, msg: "Error fetching lesson" });
    }
  });

  router.delete(
    "/lessons",
    passport.authenticate("teaching", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    async (req, res, next) => {
      console.log("delete /lessons");
      const { _id, userId, subject } = req.query;
      console.log(`(delete lesson)`, req.query);

      try {
        const db = await connectToDB();
        const lessonsCollection = db.collection(`${subject}.lessons`);

        const lessonDoc = await lessonsCollection.findOne(
          { _id: new ObjectId(_id) },
          { projection: { _id: 0, attachments: 1 } }
        );
        if (!lessonDoc) {
          res.json({ success: true, msg: "Lesson already deleted" });
          return;
        }

        for (const attachmentFilename of lessonDoc.attachments) {
          fs.unlink(
            path.resolve(
              `./client/public/lessons/attachments/${attachmentFilename}`
            ),
            (err) => {
              if (err) {
                console.error(err);
                console.log(
                  `Failed to delete lesson attachment ${attachmentFilename}`
                );
                res.json({ success: false, msg: "An error occured" });
                return;
              }
            }
          );
        }

        const deleteResult = await lessonsCollection.deleteOne({
          _id: new ObjectId(_id),
          "author._id": new ObjectId(userId),
        });

        if (deleteResult.deletedCount) {
          res.json({ success: true, msg: "Lesson deleted" });
        } else {
          res.json({ success: false, msg: "An error occured" });
        }
      } catch (err) {
        console.log("Error deleting lesson");
        console.error(err);
        res.json({ success: false, msg: "An error occured" });
      }
    }
  );

  router.patch(
    "/lessons",
    passport.authenticate("teaching", {
      session: false,
      failureRedirect: "/auth",
    }),
    syncHandler,
    uploadLessonAttachments.array("attachments"),
    async (req, res, next) => {
      console.log("patch /lessons");
      if (req instanceof multer.MulterError) {
        res.json({ success: false, msg: req.message });
        return;
      }

      const { title, subject, body, _id } = req.body;
      let { attachmentsToBeDeleted } = req.body;

      if (attachmentsToBeDeleted) {
        attachmentsToBeDeleted = JSON.parse(attachmentsToBeDeleted);
      } else {
        attachmentsToBeDeleted = null;
      }

      try {
        const db = await connectToDB();

        let attachmentsFilenames;

        if (req.files && Array.isArray(req.files) && req.files.length !== 0) {
          attachmentsFilenames = req.files.map((obj) => obj.filename);
        }

        const lessonsCollection = db.collection(`${subject}.lessons`);

        let updateResult;
        let updateResultPush;
        let updateResultPull;
        let pushAndPull = false;

        let query = { _id: new ObjectId(_id) };

        let update = { $set: { title, body, subject } };

        if (
          attachmentsToBeDeleted &&
          attachmentsToBeDeleted.length !== 0 &&
          attachmentsFilenames &&
          attachmentsFilenames.length !== 0
        ) {
          pushAndPull = true;
          const updatePull = {
            ...update,
            $pull: { attachments: { $in: attachmentsToBeDeleted } },
          };
          updateResultPull = await lessonsCollection.updateOne(
            query,
            updatePull
          );

          const updatePush = {
            ...update,
            $push: { attachments: { $each: attachmentsFilenames } },
          };
          updateResultPush = await lessonsCollection.updateOne(
            query,
            updatePush
          );
        } else if (
          attachmentsToBeDeleted &&
          attachmentsToBeDeleted.length !== 0
        ) {
          update = {
            ...update,
            $pull: { attachments: { $in: attachmentsToBeDeleted } },
          };
        } else if (attachmentsFilenames && attachmentsFilenames.length !== 0) {
          update = {
            ...update,
            $push: { attachments: { $each: attachmentsFilenames } },
          };
        }

        if (!pushAndPull) {
          updateResult = await lessonsCollection.updateOne(query, update);
        }

        if (attachmentsToBeDeleted && attachmentsToBeDeleted.length !== 0) {
          for (const attachmentFilename of attachmentsToBeDeleted) {
            fs.unlink(
              path.resolve(
                `./client/public/lessons/attachments/${attachmentFilename}`
              ),
              (err) => {
                if (err) {
                  console.error(err);
                  res.json({ success: false, msg: "An error occured" });
                  console.log(
                    `Failed to delete lesson attachment ${attachmentFilename}`
                  );
                  return;
                }
              }
            );
          }
        }

        res.json({ success: true, msg: "Lesson updated successfully" });
      } catch (err) {
        console.log("Error updating lesson");
        console.error(err);
        res.json({ success: false, msg: "Error updating lesson" });
      }
    }
  );
} catch (err) {
  logger.error(err.message, { error: err });
}

module.exports = router;
