const ROLES = {
  ADMIN: 'system_admin',
  COMMANDER: 'commander',
  OPERATOR: 'operator'
};

const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Quản trị hệ thống',
  [ROLES.COMMANDER]: 'Chỉ huy / Quản lý',
  [ROLES.OPERATOR]: 'Người sử dụng'
};

const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: ['system:manage', 'accounts:manage', 'logs:view', 'reports:export'],
  [ROLES.COMMANDER]: ['soldiers:manage', 'equipment:manage', 'training:manage', 'ai:use', 'reports:view'],
  [ROLES.OPERATOR]: ['soldiers:view', 'equipment:view', 'training:view', 'ai:use']
};

module.exports = {
  ROLES,
  ROLE_LABELS,
  ROLE_PERMISSIONS
};
