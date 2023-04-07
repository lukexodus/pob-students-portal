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
      const exclusionsCollection = db.collection("exclusions");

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

module.exports = router;
