const { connectToDB } = require("./config/database");
const qr = require("qr-image");
const fs = require("fs");
const path = require("path");
const { getSchoolDays } = require("./lib/services");
const { ObjectId } = require("mongodb");

const userID = "";

async function fix() {
  // try {
  //   const db = await connectToDB();

  //   const inventoryHistoryCollection = db.collection("inventory.history");
  //   const inventoryCollection = db.collection("inventory");

  //   const documents = await inventoryHistoryCollection
  //     .find(
  //       {
  //         mode: "approve",
  //       },
  //       { projection: { date: 1, item: 1 } }
  //     )
  //     .toArray();

  //   for (const doc of documents) {
  //     console.log("doc.item.item", doc.item.item);
  //     const inventoryItem = await inventoryCollection.findOne(
  //       { _id: doc.item._id },
  //       { projection: { duration: 1, _id: 0 } }
  //     );

  //     const dueDate = new Date(doc.date);
  //     dueDate.setDate(dueDate.getDate() + inventoryItem.duration);

  //     await inventoryHistoryCollection.updateOne(
  //       { _id: doc._id },
  //       {
  //         $set: { dueDate: dueDate },
  //       }
  //     );
  //   }
  //   console.log("`dueDate`s added successfully.");
  // } catch (err) {
  //   console.error("Error:", err);
  // } finally {
  //   process.exit();
  // }

  // -----------------------------------------------

  try {
    const db = await connectToDB();

    const inventoryHistoryCollection = db.collection("inventory.history");
    const usersCollection = db.collection("users");

    const documents = await inventoryHistoryCollection
      .find({ mode: { $in: ["approve", "approveAdd", "return"] } })
      .toArray();

    for (const doc of documents) {
      if (!doc.borrowingUser.lrn && doc.borrowingUser.role === "student") {
        console.log(doc.item.item);
        const userDoc = await usersCollection.findOne(
          {
            _id: doc.borrowingUser._id,
          },
          { projection: { _id: 0, lrn: 1 } }
        );
        const lrn = userDoc.lrn;
        await inventoryHistoryCollection.updateOne(
          { _id: doc._id },
          { $set: { "borrowingUser.lrn": lrn } }
        );
      }
    }
    console.log("LRNs attached completed successfully.");
  } catch (err) {
    console.error("Error:", err);
  }

  // -----------------------------------------------

  //   const documents = await collection.find({}).toArray();

  //   for (const doc of documents) {
  //     if (typeof doc.item._id === "string") {
  //       const updatedDoc = {
  //         ...doc,
  //         item: { item: doc.item.item, _id: new ObjectId(doc.item._id) },
  //       };
  //       await collection.replaceOne({ _id: doc._id }, updatedDoc);
  //     }
  //   }
  //   console.log("Conversion completed successfully.");
  // } catch (err) {
  //   console.error("Error:", err);
  // }

  // -----------------------------------------------

  // const qrSvg = qr.image(String(userID), { type: "svg" });
  // qrSvg.pipe(
  //   fs.createWriteStream(
  //     path.resolve(`./client/public/user/qrcodes/${String(userID)}.svg`)
  //   )
  // );

  // const attendanceSettingsCollection = db.collection(
  //   `SY2022-2023.attendance.settings`
  // );

  // const initializedDoc = await attendanceSettingsCollection.findOne(
  //   { name: "initialized" },
  //   { projection: { value: 1, _id: 0 } }
  // );
  // const isInitialized = initializedDoc.value;

  // if (isInitialized) {
  //   const rangeDoc = await attendanceSettingsCollection.findOne(
  //     { name: "range" },
  //     { projection: { value: 1, _id: 0 } }
  //   );
  //   const range = rangeDoc.value;

  //   const schoolDays = await getSchoolDays("SY2022-2023", {
  //     start: range.start,
  //     end: range.end,
  //   });

  //   const attendanceCollection = db.collection(`SY2022-2023.attendance`);

  //   const insertResult = await attendanceCollection.insertOne({
  //     userId: userID,
  //     attendance: schoolDays.map((schoolDay) => {
  //       return { title: "absent", start: schoolDay };
  //     }),
  //   });

  //   if (!insertResult.insertedId) {
  //     console.log("Failed to initialize attendance records");
  //     return;
  //   }
  // }
}

fix();
