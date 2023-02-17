import { DateTime } from "luxon";

export function setLocalStorage(responseObjData) {
    const expires = DateTime.now().plus({seconds: responseObjData.expiresIn})

    localStorage.setItem('token', responseObjData.token);
    localStorage.setItem('expires', JSON.stringify(expires.valueOf() * 1000));
}

export function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('expires');
}

export function isLoggedIn() {
    return DateTime.now().startOf('day') < getExpiration().startOf('day');
}

export function isLoggedOut() {
    return !isLoggedIn();
}

export function getExpiration() {
    const expiration = localStorage.getItem('expires');
    const expiresAt = JSON.parse(expiration);
    return DateTime.fromSeconds(expiresAt);
}