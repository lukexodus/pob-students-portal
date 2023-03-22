const { connectToDB } = require("./config/database");

const categoriesToAdd = [
  {
    value: "facultyRoom",
    name: "Faculty Room",
  },
];

async function addCategories() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  const upsertResult = await variablesCollection.updateOne(
    { name: "places" },
    { $push: { value: { $each: categoriesToAdd } } },
    { upsert: true }
  );

  console.log("upsertResult", upsertResult);

  if (!upsertResult.modifiedCount && !upsertResult.upsertedCount) {
    console.log("No document upserted");
  } else {
    console.log("Categories added");
  }
}

addCategories();
