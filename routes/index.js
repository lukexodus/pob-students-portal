const router = require('express').Router();
const passport = require('passport');
const { connectToDB } = require('../config/database');
const { getSchoolYear, getSections, getSubjects } = require('../lib/services');
require('dotenv').config();
const { syncHandler } = require('../lib/middlewares');

router.use('/users', require('./users'));

router.post('/schedule', passport.authenticate('admin', { session: false, failureRedirect: '/auth' }), syncHandler, async (req, res, next) => {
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
        const sectionsCollection = db.collection(`${await getSchoolYear()}.sections`);
        const updateResult = await sectionsCollection.updateOne({"subjects": {"$elemMatch": {subject: subject}}}, {"$push": {"subjects.$.schedule": schedule}});
        if (!updateResult.modifiedCount) {
            res.json({success: false, msg:'Failed to add schedule.'})
        } else {
            res.json({success: true, msg:'Schedule updated.', ...res.additionalFields})
        }

    } catch (err) {
        next(err);
    }
});

// TODO
router.post('/requirements', passport. authenticate('admin', { session: false }), syncHandler, async (req, res, next) => {
    
})

router.get('/sections', async (req, res, next) => {
    try {
        res.json({success: true, sections: await getSections(), ...res.additionalFields});
    } catch {
        res.json({success: false, msg:'An error occured.'})
    }
})

router.get('/subjects', async (req, res, next) => {
    try {
        res.json({success: true, subjects: await getSubjects(), ...res.additionalFields});
    } catch {
        res.json({success: false, msg:'An error occured.'})
    }
})

router.get('/data', async (req, res, next) => {
    const dataToFetch = JSON.parse(req.query.dataToFetch);
    const response = {success: true, ...res.additionalFields};

    try {
        for (const item of dataToFetch) {
            if (item === "sections") {
                const sections = await getSections();
                response.sections = sections;
            } else if (item === "subjects") {
                const subjects = await getSubjects();
                response.subjects = subjects;
            }
        }
    
        res.json(response);
    } catch {
        res.json({success: false, msg:'An error occured.'})
    }
})

router.get('/user', passport.authenticate('user', { session: false, failureRedirect: '/auth' }), syncHandler, async (req, res, next) => {
    try {
        const user = req.user;
        delete user.hash;
        delete user.logoutRequired;
        res.json({success: true, user: user, ...res.additionalFields});
    } catch (err) {
        console.log("Error getting user.");
        res.json({succes: false, msg: "Error getting user."})
    }
})

module.exports = router;
