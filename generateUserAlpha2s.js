const { connectToDB } = require("./config/database");
const { generateCode } = require("./lib/utils")

async function generateUserAlpha2s() {
    const db = await connectToDB();
    const usersCollection = db.collection('users');
    const cursor = usersCollection.find({}, {projection: {firstName: 1, _id: 1}});
    const userDocs = await cursor.toArray();
    if (!userDocs || userDocs.length === 0) {
        console.log("Failed to fetch users");
        return
    }
    for (const userDoc of userDocs) {
        const code = generateCode(userDoc.firstName);
        console.log("code", code);
        const updateResult = await usersCollection.updateOne({_id: userDoc._id}, {"$set": {"alpha2": code}});
        if (!updateResult.modifiedCount) {
            console.log(`Failed to add alpha2 of user ${userDoc.firstName}`)
        }
    }

    //   console.log(updateResult);

    // if (!updateResult.modifiedCount) {
    //     console.log("No user has been updated")
    // }
}

generateUserAlpha2s()
