const { fetchLatestVideo, clearVideoCache } = require('../services/videoService');

async function getLatestVideo(req, res, next) {
  try {
    const video = await fetchLatestVideo();
    res.json({ success: true, video });
  } catch (error) {
    next(error);
  }
}

async function refreshLatestVideo(req, res, next) {
  try {
    clearVideoCache();
    const video = await fetchLatestVideo();
    res.json({ success: true, video });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getLatestVideo,
  refreshLatestVideo
};
