const fs = require('fs');
const path = require('path');
const JwtStrategy = require('passport-jwt').Strategy;
const ExtractJwt = require('passport-jwt').ExtractJwt;
const { connectToDB } = require('./database');
const ObjectId = require('mongodb').ObjectId

require('dotenv').config();

const pathToKey = path.join(__dirname, '..', 'id_rsa_pub.pem');
const PUB_KEY = fs.readFileSync(pathToKey, 'utf8');

const options = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: PUB_KEY,
    algorithms: ['RS256']
};

const strategy = new JwtStrategy(options, async (payload, done) => {
    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');

        console.log("payload: ", payload);

        const user = await usersCollection.findOne({ _id: new ObjectId(payload.sub) });

        console.log("user: ", user);

        if (user) {
            return done(null, user);
        } else {
            return done(null, false);
        }
    } catch (err) {
        done(err, null);
    }
    
})

module.exports = (passport) => {
    passport.use(strategy);
}