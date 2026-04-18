require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { v4: uuid } = require('uuid');
const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { ROLES, ROLE_PERMISSIONS } = require('../constants/roles');

function toDate(value) {
  if (!value) {
    return null;
  }
  return value instanceof Date ? value : new Date(value);
}

const DEFAULT_SOURCE = path.join(__dirname, '../../data/db.json');

function mapSoldiers(records = []) {
  return records.map((record, index) => ({
    soldier_id: record.soldier_id || `S-${1000 + index}`,
    service_number: record.service_number || `QN-${200000 + index}`,
    full_name: record.full_name,
    date_of_birth: record.date_of_birth ? record.date_of_birth : null,
    gender: record.gender || 'Nam',
    id_number: record.id_number || null,
    marital_status: record.marital_status || null,
    children_count: record.children_count || null,
    ethnicity: record.ethnicity || null,
    religion: record.religion || null,
    nationality: record.nationality || 'Việt Nam',
    rank: record.rank || null,
    unit: record.unit || null,
    position: record.position || null,
    branch: record.branch || 'Lục quân',
    enlistment_date: record.enlistment_date || null,
    discharge_date: record.discharge_date || null,
    enlistment_status: record.enlistment_status || null,
    height_cm: record.height_cm ?? null,
    weight_kg: record.weight_kg ?? null,
    blood_type: record.blood_type || null,
    readiness_level: record.readiness_level || null,
    status: record.status || 'active',
    contact_phone: record.contact_phone || null,
    work_email: record.work_email || null,
    emergency_contact: record.emergency_contact || null,
    street_number: record.street_number || null,
    ward: record.ward || null,
    province: record.province || null,
    address: record.address || null,
    social_security_number: record.social_security_number || null,
    tax_code: record.tax_code || null,
    related_documents: record.related_documents || null,
    soldier_photo: record.soldier_photo || null,
    starting_salary: record.starting_salary || null,
    current_salary: record.current_salary || null,
    bank_account: record.bank_account || null,
    bank_name: record.bank_name || null,
    skills: record.skills || [],
    certifications: record.certifications || [],
    training_history: record.training_history || []
  }));
}

function mapEquipment(records = []) {
  return records.map((record, index) => ({
    equipment_id: record.equipment_id || `EQ-${9000 + index}`,
    serial_number: record.serial_number || `SER-${Date.now()}-${index}`,
    name: record.name,
    category: record.category,
    group: record.group || 'Tác chiến',
    status: record.status || 'Sẵn sàng',
    condition_score: record.condition_score ?? 80,
    location: record.location || 'Kho Trung tâm',
    last_maintenance: record.last_maintenance || new Date().toISOString().slice(0, 10),
    next_maintenance_due: record.next_maintenance_due || null,
    usage_per_week: record.usage_per_week ?? 10,
    usage_hours: record.usage_hours ?? 0,
    ai_alert_level: record.ai_alert_level || 'Thấp'
  }));
}

function mapMaintenance(records = []) {
  return records.map((record, index) => ({
    record_id: record.record_id || `MR-${3000 + index}`,
    equipment_id: record.equipment_id,
    maintenance_date: record.maintenance_date || new Date().toISOString().slice(0, 10),
    technician: record.technician || 'Tổ kỹ thuật 1',
    note: record.note || '',
    actions: record.actions || [],
    next_due_date: record.next_due_date || null,
    status: record.status || 'Đã hoàn tất'
  }));
}

function mapFitness(records = []) {
  return records.map((record, index) => ({
    record_id: record.record_id || `FD-${4000 + index}`,
    soldier_id: record.soldier_id || null,
    height_cm: record.height_cm,
    weight_kg: record.weight_kg,
    training_score: record.training_score ?? null,
    bmi: record.bmi ?? null,
    level: record.level || null,
    readiness_tag: record.readiness_tag || null,
    recommendation: record.recommendation || ''
  }));
}

