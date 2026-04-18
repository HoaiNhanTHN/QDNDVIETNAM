const express = require('express');
const controller = require('../controllers/personnelRequestController');
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const { ROLES } = require('../constants/roles');

const router = express.Router();
const commanderOnly = roleGuard([ROLES.ADMIN, ROLES.COMMANDER]);

router.use(authGuard);

router.get('/', controller.list);
router.post('/', controller.create);
router.patch('/:id/status', commanderOnly, controller.updateStatus);
router.delete('/:id', controller.remove);

module.exports = router;
