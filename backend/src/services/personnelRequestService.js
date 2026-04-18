const prisma = require('../config/db');
const { recordAudit } = require('./auditService');
const { v4: uuid } = require('uuid');

function normalizeText(value) {
  return String(value || '').trim();
}

function buildPromotionHistoryEntry(existingSoldier, requestRecord, approvedAt, actor) {
  return {
    history_id: uuid(),
    event_type: 'Thăng cấp',
    event_date: approvedAt.toISOString().slice(0, 10),
    approved_at: approvedAt.toISOString(),
    approved_by: actor?.full_name || actor?.user_id || 'Hệ thống',
    request_id: requestRecord.request_id,
    previous_rank: requestRecord.current_rank || existingSoldier.rank || '',
    current_rank: requestRecord.new_rank || existingSoldier.rank || '',
    previous_unit: existingSoldier.unit || requestRecord.from_unit || '',
    current_unit: existingSoldier.unit || requestRecord.from_unit || '',
    description: `Thăng cấp từ ${requestRecord.current_rank || existingSoldier.rank || '--'} lên ${requestRecord.new_rank || existingSoldier.rank || '--'}`,
    remarks: requestRecord.reason || ''
  };
}

function buildTransferHistoryEntry(existingSoldier, requestRecord, approvedAt, actor) {
  return {
    history_id: uuid(),
    event_type: 'Điều chuyển',
    event_date: approvedAt.toISOString().slice(0, 10),
    approved_at: approvedAt.toISOString(),
    approved_by: actor?.full_name || actor?.user_id || 'Hệ thống',
    request_id: requestRecord.request_id,
    previous_unit: requestRecord.from_unit || existingSoldier.unit || '',
    current_unit: requestRecord.to_unit || existingSoldier.unit || '',
    previous_rank: existingSoldier.rank || requestRecord.current_rank || '',
    current_rank: existingSoldier.rank || requestRecord.current_rank || '',
    description: `Điều chuyển từ ${requestRecord.from_unit || existingSoldier.unit || '--'} đến ${requestRecord.to_unit || existingSoldier.unit || '--'}`,
    remarks: requestRecord.reason || ''
  };
}

async function findSoldierForRequest(tx, requestRecord) {
  const name = normalizeText(requestRecord.soldier_name);
  if (!name) {
    const err = new Error('Thiếu thông tin họ tên quân nhân trong yêu cầu');
    err.status = 400;
    throw err;
  }

  const byExactName = await tx.soldier.findMany({
    where: {
      full_name: {
        equals: name,
        mode: 'insensitive'
      }
    },
    orderBy: { updated_at: 'desc' }
  });

  if (byExactName.length === 1) {
    return byExactName[0];
  }

  if (byExactName.length > 1) {
    const narrowed = byExactName.filter((soldier) => {
      const unitMatches = requestRecord.from_unit
        ? String(soldier.unit || '').toLowerCase() === String(requestRecord.from_unit).toLowerCase()
        : true;
      const rankMatches = requestRecord.current_rank
        ? String(soldier.rank || '').toLowerCase() === String(requestRecord.current_rank).toLowerCase()
        : true;
      return unitMatches && rankMatches;
    });

    if (narrowed.length === 1) {
      return narrowed[0];
    }

    const err = new Error('Có nhiều quân nhân trùng tên. Vui lòng chuẩn hóa yêu cầu với đúng đơn vị/cấp bậc trước khi duyệt.');
    err.status = 409;
    throw err;
  }

  const byContains = await tx.soldier.findFirst({
    where: {
      full_name: {
        contains: name,
        mode: 'insensitive'
      }
    },
    orderBy: { updated_at: 'desc' }
  });

  if (byContains) {
    return byContains;
  }

  const err = new Error(`Không tìm thấy quân nhân phù hợp với yêu cầu: ${name}`);
  err.status = 404;
  throw err;
}

async function listRequests({ status } = {}) {
  const where = {};
  if (status && status !== 'all') {
    where.status = status;
  }
  const records = await prisma.personnelRequest.findMany({
    where,
    orderBy: { created_at: 'desc' }
  });
  return records.map(r => ({
    id: r.request_id,
    request_id: r.request_id,
    type: r.type,
    soldier_name: r.soldier_name,
    from_unit: r.from_unit,
    to_unit: r.to_unit,
    duration: r.duration,
    current_rank: r.current_rank,
    new_rank: r.new_rank,
    training_type: r.training_type,
    reason: r.reason,
    status: r.status,
    created_at: r.created_at.toISOString().split('T')[0],
    updated_at: r.updated_at
  }));
}