function mapTrainingSchedules(records = []) {
  return records.map((record, index) => ({
    schedule_id: record.schedule_id || `TS-${2000 + index}`,
    soldier_id: record.soldier_id,
    training_date: record.training_date,
    training_type: record.training_type,
    location: record.location || 'Trung tâm HL-1',
    status: record.status || 'Đã lên lịch',
    result_score: record.result_score ?? null
  }));
}

async function mapUsers(records = []) {
  const mapped = [];
  for (let i = 0; i < records.length; i += 1) {
    const record = records[i];
    const role = record.role || ROLES.OPERATOR;
    const passwordHash = record.password_hash || (await bcrypt.hash(record.password || '123456', 10));
    mapped.push({
      user_id: record.user_id || uuid(),
      full_name: record.full_name,
      email: record.email,
      password_hash: passwordHash,
      role,
      unit: record.unit || 'Bộ Tư lệnh mô phỏng',
      permissions: record.permissions || ROLE_PERMISSIONS[role],
      status: record.status || 'active'
    });
  }
  return mapped;
}

function mapSessionLogs(records = []) {
  return records.map((record) => ({
    session_id: record.session_id || uuid(),
    user_id: record.user_id,
    role: record.role,
    token_fingerprint: record.token_fingerprint || uuid(),
    ip_address: record.ip_address || '127.0.0.1',
    user_agent: record.user_agent || 'seed-script',
    issued_at: toDate(record.issued_at) || new Date(),
    expires_at: toDate(record.expires_at) || new Date(Date.now() + 8 * 60 * 60 * 1000),
    status: record.status || 'active'
  }));
}

function mapAuditLogs(records = []) {
  return records.map((record) => ({
    event_id: record.audit_id || record.event_id || uuid(),
    actor_id: record.actor_id || null,
    actor_role: record.actor_role || null,
    action: record.action,
    target: record.target || null,
    detail: record.detail || '',
    metadata: record.metadata || {}
  }));
}

function mapTrainingPrograms(records = []) {
  return records.map((record, index) => ({
    program_id: record.program_id || `TP-${1000 + index}`,
    title: record.title,
    level: record.level || 'Cơ bản',
    duration_days: record.duration_days || 5,
    focus_area: record.focus_area || 'Thể lực',
    objectives: record.objectives || ['Chuẩn hóa động tác'],
    content_outline: record.content_outline || [],
    assessment_method: record.assessment_method || 'Kiểm tra cuối khóa'
  }));
}

function mapTrainingAssignments(records = []) {
  return records.map((record, index) => ({
    assignment_id: record.assignment_id || `TA-${1500 + index}`,
    soldier_id: record.soldier_id,
    program_id: record.program_id,
    schedule_id: record.schedule_id || null,
    assigned_at: record.assigned_at || new Date().toISOString().slice(0, 10),
    status: record.status || 'Chuẩn bị',
    score: record.score || null,
    feedback: record.feedback || ''
  }));
}

