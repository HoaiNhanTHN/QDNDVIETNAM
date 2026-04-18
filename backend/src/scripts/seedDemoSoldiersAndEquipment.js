require('dotenv').config();
const prisma = require('../config/db');

const SOLDIER_TOTAL = 46;
const TECHNICIAN_TOTAL = 5;
const WAREHOUSE_MANAGER_TOTAL = 5;
const EQUIPMENT_TOTAL = 45;

const EQUIPMENT_CATEGORIES = [
  'Súng trường',
  'Súng máy',
  'Súng bắn tỉa',
  'Súng chống tăng',
  'Pháo kéo',
  'Cối 82mm',
  'Xe bọc thép',
  'Xe tải quân sự',
  'Radar cảnh giới',
  'Thiết bị thông tin',
  'Thiết bị công binh',
  'Thiết bị quan sát',
  'Thiết bị cứu thương',
  'Máy phát điện',
  'Thiết bị huấn luyện'
];

const WEAPON_NAMES = [
  'AK-74M',
  'PKM',
  'Dragunov SVD',
  'RPG-7',
  'D-30 122mm',
  'Cối 82B',
  'BTR-80',
  'Ural-4320',
  'P-18 Radar',
  'TRX-900',
  'Cầu phao PMP',
  'Ống nhòm đêm NV-12',
  'Bộ túi cứu thương dã chiến',
  'Diesel Gen 60kVA',
  'Bia điện tử huấn luyện'
];

const RANKS = [
  'Binh nhì',
  'Binh nhất',
  'Hạ sĩ',
  'Trung sĩ',
  'Thượng sĩ',
  'Thiếu úy',
  'Trung úy',
  'Thượng úy',
  'Đại úy'
];

const POSITIONS = [
  'Chiến sĩ',
  'Tiểu đội trưởng',
  'Trung đội trưởng',
  'Đại đội phó',
  'Đại đội trưởng',
  'Nhân viên kỹ thuật',
  'Nhân viên hậu cần'
];

function toDateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function buildSoldierAiRecommendation(index, unitName) {
  const isTechnician = index < TECHNICIAN_TOTAL;
  const isWarehouseManager = index >= TECHNICIAN_TOTAL && index < TECHNICIAN_TOTAL + WAREHOUSE_MANAGER_TOTAL;
  const warehouseSlot = (index % 10) + 1;

  return {
    maintenance_profile: {
      is_maintenance_technician: isTechnician,
      technical_specialties: isTechnician ? ['Sửa chữa cơ khí', 'Điện tử vũ khí'] : [],
      equipment_categories_supported: isTechnician ? ['Súng trường', 'Thiết bị thông tin'] : [],
      maintenance_level: isTechnician ? (index % 2 === 0 ? 'senior' : 'intermediate') : 'intermediate',
      assigned_workshop_unit: isTechnician ? unitName : '',
      availability_status: 'available',
      current_workload: isTechnician ? 1 : 0,
      is_team_lead: isTechnician && index % 2 === 0,
      notes: isTechnician ? 'Nhân sự kỹ thuật mẫu' : ''
    },
    equipment_manager_profile: {
      is_equipment_manager: isWarehouseManager,
      is_confirmed: isWarehouseManager,
      assigned_warehouses: isWarehouseManager ? [`Kho số ${warehouseSlot}`] : [],
      assigned_units: isWarehouseManager ? [`Kho số ${warehouseSlot}`] : [],
      primary_warehouse: isWarehouseManager ? `Kho số ${warehouseSlot}` : '',
      managed_categories: isWarehouseManager ? ['Vũ khí bộ binh', 'Trang bị hậu cần'] : [],
      notes: isWarehouseManager ? 'Quản lý kho mẫu' : ''
    }
  };
}

function buildEquipmentCondition(index) {
  if (index < 40) return 100;
  const weaker = [93, 86, 79, 68, 55];
  return weaker[index - 40];
}

