const express = require('express');
const cors = require('cors');

const path = require('path');

const app = express();

const PORT = 5000;
app.use(cors());
const corsOptions = {
    origin: "http://localhost:5174"
}
// app.use(express.json());
// app.use(express.urlencoded({extended: true}));
// app.use((req, res, next) => {
    // res.header("Access-Control-Allow-Origin", "*");
    // res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
    // next();
//   });

app.get("/api", cors(corsOptions), (req, res) => {
    res.json({ "users": ["userOne", "userTwo", "userThree"]})
})

app.listen(PORT, () => {console.log("Server started on port ${PORT}")})