function buildSampleRewardAndDisciplineRecords(soldiers = []) {
  const targets = soldiers.slice(0, 10);
  if (!targets.length) {
    return { rewards: [], disciplines: [] };
  }

  const rewardTypes = ['Huân chương chiến công', 'Giấy khen đơn vị', 'Bằng khen Bộ Quốc phòng', 'Thưởng thành tích huấn luyện', 'Chiến sĩ thi đua'];
  const disciplineActions = ['Khiển trách', 'Cảnh cáo', 'Phê bình trước đơn vị', 'Hạ bậc thi đua', 'Tạm đình chỉ nhiệm vụ'];
  const violationTypes = ['Vi phạm giờ giấc', 'Vi phạm quy trình trực', 'Báo cáo chậm', 'Không chấp hành huấn luyện', 'Sử dụng trang bị sai quy định'];

  const rewards = targets.slice(0, 5).map((soldier, idx) => {
    const decisionDate = new Date(Date.now() - idx * 20 * 24 * 60 * 60 * 1000);
    const effectiveFrom = new Date(decisionDate);
    const effectiveTo = new Date(decisionDate);
    effectiveTo.setMonth(effectiveTo.getMonth() + 6);
    return {
      reward_id: uuid(),
      soldier_id: soldier.soldier_id,
      decision_number: `KT-${new Date().getFullYear()}-${String(idx + 1).padStart(3, '0')}`,
      decision_date: toDate(decisionDate),
      issued_by: idx % 2 === 0 ? 'Bộ tư lệnh Quân khu' : 'Chỉ huy đơn vị',
      attachments: [{ fileName: `quyet-dinh-khen-thuong-${idx + 1}.pdf`, mimeType: 'application/pdf' }],
      effective_from: toDate(effectiveFrom),
      effective_to: toDate(effectiveTo),
      reward_type: rewardTypes[idx % rewardTypes.length],
      reason: 'Hoàn thành xuất sắc nhiệm vụ được giao',
      level: idx % 2 === 0 ? 'Đơn vị' : 'Quân khu',
      status: idx % 3 === 0 ? 'approved' : 'executed',
      notes: 'Bản ghi mẫu seed'
    };
  });

  const disciplines = targets.slice(5, 10).map((soldier, idx) => {
    const decisionDate = new Date(Date.now() - (idx + 7) * 18 * 24 * 60 * 60 * 1000);
    const effectiveFrom = new Date(decisionDate);
    const effectiveTo = new Date(decisionDate);
    effectiveTo.setMonth(effectiveTo.getMonth() + 3);
    return {
      disciplinary_id: uuid(),
      soldier_id: soldier.soldier_id,
      decision_number: `KL-${new Date().getFullYear()}-${String(idx + 1).padStart(3, '0')}`,
      decision_date: toDate(decisionDate),
      issued_by: idx % 2 === 0 ? 'Chỉ huy tiểu đoàn' : 'Ban kỷ luật đơn vị',
      attachments: [{ fileName: `bien-ban-ky-luat-${idx + 1}.pdf`, mimeType: 'application/pdf' }],
      effective_from: toDate(effectiveFrom),
      effective_to: toDate(effectiveTo),
      violation_type: violationTypes[idx % violationTypes.length],
      reason: 'Vi phạm kỷ luật ở mức nhẹ, đã được nhắc nhở và khắc phục',
      disciplinary_action: disciplineActions[idx % disciplineActions.length],
      level: idx % 2 === 0 ? 'Đại đội' : 'Tiểu đoàn',
      status: idx % 2 === 0 ? 'approved' : 'executed',
      notes: 'Bản ghi mẫu seed'
    };
  });

  return { rewards, disciplines };
}

