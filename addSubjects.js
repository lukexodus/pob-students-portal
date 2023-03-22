const { connectToDB } = require("./config/database");
const subjects = require("./subjects.json");

async function addSubjects() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");

  for (let subject of subjects) {
    const upsertResult = await variablesCollection.updateOne(
      { name: "subjects" },
      { $push: { value: subject } },
      { upsert: true }
    );
  }
}

addSubjects();
