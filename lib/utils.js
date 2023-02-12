const bcrypt = require('bcrypt');
const jsonwebtoken = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { builtinModules } = require('module');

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

function issueJWT(_id) {
    const expiresIn = '1d';

    const payload = {
        sub: _id,
        iat: Date.now()
    }

    const signedToken = jsonwebtoken.sign(payload, PRIV_KEY, {expiresIn: expiresIn, algorithm: 'RS256'})

    return {
        token: "Bearer " + signedToken,
        expires: expiresIn
    }
}

module.exports = { validPassword, genPassword, issueJWT };