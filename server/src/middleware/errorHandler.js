export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  // Multer and body-parser errors carry their own status codes.
  if (err.code === 'LIMIT_FILE_SIZE') err.status = 413, err.message = 'File is too large';
  const status = err.status || (err.name === 'CastError' ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 ? 'Something went wrong. Please try again.' : err.message,
    ...(err.details && { details: err.details }),
  });
}
