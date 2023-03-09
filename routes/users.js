const router = require('express').Router();
const passport = require('passport');
const utils = require('../lib/utils');
const { connectToDB } = require('../config/database');
const { ObjectId } =  require('mongodb');
const { getSchoolYear, getSections, getSubjects } = require('../lib/services');
const { syncHandler } = require('../lib/middlewares');

require('dotenv').config();

router.post('/login', async (req, res, next) => {
    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');

        const user = await usersCollection.findOne({email: req.body.email}, {hash: 0, logoutRequired: 0});

        if (!user) {
            res.json({ success: false, msg: 'Could not find user' });
            return
        } 
        else if (user.role !== 'student' && user.approved === false) {
            res.json({ success: false, msg: 'Account is not yet approved' });
            return
        }
        else {
            const isValid = await utils.validPassword(req.body.password, user.hash);

            if (isValid) {
                const jwt = utils.issueJWT(user);

                let response = { success: true, role: user.role, mode: "login" };
                if (user.role === 'student') {
                    const sectionsCollection = db.collection(`${await getSchoolYear()}.sections`);
                    const sectionDoc = await sectionsCollection.findOne({section: user.section}, {subjects: 1});
                    console.log('sectionDoc', sectionDoc);
                    if (!sectionDoc) {
                        console.error("Failed to fetch subjects.")
                        res.json({ success: false, msg: "An error occured" })
                        return
                    }
                    response = {...response, subjects: sectionDoc.subjects};
                }
                if (user.role === 'student' || user.approved === true) {
                    response = {...response,  user, map: {sections: await getSections(), subjects: await getSubjects()},  token: jwt.token, expiresIn: jwt.expires}
                }

                res.status(200).json(response);

            } else {
                res.json({ success: false, msg: "You entered the wrong password" })
            }
        }

    } catch (err) {
        next(err);
    }
});

router.post('/register', async (req, res, next) => {
    const hashedPassword = await utils.genPassword(req.body.password);
    const role = req.body.role;
    console.log(req.body);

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
        newUser.nonTeaching = req.body.nonTeaching;
        newUser.subjectClasses = req.body.subjectClasses;
    } else if (role === "parent") {

    }

    try {
        const sections = await getSections();

        const db = await connectToDB();
        let findQuery = {email: newUser.email};
        let userID = null;

        const sectionsCollection = db.collection(`${await getSchoolYear()}.sections`);
        if (role === "admin" && !newUser.nonTeaching) {
            console.log("Checking availability of subject classes...");
            for (const section of Object.keys(newUser.subjectClasses)) {
                const findSubjectClassResult = await sectionsCollection.findOne({"section": section, "subjects.subject": {"$in": [...newUser.subjectClasses[section]]}});
                if (findSubjectClassResult) {
                    res.json({ success: false, msg: `A teacher already teaches one of the subjects you inputted at ${sections.find(doc => doc.value === section).name}` });
                    return
                }
            }

            if (newUser.adviseeSection) {

                console.log("Checking adviser... (sections)");
                const findAdminResult = await sectionsCollection.findOne({section: newUser.adviseeSection}, {_id: 0, adviser: 1});

                if (findAdminResult) {
                    if (findAdminResult.adviser) {
                        res.json({ success: false, msg: `${findAdminResult.adviser.firstName} ${findAdminResult.adviser.lastName} is already the adviser of ${sections.find(doc => doc.value === newUser.adviseeSection).name}.` });
                        return
                    }

                }
            }
        }

        usersCollection = db.collection('users');
        if (role === "student") {
            const LRNsCollection = db.collection('LRNs');
            const findLRNResult = await LRNsCollection.findOne({ _id: newUser.lrn });

            if (!findLRNResult) {
                res.json({ success: false, msg: "LRN is not registered in the school. If this is a mistake, please inform the school admins." });
                return
            } else {
                findQuery = {"$or": [{email: newUser.email}, {lrn: newUser.lrn}]};
            }
            
            const findUserResult = await usersCollection.findOne(findQuery, {_id: 1});

            if (findUserResult) {
                res.json({ success: false, msg: "An account is already registered with the inputted LRN/email" });
                return
            }
        }

        console.log("Adding user...")

        if (role !== 'student') {
            newUser.approved = false;
        }

        const insertResult = await usersCollection.insertOne(newUser);
        const id = insertResult.insertedId;

        const subjectsCollection = db.collection(`${await getSchoolYear()}.subjects`);
        if (id) {
            if (role === 'student') {
                const upsertResult = await sectionsCollection.updateOne({section: newUser.section}, {"$push": {students: id}, '$setOnInsert': {gradeLevel: parseInt(newUser.section.match(/^\d+/)[0]), achievements: []}}, {upsert: true});
                if (!upsertResult.modifiedCount && !upsertResult.upsertedCount) {
                    console.error("Failed to add student id to section document");
                    res.json({ success: false, msg: "An error occured" });
                    return
                }

                const sectionDoc = await sectionsCollection.findOne({"section": newUser.section})
                const subjects = sectionDoc.subjects.map(subject => subject.subject);
                let errorOccured = false;
                for (let subject of subjects) {
                    const upsert2Result = await subjectsCollection.updateOne(
                        { "subject": subject },
                        { "$push": { "involved": id }, "$setOnInsert": { "subject": subject } },
                        { upsert: true }
                    );
                    console.log("upsert2Result", upsert2Result);
                    if (!((upsert2Result.matchedCount && upsert2Result.modifiedCount) || upsert2Result.upsertedCount)) {
                        console.log("Failed to add student user to subjects collection")
                        res.json({success: false, msg: "An error occured"});
                        errorOccured = true;
                        break
                    }
                }
                if (errorOccured) {
                    return;
                }
            }

            delete newUser.hash;
            delete newUser.logoutRequired;
            const jwt = utils.issueJWT({...newUser, _id: id});
            
            let response = {success: true, role, mode: 'register'};
            if (role === 'student') {
                response = {...response, user: {...newUser, _id: id}, map: {sections: await getSections(), subjects: await getSubjects()}, token: jwt.token, expiresIn: jwt.expires}
            }

            res.status(200).json(response);
        } else {
            res.json({ success: false, msg: "An error occured" });
        }
    } catch (err) {
        next(err);
    }
});

