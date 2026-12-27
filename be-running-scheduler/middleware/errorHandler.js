const errorHandler = (err, req, res, next) => {
  // statusCode: own errors and body parser; MulterError: e.g. file too large
  const status = err.statusCode ?? (err.name === "MulterError" ? 400 : 500);
  if (status >= 500) console.error(err.stack);
  res.status(status).json({ error: err.message });
};

export default errorHandler;
