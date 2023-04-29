const { connectToDB } = require("./config/database");
const sectionsList = require("./sections_pob.json");

async function addSections() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");

  for (let section of sectionsList) {
    const upsertResult = await variablesCollection.updateOne(
      { name: "sections" },
      { $push: { value: section } },
      { upsert: true }
    );
  }
}

addSections();
