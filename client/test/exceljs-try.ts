const ExcelJS = require("exceljs");

const workbook = new ExcelJS.Workbook();

const sheet = workbook.addWorksheet("First Sheet", {
  headerFooter: { firstHeader: "Hello Exceljs", firstFooter: "Hello World" },
});
