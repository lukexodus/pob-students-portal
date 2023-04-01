const { connectToDB } = require("./config/database");

const valuesToAdd = [
  {
    value: {
      long: "General Artemio Ricarte Senior High School",
      short: "garshs",
    },
    name: "GARSHS",
  },
  {
    value: { long: "Supreme Student Government", short: "ssg" },
    name: "SSG",
  },
  {
    value: {
      long: "Lupon ng mga Makatang Saludo sa Wika",
      short: "lmsw",
    },
    name: "LMSW",
  },
  {
    value: {
      long: "Youth for Environment in Schools Organization",
      short: "yes-o",
    },
    name: "Yes-O",
  },
  {
    value: { long: "Barkada Kontra Droga", short: "bkd" },
    name: "BKD",
  },
  {
    value: { long: "Peer Counselors Club", short: "pcc" },
    name: "PCC",
  },
  {
    value: { long: "Math Club", short: "math" },
    name: "Math Club",
  },
  {
    value: { long: "Social Chronicles Guild", short: "scg" },
    name: "SCG",
  },
  {
    value: { long: "Business Students Circle", short: "bsc" },
    name: "BSC",
  },
  {
    value: { long: "Health & Wellness Club", short: "hwc" },
    name: "HWC",
  },
  {
    value: { long: "Performing Arts Guild", short: "pag" },
    name: "PAG",
  },
  {
    value: {
      long: "Society of Students in English and Literature",
      short: "sseal",
    },
    name: "SSEAL",
  },
  {
    value: {
      long: "Information Technology Society",
      short: "its",
    },
    name: "ITS",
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
