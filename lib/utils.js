const bcrypt = require("bcrypt");
const jsonwebtoken = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const { connectToDB } = require("../config/database");
require("dotenv").config();
process.env.TZ = "Asia/Manila";

function loadKey(inlineEnv, pathEnv, label) {
  const inline = process.env[inlineEnv];
  if (inline && inline.includes("BEGIN")) {
    return inline.replace(/\\n/g, "\n");
  }
  const keyPath = process.env[pathEnv];
  if (keyPath && fs.existsSync(keyPath)) {
    return fs.readFileSync(keyPath, "utf8");
  }
  throw new Error(
    `${label} is not configured. Set ${inlineEnv} (PEM contents) or ${pathEnv} (path to a PEM file). ` +
      `Keys are never read from the repository; see .env.example.`
  );
}

const PRIV_KEY = loadKey("JWT_PRIVATE_KEY", "JWT_PRIVATE_KEY_PATH", "JWT private key");
const PUB_KEY = loadKey("JWT_PUBLIC_KEY", "JWT_PUBLIC_KEY_PATH", "JWT public key");

async function validPassword(password, hash) {
  try {
    return (result = await bcrypt.compare(password, hash));
  } catch (err) {
    throw err;
  }
}

async function genPassword(password) {
  const saltRounds = 10;
  try {
    return (hashedPassword = await bcrypt.hash(password, saltRounds));
  } catch (err) {
    throw err;
  }
}

function issueJWT(user, expiresIn = 60 * 60 * 24 * 7) {
  const payload = {
    sub: user._id,
    iat: Date.now(),
    role: user.role,
  };

  const signedToken = jsonwebtoken.sign(payload, PRIV_KEY, {
    expiresIn: expiresIn,
    algorithm: "RS256",
  });

  return {
    token: "Bearer " + signedToken,
    expires: expiresIn,
  };
}

function isTokenExpired(token) {
  try {
    const decoded = jsonwebtoken.verify(token, PUB_KEY, {
      algorithms: ["RS256"],
    });
    if (decoded.exp < Date.now() / 1000) {
      return true;
    }
    return false;
  } catch (err) {
    console.error(err);
    return true;
  }
}

function capitalizeFirstLetter(str) {
  if (/[^\d]/.test(str.charAt(0))) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  } else {
    return str;
  }
}

let variablesCollection;

async function generateCodeUnique(section) {
  if (!variablesCollection) {
    const db = await connectToDB();
    variablesCollection = db.collection("variables");
  }
  const sectionsDocs = await variablesCollection.findOne(
    { name: "sections" },
    { projection: { _id: 0, value: 1 } }
  );
  const sections = sectionsDocs.value;
  let codeList = [];
  for (let section of sections) {
    if (section.alpha2 && section.alpha2 !== "") {
      codeList.push(section.alpha2);
    }
  }

  if (section === "9-f.amorsolo") {
    codeList.push("FA");
    return "FA";
  }
  const regex = section.match(/^(\d+)-([\w-.]+)/);
  const sectionName = regex[2].replace(".", "");
  const gradeLevel = regex[1];
  if (sectionName === "spa" && gradeLevel.length === 1) {
    const code = gradeLevel + "S";
    codeList.push(code);
    return code;
  }
  let letters = capitalizeFirstLetter(sectionName.substring(0, 2));

  let index = 2;
  let num = 1;
  let runOutOfLetters = false;
  while (codeList.includes(letters)) {
    if (!runOutOfLetters) {
      const firstLetter = letters[0];
      letters = firstLetter + sectionName.substr(index, 1);
      index++;
      if (letters.length === 1) {
        letters = letters + String(num);
        num++;
        runOutOfLetters = true;
      }
    } else {
      letters = letters + String(num);
      num++;
    }
  }

  const lettersCapitalized = capitalizeFirstLetter(letters);
  codeList.push(lettersCapitalized);
  return lettersCapitalized;
}

function generateCode(name) {
  return name.substr(0, 2).toUpperCase();
}

