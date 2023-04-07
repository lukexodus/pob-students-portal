const router = require("express").Router();
const passport = require("passport");
const { DateTime, IANAZone } = require("luxon");
const phTimeZone = IANAZone.create("Asia/Manila");
require("dotenv").config();
const { connectToDB } = require("../config/database");
const { ObjectId } = require("mongodb");
const {
  getSchoolYear,
  getSections,
  getSubjects,
  getCategories,
  getPlaces,
} = require("../lib/services");
const { syncHandler } = require("../lib/middlewares");
const { getWeekdaysBetween } = require("../lib/utils");

router.post(
  "/exclusions",
  passport.authenticate("educators", {
    session: false,
    failureRedirect: "/auth",
  }),
  syncHandler,
  async (req, res, next) => {
    const { title, start, end } = req.body;

    console.log("post exclusion", req.body);

    const doc = {
      title,
      start: new Date(start),
    };

    if (end) {
      doc.end = new Date(end);
    }

    try {
      const db = await connectToDB();
      const attendanceExclusionsCollection = db.collection(
        `${req.user.schoolYear}.attendance.exclusions`
      );

      const insertResult = await attendanceExclusionsCollection.insertOne(doc);

      if (insertResult.insertedId) {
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

      const deleteResult = await exclusionsCollection.deleteOne({
        _id: new ObjectId(_id),
      });

      if (deleteResult.deletedCount) {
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

    console.log("post attendance setting", req.body);

    try {
      const db = await connectToDB();
      const attendanceSettingsCollection = db.collection(
        `${req.user.schoolYear}.attendance.settings`
      );

      const rangeDoc = await attendanceSettingsCollection.findOne(
        { name: "range" },
        { projection: { value: 1, _id: 0 } }
      );
      const range = rangeDoc.value;

      const sameFromDate =
        DateTime.fromJSDate(new Date(from), { zone: phTimeZone }).toJSDate() ===
        range.from;
      const sameToDate =
        DateTime.fromJSDate(new Date(to), { zone: phTimeZone }).toJSDate() ===
        range.to;

      if (sameFromDate && sameToDate) {
        res.json({
          success: true,
          msg: "Range settings inputted is the same as with the current settings",
        });
        return;
      }

      const initializedDoc = await attendanceSettingsCollection.findOne(
        { name: "initialized" },
        { projection: { value: 1, _id: 0 } }
      );
      const isInitialized = initializedDoc.value;

      if (isInitialized) {
        if (!sameFromDate) {
        }

        if (!sameToDate) {
        }
      } else {
        const updateInitializedVariableResult =
          await attendanceSettingsCollection.udpateOne(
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
              start: DateTime.fromJSDate(new Date(start), {
                zone: phTimeZone,
              }).toJSDate(),
              end: DateTime.fromJSDate(new Date(end), {
                zone: phTimeZone,
              }).toJSDate(),
            },
          },
        },
        { upsert: true }
      );

      if (!upsertResult.modifiedCount && !upsertResult.upsertedCount) {
        res.json({ success: true, msg: "Settings updated" });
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

module.exports = router;
