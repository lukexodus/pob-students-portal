const router = require("express").Router();
const passport = require("passport");
require("dotenv").config();
const { connectToDB } = require("../config/database");
const { mayReadOwnRecord } = require("../lib/readScope");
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
    console.log("post /exclusions");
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

      const startDate = new Date(start);
      let endDate;

      if (end) {
        endDate = new Date(end);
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

        if (!Array.isArray(users)) {
          console.error(`Error ${users?.code}: ${users?.errmsg}`);
          res.json({ success: false, msg: "An error occured" });
          return;
        }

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

          if (!updateUsersAttendanceResult.modifiedCount) {
            res.json({ success: false, msg: "An error occured" });
            console.log(`Failed to update attendance records of users`);
            return;
          }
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

          if (!updateUsersAttendanceResult.modifiedCount) {
            res.json({ success: false, msg: "An error occured" });
            console.log(`Failed to update attendance records of users`);
            return;
          }
        }
      }

      const doc = {
        title,
        start: new Date(start),
      };

      if (end) {
        doc.end = new Date(end);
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
      res.json({ success: false, msg: "An error occured" });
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
    let { start, end } = req.query;

    start = new Date(start);

    end = new Date(end);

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
              $and: [{ start: { $gte: start } }, { start: { $lte: end } }],
            },
            {
              $and: [{ end: { $gte: start } }, { end: { $lte: end } }],
            },
            {
              start: { $lte: start },
              end: { $gte: start },
            },
          ],
        })
        .toArray();

      if (!Array.isArray(exclusions)) {
        console.error(`Error ${exclusions?.code}: ${exclusions?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
        return;
      }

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
    console.log("delete /exclusions");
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

        if (!Array.isArray(users)) {
          console.error(`Error ${users?.code}: ${users?.errmsg}`);
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        const userIds = users.map((user) => user._id);

        // const exclusionDocs = await exclusionsCollection.find({}).toArray();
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
      res.json({ success: false, msg: "Error deleting exclusion" });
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
    console.log("post /settings");
    const { from, to } = req.body;

    const currentDate = new Date();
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

      if (!Array.isArray(exclusionDocs)) {
        console.error(`Error ${exclusionDocs?.code}: ${exclusionDocs?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      const schoolDays = await getSchoolDays(
        req.user.schoolYear,
        {
          start: new Date(from),
          end: new Date(to),
        },
        exclusionDocs
      );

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

        const newFromDate = new Date(from);

        const newToDate = new Date(to);

        if (newFromDate > newToDate) {
          res.json({
            success: false,
            msg: "`To` date is earlier than `from` date",
          });
          return;
        }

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

        if (!Array.isArray(users)) {
          console.error(`Error ${users?.code}: ${users?.errmsg}`);
          res.json({ success: false, msg: "An error occured" });
          return;
        }

        const userIds = users.map((user) => user._id);

        if (newFromDate >= range.end || newToDate <= range.start) {
          if (newFromDate >= range.end) {
            const dates = iterateDates(newFromDate, newToDate);
            const records = [];
            for (let i = 0; i < dates.length; i++) {
              if (
                await isSchoolDay(dates[i], req.user.schoolYear, exclusionDocs)
              ) {
                records.push({ title: "absent", start: dates[i] });
              }
            }

            const updateUsersAttendancePullResult =
              await attendanceCollection.updateMany(
                { userId: { $in: userIds } },
                {
                  $pull: { attendance: { start: { $lte: newFromDate } } },
                }
              );

            if (!updateUsersAttendancePullResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log(
                `Failed to update attendance records of users (pull)`
              );
              return;
            }
            const updateUsersAttendancePushResult =
              await attendanceCollection.updateMany(
                { userId: { $in: userIds } },
                {
                  $push: { attendance: { $each: records } },
                }
              );

            if (!updateUsersAttendancePushResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log(
                `Failed to update attendance records of users (push)`
              );
              return;
            }
          } else if (newToDate <= range.start) {
            const dates = iterateDates(newFromDate, newToDate);
            const records = [];
            for (let i = 0; i < dates.length; i++) {
              if (
                await isSchoolDay(dates[i], req.user.schoolYear, exclusionDocs)
              ) {
                records.push({ title: "absent", start: dates[i] });
              }
            }
            const updateUsersAttendancePullResult =
              await attendanceCollection.updateMany(
                { userId: { $in: userIds } },
                {
                  $pull: { attendance: { start: { $gte: newToDate } } },
                }
              );

            if (!updateUsersAttendancePullResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log(
                `Failed to update attendance records of users (pull)`
              );
              return;
            }

            const updateUsersAttendancePushResult =
              await attendanceCollection.updateMany(
                { userId: { $in: userIds } },
                {
                  $push: { attendance: { $each: records } },
                }
              );

            if (!updateUsersAttendancePushResult.modifiedCount) {
              res.json({ success: false, msg: "An error occured" });
              console.log(
                `Failed to update attendance records of users (push)`
              );
              return;
            }
          }
        } else {
          if (!sameFromDate) {
            if (newFromDate < range.start) {
              const dates = iterateDates(newFromDate, range.start);
              const records = [];
              for (let i = 0; i < dates.length - 1; i++) {
                if (
                  await isSchoolDay(
                    dates[i],
                    req.user.schoolYear,
                    exclusionDocs
                  )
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
                  await isSchoolDay(
                    dates[i],
                    req.user.schoolYear,
                    exclusionDocs
                  )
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

        if (!Array.isArray(users)) {
          console.error(`Error ${users?.code}: ${users?.errmsg}`);
          res.json({ success: false, msg: "An error occured" });
          return;
        }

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
              start: new Date(from),
              end: new Date(to),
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
      res.json({ success: false, msg: "An error occured" });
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

    const currentDate = new Date();

    const dayCopy1After = new Date(currentDate);
    const dayCopy2Before = new Date(currentDate);
    dayCopy1After.setDate(dayCopy1After.getDate() + 1);
    dayCopy1After.setHours(8, 0, 0, 0);
    dayCopy2Before.setDate(dayCopy2Before.getDate() - 1);
    dayCopy2Before.setHours(8, 0, 0, 0);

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

        const payload = {
          success: true,
          isInitialized,
          totalSchoolDays,
          finishedSchoolDays: schoolDays.filter(
            (schoolDay) => schoolDay <= currentDate
          ).length,
        };

        let todayIsSchoolDay = false;
        for (const date of schoolDays) {
          todayIsSchoolDay = isSameDate(date, currentDate);
          if (todayIsSchoolDay) {
            break;
          }
        }
        if (todayIsSchoolDay) {
          const attendanceCollection = db.collection(
            `${req.user.schoolYear}.attendance`
          );
          const userAttendanceRecord = await attendanceCollection.findOne(
            {
              userId: req.user._id,
              attendance: {
                $elemMatch: {
                  start: { $gt: dayCopy2Before, $lt: dayCopy1After },
                },
              },
            },
            { projection: { _id: 0, "attendance.$": 1 } }
          );
          payload.todayRecord = userAttendanceRecord.attendance[0];
        }
        payload.todayIsSchoolDay = todayIsSchoolDay;

        res.json(payload);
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

      const currentDate = new Date();

      const dayCopy1After = new Date(currentDate);
      const dayCopy2Before = new Date(currentDate);
      dayCopy1After.setDate(dayCopy1After.getDate() + 1);
      dayCopy1After.setHours(8, 0, 0, 0);
      dayCopy2Before.setDate(dayCopy2Before.getDate() - 1);
      dayCopy2Before.setHours(8, 0, 0, 0);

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

          if (!Array.isArray(attendanceRecords)) {
            console.error(
              `Error ${attendanceRecords?.code}: ${attendanceRecords?.errmsg}`
            );
            res.json({ success: false, msg: "An error occured" });
            return;
          }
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
        if (!Array.isArray(users)) {
          console.error(`Error ${users?.code}: ${users?.errmsg}`);
          res.json({ success: false, msg: "An error occured" });
          return;
        }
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

        if (!Array.isArray(attendanceRecords)) {
          console.error(
            `Error ${attendanceRecords?.code}: ${attendanceRecords?.errmsg}`
          );
          res.json({ success: false, msg: "An error occured" });
          return;
        }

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

router.get(
  "/",
  passport.authenticate("user", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    try {
      const { _id } = req.query;
      let { start, end } = req.query;

      console.log("(attendance records) fetch", req.query);

      start = new Date(start);

      end = new Date(end);

      const currentDate = new Date();

      const dayCopyAfter = new Date(currentDate);
      dayCopyAfter.setDate(dayCopyAfter.getDate() + 1);
      dayCopyAfter.setHours(0, 0, 0, 0);
      const endDateCopyAfter = new Date(end);
      endDateCopyAfter.setDate(endDateCopyAfter.getDate() + 1);
      endDateCopyAfter.setHours(0, 0, 0, 0);

      const endDate =
        endDateCopyAfter > dayCopyAfter ? dayCopyAfter : endDateCopyAfter;

      const db = await connectToDB();
      const attendanceCollection = db.collection(
        `${req.user.schoolYear}.attendance`
      );

      const attendanceRecords = await attendanceCollection
        .aggregate([
          {
            $match: {
              userId: new ObjectId(_id),
              attendance: { $exists: true },
            },
          },
          {
            $project: {
              attendance: {
                $filter: {
                  input: "$attendance",
                  as: "record",
                  cond: {
                    $and: [
                      { $gte: ["$$record.start", start] },
                      { $lt: ["$$record.start", endDate] },
                    ],
                  },
                },
              },
            },
          },
        ])
        .toArray();

      if (!Array.isArray(attendanceRecords)) {
        console.log("Failed to fetch attendance records");
        console.error(
          `Error ${attendanceRecords.code}: ${attendanceRecords.errmsg}`
        );
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      res.json({ success: true, attendanceRecords });
    } catch (err) {
      console.log("Failed to fetch attendance records");
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.patch(
  "/record",
  // Writing attendance is the teacher's job: the overview this feeds is shown only to
  // teaching staff and superadmins (see Attendance.jsx), so the API asks for the same role
  // rather than accepting a record from any signed-in account.
  passport.authenticate("educators", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    console.log("patch /record");
    try {
      const { _id, status, time, date } = req.body;

      console.log("(attendance records) patch", req.body);

      const datePh = new Date(date);

      const dayCopyAfter = new Date(datePh);
      dayCopyAfter.setDate(dayCopyAfter.getDate() + 1);
      // dayCopyAfter.setHours(0, 0, 0, 0);
      const dayCopyBefore = new Date(datePh);
      dayCopyBefore.setDate(dayCopyBefore.getDate() - 1);
      // dayCopyBefore.setHours(0, 0, 0, 0);

      const db = await connectToDB();
      const attendanceCollection = db.collection(
        `${req.user.schoolYear}.attendance`
      );

      let setData = { "attendance.$.title": status ? "present" : "absent" };
      if (time) {
        setData["attendance.$.time"] = time;
      }

      let update = { $set: setData };

      if (!status) {
        update = { ...update, $unset: { "attendance.$.time": 1 } };
      }

      const updateResult = await attendanceCollection.updateOne(
        {
          userId: new ObjectId(_id),
          attendance: {
            $elemMatch: { start: { $gt: dayCopyBefore, $lt: dayCopyAfter } },
          },
        },
        update
      );

      if (!updateResult.matchedCount) {
        res.json({ success: false, msg: "User not found" });
        return;
      }

      let userDoc;

      const usersCollection = db.collection("users");
      userDoc = await usersCollection.findOne(
        { _id: new ObjectId(_id) },
        { projection: { _id: 0, firstName: 1, lastName: 1 } }
      );

      if (!userDoc) {
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      res.json({
        success: true,
        msg: "Attendance recorded",
        user: userDoc,
      });
    } catch (err) {
      console.log("Failed to fetch attendance records");
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.get(
  "/record",
  passport.authenticate("user", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    try {
      const { _id, date } = req.query;

      console.log("(attendance record) get", req.query);

      // The record is identified by _id from the query string; a student may only ask for
      // their own. See lib/readScope.js.
      if (!mayReadOwnRecord(req.user, _id)) {
        return res.status(403).json({
          success: false,
          msg: "You can only read your own attendance record.",
        });
      }

      const datePh = new Date(date);

      const dayCopyAfter = new Date(datePh);
      dayCopyAfter.setDate(dayCopyAfter.getDate() + 1);
      const dayCopyBefore = new Date(datePh);
      dayCopyBefore.setDate(dayCopyBefore.getDate() - 1);

      const db = await connectToDB();
      const attendanceCollection = db.collection(
        `${req.user.schoolYear}.attendance`
      );

      const recordDoc = await attendanceCollection.findOne(
        {
          userId: new ObjectId(_id),
          attendance: {
            $elemMatch: { start: { $gt: dayCopyBefore, $lt: dayCopyAfter } },
          },
        },
        { projection: { "attendance.$": 1, _id: 0 } }
      );

      if (!recordDoc) {
        res.json({
          success: false,
          msg: "An error occured",
        });
        console.log("Failed to fetch attendance record");
        return;
      }

      res.json({
        success: true,
        record: recordDoc.attendance[0],
      });
    } catch (err) {
      console.log("Failed to fetch attendance record");
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.get(
  "/day",
  passport.authenticate("educators", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    try {
      const { date } = req.query;

      console.log("(attendance for a day) get", req.query);

      const datePh = new Date(date);
      //   const datePh = new Date("2023-04-04");

      const dayCopyAfter = new Date(datePh);
      dayCopyAfter.setDate(dayCopyAfter.getDate() + 1);
      const dayCopyBefore = new Date(datePh);
      dayCopyBefore.setDate(dayCopyBefore.getDate() - 1);

      const db = await connectToDB();
      const attendanceCollection = db.collection(
        `${req.user.schoolYear}.attendance`
      );

      const recordDocs = await attendanceCollection
        .find(
          {
            attendance: {
              $elemMatch: {
                start: { $gt: dayCopyBefore, $lt: dayCopyAfter },
                title: "present",
              },
            },
          },
          { projection: { "attendance.$": 1, userId: 1, _id: 0 } }
        )
        .toArray();

      if (!Array.isArray(recordDocs)) {
        res.json({
          success: false,
          msg: "An error occured",
        });
        console.log("Failed to fetch attendance records");
        console.error(`Error ${recordDocs?.code}: ${recordDocs?.errmsg}`);
        return;
      }

      const userIds = recordDocs.map((recordDoc) => {
        return recordDoc.userId;
      });

      const usersCollection = db.collection("users");
      const users = await usersCollection
        .find(
          { _id: { $in: userIds } },
          { projection: { firstName: 1, lastName: 1, _id: 1 } }
        )
        .toArray();

      if (!Array.isArray(users)) {
        console.error(`Error ${users?.code}: ${users?.errmsg}`);
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      res.json({
        success: true,
        records: recordDocs,
        users,
      });
    } catch (err) {
      console.log("Failed to fetch attendance records");
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

router.get(
  "/records",
  passport.authenticate("admins", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    try {
      const { userIds } = req.query;
      const userObjectIds = userIds.map((id) => new ObjectId(id));

      console.log("(attendance records) fetch", req.query);

      const currentDate = new Date();

      const dayCopyAfter = new Date(currentDate);
      dayCopyAfter.setDate(dayCopyAfter.getDate() + 1);
      dayCopyAfter.setHours(0, 0, 0, 0);

      const endDate = dayCopyAfter;

      const db = await connectToDB();
      const attendanceCollection = db.collection(
        `${req.user.schoolYear}.attendance`
      );

      const attendanceRecords = await attendanceCollection
        .aggregate([
          {
            $match: {
              userId: { $in: userObjectIds },
              attendance: { $exists: true },
            },
          },
          {
            $project: {
              userId: 1,
              attendance: {
                $filter: {
                  input: "$attendance",
                  as: "record",
                  cond: {
                    $and: [{ $lt: ["$$record.start", endDate] }],
                  },
                },
              },
            },
          },
        ])
        .toArray();

      if (!Array.isArray(attendanceRecords)) {
        console.log("Failed to fetch attendance records");
        console.error(
          `Error ${attendanceRecords.code}: ${attendanceRecords.errmsg}`
        );
        res.json({ success: false, msg: "An error occured" });
        return;
      }

      res.json({ success: true, attendanceRecords });
    } catch (err) {
      console.log("Failed to fetch attendance records");
      console.error(err);
      res.json({ success: false, msg: "An error occured" });
    }
  }
);

module.exports = router;
