const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/dutyScheduleController');
const authGuard = require('../middleware/authGuard');

router.use(authGuard);

router.get('/', ctrl.list);
router.post('/', ctrl.create);
router.patch('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
router.patch('/:id/result', ctrl.updateResult);
router.get('/stats/:soldierId', ctrl.stats);
router.get('/monitoring', ctrl.monitoring);

module.exports = router;
