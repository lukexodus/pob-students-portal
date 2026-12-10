export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const NODE_ENV = import.meta.env.MODE || "development";

// Public keys only. The reCAPTCHA secret lives on the API (RECAPTCHA_SECRET_KEY)
// and is never shipped to the browser.
export const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";