router.get('/lrn', passport.authenticate('admins', { session: false, failureRedirect: '/auth' }), syncHandler, async (req, res, next) => {
    try {
        const db = await connectToDB();
        const LRNsCollection = db.collection('LRNs');

        const cursor = LRNsCollection.find({});
        const LRNs = await cursor.toArray();

        if (LRNs.length !== 0) {
            res.json({success: true, msg:'LRNs fetched', LRNs: LRNs})
        } else {
            res.json({success: false, msg:'No LRNs found'})
        }
    } catch (err) {
        next(err);
    }
});

router.post('/lrn', passport.authenticate('admins', { session: false, failureRedirect: '/auth' }), syncHandler, async (req, res, next) => {
    const LRNs = JSON.parse(req.body.LRNs);

    try {
        const db = await connectToDB();
        const LRNsCollection = db.collection('LRNs');

        const insertResult = await LRNsCollection.insertMany(LRNs, { "ordered": false });
        const insertedCount = insertResult.insertedCount;

        if (insertedCount !== 0) {
            res.json({success: true, msg:'LRNs added'})
        } else {
            res.json({success: false, msg:'An error occured'})
        }
    } catch (err) {
        if (err.code === 11000) {
            res.json({success: true, msg:'Some of the LRNs inputted are already registered', LRNs: LRNs})
        } else {
            next(err);
        }
    }
});

router.delete('/lrn', passport.authenticate('admins', { session: false, failureRedirect: '/auth' }), syncHandler, async (req, res, next) => {
    const LRNsDocs = JSON.parse(req.query.LRNs);
    const LRNs = LRNsDocs.map(LRNDoc => LRNDoc._id);

    try {
        const db = await connectToDB();
        const LRNsCollection = db.collection('LRNs');

        const deleteResult = await LRNsCollection.deleteMany({"_id": {"$in" : LRNs}});
        res.json({success: true, msg: `${deleteResult.deletedCount} LRNs were deleted.`})
    } catch (err) {
        next(err);
    }
});

router.get('/requests', passport.authenticate('admins', { session: false, failureRedirect: '/auth' }), syncHandler, async (req, res, next) => {
    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');

        const cursor = usersCollection.find({approved: false}, {hash: 0, logoutRequired: 0});
        const accounts = await cursor.toArray();

        if (accounts.length !== 0) {
            res.json({success: true, msg:'Account requests fetched', accounts: accounts});
        } else {
            res.json({success: false, msg:'No pending account requests', count: 0});
        }
    } catch (err) {
        console.log(err);
        next(err);
    }
});

