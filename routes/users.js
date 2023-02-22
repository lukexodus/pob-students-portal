const router = require('express').Router();
const passport = require('passport');
const utils = require('../lib/utils');
const { sectionsFromEntries } = require('../config/sections');
const { connectToDB } = require('../config/database');
const { ObjectId } =  require('mongodb');
const { reorganizedAll, forceReorganize, isNewSchoolYear } = require('../lib/services');

require('dotenv').config();


router.get('/protected', passport.authenticate('user', { session: false }), (req, res, next) => {
    res.status(200).json({ success: true, msg: 'You are authorized!' })
});

router.post('/login', async (req, res, next) => {
    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');

        const user = await usersCollection.findOne({email: req.body.email});

        if (!user) {
            res.json({ success: false, msg: 'Could not find user.' });
        } 
        else if (user.role !== 'student' && user.approved === false) {
            res.json({ success: false, msg: 'Account is not yet approved.' });
        }
        else {
            const isValid = await utils.validPassword(req.body.password, user.hash);

            if (isValid) {
                delete user.hash;
                const jwt = utils.issueJWT(user);

                let response = { success: true, role: user.role, mode: "login" };
                if (user.role === 'student' || user.approved === true) {
                    response = {...response,  user,  token: jwt.token, expiresIn: jwt.expires}
                }

                res.status(200).json(response);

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
        if (req.body.adviseeSection) {
            newUser.adviseeSection = req.body.adviseeSection;
        }
        newUser.subjectClasses = req.body.subjectClasses;
    } else if (role === "parent") {

    }

    try {
        const db = await connectToDB();
        let stopRegistering = false;
        let findQuery = {email: newUser.email};
        let adminId = null;

        if (role === "admin") {
            console.log("checking availability of subject classes...");
            const sectionsCollection = db.collection(`${process.env.SCHOOLYEAR}.sections`);
            for (const section of Object.keys(newUser.subjectClasses)) {
                const findSubjectClassResult = await sectionsCollection.findOne({"section": section, "subjects.subject": {"$in": [...newUser.subjectClasses[section]]}});
                if (findSubjectClassResult) {
                    res.json({ success: false, msg: `A teacher already teaches one of the subjects you inputted at ${sectionsFromEntries[section]}.` });
                    stopRegistering = true;
                    break;
                }
            }

            if (newUser.adviseeSection && !stopRegistering) {

                console.log("checking adviser... (sections)");
                const findAdminResult = await sectionsCollection.findOne({section: newUser.adviseeSection}, {_id: 0, adviser: 1});

                if (findAdminResult) {
                    if (findAdminResult.adviser) {
                        res.json({ success: false, msg: `${findAdminResult.adviser.firstName} ${findAdminResult.adviser.lastName} is already the adviser of ${sectionsFromEntries[newUser.adviseeSection]}.` });
                        stopRegistering = true;
                    }

                }
            }
        }

        let usersCollection;
        if (!stopRegistering) {
            usersCollection = db.collection('users');
        }
        if (role === "student") {
            const LRNsCollection = db.collection('LRNs');
            const findLRNResult = await LRNsCollection.findOne({ _id: newUser.lrn });

            if (!findLRNResult) {
                res.json({ success: false, msg: "LRN is not registered in the school. If this is a mistake, please inform the school admins." });
                stopRegistering = true;
            } else {
                findQuery = {"$or": [{email: newUser.email}, {lrn: newUser.lrn}]};
            }
            
            const findUserResult = await usersCollection.findOne(findQuery, {_id: 1});

            if (findUserResult && !stopRegistering) {
                res.json({ success: false, msg: "An account is already registered with the inputted LRN/email." });
                stopRegistering = true;
            }
        }

        if (!stopRegistering) {
            console.log("Adding user...")

            if (role !== 'student') {
                newUser.approved = false;
            }

            const insertResult = await usersCollection.insertOne(newUser);
            const id = insertResult.insertedId;

            if (id) {
                delete newUser.hash;
                const jwt = utils.issueJWT({...newUser, _id: id});

                let response = {success: true, role, mode: 'register'};
                if (role === 'student') {
                    response = {...response, user: {...newUser, _id: id}, token: jwt.token, expiresIn: jwt.expires}
                }

                res.status(200).json(response);
            } else {
                res.json({ success: false, msg: "An error occured." });
            }
        }
    } catch (err) {
        next(err);
    }
});

router.post('/lrn', passport.authenticate('admin', { session: false }), async (req, res, next) => {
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

router.get('/lrn', passport.authenticate('admin', { session: false }), async (req, res, next) => {
    try {
        const db = await connectToDB();
        const LRNsCollection = db.collection('LRNs');

        const cursor = LRNsCollection.find({});
        const LRNs = await cursor.toArray();

        if (LRNs.length !== 0) {
            res.json({success: true, msg:'LRNs fetched.', LRNs: LRNs})
        } else {
            res.json({success: false, msg:'No LRNs found.'})
        }
    } catch (err) {
        next(err);
    }
});

router.get('/requests', passport.authenticate('admin', { session: false }), async (req, res, next) => {
    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');

        const cursor = usersCollection.find({approved: false});
        const accounts = await cursor.toArray();

        if (accounts.length !== 0) {
            res.json({success: true, msg:'Account requests fetched.', accounts: accounts})
        } else {
            res.json({success: false, msg:'No account requests found.'})
        }
    } catch (err) {
        next(err);
    }
});

router.patch('/requests', passport.authenticate('admin', { session: false }), async (req, res, next) => {
    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');
        const sectionsCollection = db.collection(`${process.env.SCHOOLYEAR}.sections`);
        const adminId = new ObjectId(req.body._id);
        let stopPatching;

        // const adminUser = await usersCollection.findOne({_id: adminId});
        const adminUser = req.user;

        console.log("checking availability of subject classes...");
        for (const section of Object.keys(adminUser.subjectClasses)) {
            const findSubjectClassResult = await sectionsCollection.findOne({"section": section, "subjects.subject": {"$in": [...adminUser.subjectClasses[section]]}});
            if (findSubjectClassResult) {
                res.json({ success: false, msg: `A teacher already teaches one of the specified subject at ${sectionsFromEntries[section]}. This request cannot be approved.` });
                stopPatching = true;
                break;
            }
        }

        if (adminUser.adviseeSection && !stopPatching) {
            console.log("checking adviser... (sections)");
            const findSectionResult = await sectionsCollection.findOne({section: adminUser.adviseeSection}, {_id: 0, adviser: 1});

            if (findSectionResult) {
                if (findSectionResult.adviser) {
                    res.json({ success: false, msg: `${findSectionResult.adviser.firstName} ${findSectionResult.adviser.lastName} is already the adviser of ${sectionsFromEntries[adminUser.adviseeSection]}. This request cannot be approved.` });
                    stopPatching = true;
                }
            }
        }

        let errorUpdatingSections;
        if (!stopPatching) {
            const updateAdminResult = await usersCollection.updateOne({_id: adminId}, {"$set": {approved: true}});

            console.log("updating subject classes... (sections)");
            for (const section of Object.keys(adminUser.subjectClasses)) {
                let subjectClasses = [];
                for (const subject of adminUser.subjectClasses[section]) {
                    subjectClasses.push({subject: subject, subjectTeacher: {_id: adminId, firstName: adminUser.firstName, lastName: adminUser.lastName}})
                }
                const upsertResult = await sectionsCollection.updateOne({section: section}, {gradeLevel: parseInt(section.match(/^\d*/)[0]), '$push': {subjects: {'$each': subjectClasses}}, '$setOnInsert': {achievements: []}}, {upsert: true});
                if (upsertResult.upsertedCount) {
                    console.log("updated sections collection (subject classes)")
                } else {
                    console.error("error updating sections collection (subject classes)")
                    errorUpdatingSections = true;
                }
            }

            if (adminUser.adviseeSection) {
                console.log("updating adviser... (sections)");
                const updateSectionResult = await sectionsCollection.updateOne({section: adminUser.adviseeSection}, {"$set": {adviser: {_id: adminId, firstName: adminUser.firstName, lastName: adminUser.lastName}}});
                if (updateSectionResult.modifiedCount) {
                    console.log("updated sections collection (adviser)")
                } else {
                    console.error("error updating sections collection (adviser)")
                    errorUpdatingSections = true;
                }
            }

            if (updateAdminResult.modifiedCount && !errorUpdatingSections) {
                res.json({success: true, msg:'Account successfully approved.'})
            } else {
                res.json({success: false, msg:'An error occured.'})
            }
        }

    } catch (err) {
        next(err);
    }
});

router.delete('/requests/:_id', passport.authenticate('admin', { session: false }), async (req, res, next) => {
    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');

        const deleteResult = await usersCollection.deleteOne({_id: new ObjectId(req.params._id)});

        if (deleteResult.deletedCount) {
            res.json({success: true, msg:'Account successfully rejected.'})
        } else {
            res.json({success: false, msg:'An error occured.'})
        }
    } catch (err) {
        next(err);
    }
});

router.post('/schedule', passport.authenticate('admin', { session: false }), async (req, res, next) => {
    const user = req.user;
    const section = req.body.section;
    const subject = req.body.subject;
    const schedule = req.body.schedule;

    const authorized = user.subjectClasses?.[section].includes(subject);
    if (!authorized) {
        res.json({success: false, msg:'Unauthorized.'});
        return;
    }

    try {
        const db = await connectToDB();
        const sectionsCollection = db.collection('sections');
        const updateResult = await sectionsCollection.updateOne({"subjects": {"$elemMatch": {subject: subject}}}, {"$push": {"subjects.$.schedule": schedule}});
        if (!updateResult.modifiedCount) {
            res.json({success: false, msg:'Failed to add schedule.'})
        } else {
            res.json({success: true, msg:'Schedule added successfully.'})
        }

    } catch (err) {
        next(err);
    }
});

module.exports = router;

