const { performance } = require('node:perf_hooks');

module.exports = (req, res, next) => {
  const path = req.path;
  const started = performance.now();
  res.on('finish', () => {
    console.log(`[${req.method}] [${path}] [${res.statusCode}] [${(performance.now() - started).toFixed(2)} ms]`);
  });
  next();
};
