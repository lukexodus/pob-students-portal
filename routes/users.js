const router = require('express').Router();
const passport = require('passport');
const utils = require('../lib/utils');
const { connectToDB } = require('../config/database')


router.get('/protected', passport.authenticate('non-admin', { session: false }), (req, res, next) => {
    res.status(200).json({ success: true, msg: 'You are authorized!' })
});

router.post('/login', async (req, res, next) => {
    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');

        const user = await usersCollection.findOne({email: req.body.email});

        console.log("user ", user);

        if (!user) {
            res.json({ success: false, msg: 'Could not find user.' });
        } else {
            console.log("req.body.password", req.body.password);
            console.log("user.hash", user.hash)
            const isValid = await utils.validPassword(req.body.password, user.hash);

            if (isValid) {
                delete user.hash;
                const jwt = utils.issueJWT(user);

                res.status(200).json({ success: true, user,  token: jwt.token, expiresIn: jwt.expires });

            } else {
                res.json({ success: false, msg: "You entered the wrong password." })
            }
        }

    } catch (err) {
        next(err);
    }
});

router.post('/register', async (req, res, next) => {
    const hashedPassword = await utils.genPassword(req.body.password);
    const role = req.body.role;

    const newUser = {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        role: role,
        email: req.body.email,
        hash: hashedPassword,
    }

    if (role === "student") {
        newUser.lrn = req.body.lrn;
        newUser.section = req.body.section;
    } else if (role === "admin") {
        if (newUser.adviseeSection) {
            newUser.adviseeSection = req.body.adviseeSection;
        }
        newUser.subjectClasses = req.body.subjectClasses;
    } else if (role === "parent") {

    }

    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');

        const LRNsCollection = db.collection('LRNs');
        const findLRNResult = await LRNsCollection.findOne({ _id: newUser.lrn });

        let stopRegistering = false;

        if (!findLRNResult) {
            res.json({ success: false, msg: "LRN is not registered in the school. If this is a mistake, please inform the school admins." });
            stopRegistering = true;
        }

        const findUserResult = await usersCollection.findOne({"$or": [{email: newUser.email}, {lrn: newUser.lrn}]});

        if (findUserResult && !stopRegistering) {
            res.json({ success: false, msg: "An account is already registered with the inputted LRN/email." });
            stopRegistering = true;
        }

        if (!stopRegistering) {
            console.log("adding user...")

            const insertResult = await usersCollection.insertOne(newUser);
            const id = insertResult.insertedId;

            if (id) {
                delete newUser.hash;
                const jwt = utils.issueJWT({...newUser, _id: id});

                let response = {success: true, user: {_id: id, ...newUser}, token: jwt.token, expiresIn: jwt.expires};

                res.status(200).json(response);
            } else {
                res.json({ success: false, msg: "An error occured." });
            }
        }
    } catch (err) {
        next(err);
    }
});

router.post('/add-lrn', passport.authenticate('admin', { session: false }), async (req, res, next) => {
    const LRNs = JSON.parse(req.body.LRNs);
    console.log("LRNs ", LRNs);

    try {
        const db = await connectToDB();
        const LRNsCollection = db.collection('LRNs');

        const insertResult = await LRNsCollection.insertMany(LRNs, { "ordered": false });
        const insertedCount = insertResult.insertedCount;

        if (insertedCount !== 0) {
            res.json({success: true, msg:'LRNs added.'})
        } else {
            res.json({success: false, msg:'An error occured.'})
        }
    } catch (err) {
        next(err);
    }
});

module.exports = router;

