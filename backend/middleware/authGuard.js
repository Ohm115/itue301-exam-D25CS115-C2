const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const token = /^Bearer\s+(\S+)$/i.exec(req.get('Authorization') || '')?.[1];
  try {
    const { id, role } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { id, role };
  } catch {
    return res.status(401).json({ success: false, message: 'A valid sign-in token is required.' });
  }
  next();
};
