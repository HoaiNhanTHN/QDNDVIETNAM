function notFound(req, res) {
  return res.status(404).json({ message: 'Endpoint không tồn tại', path: req.originalUrl });
}

module.exports = notFound;
