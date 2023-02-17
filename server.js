const express = require('express');
const cors = require('cors');
const path = require('path');
const passport = require('passport');
require('dotenv').config()

const PORT = 5000;

const app = express();

require('./config/database');
require('./config/passport')(passport);

app.use(passport.initialize());

app.use(express.json());
app.use(express.urlencoded({extended: true}));

const corsOptions = {
    origin: process.env.CLIENT_URL
};
// app.use(cors(corsOptions));
app.use(cors());

app.use(express.static(path.join(__dirname, 'client', 'public')));

app.use("/api/v1", require('./routes'));

app.listen(PORT, () => {console.log(`Server started on port ${PORT}`)})