async function createRequest(data, actor) {
  const record = await prisma.personnelRequest.create({
    data: {
      type: data.type,
      soldier_name: data.soldier_name,
      from_unit: data.from_unit || null,
      to_unit: data.to_unit || null,
      duration: data.duration || null,
      current_rank: data.current_rank || null,
      new_rank: data.new_rank || null,
      training_type: data.training_type || null,
      reason: data.reason || null,
      status: 'pending'
    }
  });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'personnel_request.create',
    detail: `Tạo yêu cầu nhân sự: ${data.type} - ${data.soldier_name}`,
    metadata: { request_id: record.request_id }
  });

  return {
    id: record.request_id,
    request_id: record.request_id,
    type: record.type,
    soldier_name: record.soldier_name,
    from_unit: record.from_unit,
    to_unit: record.to_unit,
    duration: record.duration,
    current_rank: record.current_rank,
    new_rank: record.new_rank,
    training_type: record.training_type,
    reason: record.reason,
    status: record.status,
    created_at: record.created_at.toISOString().split('T')[0],
    updated_at: record.updated_at
  };
}

async function updateRequestStatus(requestId, status, actor) {
  const existing = await prisma.personnelRequest.findUnique({ where: { request_id: requestId } });
  if (!existing) {
    const err = new Error('Không tìm thấy yêu cầu');
    err.status = 404;
    throw err;
  }

  if (existing.status === 'approved' && status === 'approved') {
    return {
      id: existing.request_id,
      request_id: existing.request_id,
      type: existing.type,
      soldier_name: existing.soldier_name,
      from_unit: existing.from_unit,
      to_unit: existing.to_unit,
      duration: existing.duration,
      current_rank: existing.current_rank,
      new_rank: existing.new_rank,
      training_type: existing.training_type,
      reason: existing.reason,
      status: existing.status,
      created_at: existing.created_at.toISOString().split('T')[0],
      updated_at: existing.updated_at
    };
  }

  const approvedAt = new Date();

  const record = await prisma.$transaction(async (tx) => {
    const nextRecord = await tx.personnelRequest.update({
      where: { request_id: requestId },
      data: { status }
    });

    const isApproved = status === 'approved';
    const isTransfer = nextRecord.type === 'transfer';
    const isPromotion = nextRecord.type === 'promotion';

    if (isApproved && (isTransfer || isPromotion)) {
      const soldier = await findSoldierForRequest(tx, nextRecord);
      const history = Array.isArray(soldier.training_history) ? soldier.training_history : [];

      if (isTransfer) {
        if (!normalizeText(nextRecord.to_unit)) {
          const badRequest = new Error('Yêu cầu điều chuyển thiếu đơn vị mới (to_unit)');
          badRequest.status = 400;
          throw badRequest;
        }

        const entry = buildTransferHistoryEntry(soldier, nextRecord, approvedAt, actor);
        await tx.soldier.update({
          where: { soldier_id: soldier.soldier_id },
          data: {
            unit: nextRecord.to_unit,
            training_history: [...history, entry]
          }
        });

        if (soldier.work_email) {
          await tx.user.updateMany({
            where: {
              email: {
                equals: String(soldier.work_email),
                mode: 'insensitive'
              }
            },
            data: { unit: nextRecord.to_unit }
          });
        }
      }

      if (isPromotion) {
        if (!normalizeText(nextRecord.new_rank)) {
          const badRequest = new Error('Yêu cầu thăng cấp thiếu cấp bậc mới (new_rank)');
          badRequest.status = 400;
          throw badRequest;
        }

        const entry = buildPromotionHistoryEntry(soldier, nextRecord, approvedAt, actor);
        await tx.soldier.update({
          where: { soldier_id: soldier.soldier_id },
          data: {
            rank: nextRecord.new_rank,
            training_history: [...history, entry]
          }
        });
      }
    }

    return nextRecord;
  });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'personnel_request.update_status',
    detail: `Cập nhật trạng thái yêu cầu ${requestId}: ${status}`,
    metadata: { request_id: requestId, status }
  });

  return {
    id: record.request_id,
    request_id: record.request_id,
    type: record.type,
    soldier_name: record.soldier_name,
    from_unit: record.from_unit,
    to_unit: record.to_unit,
    duration: record.duration,
    current_rank: record.current_rank,
    new_rank: record.new_rank,
    training_type: record.training_type,
    reason: record.reason,
    status: record.status,
    created_at: record.created_at.toISOString().split('T')[0],
    updated_at: record.updated_at
  };
}

async function deleteRequest(requestId, actor) {
  const existing = await prisma.personnelRequest.findUnique({ where: { request_id: requestId } });
  if (!existing) {
    const err = new Error('Không tìm thấy yêu cầu');
    err.status = 404;
    throw err;
  }

  await prisma.personnelRequest.delete({ where: { request_id: requestId } });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'personnel_request.delete',
    detail: `Xóa yêu cầu nhân sự ${requestId}`,
    metadata: { request_id: requestId }
  });

  return { deleted: true };
}

module.exports = { listRequests, createRequest, updateRequestStatus, deleteRequest };
