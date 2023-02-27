const { connectToDB } = require('./config/database');
const sectionsList = require('./sections.json');

async function addSections() {
    const db = await connectToDB();
    const variablesCollection = db.collection('variables');

    // const updateResult = await variablesCollection.updateOne({"name": "sections", "value.value": "7-aristotle"}, {"$set": {"value.$.alpha2": ""}});

    // for (let section of sectionsList) {
    //     const updateResult = await variablesCollection.updateOne({"name": "sections"}, {"$push": {"value": section}});
    // }
}

addSections();