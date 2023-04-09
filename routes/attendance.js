const router = require("express").Router();
const passport = require("passport");
const { DateTime, IANAZone } = require("luxon");
const phTimeZone = IANAZone.create("Asia/Manila");
require("dotenv").config();
const { connectToDB } = require("../config/database");
const { ObjectId } = require("mongodb");
const {
  getSchoolDays,
  isSchoolDay,
  getSchoolDaysCount,
  isWeekday,
  isPeriodExcluded,
} = require("../lib/services");
const { syncHandler } = require("../lib/middlewares");
const { iterateDates, isSameDate } = require("../lib/utils");

router.post(
  "/exclusions",
  passport.authenticate("educators", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    try {
      const { title, start, end } = req.body;

      console.log("post exclusion", req.body);

      const db = await connectToDB();
      const attendanceExclusionsCollection = db.collection(
        `${req.user.schoolYear}.attendance.exclusions`
      );
      const attendanceSettingsCollection = db.collection(
        `${req.user.schoolYear}.attendance.settings`
      );

      const startDate = DateTime.fromJSDate(new Date(start), {
        zone: phTimeZone,
      }).toJSDate();
      let endDate;

      if (end) {
        endDate = DateTime.fromJSDate(new Date(end), {
          zone: phTimeZone,
        }).toJSDate();
      }

      if (await isPeriodExcluded(startDate, endDate, req.user.schoolYear)) {
        res.json({
          success: false,
          msg: "The period inputted is already excluded",
        });
        return;
      }

      const initializedDoc = await attendanceSettingsCollection.findOne(
        { name: "initialized" },
        { projection: { value: 1, _id: 0 } }
      );
      const isInitialized = initializedDoc.value;

      if (isInitialized) {
        const attendanceCollection = db.collection(
          `${req.user.schoolYear}.attendance`
        );
        const usersCollection = db.collection("users");
        const users = await usersCollection
          .find(
            {
              $or: [
                { role: "student" },
                { role: { $in: ["admin", "superadmin"] }, approved: true },
              ],
            },
            { projection: { _id: 1 } }
          )
          .toArray();

        const userIds = users.map((user) => user._id);

        if (end) {
          const updateUsersAttendanceResult =
            await attendanceCollection.updateMany(
              { userId: { $in: userIds } },
              {
                $pull: {
                  attendance: {
                    start: { $gte: startDate, $lte: endDate },
                  },
                },
              }
            );

          // if (!updateUsersAttendanceResult.modifiedCount) {
          //   res.json({ success: false, msg: "An error occured" });
          //   console.log(`Failed to update attendance records of users`);
          //   return;
          // }
        } else {
          const dayCopy1After = new Date(startDate);
          const dayCopy2Before = new Date(startDate);
          dayCopy1After.setDate(dayCopy1After.getDate() + 1);
          dayCopy2Before.setDate(dayCopy2Before.getDate() - 1);

          const updateUsersAttendanceResult =
            await attendanceCollection.updateMany(
              { userId: { $in: userIds } },
              {
                $pull: {
                  attendance: {
                    start: { $gt: dayCopy2Before, $lt: dayCopy1After },
                  },
                },
              }
            );

          // if (!updateUsersAttendanceResult.modifiedCount) {
          //   res.json({ success: false, msg: "An error occured" });
          //   console.log(`Failed to update attendance records of users`);
          //   return;
          // }
        }
      }

      const doc = {
        title,
        start: DateTime.fromJSDate(new Date(start), {
          zone: phTimeZone,
        }).toJSDate(),
      };

      if (end) {
        doc.end = DateTime.fromJSDate(new Date(end), {
          zone: phTimeZone,
        }).toJSDate();
      }

      const insertResult = await attendanceExclusionsCollection.insertOne(doc);

      if (insertResult.insertedId) {
        if (isInitialized) {
          const rangeDoc = await attendanceSettingsCollection.findOne(
            { name: "range" },
            { projection: { value: 1, _id: 0 } }
          );
          const range = rangeDoc.value;

          const updateTotalSchoolDaysResult =
            await attendanceSettingsCollection.updateOne(
              { name: "totalSchoolDays" },
              {
                $set: {
                  value: await getSchoolDaysCount(req.user.schoolYear, range),
                },
              }
            );
        }

        res.json({ success: true, msg: "Exclusion added" });
      } else {
        res.json({ success: false, msg: "An error occured" });
      }
    } catch (err) {
      console.log("Error adding exclusion");
      console.error(err);
      res.json({ succes: false, msg: "An error occured" });
    }
  }
);

