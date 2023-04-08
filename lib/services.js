const { connectToDB } = require("../config/database");
const { getWeekdaysBetween, isSameDate } = require("./utils");
const { DateTime, IANAZone } = require("luxon");
const phTimeZone = IANAZone.create("Asia/Manila");

function isWeekday(date) {
  const weekdays = [1, 2, 3, 4, 5];
  const dayOfWeek = date.getDay();
  if (weekdays.includes(dayOfWeek)) {
    return true;
  }

  return false;
}

async function isPeriodExcluded(start, end, schoolYear, exclusions) {
  let exclusionDocs;

  if (exclusions) {
    exclusionDocs = exclusions;
  } else {
    const db = await connectToDB();
    const attendanceExclusionsCollection = db.collection(
      `${schoolYear}.attendance.exclusions`
    );
    exclusionDocs = await attendanceExclusionsCollection.find({}).toArray();
  }

  if (end) {
    if (
      exclusionDocs.find(
        (exclusionDoc) =>
          exclusionDoc.end &&
          exclusionDoc.start <= start &&
          end <= exclusionDoc.end
      )
    ) {
      return true;
    }
  } else {
    if (
      // inside a range
      exclusionDocs.find(
        (exclusionDoc) =>
          exclusionDoc.end &&
          exclusionDoc.start <= start &&
          start <= exclusionDoc.end
      ) ||
      exclusionDocs.find((exclusionDoc) =>
        isSameDate(exclusionDoc.start, start)
      )
    ) {
      return true;
    }
  }
  return false;
}

async function isSchoolDay(date, schoolYear, exclusions) {
  let exclusionDocs;

  if (exclusions) {
    exclusionDocs = exclusions;
  } else {
    const db = await connectToDB();
    const attendanceExclusionsCollection = db.collection(
      `${schoolYear}.attendance.exclusions`
    );
    exclusionDocs = await attendanceExclusionsCollection.find({}).toArray();
  }

  if (
    isWeekday(date) &&
    !exclusionDocs.find(
      (exclusionDoc) =>
        exclusionDoc.end &&
        exclusionDoc.start <= date &&
        date <= exclusionDoc.end
    ) &&
    !exclusionDocs.find((exclusionDoc) => isSameDate(exclusionDoc.start, date))
  ) {
    return true;
  }
  return false;
}

async function getSchoolDaysCount(schoolYear, range, exclusions) {
  const db = await connectToDB();

  const weekDays = getWeekdaysBetween(range.start, range.end);

  console.log("weekDays", weekDays);

  let exclusionDocs;

  if (exclusions) {
    exclusionDocs = exclusions;
  } else {
    const attendanceExclusionsCollection = db.collection(
      `${schoolYear}.attendance.exclusions`
    );
    exclusionDocs = await attendanceExclusionsCollection.find({}).toArray();
  }

  let schoolDaysCount = 0;

  for (const weekDay of weekDays) {
    if (
      !exclusionDocs.find((exclusionDoc) => {
        return (
          exclusionDoc.end &&
          exclusionDoc.start <= weekDay &&
          weekDay <= exclusionDoc.end
        );
      }) &&
      !exclusionDocs.find((exclusionDoc) => {
        return isSameDate(exclusionDoc.start, weekDay);
      })
    ) {
      console.log("schoolDaysCount incremented");
      schoolDaysCount += 1;
    }
  }

  return schoolDaysCount;
}

async function getSchoolDays(schoolYear, range, exclusions) {
  const db = await connectToDB();

  const weekDays = getWeekdaysBetween(range.start, range.end);

  let exclusionDocs;

  if (exclusions) {
    exclusionDocs = exclusions;
  } else {
    const attendanceExclusionsCollection = db.collection(
      `${schoolYear}.attendance.exclusions`
    );
    exclusionDocs = await attendanceExclusionsCollection.find({}).toArray();
  }

  const schoolDays = [];

  for (const weekDay of weekDays) {
    if (
      !exclusionDocs.find((exclusionDoc) => {
        return (
          exclusionDoc.end &&
          exclusionDoc.start <= weekDay &&
          weekDay <= exclusionDoc.end
        );
      }) &&
      !exclusionDocs.find((exclusionDoc) => {
        return isSameDate(exclusionDoc.start, weekDay);
      })
    ) {
      schoolDays.push(
        DateTime.fromJSDate(weekDay, {
          zone: phTimeZone,
        }).toJSDate()
      );
    }
  }

  return schoolDays;
}

async function getSchoolYear() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  let schoolYearDoc = await variablesCollection.findOne(
    { name: "schoolYear" },
    { projection: { value: 1 } }
  );
  return schoolYearDoc.value;
}

async function getSections() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  let sectionsDoc = await variablesCollection.findOne(
    { name: "sections" },
    { projection: { value: 1 } }
  );
  return sectionsDoc.value;
}

async function getSubjects() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  let subjectsDoc = await variablesCollection.findOne(
    { name: "subjects" },
    { projection: { value: 1 } }
  );
  return subjectsDoc.value;
}

async function getCategories() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  let categoriesDoc = await variablesCollection.findOne(
    { name: "categories" },
    { projection: { value: 1 } }
  );
  return categoriesDoc.value;
}

async function getPlaces() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  let placesDoc = await variablesCollection.findOne(
    { name: "places" },
    { projection: { value: 1 } }
  );
  return placesDoc.value;
}

async function getOrgs() {
  const db = await connectToDB();
  const variablesCollection = db.collection("variables");
  let orgsDoc = await variablesCollection.findOne(
    { name: "orgs" },
    { projection: { value: 1 } }
  );
  return orgsDoc.value;
}

async function getStudentsNum(schoolYear, section) {
  const db = await connectToDB();
  const sectionsCollection = db.collection(`${schoolYear}.sections`);
  const sectionDoc = await sectionsCollection.findOne(
    { section: section },
    { projection: { studentsNum: 1, _id: 0 } }
  );
  return sectionDoc.studentsNum;
}

async function getUploadsFilenames() {
  const db = await connectToDB();
  const trackCollection = db.collection(`track`);
  const trackDoc = await trackCollection.findOne(
    { name: "uploadsFilenames" },
    { projection: { value: 1, _id: 0 } }
  );
  return trackDoc.value;
}

async function getPostsImagesFilenames() {
  const db = await connectToDB();
  const trackCollection = db.collection(`track`);
  const trackDoc = await trackCollection.findOne(
    { name: "postsImagesFilenames" },
    { projection: { value: 1, _id: 0 } }
  );
  return trackDoc.value;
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
  getUploadsFilenames,
  getPostsImagesFilenames,
  getOrgs,
  isSchoolDay,
  getSchoolDays,
  getSchoolDaysCount,
  isWeekday,
  isPeriodExcluded,
};
