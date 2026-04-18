const express = require('express');
const { getNews, refreshNews } = require('../controllers/newsController');

const router = express.Router();

router.get('/', getNews);
router.post('/refresh', refreshNews);

module.exports = router;
