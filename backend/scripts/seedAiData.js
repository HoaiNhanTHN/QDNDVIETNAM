const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function toYmd(date) {
  return date.toISOString().slice(0, 10);
}

function isoAt(date, hh = 8, mm = 0, ss = 0) {
  const d = new Date(date);
  d.setHours(hh, mm, ss, 0);
  return d.toISOString();
}

function addDays(base, days) {
  const d = new Date(base);
  d.setDate(d.getDate() + Number(days || 0));
  return d;
}

async function seedAiData() {
  const now = new Date();

  const equipmentSeeds = [
    {
      equipment_id: 'AI-EQ-0001',
      serial_number: 'AI-SER-2026-0001',
      name: 'Xe thiết giáp BTR-60',
      category: 'Xe chiến đấu',
      model: 'BTR-60PB',
      unit: 'Tiểu đoàn Cơ giới 1',
      lifespan: 15,
      equipment_type: 'Phương tiện',
      group: 'Tác chiến',
      status: 'Sẵn sàng',
      condition_score: 48,
      location: 'Kho Kỹ thuật A1',
      import_date: '2020-03-12',
      expected_lifespan_years: 15,
      purchase_date: '2020-02-25',
      purchase_cost: 14500000000,
      warranty_until: '2024-02-25',
      commissioning_date: '2020-04-15',
      last_maintenance: '2026-01-10',
      next_maintenance_due: toYmd(addDays(now, -5)),
      usage_per_week: 18,
      usage_hours: 995,
      usage_count: 1250,
      total_run_km: 22900,
      current_quantity: 2,
      minimum_quantity: 1,
      monthly_consumption_rate: 4,
      lead_time_days: 21,
      wear_level: 84,
      repair_cost: 98000000,
      replacement_cost: 1800000000,
      ai_alert_level: 'Cao',
      maintenance_interval_days: 45,
      maintenance_interval_hours: 1000,
      maintenance_interval_usage_count: 1300,
      criticality_level: 'Cao',
      image: null,
      managing_unit: 'Phòng Kỹ thuật Lữ đoàn 26',
      manufacturer: 'Liên Xô',
      manager_id: null,
      manager_name: 'Thượng úy Trần Quốc Việt',
      manager: 'Thượng úy Trần Quốc Việt',
      notes: 'Thiết bị ưu tiên theo dõi do đã gần mốc 1000 giờ vận hành.',
      allocation_year: 2020
    },
    {
      equipment_id: 'AI-EQ-0002',
      serial_number: 'AI-SER-2026-0002',
      name: 'Radar RV-02',
      category: 'Ra-đa',
      model: 'RV-02',
      unit: 'Đại đội Trinh sát 2',
      lifespan: 12,
      equipment_type: 'Ra-đa',
      group: 'Trinh sát',
      status: 'Sẵn sàng',
      condition_score: 52,
      location: 'Trạm quan sát B2',
      import_date: '2021-01-10',
      expected_lifespan_years: 12,
      purchase_date: '2020-12-20',
      purchase_cost: 7600000000,
      warranty_until: '2023-12-20',
      commissioning_date: '2021-01-25',
      last_maintenance: '2026-02-01',
      next_maintenance_due: toYmd(addDays(now, 3)),
      usage_per_week: 10,
      usage_hours: 4970,
      usage_count: 860,
      total_run_km: 0,
      current_quantity: 1,
      minimum_quantity: 1,
      monthly_consumption_rate: 2,
      lead_time_days: 30,
      wear_level: 78,
      repair_cost: 42000000,
      replacement_cost: 980000000,
      ai_alert_level: 'Cao',
      maintenance_interval_days: 60,
      maintenance_interval_hours: 5000,
      maintenance_interval_usage_count: 900,
      criticality_level: 'Cao',
      image: null,
      managing_unit: 'Trung tâm Kỹ thuật Ra-đa',
      manufacturer: 'Nhà máy Z189',
      manager_id: null,
      manager_name: 'Đại úy Nguyễn Tiến Dũng',
      manager: 'Đại úy Nguyễn Tiến Dũng',
      notes: 'Sắp chạm mốc bảo dưỡng sâu 5000 giờ.',
      allocation_year: 2021
    },
    {
      equipment_id: 'AI-EQ-0003',
      serial_number: 'AI-SER-2026-0003',
      name: 'Máy phát điện dã chiến',
      category: 'Động cơ',
      model: 'GEN-5000',
      unit: 'Tiểu đoàn Hậu cần',
      lifespan: 10,
      equipment_type: 'Máy phát',
      group: 'Hậu cần',
      status: 'Sẵn sàng',
      condition_score: 61,
      location: 'Kho Hậu cần C1',
      import_date: '2019-08-18',
      expected_lifespan_years: 10,
      purchase_date: '2019-08-01',
      purchase_cost: 430000000,
      warranty_until: '2022-08-01',
      commissioning_date: '2019-08-20',
      last_maintenance: '2026-02-18',
      next_maintenance_due: toYmd(addDays(now, 12)),
      usage_per_week: 12,
      usage_hours: 4010,
      usage_count: 1140,
      total_run_km: 0,
      current_quantity: 4,
      minimum_quantity: 2,
      monthly_consumption_rate: 6,
      lead_time_days: 18,
      wear_level: 69,
      repair_cost: 12000000,
      replacement_cost: 220000000,
      ai_alert_level: 'Trung bình',
      maintenance_interval_days: 45,
      maintenance_interval_hours: 4000,
      maintenance_interval_usage_count: 1200,
      criticality_level: 'Trung bình',
      image: null,
      managing_unit: 'Kho Hậu cần Trung tâm',
      manufacturer: 'Công ty Cơ điện 789',
      manager_id: null,
      manager_name: 'Trung úy Phạm Hữu Thành',
      manager: 'Trung úy Phạm Hữu Thành',
      notes: 'Đang theo dõi vì tần suất sử dụng tăng.',
      allocation_year: 2019
    },
    {
      equipment_id: 'AI-EQ-0004',
      serial_number: 'AI-SER-2026-0004',
      name: 'Bộ đàm chiến thuật PRC-77',
      category: 'Thông tin liên lạc',
      model: 'PRC-77',
      unit: 'Đại đội Thông tin',
      lifespan: 8,
      equipment_type: 'Thông tin liên lạc',
      group: 'Liên lạc',
      status: 'Sẵn sàng',
      condition_score: 88,
      location: 'Kho Thông tin D3',
      import_date: '2023-01-12',
      expected_lifespan_years: 8,
      purchase_date: '2022-12-20',
      purchase_cost: 96000000,
      warranty_until: '2025-12-20',
      commissioning_date: '2023-01-20',
      last_maintenance: '2026-03-20',
      next_maintenance_due: toYmd(addDays(now, 42)),
      usage_per_week: 7,
      usage_hours: 980,
      usage_count: 320,
      total_run_km: 0,
      current_quantity: 18,
      minimum_quantity: 8,
      monthly_consumption_rate: 2,
      lead_time_days: 14,
      wear_level: 24,
      repair_cost: 3500000,
      replacement_cost: 24000000,
      ai_alert_level: 'Thấp',
      maintenance_interval_days: 60,
      maintenance_interval_hours: 5000,
      maintenance_interval_usage_count: 600,
      criticality_level: 'Trung bình',
      image: null,
      managing_unit: 'Kho Thông tin Liên lạc',
      manufacturer: 'Nhà máy VT-01',
      manager_id: null,
      manager_name: 'Thiếu úy Lê Minh Quân',
      manager: 'Thiếu úy Lê Minh Quân',
      notes: 'Dữ liệu chuẩn để đối chiếu trạng thái ổn định.',
      allocation_year: 2023
    },
    {
      equipment_id: 'AI-EQ-0005',
      serial_number: 'AI-SER-2026-0005',
      name: 'Súng máy PKM',
      category: 'Vũ khí',
      model: 'PKM',
      unit: 'Đại đội Bộ binh 3',
      lifespan: 20,
      equipment_type: 'Vũ khí cá nhân',
      group: 'Tác chiến',
      status: 'Sẵn sàng',
      condition_score: 46,
      location: 'Kho Vũ khí E5',
      import_date: '2018-06-10',
      expected_lifespan_years: 20,
      purchase_date: '2018-05-12',
      purchase_cost: 72000000,
      warranty_until: '2021-05-12',
      commissioning_date: '2018-06-25',
      last_maintenance: '2026-01-22',
      next_maintenance_due: toYmd(addDays(now, 1)),
      usage_per_week: 16,
      usage_hours: 10120,
      usage_count: 2480,
      total_run_km: 0,
      current_quantity: 6,
      minimum_quantity: 4,
      monthly_consumption_rate: 5,
      lead_time_days: 16,
      wear_level: 86,
      repair_cost: 9000000,
      replacement_cost: 34000000,
      ai_alert_level: 'Cao',
      maintenance_interval_days: 45,
      maintenance_interval_hours: 10000,
      maintenance_interval_usage_count: 2500,
      criticality_level: 'Cao',
      image: null,
      managing_unit: 'Kho Vũ khí Bộ binh',
      manufacturer: 'Nhà máy Z111',
      manager_id: null,
      manager_name: 'Thượng úy Đinh Văn Long',
      manager: 'Thượng úy Đinh Văn Long',
      notes: 'Đã qua mốc 10.000 giờ, cần ưu tiên lịch bảo dưỡng.',
      allocation_year: 2018
    }
  ];

  const maintenancePredictions = [
    {
      equipment_id: 'AI-EQ-0001',
      equipment_name: 'Xe thiết giáp BTR-60',
      predicted_date: toYmd(addDays(now, -2)),
      average_interval_days: 45,
      risk_level: 'Cao',
      rationale: 'Quá hạn bảo dưỡng và condition score thấp.',
      status: 'pending'
    },
    {
      equipment_id: 'AI-EQ-0002',
      equipment_name: 'Radar RV-02',
      predicted_date: toYmd(addDays(now, 3)),
      average_interval_days: 60,
      risk_level: 'Cao',
      rationale: 'Sắp đến hạn và gần mốc giờ 5000.',
      status: 'pending'
    },
    {
      equipment_id: 'AI-EQ-0003',
      equipment_name: 'Máy phát điện dã chiến',
      predicted_date: toYmd(addDays(now, 12)),
      average_interval_days: 45,
      risk_level: 'Trung bình',
      rationale: 'Theo dõi mức hao mòn và tần suất sử dụng.',
      status: 'pending'
    },
    {
      equipment_id: 'AI-EQ-0005',
      equipment_name: 'Súng máy PKM',
      predicted_date: toYmd(addDays(now, 1)),
      average_interval_days: 45,
      risk_level: 'Cao',
      rationale: 'Chạm mốc giờ sử dụng cao và condition score thấp.',
      status: 'pending'
    }
  ];

  const inventorySeeds = [
    { equipment_id: 'AI-EQ-0001', current_quantity: 2, min_threshold: 1, max_capacity: 6 },
    { equipment_id: 'AI-EQ-0002', current_quantity: 1, min_threshold: 1, max_capacity: 3 },
    { equipment_id: 'AI-EQ-0003', current_quantity: 4, min_threshold: 2, max_capacity: 10 },
    { equipment_id: 'AI-EQ-0004', current_quantity: 18, min_threshold: 8, max_capacity: 30 },
    { equipment_id: 'AI-EQ-0005', current_quantity: 6, min_threshold: 4, max_capacity: 12 }
  ];

  const maintenanceRecordSeeds = [
    {
      record_id: 'AI-MR-0001',
      equipment_id: 'AI-EQ-0001',
      maintenance_date: toYmd(addDays(now, -95)),
      technician: 'Tổ kỹ thuật cơ giới A',
      content: 'Kiểm tra tổng thể và hiệu chỉnh truyền động',
      cost: 18000000,
      note: 'Cần theo dõi rung động bất thường.',
      actions: [{ action: 'schedule_completed', completed_at: toYmd(addDays(now, -95)), maintenance_type: 'Định kỳ', actual_cost: 18000000, condition_score_after: 62 }],
      next_due_date: toYmd(addDays(now, -50)),
      status: 'Đã hoàn tất'
    },
    {
      record_id: 'AI-MR-0002',
      equipment_id: 'AI-EQ-0002',
      maintenance_date: toYmd(addDays(now, -58)),
      technician: 'Tổ kỹ thuật ra-đa B',
      content: 'Hiệu chỉnh anten và module thu',
      cost: 12500000,
      note: 'Độ nhạy suy hao nhẹ.',
      actions: [{ action: 'schedule_completed', completed_at: toYmd(addDays(now, -58)), maintenance_type: 'Định kỳ', actual_cost: 12500000, condition_score_after: 68 }],
      next_due_date: toYmd(addDays(now, 2)),
      status: 'Đã hoàn tất'
    },
    {
      record_id: 'AI-MR-0003',
      equipment_id: 'AI-EQ-0005',
      maintenance_date: toYmd(addDays(now, -76)),
      technician: 'Tổ kỹ thuật vũ khí C',
      content: 'Thay thế cụm khóa nòng',
      cost: 7500000,
      note: 'Mòn nòng ở mức cao.',
      actions: [{ action: 'schedule_completed', completed_at: toYmd(addDays(now, -76)), maintenance_type: 'Sửa chữa', actual_cost: 7500000, condition_score_after: 58 }],
      next_due_date: toYmd(addDays(now, 1)),
      status: 'Đã hoàn tất'
    }
  ];

  const maintenanceLogSeeds = [
    {
      equipment_id: 'AI-EQ-0001',
      maintenance_date: toYmd(addDays(now, -95)),
      maintenance_type: 'Định kỳ',
      description: 'Kiểm tra hệ truyền động và thay dầu',
      cost: 18000000,
      status_before: 'warning',
      status_after: 'warning',
      usage_count_at_time: 1200
    },
    {
      equipment_id: 'AI-EQ-0002',
      maintenance_date: toYmd(addDays(now, -58)),
      maintenance_type: 'Định kỳ',
      description: 'Hiệu chỉnh anten radar',
      cost: 12500000,
      status_before: 'warning',
      status_after: 'ok',
      usage_count_at_time: 830
    },
    {
      equipment_id: 'AI-EQ-0005',
      maintenance_date: toYmd(addDays(now, -76)),
      maintenance_type: 'Sửa chữa',
      description: 'Thay cụm khóa nòng',
      cost: 7500000,
      status_before: 'critical',
      status_after: 'warning',
      usage_count_at_time: 2330
    }
  ];

  const stockTransactionSeeds = [];
  for (const eq of equipmentSeeds) {
    for (let step = 0; step < 6; step += 1) {
      const d = addDays(now, -(step * 10 + 5));
      stockTransactionSeeds.push({
        equipment_id: eq.equipment_id,
        type: step % 2 === 0 ? 'import' : 'export',
        quantity: step % 2 === 0 ? 2 + step : 1 + step,
        date: toYmd(d),
        reason: step % 2 === 0 ? 'Nhập bổ sung theo định mức' : 'Cấp phát huấn luyện',
        unit_id: eq.unit || null
      });
    }
  }

  const usageLogSeeds = [];
  for (const eq of equipmentSeeds) {
    const dailyBase = Math.max(2, Math.round((Number(eq.usage_per_week || 0) / 7) * 10) / 10);
    for (let i = 0; i < 35; i += 1) {
      const day = addDays(now, -i);
      const qty = Math.max(1, Math.round(dailyBase + ((i % 5) - 2) * 0.4));
      usageLogSeeds.push({
        equipment_id: eq.equipment_id,
        user_id: null,
        unit_id: eq.unit,
        start_time: isoAt(day, 8, 0, 0),
        end_time: isoAt(day, 11, 30, 0),
        duration: 3.5,
        quantity_used: qty,
        purpose: i % 3 === 0 ? 'Huấn luyện định kỳ' : 'Diễn tập chuyên đề',
        location: eq.location
      });
    }
  }

  const maintenanceScheduleSeeds = [
    {
      equipment_id: 'AI-EQ-0001',
      scheduled_date: toYmd(addDays(now, 1)),
      reason: 'Quá hạn bảo dưỡng định kỳ',
      status: 'pending',
      source: 'ai'
    },
    {
      equipment_id: 'AI-EQ-0002',
      scheduled_date: toYmd(addDays(now, 3)),
      reason: 'Sắp đến hạn bảo dưỡng theo lịch',
      status: 'pending',
      source: 'ai'
    },
    {
      equipment_id: 'AI-EQ-0005',
      scheduled_date: toYmd(addDays(now, 2)),
      reason: 'Chạm mốc giờ sử dụng và condition thấp',
      status: 'pending',
      source: 'ai'
    }
  ];

  try {
    console.log('Bat dau seed du lieu AI maintenance theo mau day du...');

    const equipmentIds = equipmentSeeds.map((item) => item.equipment_id);

    await prisma.$transaction([
      prisma.maintenancePrediction.deleteMany({ where: { equipment_id: { in: equipmentIds } } }),
      prisma.maintenanceSchedule.deleteMany({ where: { equipment_id: { in: equipmentIds } } }),
      prisma.maintenanceLog.deleteMany({ where: { equipment_id: { in: equipmentIds } } }),
      prisma.maintenanceRecord.deleteMany({ where: { equipment_id: { in: equipmentIds } } }),
      prisma.usageLog.deleteMany({ where: { equipment_id: { in: equipmentIds } } }),
      prisma.stockTransaction.deleteMany({ where: { equipment_id: { in: equipmentIds } } }),
      prisma.inventory.deleteMany({ where: { equipment_id: { in: equipmentIds } } })
    ]);

    for (const item of equipmentSeeds) {
      await prisma.equipment.upsert({
        where: { equipment_id: item.equipment_id },
        update: item,
        create: item
      });
    }

    await prisma.inventory.createMany({ data: inventorySeeds });
    await prisma.stockTransaction.createMany({ data: stockTransactionSeeds });
    await prisma.usageLog.createMany({ data: usageLogSeeds });
    await prisma.maintenanceRecord.createMany({ data: maintenanceRecordSeeds });
    await prisma.maintenanceLog.createMany({ data: maintenanceLogSeeds });
    await prisma.maintenanceSchedule.createMany({ data: maintenanceScheduleSeeds });
    await prisma.maintenancePrediction.createMany({ data: maintenancePredictions });

    console.log('Seed AI maintenance hoan tat.');
    console.log(`Equipment: ${equipmentSeeds.length}`);
    console.log(`Usage logs: ${usageLogSeeds.length}`);
    console.log(`Maintenance records: ${maintenanceRecordSeeds.length}`);
    console.log(`Maintenance predictions: ${maintenancePredictions.length}`);
  } catch (error) {
    console.error('Seed that bai:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

seedAiData();
