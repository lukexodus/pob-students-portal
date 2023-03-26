const { connectToDB } = require("../config/database");

let schoolYear;

async function getSchoolYear() {
  if (!schoolYear) {
    const db = await connectToDB();
    const variablesCollection = db.collection("variables");
    let schoolYearDoc = await variablesCollection.findOne(
      { name: "schoolYear" },
      { projection: { value: 1 } }
    );
    schoolYear = schoolYearDoc.value;
  }
  return schoolYear;
}

let sections;

async function getSections() {
  if (!sections) {
    const db = await connectToDB();
    const variablesCollection = db.collection("variables");
    let sectionsDoc = await variablesCollection.findOne(
      { name: "sections" },
      { projection: { value: 1 } }
    );
    sections = sectionsDoc.value;
  }
  return sections;
}

let subjects;

async function getSubjects() {
  if (!subjects) {
    const db = await connectToDB();
    const variablesCollection = db.collection("variables");
    let subjectsDoc = await variablesCollection.findOne(
      { name: "subjects" },
      { projection: { value: 1 } }
    );
    subjects = subjectsDoc.value;
  }
  return subjects;
}

let categories;

async function getCategories() {
  if (!categories) {
    const db = await connectToDB();
    const variablesCollection = db.collection("variables");
    let categoriesDoc = await variablesCollection.findOne(
      { name: "categories" },
      { projection: { value: 1 } }
    );
    categories = categoriesDoc.value;
  }
  return categories;
}

let places;

async function getPlaces() {
  if (!places) {
    const db = await connectToDB();
    const variablesCollection = db.collection("variables");
    let placesDoc = await variablesCollection.findOne(
      { name: "places" },
      { projection: { value: 1 } }
    );
    places = placesDoc.value;
  }
  return places;
}

let studentsNum;

async function getStudentsNum(schoolYear, section) {
  if (!studentsNum) {
    const db = await connectToDB();
    const sectionsCollection = db.collection(`${schoolYear}.sections`);
    const sectionDoc = await sectionsCollection.findOne(
      { section: section },
      { studentsNum: 1, _id: 0 }
    );
    studentsNum = sectionDoc.studentsNum;
  }
  return studentsNum;
}

// if (await isNewSchoolyear() && !await reorganizedAll()) {
//     forceReorganize()
// }

// - Reroute all users that haven't reorganized
// to Reorganize page
// - Show "Reorganization in progress"
// to users that have already reorganized
function forceReorganize() {
  console.log("force reorganize");
}

// determines if users that have
// inclusionStatus: true has reorganized: true
async function reorganizedAll() {
  try {
    const db = await connectToDB();
    const usersCollection = db.collection("users");
    const findResult = await usersCollection.findOne(
      { inclusionStatus: true, reorganized: false },
      { projection: { _id: 1 } }
    );
    if (!findResult) {
      const variablesCollection = db.collection("variables");
      const updateResult = await variablesCollection.updateOne(
        { name: "recognizedAll" },
        { $set: { value: true } }
      );
      if (updateResult?.modidiedCount !== 0) {
        return true;
      } else {
        console.error("Failed to update recognizedAll.");
        return false;
      }
    } else {
      return false;
    }
  } catch (err) {
    throw err;
  }
}

async function isNewSchoolyear() {
  try {
    const db = await connectToDB();
    const variablesCollection = db.collection("variables");
    const recognizedAllConfig = await variablesCollection.findOne(
      { name: "recognizedAll" },
      { projection: { value: 1, _id: 0 } }
    );
    return !recognizedAllConfig.value;
  } catch {
    throw err;
  }
}

async function startNewSchoolYear(schoolYear) {
  try {
    const db = await connectToDB();
    const variablesCollection = db.collection("variables");
    const updateRecognizedAllResult = await variablesCollection.updateOne(
      { name: "recognizedAll" },
      { $set: { value: false } }
    );
    const upsertedSchoolyearResutl = await variablesCollection.updateOne(
      { name: "schoolYear" },
      { $set: { value: schoolYear } },
      { upsert: true }
    );
    const usersCollection = db.collection("users");
    const updateAllUsersResult = await usersCollection.updateMany(
      { role: { $in: ["admin", "student"] } },
      { $set: { reorganized: false } }
    );
    const updateSchoolYearsResult = variablesCollection.updateOne(
      { name: "schoolYears" },
      { $addToSet: { value: schoolYear } }
    );
    if (
      updateRecognizedAllResult.modifiedCount &&
      updateAllUsersResult.modifiedCount &&
      upsertedSchoolyearResutl.upsertedCount &&
      updateSchoolYearsResult.modifiedCount
    ) {
      schoolYear = schoolYear;
      return true;
    } else {
      console.error("Failed to start new schoolyear.");
      return false;
    }
  } catch {
    throw err;
  }
}

module.exports = {
  forceReorganize,
  reorganizedAll,
  isNewSchoolyear,
  startNewSchoolYear,
  getSchoolYear,
  getSections,
  getSubjects,
  getCategories,
  getPlaces,
  getStudentsNum,
};
