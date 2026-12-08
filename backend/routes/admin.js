const router = require('express').Router();
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const { Parcel } = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

router.get('/overview', authGuard, authorize('admin'), async (req, res) => {
  const countBy = (model, field) => model.aggregate([
    { $group: { _id: field, count: { $sum: 1 } } },
  ]);
  const [parcels, accounts, hubs] = await Promise.all([
    countBy(Parcel, '$status'),
    countBy(Customer, '$role'),
    Hub.find().select('name city pincode isOperational').sort({ name: 1 }).lean(),
  ]);
  const counts = (rows) => Object.fromEntries(rows.map(({ _id, count }) => [_id, count]));
  res.json({ success: true, parcels: counts(parcels), accounts: counts(accounts), hubs });
});

module.exports = router;
