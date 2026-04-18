require('dotenv').config();
const { v4: uuid } = require('uuid');
const prisma = require('../config/db');

const DEFAULT_UNIT_TREE = [
  {
    code: 'QK1',
    name: 'Quân khu 1',
    level: 1,
    children: [
      {
        code: 'QK1-QD1',
        name: 'Quân đoàn 12',
        level: 2,
        children: [
          {
            code: 'QK1-QD1-SD1',
            name: 'Sư đoàn bộ binh 312',
            level: 3,
            children: [
              {
                code: 'QK1-QD1-SD1-TR1',
                name: 'Trung đoàn bộ binh 141',
                level: 4,
                children: [
                  {
                    code: 'QK1-QD1-SD1-TR1-TD1',
                    name: 'Tiểu đoàn bộ binh 1',
                    level: 5,
                    children: [
                      {
                        code: 'QK1-QD1-SD1-TR1-TD1-DC1',
                        name: 'Đại đội bộ binh 1',
                        level: 6,
                        children: [
                          {
                            code: 'QK1-QD1-SD1-TR1-TD1-DC1-TRO1',
                            name: 'Trung đội bộ binh 1',
                            level: 7,
                            children: [
                              { code: 'QK1-QD1-SD1-TR1-TD1-DC1-TRO1-TI1', name: 'Tiểu đội bộ binh 1', level: 8 }
                            ]
                          }
                        ]
                      }
                    ]
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  },
  {
    code: 'QK2',
    name: 'Quân khu 2',
    level: 1,
    children: [
      {
        code: 'QK2-QD2',
        name: 'Lữ đoàn Công binh 293',
        level: 2,
        children: [
          {
            code: 'QK2-QD2-SD2',
            name: 'Tiểu đoàn Công binh 2',
            level: 3,
            children: [
              {
                code: 'QK2-QD2-SD2-TR2',
                name: 'Đại đội Công binh 2',
                level: 4,
                children: [
                  {
                    code: 'QK2-QD2-SD2-TR2-TD2',
                    name: 'Trung đội Công binh 2',
                    level: 5,
                    children: [
                      {
                        code: 'QK2-QD2-SD2-TR2-TD2-DC2',
                        name: 'Tiểu đội Công binh 2',
                        level: 6,
                        children: [
                          {
                            code: 'QK2-QD2-SD2-TR2-TD2-DC2-TRO2',
                            name: 'Tổ kỹ thuật cơ động 2',
                            level: 7,
                            children: [
                              { code: 'QK2-QD2-SD2-TR2-TD2-DC2-TRO2-TI2', name: 'Tổ kỹ thuật dự bị 2', level: 8 }
                            ]
                          }
                        ]
                      }
                    ]
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  }
];

async function seedUnits() {
  const nodes = [];
  const walk = (items = [], parentCode = null) => {
    items.forEach((item) => {
      nodes.push({
        unit_id: uuid(),
        code: item.code,
        name: item.name,
        level: item.level,
        parentCode,
        status: 'active'
      });
      walk(item.children || [], item.code);
    });
  };
  walk(DEFAULT_UNIT_TREE);

  // Pass 1: Upsert all nodes without parent relation to avoid FK ordering issues.
  for (const item of nodes) {
    await prisma.unit.upsert({
      where: { code: item.code },
      update: {
        name: item.name,
        level: item.level,
        status: item.status
      },
      create: {
        unit_id: item.unit_id,
        code: item.code,
        name: item.name,
        level: item.level,
        status: item.status,
        parent_unit_id: null
      }
    });
  }

  const persisted = await prisma.unit.findMany({
    where: {
      code: {
        in: nodes.map((item) => item.code)
      }
    },
    select: {
      unit_id: true,
      code: true
    }
  });
  const byCode = new Map(persisted.map((item) => [item.code, item.unit_id]));

  // Pass 2: Attach parent relations using persisted IDs.
  for (const item of nodes) {
    const parentId = item.parentCode ? byCode.get(item.parentCode) || null : null;
    await prisma.unit.update({
      where: { code: item.code },
      data: {
        parent_unit_id: parentId
      }
    });
  }

  console.log(`Seeded ${nodes.length} unit nodes.`);
}

if (require.main === module) {
  seedUnits()
    .catch((error) => {
      console.error('Seed units failed:', error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
      process.exit();
    });
}

module.exports = { seedUnits };
