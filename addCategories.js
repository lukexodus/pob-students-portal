const { connectToDB } = require("./config/database");

const categoriesToAdd = [
  {
    value: "furnitures",
    name: "Furnitures and fixtures",
  },
  {
    value: "audioVisualEquipment",
    name: "Audio-visual equipment",
  },
  {
    value: "computerHardware",
    name: "Computer hardware",
  },
  {
    value: "labEquipment",
    name: "Lab equipment",
  },
  {
    value: "sportsEquipment",
    name: "Sports equipment",
  },
  {
    value: "musicalInstrumentsAndEquipment",
    name: "Musical instruments and equipment",
  },
  {
    value: "janitorialEquipment",
    name: "Maintenance and janitorial equipment",
  },
  {
    value: "transportationEquipment",
    name: "Transportation equipment",
  },
  {
    value: "safetyEquipment",
    name: "Safety equipment",
  },
  {
    value: "artSuppliesAndEquipment",
    name: "Art supplies and equipment",
  },
  {
    value: "libraryResources",
    name: "Library resources",
  },
  {
    value: "officeSuppliesAndEquipment",
    name: "Office supplies and equipment",
  },
  {
    value: "foodServiceEquipment",
    name: "Food service equipment",
  },
  {
    value: "outdoorEquipment",
    name: "Outdoor equipment",
  },
  {
    value: "technologyInfrastructure",
    name: "Technology infrastructure",
  },
  {
    value: "securityEquipment",
    name: "Security equipment",
  },
];

async function addCategories() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  const upsertResult = await variablesCollection.updateOne(
    { name: "categories" },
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
