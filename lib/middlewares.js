const syncHandler =  async (req, res, next) => {
    console.log("inside global middleware")
    next();
}

module.exports = { syncHandler };
