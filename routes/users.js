const router = require('express').Router();
const passport = require('passport');
const utils = require('../lib/utils');
const { connectToDB } = require('../config/database')



router.get('/protected', passport.authenticate('jwt', { session: false }), (req, res, next) => {
    res.status(200).json({ success: true, msg: 'You are authorized!' })
});

router.post('/login', async (req, res, next) => {
    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');

        const user = await usersCollection.findOne({username: req.body.username});

        if (!user) {
            res.status(401).json({ success: false, msg: 'could not find user' });
        }

        const isValid = utils.validPassword(req.body.password, user.hash);

        if (isValid) {
            const tokenObject = utils.issueJWT(user);

            res.status(200).json({ success: true, user: { username: user.username },  token: tokenObject.token, expiresIn: tokenObject.expires });
        } else {
            res.status(401).json({ success: false, msg: "you entered the wrong password;" })
        }

    } catch (err) {
        next(err);
    }
});

router.post('/register', async (req, res, next) => {
    console.log("req.body ", req.body);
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
        const usersCollection = db.collection(`users.${role}s`);

        const insertResult = await usersCollection.insertOne(newUser);
        const id = insertResult.insertedId;

        if (id) {
            const jwt = utils.issueJWT({...newUser, _id: id});

            let response = {success: true, user: {_id: id, ...newUser}, token: jwt.token, expiresIn: jwt.expires};
            delete response.hash;

            res.status(200).json(response);
        }
    } catch (err) {
        next(err);
    }
});

router.post('/add-lrn', passport.authenticate('jwt', { session: false }), async (req, res, next) => {
    const LRNs = req.body.LRNs;

    try {
        const db = await connectToDB();
        const LRNsCollection = db.collection('users.students.LRNs');

        const insertResult = await LRNsCollection.insertMany(LRNs);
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

router.post('/get-test', async (req, res, next) => {
    res.json({ ...req.body.jsonData })
});

module.exports = router;