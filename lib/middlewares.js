const syncHandler =  async (req, res, next) => {
    const user = req.user
    if (user.logoutRequired) {
        res.additionalFields = {logoutRequired: true}
    }
    next();
}

module.exports = { syncHandler };
