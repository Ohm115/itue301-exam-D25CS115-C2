require('dotenv').config();
const mongoose = require('mongoose');
const Hub = require('./models/Hub');

const hubs = [
  { name: 'Anand Central', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Vadodara Junction', city: 'Vadodara', pincode: '390001', isOperational: true },
  { name: 'Surat Transit', city: 'Surat', pincode: '395003', isOperational: false },
];

async function seed() {
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI in backend/.env.');
  await mongoose.connect(process.env.MONGO_URI);
  try {
    const now = new Date();
    await Hub.bulkWrite(hubs.map((hub) => ({
      updateOne: {
        filter: { name: hub.name, pincode: hub.pincode },
        update: { $setOnInsert: { ...hub, createdAt: now, updatedAt: now } },
        upsert: true,
        timestamps: false,
      },
    })));
    console.log('Seeded SwiftParcel hubs.');
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error('Hub seeding failed:', error.message);
  process.exitCode = 1;
});
