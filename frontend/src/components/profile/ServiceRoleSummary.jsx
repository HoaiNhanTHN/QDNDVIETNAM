import React from 'react';

function toStringArray(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || '').trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function resolveMaintenanceProfile(profile = {}) {
  const raw = profile?.ai_recommendation?.maintenance_profile;
  if (!raw || typeof raw !== 'object') return null;
  if (raw.is_maintenance_technician !== true) return null;
  return {
    maintenance_level: raw.maintenance_level || 'intermediate',
    assigned_workshop_unit: raw.assigned_workshop_unit || '',
    availability_status: raw.availability_status || 'available',
    current_workload: Number(raw.current_workload || 0),
    technical_specialties: toStringArray(raw.technical_specialties),
    equipment_categories_supported: toStringArray(raw.equipment_categories_supported)
  };
}

function resolveWarehouseManagerProfile(profile = {}) {
  const recommendation = profile?.ai_recommendation && typeof profile.ai_recommendation === 'object'
    ? profile.ai_recommendation
    : {};
  const equipmentManagerProfile = recommendation?.equipment_manager_profile && typeof recommendation.equipment_manager_profile === 'object'
    ? recommendation.equipment_manager_profile
    : {};

  const byLegacyFlag = Boolean(profile?.warehouse_is_manager === true);
  const byAiFlag = Boolean(equipmentManagerProfile?.is_equipment_manager === true);
  const isManager = byLegacyFlag || byAiFlag;
  if (!isManager) return null;

  const units = toStringArray(profile?.warehouse_unit).length
    ? toStringArray(profile?.warehouse_unit)
    : (toStringArray(equipmentManagerProfile?.assigned_warehouses).length
      ? toStringArray(equipmentManagerProfile?.assigned_warehouses)
      : toStringArray(equipmentManagerProfile?.assigned_units));

  return {
    assigned_units: units,
    is_confirmed: equipmentManagerProfile?.is_confirmed === true
  };
}

export default function ServiceRoleSummary({ profile }) {
  const maintenance = resolveMaintenanceProfile(profile || {});
  const warehouse = resolveWarehouseManagerProfile(profile || {});

  if (!maintenance && !warehouse) return null;

  return (
    <div style={{ border: '1px solid #dbe3ef', borderRadius: 12, padding: 14, background: '#f8fbff', marginTop: 12 }}>
      <div style={{ fontWeight: 700, marginBottom: 10 }}>Vai trò nghiệp vụ</div>
      {maintenance && (
        <div style={{ marginBottom: warehouse ? 12 : 0 }}>
          <div style={{ fontWeight: 600 }}>Kỹ thuật viên bảo dưỡng</div>
          <div style={{ fontSize: 13, color: '#334155', marginTop: 4 }}>
            Bậc: {maintenance.maintenance_level} · Tổ/Bộ phận: {maintenance.assigned_workshop_unit || 'Chưa cập nhật'} · Trạng thái: {maintenance.availability_status} · Tải việc: {maintenance.current_workload}
          </div>
          {maintenance.technical_specialties.length > 0 && (
            <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>
              Chuyên môn: {maintenance.technical_specialties.join(', ')}
            </div>
          )}
          {maintenance.equipment_categories_supported.length > 0 && (
            <div style={{ fontSize: 13, color: '#475569', marginTop: 2 }}>
              Nhóm trang bị phụ trách: {maintenance.equipment_categories_supported.join(', ')}
            </div>
          )}
        </div>
      )}
      {warehouse && (
        <div>
          <div style={{ fontWeight: 600 }}>Người quản lý kho</div>
          <div style={{ fontSize: 13, color: '#334155', marginTop: 4 }}>
            Trạng thái: {warehouse.is_confirmed ? 'Đã xác nhận' : 'Đang theo hồ sơ'}
          </div>
          <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>
            Đơn vị kho: {warehouse.assigned_units.length ? warehouse.assigned_units.join(', ') : 'Chưa cập nhật'}
          </div>
        </div>
      )}
    </div>
  );
}
