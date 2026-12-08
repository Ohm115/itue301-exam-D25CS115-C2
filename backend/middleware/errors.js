function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Endpoint not found.' });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.name === 'ValidationError') {
    const fields = Object.keys(error.errors);
    const errors = fields.map((field) => {
      const messages = {
        email: 'Enter a valid email address.',
        pincode: 'Enter a six-digit pincode.',
        weightKg: 'Weight must be between 0.1 and 30 kg.',
      };
      return messages[field] || `Check the ${field} field.`;
    });
    return res.status(400).json({ success: false, message: 'Validation failed.', errors });
  }
  if (error.code === 11000) {
    const message = error.keyPattern?.email ? 'Email is already registered.' : 'A unique value already exists.';
    return res.status(409).json({ success: false, message });
  }
  if (error.name === 'CastError' || error.type === 'entity.parse.failed') {
    const message = error.name === 'CastError' ? 'Invalid identifier.' : 'Invalid JSON request body.';
    return res.status(400).json({ success: false, message });
  }
  console.error('Request failed:', error.name);
  res.status(500).json({ success: false, message: 'An unexpected server error occurred.' });
}

module.exports = { notFound, errorHandler };
