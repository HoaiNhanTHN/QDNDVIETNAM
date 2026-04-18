const { v4: uuid } = require('uuid');
const prisma = require('../config/db');

async function recordAudit({ actorId, actorRole, action, target, detail, metadata }) {
  try {
    await prisma.auditLog.create({
      data: {
        event_id: uuid(),
        actor_id: actorId || null,
        actor_role: actorRole || null,
        action,
        target: target || null,
        detail: detail || '',
        metadata: metadata || {}
      }
    });
  } catch (error) {
    console.error('Không thể ghi audit log', error.message);
  }
}

module.exports = {
  recordAudit
};