function getUniqueFilename(filename, collection) {
  let count = 0;
  let newFilename = filename;

  while (collection.includes(newFilename)) {
    count++;
    newFilename = filename.replace(/(\.[^.]+)$/, `_${count}$1`);
  }

  return newFilename;
}

function getFileExtension(filename) {
  return filename.split(".").pop();
}

function extractFileName(filePath) {
  const filenameWithExt = filePath.split("/").pop();
  const filename = filenameWithExt.substr(0, filenameWithExt.lastIndexOf("."));
  return filename;
}

function getWeekdaysBetween(startDate, endDate) {
  const weekdays = [1, 2, 3, 4, 5]; // Monday to Friday
  const result = [];
  const currentDate = startDate;

  while (currentDate <= endDate) {
    const dayOfWeek = currentDate.getDay();
    if (weekdays.includes(dayOfWeek)) {
      result.push(new Date(currentDate));
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return result;
}

function isSameDate(date1, date2) {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

function iterateDates(startDate, endDate, callback) {
  const dateList = [];
  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    dateList.push(new Date(currentDate));
    if (callback) {
      callback(currentDate);
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }
  return dateList;
}

function copyFileUsingStreams(sourcePath, destPath) {
  const readStream = fs.createReadStream(sourcePath);
  const writeStream = fs.createWriteStream(destPath);

  readStream.pipe(writeStream);

  writeStream.on("finish", () => {
    console.log("File copy complete!");
  });

  writeStream.on("error", (err) => {
    console.error(`Error copying file: ${err}`);
  });
}

function getCurrentDateTimeString() {
  const now = new Date();
  const year = now.getFullYear().toString().padStart(4, "0");
  const month = (now.getMonth() + 1).toString().padStart(2, "0");
  const day = now.getDate().toString().padStart(2, "0");
  const hours = now.getHours().toString().padStart(2, "0");
  const minutes = now.getMinutes().toString().padStart(2, "0");
  const seconds = now.getSeconds().toString().padStart(2, "0");
  return `${year}-${month}-${day}T${hours}-${minutes}-${seconds}`;
}

async function createDirectoryIfNotExist(dirPath) {
  try {
    await fs.promises.mkdir(dirPath, { recursive: true });
    console.log(`Directory '${dirPath}' created successfully!`);
  } catch (err) {
    if (err.code === "EEXIST") {
      console.log(`Directory '${dirPath}' already exists!`);
    } else {
      throw err;
    }
  }
}

function swapKeysAndValues(obj) {
  const swappedObj = {};
  for (const key in obj) {
    swappedObj[obj[key]] = key;
  }
  return swappedObj;
}

function appendUserDemographics(initialObj, userObj) {
  // Copying is safer than causing side effects, although slower
  const initialObjCopy = { ...initialObj };
  if (userObj.role === "student") {
    initialObjCopy.section = userObj.section;
  } else if (["admin", "superadmin"].includes(userObj.role)) {
    initialObjCopy.nonTeaching = userObj.nonTeaching;
    initialObjCopy.isCustodian = userObj.isCustodian;
    if (userObj.adviseeSection) {
      initialObjCopy.section = userObj.adviseeSection;
    }
  }
  return initialObjCopy;
}

function getCountOfDatesInRange(startDateStr, endDateStr) {
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);
  const millisecondsPerDay = 24 * 60 * 60 * 1000; // Number of milliseconds in a day

  const daysInRange =
    Math.floor((endDate - startDate) / millisecondsPerDay) + 1;
  return daysInRange;
}

module.exports = {
  validPassword,
  genPassword,
  issueJWT,
  generateCodeUnique,
  generateCode,
  getUniqueFilename,
  getFileExtension,
  getCurrentDateTimeString,
  extractFileName,
  isTokenExpired,
  getWeekdaysBetween,
  isSameDate,
  iterateDates,
  copyFileUsingStreams,
  createDirectoryIfNotExist,
  swapKeysAndValues,
  appendUserDemographics,
  getCountOfDatesInRange,
};
