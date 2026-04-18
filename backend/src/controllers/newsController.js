const { fetchNewsFromQDND, clearNewsCache } = require('../services/newsService');

async function getNews(req, res, next) {
  try {
    const articles = await fetchNewsFromQDND();
    res.json({ success: true, count: articles.length, articles });
  } catch (error) {
    next(error);
  }
}

async function refreshNews(req, res, next) {
  try {
    clearNewsCache();
    const articles = await fetchNewsFromQDND();
    res.json({ success: true, count: articles.length, articles });
  } catch (error) {
    next(error);
  }
}

module.exports = { getNews, refreshNews };
