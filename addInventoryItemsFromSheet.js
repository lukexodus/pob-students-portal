const ExcelJS = require("exceljs");
const fs = require("fs");
const { connectToDB } = require("./config/database");
const { ObjectId } = require("mongodb");
const qr = require("qr-image");
const path = require("path");

const users = {
  "Roger Dancel": {
    _id: "6453b149caf107dd21af3429",
    firstName: "Roger",
    lastName: "Dancel",
  },
  "Michelle Agulay": {
    _id: "6453b1cdcaf107dd21af342a",
    firstName: "Michelle",
    lastName: "Agulay",
  },
  "Jamiefel Pungtilan": {
    _id: "6453b26bcaf107dd21af342b",
    firstName: "Jamiefel",
    lastName: "Pungtilan",
  },
};

const places = {
  "ABM Storage Area Level 1 North": "ABMSA1n",
  "ABM Storage Area Level 1 South": "ABMSA1s",
  "ABM Storage Area Level 3": "ABMSA3",
  "11-Mercury": "11-mercury",
  "11-Oxygen": "11-oxygen",
};

async function addInventoryItemsFromSheet() {
  const db = await connectToDB();
  // const usersCollection = db.collection(`users`)
  let categories = {};
  const variablesCollection = db.collection(`variables`);
  const inventoryCollection = db.collection(`inventory`);

  const categoriesDoc = await variablesCollection.findOne({
    name: "categories",
  });
  const categoriesList = categoriesDoc.value;
  for (let categoryObj of categoriesList) {
    categories[categoryObj.name] = categoryObj.value;
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile("iTrack Inventory Listing.xlsx");
  const data = [];

  const firstSheet = workbook.worksheets[0];

  firstSheet.columns = [
    { header: "Item Name", key: "item" },
    { header: "Total Items #", key: "totalItemsNum" },
    { header: "Category", key: "category" },
    { header: "Location", key: "placeToFind" },
    { header: "Person/s in-charge", key: "personInCharge" },
  ];

  console.log("firstSheet.rowCount", firstSheet.rowCount);

  for (let i = 2; i < firstSheet.rowCount + 1; i++) {
    const row = firstSheet.getRow(i);

    const item = row.getCell("item").value;

    if (!item) {
      continue;
    }

    const totalItemsNum = row.getCell("totalItemsNum").value;
    const category = row.getCell("category").value;
    const placeToFind = row.getCell("placeToFind").value.split(";");
    const personInCharge = row.getCell("personInCharge").value.split(";");

    let doc = {
      item,
      category: categories[category],
      personInCharge: personInCharge.map((fullName) => {
        return { ...users[fullName], _id: new ObjectId(users[fullName]._id) };
      }),
      placeToFind: placeToFind.map((placeName) => places[placeName]),
      totalItemsNum: parseInt(totalItemsNum),
      borrowedItemsNum: 0,
      borrowers: [],
    };

    const objInList = data.find((obj) => obj.item === item);

    if (!objInList) {
      data.push(doc);

      const insertResult = await inventoryCollection.insertOne(doc);
      const id = insertResult.insertedId;
      if (id) {
        const qrSvg = qr.image(String(id), { type: "svg" });
        qrSvg.pipe(
          fs.createWriteStream(
            path.resolve(`./client/public/qrcodes/${String(id)}.svg`)
          )
        );
        console.log("Item added", item);
      } else {
        console.log("Failed to add item", item);
      }
    } else {
      objInList.totalItemsNum = objInList.totalItemsNum + doc.totalItemsNum;

      const updateResult = await inventoryCollection.updateOne(
        { item: item },
        { $inc: { totalItemsNum: doc.totalItemsNum } }
      );

      if (!updateResult.modifiedCount) {
        console.log("Failed to update item", item);
      }
    }
  }

  // fs.writeFile("itemsToBeAdded.json", JSON.stringify(data), (err) => {
  //   if (err) throw err;
  //   console.log("Data written to file");
  // });
}

addInventoryItemsFromSheet();