router.get(
  "/exclusions",
  passport.authenticate("educators", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    const { start, end } = req.query;

    console.log("(exclusions) fetch", req.query);

    try {
      const db = await connectToDB();
      const attendanceExclusionsCollection = db.collection(
        `${req.user.schoolYear}.attendance.exclusions`
      );

      const exclusions = await attendanceExclusionsCollection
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

      res.json({ success: true, exclusions });
    } catch (err) {
      console.log("Failed to fetch exclusions");
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.delete(
  "/exclusions",
  passport.authenticate("educators", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    const { _id } = req.query;

    try {
      const db = await connectToDB();

      const exclusionsCollection = db.collection(
        `${req.user.schoolYear}.attendance.exclusions`
      );

      const exclusionDoc = await exclusionsCollection.findOne(
        {
          _id: new ObjectId(_id),
        },
        { projection: { start: 1, end: 1, _id: 0 } }
      );
      if (!exclusionDoc) {
        res.json({
          success: false,
          msg: "Exclusion already deleted. Please refresh the page.",
        });
        return;
      }

      const attendanceSettingsCollection = db.collection(
        `${req.user.schoolYear}.attendance.settings`
      );

      const initializedDoc = await attendanceSettingsCollection.findOne(
        { name: "initialized" },
        { projection: { value: 1, _id: 0 } }
      );
      const isInitialized = initializedDoc.value;

      const rangeDoc = await attendanceSettingsCollection.findOne(
        { name: "range" },
        { projection: { value: 1, _id: 0 } }
      );
      const range = rangeDoc.value;

      if (isInitialized) {
        const attendanceCollection = db.collection(
          `${req.user.schoolYear}.attendance`
        );

        const usersCollection = db.collection("users");
        const users = await usersCollection
          .find(
            {
              $or: [
                { role: "student" },
                { role: { $in: ["admin", "superadmin"] }, approved: true },
              ],
            },
            { projection: { _id: 1 } }
          )
          .toArray();

        const userIds = users.map((user) => user._id);

        const exclusionDocs = await exclusionsCollection.find({}).toArray();
        if (exclusionDoc.end) {
          const dates = iterateDates(exclusionDoc.start, exclusionDoc.end);
          const records = [];

          for (let i = 0; i < dates.length; i++) {
            if (
              isWeekday(dates[i]) &&
              range.start <= dates[i] &&
              dates[i] <= range.end
            ) {
              records.push({ title: "absent", start: dates[i] });
            }
          }

          const updateUsersAttendanceResult =
            await attendanceCollection.updateMany(
              { userId: { $in: userIds } },
              {
                $push: {
                  attendance: { $each: records },
                },
              }
            );

          if (!updateUsersAttendanceResult.modifiedCount) {
            res.json({ success: false, msg: "An error occured" });
            console.log(`Failed to update attendance records of users`);
            return;
          }
        } else {
          if (
            isWeekday(exclusionDoc.start) &&
            range.start <= exclusionDoc.start &&
            exclusionDoc.start <= range.end
          ) {
            console.log("what is pushed", {
              title: "absent",
              start: exclusionDoc.start,
            });
            const updateUsersAttendanceResult =
              await attendanceCollection.updateMany(
                { userId: { $in: userIds } },
                {
                  $push: {
                    attendance: { title: "absent", start: exclusionDoc.start },
                  },
                }
              );

            if (!updateUsersAttendanceResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log(`Failed to update attendance records of users`);
              return;
            }
          }
        }
      }

      const deleteResult = await exclusionsCollection.deleteOne({
        _id: new ObjectId(_id),
      });

      if (deleteResult.deletedCount) {
        if (isInitialized) {
          const updateTotalSchoolDaysResult =
            await attendanceSettingsCollection.updateOne(
              { name: "totalSchoolDays" },
              {
                $set: {
                  value: await getSchoolDaysCount(req.user.schoolYear, range),
                },
              }
            );
        }

        res.json({ success: true, msg: "Exclusion deleted" });
      } else {
        res.json({ success: false, msg: "Exclusion already deleted" });
      }
    } catch (err) {
      console.log("Error deleting exclusion");
      console.error(err);
      res.json({ succes: false, msg: "Error deleting exclusion" });
    }
  }
);

router.post(
  "/settings",
  passport.authenticate("educators", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    const { from, to } = req.body;

    const currentDate = DateTime.local().setZone(phTimeZone).toJSDate();
    console.log("post attendance setting", req.body);

    try {
      const db = await connectToDB();
      const attendanceSettingsCollection = db.collection(
        `${req.user.schoolYear}.attendance.settings`
      );

      const attendanceExclusionsCollection = db.collection(
        `${req.user.schoolYear}.attendance.exclusions`
      );

      const exclusionDocs = await attendanceExclusionsCollection
        .find({})
        .toArray();

      const schoolDays = await getSchoolDays(
        req.user.schoolYear,
        {
          start: DateTime.fromJSDate(new Date(from), {
            zone: phTimeZone,
          }).toJSDate(),
          end: DateTime.fromJSDate(new Date(to), {
            zone: phTimeZone,
          }).toJSDate(),
        },
        exclusionDocs
      );
      //   console.log("schoolDays", schoolDays.length, schoolDays);

      const initializedDoc = await attendanceSettingsCollection.findOne(
        { name: "initialized" },
        { projection: { value: 1, _id: 0 } }
      );
      const isInitialized = initializedDoc.value;

      const attendanceCollection = db.collection(
        `${req.user.schoolYear}.attendance`
      );

      if (isInitialized) {
        const rangeDoc = await attendanceSettingsCollection.findOne(
          { name: "range" },
          { projection: { value: 1, _id: 0 } }
        );
        const range = rangeDoc.value;

        const newFromDate = DateTime.fromJSDate(new Date(from), {
          zone: phTimeZone,
        }).toJSDate();

        const newToDate = DateTime.fromJSDate(new Date(to), {
          zone: phTimeZone,
        }).toJSDate();

        const sameFromDate = isSameDate(newFromDate, range.start);
        const sameToDate = isSameDate(newToDate, range.end);

        if (sameFromDate && sameToDate) {
          res.json({
            success: true,
            msg: "No changes detected",
          });
          return;
        }

        const usersCollection = db.collection("users");
        const users = await usersCollection
          .find(
            {
              $or: [
                { role: "student" },
                { role: { $in: ["admin", "superadmin"] }, approved: true },
              ],
            },
            { projection: { _id: 1 } }
          )
          .toArray();

        const userIds = users.map((user) => user._id);

        if (!sameFromDate) {
          if (newFromDate < range.start) {
            const dates = iterateDates(newFromDate, range.start);
            const records = [];
            for (let i = 0; i < dates.length - 1; i++) {
              if (
                await isSchoolDay(dates[i], req.user.schoolYear, exclusionDocs)
              ) {
                records.push({ title: "absent", start: dates[i] });
              }
            }
            const updateUsersAttendanceResult =
              await attendanceCollection.updateMany(
                { userId: { $in: userIds } },
                { $push: { attendance: { $each: records } } }
              );

            if (!updateUsersAttendanceResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log(`Failed to update attendance records of users`);
              return;
            }
          } else {
            const updateUsersAttendanceResult =
              await attendanceCollection.updateMany(
                { userId: { $in: userIds } },
                {
                  $pull: { attendance: { start: { $lt: newFromDate } } },
                }
              );

            if (!updateUsersAttendanceResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log(`Failed to update attendance records of users`);
              return;
            }
          }
        }

        if (!sameToDate) {
          if (newToDate < range.end) {
            const updateUsersAttendanceResult =
              await attendanceCollection.updateMany(
                { userId: { $in: userIds } },
                {
                  $pull: { attendance: { start: { $gt: newToDate } } },
                }
              );

            if (!updateUsersAttendanceResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log(`Failed to update attendance records of users`);
              return;
            }
          } else {
            const dates = iterateDates(range.end, newToDate);
            const records = [];
            for (let i = 1; i < dates.length; i++) {
              if (
                await isSchoolDay(dates[i], req.user.schoolYear, exclusionDocs)
              ) {
                records.push({ title: "absent", start: dates[i] });
              }
            }
            const updateUsersAttendanceResult =
              await attendanceCollection.updateMany(
                { userId: { $in: userIds } },
                { $push: { attendance: { $each: records } } }
              );

            if (!updateUsersAttendanceResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log(`Failed to update attendance records of users`);
              return;
            }
          }
        }
      } else {
        const usersCollection = db.collection("users");
        const users = await usersCollection
          .find(
            {
              $or: [
                { role: "student" },
                { role: { $in: ["admin", "superadmin"] }, approved: true },
              ],
            },
            { projection: { _id: 1 } }
          )
          .toArray();

        const userIds = users.map((user) => user._id);
        const initialDocs = [];

        for (let userId of userIds) {
          initialDocs.push({
            userId,
            attendance: schoolDays.map((schoolDay) => {
              return { title: "absent", start: schoolDay };
            }),
          });
        }

        const insertResult = await attendanceCollection.insertMany(initialDocs);

        if (!insertResult.insertedCount) {
          res.json({ success: false, msg: "An error occured" });
          console.log("Failed to initialize attendance records");
          return;
        }

        const updateInitializedVariableResult =
          await attendanceSettingsCollection.updateOne(
            { name: "initialized" },
            { $set: { value: true } }
          );
        if (!updateInitializedVariableResult.modifiedCount) {
          console.log("Error updating `initialized` variable");
          res.json({ success: false, msg: "An error occured" });
          return;
        }
      }

      const upsertResult = await attendanceSettingsCollection.updateOne(
        { name: "range" },
        {
          $set: {
            value: {
              start: DateTime.fromJSDate(new Date(from), {
                zone: phTimeZone,
              }).toJSDate(),
              end: DateTime.fromJSDate(new Date(to), {
                zone: phTimeZone,
              }).toJSDate(),
            },
          },
        },
        { upsert: true }
      );

      if (!upsertResult.modifiedCount && !upsertResult.upsertedCount) {
        res.json({ success: false, msg: "An error occured" });
      }

      const updateTotalSchoolDaysVariableResult =
        await attendanceSettingsCollection.updateOne(
          { name: "totalSchoolDays" },
          { $set: { value: schoolDays.length } },
          { upsert: true }
        );
      //   if (
      //     !updateTotalSchoolDaysVariableResult.modifiedCount &&
      //     !updateTotalSchoolDaysVariableResult.upsertedCount
      //   ) {
      //     console.log("Error updating `totalSchoolDays` variable");
      //     res.json({ success: false, msg: "An error occured" });
      //     return;
      //   }

      //   const updateFinishedSchoolDaysVariableResult =
      //     await attendanceSettingsCollection.updateOne(
      //       { name: "finishedSchoolDays" },
      //       {
      //         $set: {
      //           value: schoolDays.filter((schoolDay) => schoolDay <= currentDate)
      //             .length,
      //         },
      //       },
      //       { upsert: true }
      //     );
      //   if (
      //     !updateFinishedSchoolDaysVariableResult.modifiedCount &&
      //     !updateFinishedSchoolDaysVariableResult.upsertedCount
      //   ) {
      //     console.log("Error updating `finishedSchoolDays` variable");
      //     res.json({ success: false, msg: "An error occured" });
      //     return;
      //   }

      if (upsertResult.modifiedCount || upsertResult.upsertedCount) {
        res.json({ success: true, msg: "Settings updated" });
      }
    } catch (err) {
      console.log("Error updating attendance settings");
      console.error(err);
      res.json({ succes: false, msg: "An error occured" });
    }
  }
);

router.get(
  "/settings",
  passport.authenticate("educators", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    console.log("(settings) fetch");

    try {
      const db = await connectToDB();
      const attendanceSettingsCollection = db.collection(
        `${req.user.schoolYear}.attendance.settings`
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

        res.json({ success: true, range: rangeDoc.value });
      } else {
        res.json({ success: true, msg: "Settings not yet initialized" });
      }
    } catch (err) {
      console.log("Failed to fetch attendance settings");
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.get(
  "/status",
  passport.authenticate("user", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    console.log("(attendance status) fetch");

    const currentDate = DateTime.local().setZone(phTimeZone).toJSDate();

    try {
      const db = await connectToDB();
      const attendanceSettingsCollection = db.collection(
        `${req.user.schoolYear}.attendance.settings`
      );
      const initializedDoc = await attendanceSettingsCollection.findOne(
        { name: "initialized" },
        { projection: { _id: 0, value: 1 } }
      );
      const isInitialized = initializedDoc.value;
      if (isInitialized) {
        const totalSchoolDaysDoc = await attendanceSettingsCollection.findOne(
          { name: "totalSchoolDays" },
          { projection: { _id: 0, value: 1 } }
        );
        const totalSchoolDays = totalSchoolDaysDoc.value;
        const rangeDoc = await attendanceSettingsCollection.findOne(
          { name: "range" },
          { projection: { _id: 0, value: 1 } }
        );
        const range = rangeDoc.value;

        const schoolDays = await getSchoolDays(req.user.schoolYear, range);

        res.json({
          success: true,
          isInitialized,
          totalSchoolDays,
          finishedSchoolDays: schoolDays.filter(
            (schoolDay) => schoolDay <= currentDate
          ).length,
        });
      } else {
        res.json({ success: true, isInitialized });
      }
    } catch (err) {
      console.log("Failed to fetch attendance status");
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.get(
  "/overview",
  passport.authenticate("user", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    try {
      const { type, section } = req.query;

      console.log("(attendance overview) fetch", req.query);

      const currentDate = DateTime.fromJSDate(new Date("2023-04-10"), {
        zone: phTimeZone,
      }).toJSDate();

      //   const currentDate = DateTime.local().setZone(phTimeZone).toJSDate();

      const dayCopy1After = new Date(currentDate);
      const dayCopy2Before = new Date(currentDate);
      dayCopy1After.setDate(dayCopy1After.getDate() + 1);
      dayCopy2Before.setDate(dayCopy2Before.getDate() - 1);

      const db = await connectToDB();
      const attendanceCollection = db.collection(
        `${req.user.schoolYear}.attendance`
      );
      if (type === "section") {
        const sectionsCollection = db.collection(
          `${req.user.schoolYear}.sections`
        );
        const sectionDoc = await sectionsCollection.findOne(
          { section },
          { projection: { students: 1, _id: 0, adviser: 1 } }
        );

        let userIds = [];
        if (sectionDoc?.students) {
          userIds = sectionDoc.students.map((studentObj) => studentObj._id);
        }

        if (sectionDoc?.adviser) {
          userIds = [...userIds, sectionDoc.adviser._id];
        }

        // if (!sectionDoc) {
        //   res.json({ success: false, msg: "An error occured" });
        //   console.log("Failed to fetch sectionDoc");
        //   return;
        // }

        let attendanceRecords = [];

        if (userIds.length !== 0) {
          attendanceRecords = await attendanceCollection
            .find(
              {
                userId: { $in: userIds },
                attendance: {
                  $elemMatch: {
                    start: { $gt: dayCopy2Before, $lt: dayCopy1After },
                  },
                },
              },
              { projection: { userId: 1, _id: 0, "attendance.$": 1 } }
            )
            .toArray();
        }

        res.json({
          success: true,
          users: sectionDoc?.students ? sectionDoc.students : [],
          attendanceRecords,
          adviser: sectionDoc?.adviser,
        });
      } else if (["teaching", "nonTeaching", "superadmin"].includes(type)) {
        const usersCollection = db.collection("users");
        let query = { approved: true, role: "admin" };
        if (type === "teaching") {
          query = { ...query, nonTeaching: false };
        } else if (type === "nonTeaching") {
          query = { ...query, nonTeaching: true };
        } else if (type === "superadmin") {
          query = { ...query, role: "superadmin" };
        }

        const users = await usersCollection.find(query).toArray();
        const userIds = users.map((userObj) => userObj._id);

        const attendanceRecords = await attendanceCollection
          .find(
            {
              userId: { $in: userIds },
              attendance: {
                $elemMatch: {
                  start: { $gt: dayCopy2Before, $lt: dayCopy1After },
                },
              },
            },
            { projection: { userId: 1, _id: 0, "attendance.$": 1 } }
          )
          .toArray();

        res.json({
          success: true,
          users,
          attendanceRecords,
        });
      }
    } catch (err) {
      console.log("Failed to fetch attendance overview");
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

module.exports = router;
