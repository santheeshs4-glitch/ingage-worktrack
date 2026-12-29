/* Vercel entry point: every request is handled by the Express app in backend/ (set DATABASE_URL in the Vercel project). */
module.exports = require('../backend/src/app');
