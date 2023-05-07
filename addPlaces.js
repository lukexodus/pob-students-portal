const { connectToDB } = require("./config/database");

// const placesToAdd = [
//   { value: "ABMSA1n", name: "ABM Storage Area Level 1 North" },
//   { value: "ABMSA1s", name: "ABM Storage Area Level 1 South" },
//   { value: "ABMSA2", name: "ABM Storage Area Level 2" },
//   { value: "ABMSA3", name: "ABM Storage Area Level 3" },
//   { value: "facultyRoom", name: "Faculty Room" },
//   { value: "adminOffice", name: "Admin Office" },
//   { value: "principalsOffice", name: "Principal's Office" },
//   { value: "STEMCR1", name: "STEM Comfort Room Level 1" },
//   { value: "STEMCR2", name: "STEM Comfort Room Level 2" },
//   { value: "ABMCR1n", name: "ABM Comfort Room Level 1 North" },
//   { value: "ABMCR1s", name: "ABM Comfort Room Level 1 South" },
//   { value: "ABMCR2", name: "ABM Comfort Room Level 2" },
//   { value: "ABMCR3", name: "ABM Comfort Room Level 3" },
//   { value: "canteen", name: "Canteen" },
//   { value: "guardHouse", name: "Guard House" },
//   { value: "coveredCourt", name: "Covered Court" },
// ];

const placesToAdd = [
  { value: "11-oxygen", name: "11-Oxygen" },
  { value: "11-mercury", name: "11-Mercury" },
];

async function addPlaces() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  // const sectionsVariableDoc = await variablesCollection.findOne({
  //   name: "sections",
  // });

  // for (let sectionDoc of sectionsVariableDoc.value) {
  //   delete sectionDoc.alpha2;
  //   placesToAdd.push(sectionDoc);
  // }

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
