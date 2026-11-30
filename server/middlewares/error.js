/** 请求日志 */
export function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`[${res.statusCode}] ${req.method} ${req.originalUrl} ${ms}ms`);
  });
  next();
}

/** 404 处理 */
export function notFound(req, res) {
  console.log(`[404] ${req.method} ${req.originalUrl} not found`);
  res.status(404).json({ code: 404, path: req.path, msg: 'Not found' });
}

/** 统一错误处理 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  console.error(`[500] ${req.method} ${req.originalUrl}`, err);
  if (res.headersSent) return;
  res.status(500).json({ code: 500, msg: err?.message || 'Internal Server Error' });
}
