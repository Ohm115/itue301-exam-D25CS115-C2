const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

function customerDetails({ id, name, email, phone, role }) {
  return { id, name, email, phone, role };
}

router.post('/register', async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string'
    || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72
    || (phone !== undefined && typeof phone !== 'string')) {
    return res.status(400).json({ success: false, message: 'Provide a name, email and a password of at least 8 characters and at most 72 bytes.' });
  }

  const customer = await Customer.create({
    name, email, phone, password: await bcrypt.hash(password, 12),
  });
  res.status(201).json({ success: true, customer: customerDetails(customer) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ success: false, message: 'Provide a valid email and password.' });
  }

  const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!customer || !(await bcrypt.compare(password, customer.password))) {
    return res.status(401).json({ success: false, message: 'Incorrect email or password.' });
  }
  const token = jwt.sign({ id: customer.id, role: customer.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ success: true, customer: customerDetails(customer), token });
});

module.exports = router;