router.patch('/requests', passport.authenticate('admins', { session: false, failureRedirect: '/auth' }), syncHandler, async (req, res, next) => {
    try {
        const sections = await getSections();

        const db = await connectToDB();
        const usersCollection = db.collection('users');
        const sectionsCollection = db.collection(`${await getSchoolYear()}.sections`);
        const userID = new ObjectId(req.body._id);
        const role = req.body.role;
        const nonTeaching = req.body.nonTeaching;
        const subjects = req.body.subjects;

        const userDoc = await usersCollection.findOne({_id: userID});

        if (role === 'admin' && !nonTeaching) {
            console.log("Checking availability of subject classes...");
            for (const section of Object.keys(userDoc.subjectClasses)) {
                const findSubjectClassResult = await sectionsCollection.findOne({"section": section, "subjects.subject": {"$in": [...userDoc.subjectClasses[section]]}}, {_id: 1});
                if (findSubjectClassResult) {
                    res.json({ success: false, msg: `A teacher already teaches one of the specified subject at ${sections.find(doc => doc.value === section).name}. This request cannot be approved.` });
                    return
                }
            }

            if (userDoc.adviseeSection) {
                console.log("Checking adviser... (sections)");
                const findSectionResult = await sectionsCollection.findOne({section: userDoc.adviseeSection}, {_id: 0, adviser: 1});

                if (findSectionResult) {
                    if (findSectionResult.adviser) {
                        res.json({ success: false, msg: `${findSectionResult.adviser.firstName} ${findSectionResult.adviser.lastName} is already the adviser of ${sections.find(doc => doc.value === userDoc.adviseeSection).name}. This request cannot be approved.` });
                        return
                    }
                }
            }

            let errorOccured = false;
            const subjectsCollection = db.collection(`${await getSchoolYear()}.subjects`);
            for (let subject of subjects) {
                const upsertResult = await subjectsCollection.updateOne(
                    { "subject": subject },
                    { "$push": { "involved": userID }, "$setOnInsert": { "subject": subject } },
                    { upsert: true }
                );
                console.log("upsertResult", upsertResult);
                if (!((upsertResult.matchedCount && upsertResult.modifiedCount) || upsertResult.upsertedCount)) {
                    console.log("Failed to add admin user to subjects collection")
                    res.json({success: false, msg: "An error occured"});
                    errorOccured = true;
                    break
                }
            }
            if (errorOccured) {
                return;
            }
        }

        const updateAdminResult = await usersCollection.updateOne({_id: userID}, {"$set": {approved: true}});

        if (role === 'admin' && !nonTeaching) {
            console.log("Updating subject classes... (sections)");
            for (const section of Object.keys(userDoc.subjectClasses)) {
                let subjectClasses = [];
                for (const subject of userDoc.subjectClasses[section]) {
                    subjectClasses.push({subject: subject, subjectTeacher: {_id: userID, firstName: userDoc.firstName, lastName: userDoc.lastName}})
                }
                const upsertResult = await sectionsCollection.updateOne({section: section}, {"$set": {gradeLevel: parseInt(section.match(/^\d+/)[0])}, '$push': {subjects: {'$each': subjectClasses}}, '$setOnInsert': {achievements: []}}, {upsert: true});
                if (upsertResult.upsertedCount || upsertResult.modifiedCount) {
                    console.log("Updated sections collection (subject classes)")
                } else {
                    console.error("Error updating sections collection (subject classes)")
                    res.json({success: false, msg:'An error occured'})
                    return
                }
            }

            if (userDoc.adviseeSection) {
                console.log("Updating adviser... (sections)");
                const updateSectionResult = await sectionsCollection.updateOne({section: userDoc.adviseeSection}, {"$set": {adviser: {_id: userID, firstName: userDoc.firstName, lastName: userDoc.lastName}}});
                if (updateSectionResult.modifiedCount) {
                    console.log("Updated sections collection (adviser)")
                } else {
                    console.error("Error updating sections collection (adviser)")
                    res.json({success: false, msg:'An error occured'})
                    return
                }
            }


        }

        if (updateAdminResult.modifiedCount) {
            res.json({success: true, msg:'Account successfully approved'})
        } else {
            res.json({success: false, msg:'An error occured'})
        }

    } catch (err) {
        next(err);
    }
});

router.delete('/requests/:_id', passport.authenticate('admins', { session: false, failureRedirect: '/auth' }), syncHandler, async (req, res, next) => {
    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');

        const deleteResult = await usersCollection.deleteOne({_id: new ObjectId(req.params._id)});

        if (deleteResult.deletedCount) {
            res.json({success: true, msg:'Account successfully rejected'})
        } else {
            res.json({success: false, msg:'An error occured'})
        }
    } catch (err) {
        next(err);
    }
});

