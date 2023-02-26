const router = require('express').Router();
const passport = require('passport');
const { connectToDB } = require('../config/database');
const { schoolYear } = require('../server');
require('dotenv').config();

router.use('/users', require('./users'));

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
        const sectionsCollection = db.collection(`${schoolYear}.sections`);
        const updateResult = await sectionsCollection.updateOne({"subjects": {"$elemMatch": {subject: subject}}}, {"$push": {"subjects.$.schedule": schedule}});
        if (!updateResult.modifiedCount) {
            res.json({success: false, msg:'Failed to add schedule.'})
        } else {
            res.json({success: true, msg:'Schedule updated.'})
        }

    } catch (err) {
        next(err);
    }
});

router.post('/requirements', passport. authenticate('admin', { session: false }), async (req, res, next) => {
    
})

module.exports = router;
