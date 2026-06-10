const jwt = require('jsonwebtoken');

/**
 * Decodes the token if present but DOES NOT block the request if missing.
 * Used for routes that show public content but need user context for personalization.
 */
const softAuth = (req, res, next) => {
  const token = (req.headers.authorization?.split(' ')[1]) || req.query.token;
  
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    req.user = null;
    next();
  }
};

module.exports = softAuth;
