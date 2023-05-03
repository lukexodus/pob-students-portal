const ExcelJS = require("exceljs");

const workbook = new ExcelJS.Workbook();

const sheet = workbook.addWorksheet("First Sheet", {
  headerFooter: { firstHeader: "Hello Exceljs", firstFooter: "Hello World" },
});

sheet.columns = [
  { header: "Id", key: "id", width: 10 },
  { header: "Name", key: "name", width: 32 },
  { header: "D.O.B.", key: "DOB", width: 10 },
];
