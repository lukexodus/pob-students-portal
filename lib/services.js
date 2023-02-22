const { connectToDB } = require("../config/database");

// if (await isNewSchoolyear() && !await reorganizedAll()) {
//     forceReorganize()
// }
  
// - Reroute all users that haven't reorganized
// to Reorganize page
// - Show "Reorganization in progress"
// to users that have already reorganized
function forceReorganize() {
    console.log('force reorganize');
}

// determines if users that have 
// inclusionStatus: true has reorganized: true
async function reorganizedAll() {
    try {
        const db = connectToDB();
        const usersCollection = db.collection('users');
        const findResult = await usersCollection.findOne({inclusionStatus: true, reorganized: false});
        if (!findResult) {
            const variablesCollection = db.collection('variables');
            const updateResult = await variablesCollection.updateOne({name: "recognizedAll"}, {"$set": {value: true}})
            if (updateResult?.modidiedCount !== 0) {
                return true
            } else {
                console.error('failed to update recognizedAll');
                return false;
            }
        } else {
            return false;
        }
    } catch(err) {
        throw err;
    }
}

async function isNewSchoolyear() {
    try {
        const db = connectToDB();
        const variablesCollection = db.collection('variables');
        const recognizedAllConfig = await variablesCollection.findOne({name: "recognizedAll"});
        return !recognizedAllConfig.value;
    } catch {
        throw err;
    }
}

async function startNewSchoolYear(schoolYear) {
    try {
        const db = connectToDB();
        const variablesCollection = db.collection('variables');
        const updateRecognizedAllResult = await variablesCollection.updateOne({name: "recognizedAll"}, {"$set": {value: false}});
        const upsertedSchoolyearResutl = await variablesCollection.updateOne({name: "schoolYear"}, {value: schoolYear}, {upsert: true});
        const usersCollection = db.collection('users');
        const updateAllUsersResult = await usersCollection.updateMany({role: {"$in": ['admin', 'student']}}, {"$set": {reorganized: false}})
        if (updateRecognizedAllResult.modifiedCount && updateAllUsersResult.modifiedCount && upsertedSchoolyearResutl.upsertedCount) {
            return true;
        } else {
            console.error('failed starting new schoolyear');
            return false;
        }
    } catch {
        throw err;
    }
}

module.exports = { forceReorganize, reorganizedAll, isNewSchoolyear, startNewSchoolYear };
