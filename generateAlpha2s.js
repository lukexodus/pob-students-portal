const { connectToDB } = require("./config/database");
const { generateCode } = require("./lib/utils");

async function generateAlpha2s() {
    const db = await connectToDB();
    const variablesCollection = db.collection('variables');
    const sectionsDoc = await variablesCollection.findOne({ "name": "sections" }, {projection: { _id: 0, value: 1 }});
    const sections = sectionsDoc.value;
    const sectionValues = sections.map(doc => doc.value);
    for (let sectionValue of sectionValues) {
        const code = await generateCode(sectionValue);
        console.log(code);
        const updateResult = await variablesCollection.updateOne({"name": "sections", "value.value": sectionValue}, {"$set": {"value.$.alpha2": code}});
        if (updateResult.modifiedCount === 0) {
            throw "alpha2 add error";
        }
    }
}

generateAlpha2s();
