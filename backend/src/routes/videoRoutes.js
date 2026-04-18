const express = require('express');
const { getLatestVideo, refreshLatestVideo } = require('../controllers/videoController');

const router = express.Router();

router.get('/latest', getLatestVideo);
router.post('/refresh', refreshLatestVideo);

module.exports = router;
