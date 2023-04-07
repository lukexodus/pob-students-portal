const { connectToDB } = require("./config/database");

const initializeAttendanceSettings = async () => {
  const db = await connectToDB();
  const attendanceSettingsCollection = db.collection(
    `SY2022-2023.attendance.settings`
  );
  const upsertResult = await attendanceSettingsCollection.updateOne(
    { name: "initialized" },
    { $set: { value: false } },
    { upsert: true }
  );

  if (upsertResult.modifiedCount || upsertResult.upsertedCount) {
    console.log("doc updated");
  } else {
    console.log("failed to update doc");
  }
};

initializeAttendanceSettings();