router.get('/users', passport.authenticate('admins', { session: false, failureRedirect: '/auth' }), syncHandler, async (req, res, next) => {
    const category = req.query.category

    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');
        let query = {"approved": true};

        if (category === 'all') {
            console.log('all category')
        } else if (category === 'admin') {
            query = {...query, role: 'admin'};
        }
        else if (category === 'parent') {
            query = {...query, role: 'parent'};
        }
        else if (category === 'student') {
            query = {role: 'student'};
        }

        const cursor = usersCollection.find(query, {hash: 0, approved: 0, logoutRequired: 0})
        const users = await cursor.toArray();
        const usersList = users.map((user) => {
            delete user.hash;
            delete user.approved;
            delete user.logoutRequired;
            return user
        })
        if (usersList.length !== 0) {
            res.json({success: true, users: usersList});
        } else {
            res.json({success: false, msg:'No users found'})
        }

    } catch (err) {
        console.log("Error fetching users.");
        res.json({succes: false, msg: "Error fetching users"})
    }
})

router.delete('/users', passport.authenticate('superadmin', { session: false, failureRedirect: '/auth' }), syncHandler, async (req, res, next) => {
    const idsList = JSON.parse(req.query.ids);
    const idsListObjectIds = idsList.map((id => new ObjectId(id)))
    const category = req.query.category;

    try {
        const db = await connectToDB();
        const usersCollection = db.collection('users');
        const sectionsCollection = db.collection(`${await getSchoolYear()}.sections`);
        const subjectsCollection = db.collection(`${await getSchoolYear()}.subjects`);
        if (category === 'student') {
            const sections = JSON.parse(req.query.sections);
            const updateResult = await sectionsCollection.updateMany({"section": {"$in": sections}}, {"$pull": {"students": {"$in": idsListObjectIds}}});
            if (!updateResult.modifiedCount && !updateResult.matchedCount) {
                console.log("Failed to remove user/s from sections collections")
                res.json({success: false, msg:'An error occured'});
                return
            }

            const subjects = [];
            const cursor = sectionsCollection.find({"section": {"$in": sections}});
            const sectionObjectsList = await cursor.toArray();
            for (const sectionObject of sectionObjectsList) {
                sectionObject.subjects.forEach(subject => {
                    if (!subjects.includes(subject.subject)) {
                        subjects.push(subject.subject);
                    }
                });
            }
            const update2Result = await subjectsCollection.updateMany({"subject": {"$in": subjects}}, {"$pull": {"involved": {"$in": idsListObjectIds}}});
            if (sectionObjectsList.length === 0 || (!update2Result.matchedCount && !update2Result.modifiedCount)) {
                res.json({success: false, msg: "Failed to removed student users from the subjects collection"})
                return
            }
        } else if (category === 'admin') {
            const updateResult = await sectionsCollection.updateMany({"subjects": {"$elemMatch": {"subjectTeacher._id": {"$in": idsListObjectIds}}}}, {"$pull": {"subjects": {"subjectTeacher._id": {"$in": idsListObjectIds}}}});
            if (!updateResult.modifiedCount && !updateResult.matchedCount) {
                console.log("Failed to remove admins as subject teachers.")
                res.json({success: false, msg:'An error occured'});
                return
            }
            const update2Result = await sectionsCollection.updateMany({"adviser._id": {"$in": idsListObjectIds}}, {"$unset": {adviser: 1}});
            if (!update2Result.modifiedCount && !update2Result.matchedCount) {
                console.log("Failed to remove admins as advisers.")
                res.json({success: false, msg:'An error occured'});
                return
            }

            const update3Result = await subjectsCollection.updateMany({}, {"$pull": {"involved": {"$in": idsListObjectIds}}});
            if (!update3Result.matchedCount && !update3Result.modifiedCount) {
                console.log("Failed to remove admin users from subjects collection")
                res.json({success: false, msg: 'An error occured'})
                return
            }
        }

        const deleteResult = await usersCollection.deleteMany({_id: {"$in": idsListObjectIds}});

        if (deleteResult.deletedCount) {
            res.json({success: true, msg:'Account/s deleted successfully'})
        } else {
            res.json({success: false, msg:'An error occured'})
        }
    } catch (err) {
        next(err);
    }
});

module.exports = router;

