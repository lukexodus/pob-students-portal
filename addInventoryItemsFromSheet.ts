const ExcelJS = require("exceljs");
const fs = require("fs");

async function addInventoryItemsFromSheet() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile("iTrack Inventory Listing.xlsx");
  const data = [];

  const firstSheet = workbook.worksheets[0];

  firstSheet.columns = [
    { header: "Item Name", key: "itemName" },
    { header: "Total Items #", key: "totalItemsNum" },
    { header: "Category", key: "category" },
    { header: "Location", key: "location" },
    { header: "Person/s in-charge", key: "personsInCharge" },
  ];

  console.log("firstSheet.rowCount", firstSheet.rowCount);

  for (let i = 2; i < firstSheet.rowCount + 1; i++) {
    const row = firstSheet.getRow(i);

    const itemName = row.getCell("itemName").value;

    if (!itemName) {
      continue;
    }

    const totalItemsNum = row.getCell("totalItemsNum").value;
    const category = row.getCell("category").value;
    const location = row.getCell("location").value;
    const personsInCharge = row.getCell("personsInCharge").value;

    console.log(itemName, totalItemsNum, category, location, personsInCharge);
  }

  fs.writeFile("itemsToBeAdded.json", JSON.stringify(data), (err) => {
    if (err) throw err;
    console.log("Data written to file");
  });
}

addInventoryItemsFromSheet();
