const express = require('express');
const controller = require('../controllers/calendarEventController');
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const { ROLES } = require('../constants/roles');

const router = express.Router();
const commanderOnly = roleGuard([ROLES.ADMIN, ROLES.COMMANDER]);

router.use(authGuard);

router.get('/', controller.list);
router.post('/', commanderOnly, controller.create);
router.get('/:id/workflow', controller.workflow);
router.patch('/:id/setup', commanderOnly, controller.updateSetup);
router.post('/:id/interactions', controller.submitInteraction);
router.patch('/:id/interactions/:interactionId', commanderOnly, controller.processInteraction);
router.patch('/:id', commanderOnly, controller.update);
router.delete('/:id', commanderOnly, controller.remove);

module.exports = router;
