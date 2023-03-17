const syncHandler =  async (req, res, next) => {
    const user = req.user
    if (user.logoutRequired) {
        res.json({logoutRequired: true});
        return
    }
    next();
}

module.exports = { syncHandler };
