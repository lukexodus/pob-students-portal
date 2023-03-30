const { connectToDB } = require("./config/database");

const valuesToAdd = [
  {
    value: "garshs",
    name: "General Artemio Ricarte Senior High School",
  },
  {
    value: "ssg",
    name: "Supreme Student Government",
  },
  {
    value: "lmsw",
    name: "Lupon ng mga Makatang Saludo sa Wika",
  },
  {
    value: "yes-o",
    name: "Youth for Environment in Schools Organization",
  },
  {
    value: "bkd",
    name: "Barkada Kontra Droga",
  },
  {
    value: "pcc",
    name: "Peer Counselors Club",
  },
  {
    value: "math",
    name: "Math Club",
  },
  {
    value: "scg",
    name: "Social Chronicles Guild",
  },
  {
    value: "bsc",
    name: "Business Students Circle",
  },
  {
    value: "hwc",
    name: "Health & Wellness Club",
  },
  {
    value: "pag",
    name: "Performing Arts Guild",
  },
  {
    value: "sseal",
    name: "Society of Students in English and Literature",
  },
  {
    value: "its",
    name: "Information Technology Society",
  },
];

async function addMap() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  const upsertResult = await variablesCollection.updateOne(
    { name: "orgs" },
    { $push: { value: { $each: valuesToAdd } } },
    { upsert: true }
  );

  console.log("upsertResult", upsertResult);

  if (!upsertResult.modifiedCount && !upsertResult.upsertedCount) {
    console.log("No document upserted");
  } else {
    console.log("Map added");
  }
}

addMap();
