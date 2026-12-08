const { setTimeout: delay } = require('node:timers/promises');
const parcelEvents = require('../events/parcelEvents');

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    if (!email) throw new Error('Missing recipient email');
    console.log(`[NOTIFY] start ${new Date().toISOString()} ${trackingId} → ${destinationCity}`);
    await delay(2000);
    console.log(`[NOTIFY] done ${new Date().toISOString()} ${trackingId}`);
  } catch (error) {
    console.error(`[NOTIFY] failed ${trackingId}: ${error.message}`);
  }
});
