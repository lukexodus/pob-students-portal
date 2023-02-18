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

        if (!user) {
            res.status(401).json({ success: false, msg: 'Could not find user.' });
        }

        const isValid = utils.validPassword(req.body.password, user.hash);

        if (isValid) {
            delete user.hash;
            const jwt = utils.issueJWT(user);

            res.status(200).json({ success: true, user,  token: jwt.token, expiresIn: jwt.expires });

        } else {
            res.status(401).json({ success: false, msg: "You entered the wrong password." })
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

        const findUserResult = await usersCollection.findOne({ email: newUser.email });
        
        if (findUserResult) {
            res.json({ success: false, msg: "Email is already registered." });
        } else {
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