async function seedDemo() {
  const currentPeriod = new Date().toISOString().slice(0, 7);
  const units = await prisma.unit.findMany({
    where: { status: 'active' },
    orderBy: [{ level: 'asc' }, { name: 'asc' }],
    select: { name: true }
  });
  const unitNames = units.map((u) => u.name).filter(Boolean);
  const fallbackUnits = ['Tiểu đoàn bộ binh 1', 'Đại đội bộ binh 1', 'Trung đội bộ binh 1'];
  const resolvedUnits = unitNames.length ? unitNames : fallbackUnits;

  const warehouseManagerIds = [];
  const seededSoldierIds = [];

  for (let i = 0; i < SOLDIER_TOTAL; i += 1) {
    const num = String(i + 1).padStart(3, '0');
    const soldierId = `DEMO-S-${num}`;
    const serviceNumber = `QN9${String(i + 1).padStart(5, '0')}`;
    const unitName = resolvedUnits[i % resolvedUnits.length];
    const aiRecommendation = buildSoldierAiRecommendation(i, unitName);
    const isWarehouseManager = aiRecommendation?.equipment_manager_profile?.is_equipment_manager === true;

    await prisma.soldier.upsert({
      where: { soldier_id: soldierId },
      update: {
        service_number: serviceNumber,
        full_name: `Quân nhân mẫu ${num}`,
        date_of_birth: `199${(i % 9) + 1}-0${(i % 9) + 1}-1${i % 9}`,
        rank: RANKS[i % RANKS.length],
        unit: unitName,
        position: isWarehouseManager ? 'Nhân viên quản lý kho' : POSITIONS[i % POSITIONS.length],
        branch: 'Lục quân',
        status: 'active',
        readiness_level: ['A', 'B', 'C'][i % 3],
        enlistment_date: toDateStr(-(900 + i * 5)),
        enlistment_status: 'Đang tại ngũ',
        ai_recommendation: aiRecommendation
      },
      create: {
        soldier_id: soldierId,
        service_number: serviceNumber,
        full_name: `Quân nhân mẫu ${num}`,
        date_of_birth: `199${(i % 9) + 1}-0${(i % 9) + 1}-1${i % 9}`,
        gender: i % 7 === 0 ? 'Nữ' : 'Nam',
        rank: RANKS[i % RANKS.length],
        unit: unitName,
        position: isWarehouseManager ? 'Nhân viên quản lý kho' : POSITIONS[i % POSITIONS.length],
        branch: 'Lục quân',
        status: 'active',
        readiness_level: ['A', 'B', 'C'][i % 3],
        enlistment_date: toDateStr(-(900 + i * 5)),
        enlistment_status: 'Đang tại ngũ',
        ai_recommendation: aiRecommendation
      }
    });

    seededSoldierIds.push(soldierId);

    if (isWarehouseManager) warehouseManagerIds.push(soldierId);
  }

  for (let i = 0; i < 5 && i < seededSoldierIds.length; i += 1) {
    const rewardId = `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;
    await prisma.rewardRecord.upsert({
      where: { reward_id: rewardId },
      update: {
        soldier_id: seededSoldierIds[i],
        target_type: 'individual',
        target_soldier_id: seededSoldierIds[i],
        target_unit: resolvedUnits[i % resolvedUnits.length] || '',
        source_scope_id: null,
        decision_number: `KT-DEMO-${String(i + 1).padStart(3, '0')}`,
        decision_date: new Date(Date.now() - i * 15 * 24 * 60 * 60 * 1000),
        issued_by: i % 2 === 0 ? 'Bộ tư lệnh' : 'Chỉ huy trung đoàn',
        attachments: [{ fileName: `kt-demo-${i + 1}.pdf`, mimeType: 'application/pdf' }],
        effective_from: new Date(Date.now() - i * 15 * 24 * 60 * 60 * 1000),
        effective_to: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
        reward_type: ['Giấy khen đơn vị', 'Bằng khen Bộ tư lệnh', 'Huân chương chiến công'][i % 3],
        reason: 'Hoàn thành xuất sắc nhiệm vụ huấn luyện và sẵn sàng chiến đấu',
        level: i % 2 === 0 ? 'Đơn vị' : 'Quân khu',
        status: i % 2 === 0 ? 'executed' : 'approved',
        notes: 'Dữ liệu mẫu cho module khen thưởng',
        payroll_impact_enabled: true,
        payroll_impact_type: 'bonus',
        payroll_impact_calc_type: i % 2 === 0 ? 'fixed_amount' : 'percent_base',
        payroll_impact_scope: i % 2 === 0 ? 'one-time' : 'recurring',
        payroll_impact_apply_statuses: ['approved', 'executed'],
        payroll_impact_value: i % 2 === 0 ? 450000 : 7.5,
        payroll_impact_amount: i % 2 === 0 ? 450000 : 0,
        payroll_impact_start_period: currentPeriod,
        payroll_impact_end_period: i % 2 === 0 ? currentPeriod : null
      },
      create: {
        reward_id: rewardId,
        soldier_id: seededSoldierIds[i],
        target_type: 'individual',
        target_soldier_id: seededSoldierIds[i],
        target_unit: resolvedUnits[i % resolvedUnits.length] || '',
        source_scope_id: null,
        decision_number: `KT-DEMO-${String(i + 1).padStart(3, '0')}`,
        decision_date: new Date(Date.now() - i * 15 * 24 * 60 * 60 * 1000),
        issued_by: i % 2 === 0 ? 'Bộ tư lệnh' : 'Chỉ huy trung đoàn',
        attachments: [{ fileName: `kt-demo-${i + 1}.pdf`, mimeType: 'application/pdf' }],
        effective_from: new Date(Date.now() - i * 15 * 24 * 60 * 60 * 1000),
        effective_to: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
        reward_type: ['Giấy khen đơn vị', 'Bằng khen Bộ tư lệnh', 'Huân chương chiến công'][i % 3],
        reason: 'Hoàn thành xuất sắc nhiệm vụ huấn luyện và sẵn sàng chiến đấu',
        level: i % 2 === 0 ? 'Đơn vị' : 'Quân khu',
        status: i % 2 === 0 ? 'executed' : 'approved',
        notes: 'Dữ liệu mẫu cho module khen thưởng',
        payroll_impact_enabled: true,
        payroll_impact_type: 'bonus',
        payroll_impact_calc_type: i % 2 === 0 ? 'fixed_amount' : 'percent_base',
        payroll_impact_scope: i % 2 === 0 ? 'one-time' : 'recurring',
        payroll_impact_apply_statuses: ['approved', 'executed'],
        payroll_impact_value: i % 2 === 0 ? 450000 : 7.5,
        payroll_impact_amount: i % 2 === 0 ? 450000 : 0,
        payroll_impact_start_period: currentPeriod,
        payroll_impact_end_period: i % 2 === 0 ? currentPeriod : null
      }
    });
  }

  for (let i = 0; i < 5 && (i + 5) < seededSoldierIds.length; i += 1) {
    const disciplinaryId = `00000000-0000-4001-8000-${String(i + 1).padStart(12, '0')}`;
    await prisma.disciplinaryRecord.upsert({
      where: { disciplinary_id: disciplinaryId },
      update: {
        soldier_id: seededSoldierIds[i + 5],
        target_type: 'individual',
        target_soldier_id: seededSoldierIds[i + 5],
        target_unit: resolvedUnits[(i + 5) % resolvedUnits.length] || '',
        source_scope_id: null,
        decision_number: `KL-DEMO-${String(i + 1).padStart(3, '0')}`,
        decision_date: new Date(Date.now() - (i + 3) * 12 * 24 * 60 * 60 * 1000),
        issued_by: i % 2 === 0 ? 'Hội đồng kỷ luật' : 'Chỉ huy tiểu đoàn',
        attachments: [{ fileName: `kl-demo-${i + 1}.pdf`, mimeType: 'application/pdf' }],
        effective_from: new Date(Date.now() - (i + 3) * 12 * 24 * 60 * 60 * 1000),
        effective_to: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        violation_type: ['Vi phạm giờ giấc', 'Vi phạm quy trình trực', 'Báo cáo chậm'][i % 3],
        reason: 'Vi phạm ở mức độ nhẹ, đã được nhắc nhở và cam kết khắc phục',
        disciplinary_action: ['Khiển trách', 'Cảnh cáo', 'Phê bình trước đơn vị'][i % 3],
        level: i % 2 === 0 ? 'Đại đội' : 'Tiểu đoàn',
        status: i % 2 === 0 ? 'approved' : 'executed',
        notes: 'Dữ liệu mẫu cho module kỷ luật',
        payroll_impact_enabled: true,
        payroll_impact_type: 'deduction',
        payroll_impact_calc_type: i % 2 === 0 ? 'fixed_amount' : 'percent_base',
        payroll_impact_scope: i % 2 === 0 ? 'one-time' : 'recurring',
        payroll_impact_apply_statuses: ['approved', 'executed'],
        payroll_impact_value: i % 2 === 0 ? 300000 : 5,
        payroll_impact_amount: i % 2 === 0 ? 300000 : 0,
        payroll_impact_start_period: currentPeriod,
        payroll_impact_end_period: i % 2 === 0 ? currentPeriod : null
      },
      create: {
        disciplinary_id: disciplinaryId,
        soldier_id: seededSoldierIds[i + 5],
        target_type: 'individual',
        target_soldier_id: seededSoldierIds[i + 5],
        target_unit: resolvedUnits[(i + 5) % resolvedUnits.length] || '',
        source_scope_id: null,
        decision_number: `KL-DEMO-${String(i + 1).padStart(3, '0')}`,
        decision_date: new Date(Date.now() - (i + 3) * 12 * 24 * 60 * 60 * 1000),
        issued_by: i % 2 === 0 ? 'Hội đồng kỷ luật' : 'Chỉ huy tiểu đoàn',
        attachments: [{ fileName: `kl-demo-${i + 1}.pdf`, mimeType: 'application/pdf' }],
        effective_from: new Date(Date.now() - (i + 3) * 12 * 24 * 60 * 60 * 1000),
        effective_to: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        violation_type: ['Vi phạm giờ giấc', 'Vi phạm quy trình trực', 'Báo cáo chậm'][i % 3],
        reason: 'Vi phạm ở mức độ nhẹ, đã được nhắc nhở và cam kết khắc phục',
        disciplinary_action: ['Khiển trách', 'Cảnh cáo', 'Phê bình trước đơn vị'][i % 3],
        level: i % 2 === 0 ? 'Đại đội' : 'Tiểu đoàn',
        status: i % 2 === 0 ? 'approved' : 'executed',
        notes: 'Dữ liệu mẫu cho module kỷ luật',
        payroll_impact_enabled: true,
        payroll_impact_type: 'deduction',
        payroll_impact_calc_type: i % 2 === 0 ? 'fixed_amount' : 'percent_base',
        payroll_impact_scope: i % 2 === 0 ? 'one-time' : 'recurring',
        payroll_impact_apply_statuses: ['approved', 'executed'],
        payroll_impact_value: i % 2 === 0 ? 300000 : 5,
        payroll_impact_amount: i % 2 === 0 ? 300000 : 0,
        payroll_impact_start_period: currentPeriod,
        payroll_impact_end_period: i % 2 === 0 ? currentPeriod : null
      }
    });
  }

  for (let i = 0; i < EQUIPMENT_TOTAL; i += 1) {
    const num = String(i + 1).padStart(3, '0');
    const equipmentId = `DEMO-EQ-${num}`;
    const serialNumber = `DEMO-SN-${new Date().getFullYear()}-${num}`;
    const category = EQUIPMENT_CATEGORIES[i % EQUIPMENT_CATEGORIES.length];
    const baseName = WEAPON_NAMES[i % WEAPON_NAMES.length];
    const unitName = resolvedUnits[i % resolvedUnits.length];
    const condition = buildEquipmentCondition(i);
    const managerId = warehouseManagerIds.length ? warehouseManagerIds[i % warehouseManagerIds.length] : null;

    await prisma.equipment.upsert({
      where: { equipment_id: equipmentId },
      update: {
        serial_number: serialNumber,
        name: `${baseName} ${num}`,
        category,
        group: 'Tác chiến',
        unit: unitName,
        location: managerId ? `Kho số ${((i % 10) + 1)}` : 'Kho trung tâm',
        condition_score: condition,
        status: condition === 100 ? 'Sẵn sàng' : 'Cần bảo dưỡng',
        last_maintenance: toDateStr(-(10 + i)),
        next_maintenance_due: toDateStr(30 - i),
        usage_per_week: 4 + (i % 8),
        usage_count: 50 + i,
        wear_level: Math.max(0, 100 - condition),
        manager_id: managerId,
        manager_name: managerId ? `Quân nhân mẫu ${String((i % WAREHOUSE_MANAGER_TOTAL) + TECHNICIAN_TOTAL + 1).padStart(3, '0')}` : null,
        manager: managerId ? 'Nhân viên quản lý kho' : null,
        managing_unit: unitName
      },
      create: {
        equipment_id: equipmentId,
        serial_number: serialNumber,
        name: `${baseName} ${num}`,
        category,
        group: 'Tác chiến',
        unit: unitName,
        location: managerId ? `Kho số ${((i % 10) + 1)}` : 'Kho trung tâm',
        condition_score: condition,
        status: condition === 100 ? 'Sẵn sàng' : 'Cần bảo dưỡng',
        last_maintenance: toDateStr(-(10 + i)),
        next_maintenance_due: toDateStr(30 - i),
        usage_per_week: 4 + (i % 8),
        usage_count: 50 + i,
        wear_level: Math.max(0, 100 - condition),
        manager_id: managerId,
        manager_name: managerId ? `Quân nhân mẫu ${String((i % WAREHOUSE_MANAGER_TOTAL) + TECHNICIAN_TOTAL + 1).padStart(3, '0')}` : null,
        manager: managerId ? 'Nhân viên quản lý kho' : null,
        managing_unit: unitName
      }
    });
  }

  console.log('Seed demo completed:');
  console.log(`- Soldiers upserted: ${SOLDIER_TOTAL} (technicians: ${TECHNICIAN_TOTAL}, warehouse managers: ${WAREHOUSE_MANAGER_TOTAL})`);
  console.log('- Reward records upserted: 5');
  console.log('- Disciplinary records upserted: 5');
  console.log(`- Equipment upserted: ${EQUIPMENT_TOTAL} (condition=100: 40, varied lower: 5)`);
}

seedDemo()
  .catch((error) => {
    console.error('Seed demo failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
