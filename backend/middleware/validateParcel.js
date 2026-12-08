const mongoose = require('mongoose');
const { SERVICE_TYPES } = require('../models/Parcel');

module.exports = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body || {};
  const valid = mongoose.isObjectIdOrHexString(originHubId)
    && typeof destinationCity === 'string' && Boolean(destinationCity.trim())
    && Number.isFinite(weightKg) && weightKg >= 0.1 && weightKg <= 30
    && SERVICE_TYPES.includes(serviceType);

  if (!valid) {
    return res.status(400).json({
      success: false,
      message: 'Provide a valid origin hub, destination city, weight from 0.1 to 30 kg, and standard or express service.',
    });
  }
  next();
};