async function seedDatabase(options = {}) {
  const { sourceFile = DEFAULT_SOURCE, silent = false } = options;
  const sourcePath = sourceFile;
  if (!fs.existsSync(sourcePath)) {
    throw new Error('Không tìm thấy file data/db.json để seed');
  }

  const raw = fs.readFileSync(sourcePath, 'utf-8');
  const payload = JSON.parse(raw);

  await prisma.$transaction([
    prisma.authChallenge.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.sessionLog.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.evaluationHistory.deleteMany(),
    prisma.trainingResult.deleteMany(),
    prisma.trainingSession.deleteMany(),
    prisma.trainingAssignment.deleteMany(),
    prisma.trainingSchedule.deleteMany(),
    prisma.trainingProgram.deleteMany(),
    prisma.rewardRecord.deleteMany(),
    prisma.disciplinaryRecord.deleteMany(),
    prisma.maintenanceRecord.deleteMany(),
    prisma.fitnessRecord.deleteMany(),
    prisma.equipment.deleteMany(),
    prisma.soldier.deleteMany(),
    prisma.user.deleteMany()
  ]);

  const soldiers = mapSoldiers(payload.soldiers);
  if (soldiers.length) {
    await prisma.soldier.createMany({ data: soldiers });
  }
  const rewardAndDiscipline = buildSampleRewardAndDisciplineRecords(soldiers);
  if (rewardAndDiscipline.rewards.length) {
    await prisma.rewardRecord.createMany({ data: rewardAndDiscipline.rewards });
  }
  if (rewardAndDiscipline.disciplines.length) {
    await prisma.disciplinaryRecord.createMany({ data: rewardAndDiscipline.disciplines });
  }
  const trainingSchedules = mapTrainingSchedules(payload.trainingSchedules);
  if (trainingSchedules.length) {
    await prisma.trainingSchedule.createMany({ data: trainingSchedules });
  }
  const trainingPrograms = mapTrainingPrograms(payload.trainingPrograms);
  if (trainingPrograms.length) {
    await prisma.trainingProgram.createMany({ data: trainingPrograms });
  }
  const trainingAssignments = mapTrainingAssignments(payload.trainingAssignments);
  if (trainingAssignments.length) {
    await prisma.trainingAssignment.createMany({ data: trainingAssignments });
  }
  const equipment = mapEquipment(payload.equipment);
  if (equipment.length) {
    await prisma.equipment.createMany({ data: equipment });
  }
  const maintenance = mapMaintenance(payload.maintenanceRecords);
  if (maintenance.length) {
    await prisma.maintenanceRecord.createMany({ data: maintenance });
  }
  const fitness = mapFitness(payload.fitnessRecords);
  if (fitness.length) {
    await prisma.fitnessRecord.createMany({ data: fitness });
  }
  const users = await mapUsers(payload.users || []);
  if (users.length) {
    await prisma.user.createMany({ data: users });
  }
  const sessions = mapSessionLogs(payload.sessionLogs || []);
  if (sessions.length) {
    await prisma.sessionLog.createMany({ data: sessions });
  }
  const auditLogs = mapAuditLogs(payload.auditLogs || []);
  if (auditLogs.length) {
    await prisma.auditLog.createMany({ data: auditLogs });
  }

  // ── Seed Training Sessions, Results & Evaluations ──
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const prevDate = new Date(); prevDate.setMonth(prevDate.getMonth() - 1);
  const prevMonth = prevDate.toISOString().slice(0, 7);
  const curYear = new Date().getFullYear();
  const curMon = new Date().getMonth() + 1;
  const prevMon = prevDate.getMonth() + 1;
  const prevYear = prevDate.getFullYear();

  // Get all seeded soldiers
  const allSoldiers = await prisma.soldier.findMany({ where: { status: 'active' }, select: { soldier_id: true, full_name: true, unit: true } });
  if (allSoldiers.length > 0) {
    const trainingTypes = ['tactical', 'physical', 'weapons', 'medical', 'communication', 'special'];
    const sessionData = [];
    const resultData = [];

    // Create 8 sessions for current month and 6 for previous month
    for (let d = 1; d <= 8; d++) {
      const day = String(d * 3).padStart(2, '0');
      const dateStr = `${curYear}-${String(curMon).padStart(2, '0')}-${day}`;
      const sid = uuid();
      sessionData.push({
        session_id: sid,
        title: `Buổi huấn luyện ${d}`,
        date: dateStr,
        start_time: d % 2 === 0 ? '08:00' : '14:00',
        end_time: d % 2 === 0 ? '11:00' : '17:00',
        training_type: trainingTypes[d % trainingTypes.length],
        location: d % 2 === 0 ? 'Sân bãi A' : 'Thao trường B',
        instructor: d % 2 === 0 ? 'Đại úy Trần Văn Minh' : 'Thiếu tá Lê Quang Hải',
        unit: allSoldiers[d % allSoldiers.length]?.unit || 'Tiểu đoàn 3',
        status: d <= 6 ? 'completed' : 'scheduled',
        note: ''
      });
      // Add results for each soldier in completed sessions
      if (d <= 6) {
        for (const s of allSoldiers) {
          const kyThuat = 60 + Math.floor(Math.random() * 35);
          const theLuc = 55 + Math.floor(Math.random() * 40);
          const kyLuat = 65 + Math.floor(Math.random() * 30);
          const chuyenCan = 70 + Math.floor(Math.random() * 25);
          const totalScore = Math.round((0.4 * kyThuat + 0.3 * theLuc + 0.2 * kyLuat + 0.1 * chuyenCan) * 100) / 100;
          const classification = totalScore >= 85 ? 'xuat_sac' : totalScore >= 70 ? 'tot' : totalScore >= 60 ? 'dat' : 'can_cai_thien';
          resultData.push({
            result_id: uuid(),
            session_id: sid,
            soldier_id: s.soldier_id,
            ky_thuat: kyThuat,
            the_luc: theLuc,
            ky_luat: kyLuat,
            chuyen_can: chuyenCan,
            total_score: totalScore,
            classification,
            present: Math.random() > 0.1, // 90% present
            note: ''
          });
        }
      }
    }
    // Previous month sessions
    for (let d = 1; d <= 6; d++) {
      const day = String(d * 4).padStart(2, '0');
      const dateStr = `${prevYear}-${String(prevMon).padStart(2, '0')}-${day}`;
      const sid = uuid();
      sessionData.push({
        session_id: sid,
        title: `Buổi huấn luyện tháng trước ${d}`,
        date: dateStr,
        start_time: '08:00',
        end_time: '11:00',
        training_type: trainingTypes[(d + 2) % trainingTypes.length],
        location: 'Thao trường C',
        instructor: 'Đại úy Nguyễn Hoàng',
        unit: allSoldiers[d % allSoldiers.length]?.unit || 'Tiểu đoàn 3',
        status: 'completed',
        note: ''
      });
      for (const s of allSoldiers) {
        const kyThuat = 55 + Math.floor(Math.random() * 35);
        const theLuc = 50 + Math.floor(Math.random() * 40);
        const kyLuat = 60 + Math.floor(Math.random() * 35);
        const chuyenCan = 65 + Math.floor(Math.random() * 30);
        const totalScore = Math.round((0.4 * kyThuat + 0.3 * theLuc + 0.2 * kyLuat + 0.1 * chuyenCan) * 100) / 100;
        const classification = totalScore >= 85 ? 'xuat_sac' : totalScore >= 70 ? 'tot' : totalScore >= 60 ? 'dat' : 'can_cai_thien';
        resultData.push({
          result_id: uuid(),
          session_id: sid,
          soldier_id: s.soldier_id,
          ky_thuat: kyThuat,
          the_luc: theLuc,
          ky_luat: kyLuat,
          chuyen_can: chuyenCan,
          total_score: totalScore,
          classification,
          present: Math.random() > 0.15,
          note: ''
        });
      }
    }

    await prisma.trainingSession.createMany({ data: sessionData });
    await prisma.trainingResult.createMany({ data: resultData });

    // Auto-aggregate evaluations for both months
    const { aggregateAllEvaluations } = require('../services/trainingService');
    try {
      await aggregateAllEvaluations(currentMonth);
      await aggregateAllEvaluations(prevMonth);
      if (!silent) console.log('Đã tổng hợp đánh giá huấn luyện.');
    } catch (e) {
      if (!silent) console.log('Lỗi tổng hợp đánh giá:', e.message);
    }
  }

  if (!silent) {
    console.log('Đã seed dữ liệu mẫu vào PostgreSQL');
  }
}

if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('Seed hoàn tất.');
    })
    .catch((error) => {
      console.error('Seed thất bại', error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
      process.exit();
    });
}

module.exports = {
  seedDatabase
};
