const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { v4: uuid } = require('uuid');

async function createAdmin() {
  const prisma = new PrismaClient();
  try {
    const existing = await prisma.user.findUnique({ where: { email: 'tranhoainhanadmin2004@gmail.com' } });
    if (existing) {
      console.log('Admin already exists:', existing.user_id);
      return;
    }
    const hash = await bcrypt.hash('Thn091204@', 10);
    const admin = await prisma.user.create({
      data: {
        user_id: uuid(),
        full_name: 'Quản trị viên hệ thống',
        email: 'tranhoainhanadmin2004@gmail.com',
        password_hash: hash,
        role: 'system_admin',
        unit: 'Bộ Tư lệnh tác chiến',
        permissions: ['system:manage', 'accounts:manage', 'logs:view', 'reports:export']
      }
    });
    console.log('Admin created successfully!');
    console.log('  ID:', admin.user_id);
    console.log('  Email:', admin.email);
    console.log('  Role:', admin.role);
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
