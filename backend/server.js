require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const requestLogger = require('./middleware/requestLogger');
const { notFound, errorHandler } = require('./middleware/errors');
const Customer = require('./models/Customer');
const Hub = require('./models/Hub');
const { Parcel } = require('./models/Parcel');
require('./listeners/notificationListener');

const app = express();
app.use(requestLogger);
app.use(express.json());
app.use(cors({ exposedHeaders: ['X-Cache'] }));
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/hubs', require('./routes/hubs'));
app.use('/api/v1/parcels', require('./routes/parcels'));
app.use('/api/v1/admin', require('./routes/admin'));
app.use(notFound);
app.use(errorHandler);

async function start() {
  const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;
  if (!MONGO_URI || !JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in backend/.env.');

  await mongoose.connect(MONGO_URI);
  await Promise.all([Customer.init(), Hub.init(), Parcel.init()]);
  app.listen(PORT, () => console.log(`SwiftParcel API listening on port ${PORT}`));
}

if (require.main === module) {
  start().catch(async (error) => {
    console.error('Startup failed:', error.message);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
}

module.exports = app;
