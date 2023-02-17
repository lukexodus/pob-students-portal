const bcrypt = require('bcrypt');
const jsonwebtoken = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const pathToKey = path.join(__dirname, '..', 'id_rsa_priv.pem');
const PRIV_KEY = fs.readFileSync(pathToKey, 'utf8');

async function validPassword(password, hash) {
    try {
        return result = await bcrypt.compare(password, hash)
    } catch (err) {
        throw err
    }
}

async function genPassword(password) {
    const saltRounds = 10;
    try {
        return hashedPassword = await bcrypt.hash(password, saltRounds)
    } catch (err) {
        throw err
    }
    
}

function issueJWT(user) {
    const expiresIn = 60 * 60 * 24 * 7;

    const payload = {
        sub: user._id,
        iat: Date.now(),
        role: user.role
    }

    const signedToken = jsonwebtoken.sign(payload, PRIV_KEY, {expiresIn: expiresIn, algorithm: 'RS256'})

    return {
        token: "Bearer " + signedToken,
        expires: expiresIn
    }
}

module.exports = { validPassword, genPassword, issueJWT };