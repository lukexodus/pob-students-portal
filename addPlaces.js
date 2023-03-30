const { connectToDB } = require("./config/database");

const categoriesToAdd = [
  {
    name: "",
    value: "",
  },
];

async function addPlaces() {
  const placesToAdd = [];

  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  const sectionsVariableDoc = await variablesCollection.findOne({
    name: "sections",
  });

  for (let sectionDoc of sectionsVariableDoc.value) {
    delete sectionDoc.alpha2;
    placesToAdd.push(sectionDoc);
  }

  const upsertResult = await variablesCollection.updateOne(
    { name: "places" },
    { $push: { value: { $each: placesToAdd } } },
    { upsert: true }
  );

  if (!upsertResult.modifiedCount && !upsertResult.upsertedCount) {
    console.log("No document upserted");
  } else {
    console.log("Places added");
  }
}

addPlaces();
