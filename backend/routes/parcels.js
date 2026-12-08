const router = require('express').Router();
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const { Parcel, FLOW } = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res) => {
  const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;
  const [hub, customer] = await Promise.all([
    Hub.findById(originHubId).select('isOperational'),
    Customer.findById(req.user.id).select('email'),
  ]);
  if (!customer) return res.status(401).json({ success: false, message: 'Sign in again to book a parcel.' });
  if (!hub?.isOperational) {
    return res.status(400).json({ success: false, message: 'Choose an existing, operational origin hub.' });
  }

  const parcel = await Parcel.create({
    trackingId: `SP-${randomUUID()}`,
    customerId: req.user.id, originHubId, destinationCity, weightKg, serviceType,
    charge: Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1)),
  });

  res.status(201).json({ success: true, trackingId: parcel.trackingId, parcel });
  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId, destinationCity: parcel.destinationCity, email: customer.email,
  });
});

router.get('/my', authGuard, authorize('customer'), async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city');
  res.json({ success: true, parcels });
});

router.get('/queue', authGuard, authorize('agent'), async (req, res) => {
  const parcels = await Parcel.find({ status: { $in: FLOW.slice(0, -1) } })
    .select('trackingId originHubId destinationCity weightKg serviceType status')
    .sort({ createdAt: -1, _id: -1 })
    .limit(50)
    .populate('originHubId', 'name city')
    .lean();
  res.json({ success: true, parcels });
});

function findParcel(id) {
  return mongoose.isObjectIdOrHexString(id)
    ? Parcel.findOne({ $or: [{ _id: id }, { trackingId: id }] })
    : Parcel.findOne({ trackingId: id });
}

router.patch('/:id/cancel', authGuard, async (req, res) => {
  const parcel = await findParcel(req.params.id);
  if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found.' });
  if (!parcel.customerId.equals(req.user.id)) {
    return res.status(403).json({ success: false, message: 'Only the owner can cancel this parcel.' });
  }

  const updated = await Parcel.findOneAndUpdate(
    { _id: parcel.id, customerId: req.user.id, status: 'booked' },
    { status: 'cancelled' },
    { new: true, runValidators: true },
  ).populate('originHubId', 'name city');
  if (!updated) return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled.' });
  res.json({ success: true, parcel: updated });
});

router.patch('/:id/status', authGuard, authorize('agent'), async (req, res) => {
  const parcel = await findParcel(req.params.id);
  if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found.' });

  const currentIndex = FLOW.indexOf(parcel.status);
  const nextStatus = req.body?.status;
  if (currentIndex < 0 || FLOW.indexOf(nextStatus) !== currentIndex + 1) {
    return res.status(400).json({ success: false, message: 'Choose the next status in the delivery sequence.' });
  }

  const updated = await Parcel.findOneAndUpdate(
    { _id: parcel.id, status: parcel.status },
    { status: nextStatus },
    { new: true, runValidators: true },
  );
  if (!updated) return res.status(400).json({ success: false, message: 'The status changed. Check the current parcel status.' });
  res.json({ success: true, parcel: updated });
});

module.exports = router;
