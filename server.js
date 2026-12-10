const express = require("express");
const cors = require("cors");
const path = require("path");
const passport = require("passport");
require("dotenv").config();
process.env.TZ = 'Asia/Manila';

const PORT = 5000;

const app = express();

require("./config/passport")(passport);

app.use(passport.initialize());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const corsOptions = {
  origin: [process.env.CLIENT_URL, "http://google.com", "https://google.com"],
  credentials: true
};
app.use(cors(corsOptions));

app.use(express.static(path.join(__dirname, "client", "public")));

app.use("/api/v1", require("./routes"));

// Exported for the tests, which drive the real handlers through supertest. The listener
// only opens when this file is the entry point, so requiring it in a test starts nothing.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
  });
}

module.exports = app;
