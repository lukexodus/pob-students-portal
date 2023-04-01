const { connectToDB } = require("./config/database");

const valuesToAdd = [
  {
    name: {
      long: "General Artemio Ricarte Senior High School",
      short: "garshs",
    },
    count: 0,
  },
  {
    name: { long: "Supreme Student Government", short: "ssg" },
    count: 0,
  },
  {
    name: {
      long: "Lupon ng mga Makatang Saludo sa Wika",
      short: "lmsw",
    },
    count: 0,
  },
  {
    name: {
      long: "Youth for Environment in Schools Organization",
      short: "yes-o",
    },
    count: 0,
  },
  {
    name: { long: "Barkada Kontra Droga", short: "bkd" },
    count: 0,
  },
  {
    name: { long: "Peer Counselors Club", short: "pcc" },
    count: 0,
  },
  {
    name: { long: "Math Club", short: "math" },
    count: 0,
  },
  {
    name: { long: "Social Chronicles Guild", short: "scg" },
    count: 0,
  },
  {
    name: { long: "Business Students Circle", short: "bsc" },
    count: 0,
  },
  {
    name: { long: "Health & Wellness Club", short: "hwc" },
    count: 0,
  },
  {
    name: { long: "Performing Arts Guild", short: "pag" },
    count: 0,
  },
  {
    name: {
      long: "Society of Students in English and Literature",
      short: "sseal",
    },
    count: 0,
  },
  {
    name: {
      long: "Information Technology Society",
      short: "its",
    },
    count: 0,
  },
];

async function addTrack() {
  const db = await connectToDB();
  const trackCollection = db.collection("track");
  const upsertResult = await trackCollection.updateOne(
    { name: "orgsPostsCount" },
    { $push: { value: { $each: valuesToAdd } } },
    { upsert: true }
  );

  console.log("upsertResult", upsertResult);

  if (!upsertResult.modifiedCount && !upsertResult.upsertedCount) {
    console.log("No document upserted");
  } else {
    console.log("Docs added");
  }
}

addTrack();
