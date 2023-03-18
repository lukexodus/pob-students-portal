const { connectToDB } = require("./config/database");
const { generateCodeUnique } = require("./lib/utils");

async function generateSectionAlpha2s() {
    const db = await connectToDB();
    const variablesCollection = db.collection('variables');
    const sectionsDoc = await variablesCollection.findOne({ "name": "sections" }, {projection: { _id: 0, value: 1 }});
    const sections = sectionsDoc.value;
    const sectionValues = sections.map(doc => doc.value);
    for (let sectionValue of sectionValues) {
        const code = await generateCodeUnique(sectionValue);
        console.log(code);
        const updateResult = await variablesCollection.updateOne({"name": "sections", "value.value": sectionValue}, {"$set": {"value.$.alpha2": code}});
        if (updateResult.modifiedCount === 0) {
            throw "alpha2 add error";
        }
    }
}

generateSectionAlpha2s();
