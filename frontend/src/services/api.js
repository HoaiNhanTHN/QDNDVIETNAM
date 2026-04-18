const ENV_API_BASE = (import.meta.env.VITE_API_BASE || '').trim().replace(/\/$/, '');
const API_BASES = [
  ENV_API_BASE || '/api',
  ...(ENV_API_BASE && ENV_API_BASE !== '/api' ? ['/api'] : [])
]
  .filter(Boolean)
  .filter((base, idx, arr) => arr.indexOf(base) === idx);

let authToken = null;
const endpointPathCache = new Map();

function normalizeFilterText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function sanitizeSimulationHistoryQuery(q = {}) {
  const next = { ...(q || {}) };
  const unitKey = normalizeFilterText(next.unit);
  if (!unitKey || unitKey === 'tat ca don vi' || unitKey === 'all' || unitKey === '__all__' || unitKey === '*' || unitKey === 'tat-ca-don-vi') {
    delete next.unit;
  } else {
    next.unit = String(next.unit).trim();
  }
  if (String(next.soldier_id || '').trim() === '') {
    delete next.soldier_id;
  } else {
    next.soldier_id = String(next.soldier_id).trim();
  }
  if (String(next.actor_id || '').trim() === '') {
    delete next.actor_id;
  } else {
    next.actor_id = String(next.actor_id).trim();
  }
  return next;
}

function setAuthToken(token) {
  authToken = token;
}

function isPublicPath(path) {
  return path.startsWith('/auth/login')
    || path.startsWith('/auth/register')
    || path.startsWith('/auth/captcha')
    || path.startsWith('/auth/verify-otp')
    || path.startsWith('/auth/resend-otp')
    || path.startsWith('/auth/refresh')
    || path.startsWith('/news')
    || path.startsWith('/videos/latest')
    || path.startsWith('/contact');
}

function shouldRequireAuth(path, headers) {
  if (isPublicPath(path)) return false;
  const hasExplicitAuthHeader = typeof headers.Authorization === 'string' && headers.Authorization.trim().length > 0;
  return !authToken && !hasExplicitAuthHeader;
}

function buildVietnameseHttpErrorMessage(status, rawMessage = '', path = '') {
  const normalized = String(rawMessage || '').trim().toLowerCase();
  if (status === 400) return 'Yêu cầu không hợp lệ';
  if (status === 401) return 'Phiên đăng nhập hết hạn hoặc thiếu thông tin xác thực';
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này';
  if (status === 404 || normalized === 'not found') {
    return path
      ? `Không tìm thấy đường dẫn API: ${path}`
      : 'Không tìm thấy dữ liệu hoặc đường dẫn API';
  }
  if (status === 409) return 'Dữ liệu bị trùng hoặc xung đột';
  if (status >= 500) return 'Hệ thống đang bận, vui lòng thử lại sau';
  return rawMessage || 'Yêu cầu thất bại';
}

function buildVietnameseNetworkErrorMessage(rawMessage = '') {
  const normalized = String(rawMessage || '').trim().toLowerCase();
  if (normalized.includes('failed to fetch') || normalized.includes('networkerror')) {
    return 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra backend và cấu hình proxy';
  }
  return rawMessage || 'Không thể kết nối đến máy chủ';
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  if (shouldRequireAuth(path, headers)) {
    const error = new Error('Thiếu thông tin xác thực');
    error.status = 401;
    throw error;
  }

  let lastError = null;

  for (let i = 0; i < API_BASES.length; i += 1) {
    const base = API_BASES[i];
    try {
      const response = await fetch(`${base}${path}`, {
        ...options,
        headers
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        const error = new Error(buildVietnameseHttpErrorMessage(response.status, errorBody.message, path));
        error.status = response.status;

        // If the endpoint does not exist on current origin, try next base.
        if ((response.status === 404 || response.status >= 500) && i < API_BASES.length - 1) {
          lastError = error;
          continue;
        }

        throw error;
      }

      if (response.status === 204) {
        return null;
      }
      return response.json();
    } catch (error) {
      const isHttpError = typeof error?.status === 'number';
      const canFallback = !isHttpError || error.status === 404 || error.status >= 500;
      const mappedError = isHttpError
        ? error
        : Object.assign(new Error(buildVietnameseNetworkErrorMessage(error?.message)), { status: error?.status });

      if (canFallback && i < API_BASES.length - 1) {
        lastError = mappedError;
        continue;
      }
      throw mappedError;
    }
  }

  throw lastError || new Error('Yêu cầu thất bại');
}

function getPrimaryApiBase() {
  return API_BASES[0] || '/api';
}

async function requestText(path, options = {}) {
  const headers = {
    ...(options.headers || {})
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  if (shouldRequireAuth(path, headers)) {
    const error = new Error('Thiếu thông tin xác thực');
    error.status = 401;
    throw error;
  }

  let lastError = null;

  for (let i = 0; i < API_BASES.length; i += 1) {
    const base = API_BASES[i];
    try {
      const response = await fetch(`${base}${path}`, {
        ...options,
        headers
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        const error = new Error(buildVietnameseHttpErrorMessage(response.status, errorBody.message, path));
        error.status = response.status;

        if ((response.status === 404 || response.status >= 500) && i < API_BASES.length - 1) {
          lastError = error;
          continue;
        }

        throw error;
      }

      return response.text();
    } catch (error) {
      const isHttpError = typeof error?.status === 'number';
      const canFallback = !isHttpError || error.status === 404 || error.status >= 500;
      const mappedError = isHttpError
        ? error
        : Object.assign(new Error(buildVietnameseNetworkErrorMessage(error?.message)), { status: error?.status });

      if (canFallback && i < API_BASES.length - 1) {
        lastError = mappedError;
        continue;
      }
      throw mappedError;
    }
  }

  throw lastError || new Error('Yêu cầu thất bại');
}

async function requestWithPathFallback(cacheKey, paths, options = {}) {
  const normalized = Array.isArray(paths)
    ? paths.filter((item, idx, arr) => typeof item === 'string' && item && arr.indexOf(item) === idx)
    : [];
  if (!normalized.length) {
    throw new Error('Thiếu đường dẫn API để gọi');
  }

  const preferred = endpointPathCache.get(cacheKey);
  const candidates = preferred && normalized.includes(preferred)
    ? [preferred, ...normalized.filter((item) => item !== preferred)]
    : normalized;

  let lastError = null;
  for (const path of candidates) {
    try {
      const result = await request(path, options);
      endpointPathCache.set(cacheKey, path);
      return result;
    } catch (error) {
      lastError = error;
      if (error?.status !== 404) throw error;
    }
  }

  throw lastError || new Error('Không thể gọi endpoint API');
}

export const api = {
  setAuthToken,
  auth: {
    login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    captcha: (identifier) =>
      request('/auth/captcha', {
        method: 'POST',
        body: JSON.stringify({ identifier })
      }),
    verifyOtp: (payload) => request('/auth/verify-otp', { method: 'POST', body: JSON.stringify(payload) }),
    resendOtp: (payload) => request('/auth/resend-otp', { method: 'POST', body: JSON.stringify(payload) }),
    changePassword: (payload) => request('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
    getSecuritySettings: () => request('/auth/me/security-settings'),
    updateSecuritySettings: (payload) => request('/auth/me/security-settings', { method: 'PATCH', body: JSON.stringify(payload) }),
    refresh: (refreshToken) =>
      request('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken })
      }),
    me: (token) =>
      request('/auth/me', token
        ? {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        : {}),
    updateMe: (payload) => request('/auth/me', { method: 'PATCH', body: JSON.stringify(payload) }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    myActivity: (limit = 100) => request(`/auth/me/activity?limit=${encodeURIComponent(limit)}`)
  },
  system: {
    users: () => request('/system/users'),
    updateUser: (userId, payload) => request(`/system/users/${userId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    deleteUser: (userId) => request(`/system/users/${userId}`, { method: 'DELETE' }),
    sessions: () => request('/system/sessions'),
    auditLogs: () => request('/system/audit-logs'),
    changeUserPassword: (userId, newPassword) => request(`/system/users/${userId}/change-password`, { method: 'POST', body: JSON.stringify({ newPassword }) }),
    getPasswordActivity: (userId) => request(`/system/users/${userId}/password-activity`)
  },
  soldiers: {
    list: () => request('/soldiers'),
    unitHierarchy: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/units/hierarchy${params ? `?${params}` : ''}`);
    },
    unitLookup: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/units/lookup${params ? `?${params}` : ''}`);
    },
    maintenanceTechnicians: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/maintenance-technicians${params ? `?${params}` : ''}`);
    },
    recommendMaintenanceTechnician: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/maintenance-technicians/recommend${params ? `?${params}` : ''}`);
    },
    myProfile: () => request('/soldiers/me'),
    updateMyProfile: (payload) => request('/soldiers/me', { method: 'PATCH', body: JSON.stringify(payload) }),
    create: (payload) => request('/soldiers', { method: 'POST', body: JSON.stringify(payload) }),
    seedBulkSample: (count = 15) => request('/soldiers/sample/bulk', { method: 'POST', body: JSON.stringify({ count }) }),
    update: (id, payload) => request(`/soldiers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => request(`/soldiers/${id}`, { method: 'DELETE' }),
    detail: async (id) => {
      const normalizedId = String(id || '').trim();
      if (!normalizedId) {
        const error = new Error('Thiếu mã quân nhân');
        error.status = 400;
        throw error;
      }

      // Synthetic IDs from demo/legacy datasets (e.g. S-1001) should resolve via search first.
      if (/^S-\d+$/i.test(normalizedId)) {
        const candidates = await request(`/soldiers/search?q=${encodeURIComponent(normalizedId)}`);
        const picked = Array.isArray(candidates)
          ? candidates.find((item) => String(item?.service_number || '').toLowerCase() === normalizedId.toLowerCase()) || candidates[0]
          : null;

        if (picked?.soldier_id) {
          return request(`/soldiers/${picked.soldier_id}`);
        }

        const error = new Error('Không tìm thấy quân nhân');
        error.status = 404;
        throw error;
      }

      return request(`/soldiers/${normalizedId}`);
    },
    assignTraining: (id, payload) => request(`/soldiers/${id}/training`, { method: 'POST', body: JSON.stringify(payload) }),
    removeTraining: (scheduleId) => request(`/soldiers/training/${scheduleId}`, { method: 'DELETE' }),
    addCertification: (id, payload) => request(`/soldiers/${id}/certifications`, { method: 'POST', body: JSON.stringify(payload) }),
    removeCertification: (id, certId) => request(`/soldiers/${id}/certifications/${certId}`, { method: 'DELETE' }),
    addHistory: (id, payload) => request(`/soldiers/${id}/history`, { method: 'POST', body: JSON.stringify(payload) }),
    rewardDisciplineLookups: () => request('/soldiers/lookups/reward-discipline'),
    previewRewardTargets: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/rewards/target-preview${params ? `?${params}` : ''}`);
    },
    previewDisciplineTargets: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/discipline/target-preview${params ? `?${params}` : ''}`);
    },
    listRewardRecordsByTarget: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/rewards/records${params ? `?${params}` : ''}`);
    },
    createRewardRecordByTarget: (payload) => request('/soldiers/rewards/records', { method: 'POST', body: JSON.stringify(payload) }),
    listDisciplineRecordsByTarget: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/discipline/records${params ? `?${params}` : ''}`);
    },
    createDisciplineRecordByTarget: (payload) => request('/soldiers/discipline/records', { method: 'POST', body: JSON.stringify(payload) }),
    listRewards: (soldierId, query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/${soldierId}/rewards${params ? `?${params}` : ''}`);
    },
    exportRewardsCsv: (soldierId, query = {}) => {
      const params = new URLSearchParams(query).toString();
      return requestText(`/soldiers/${soldierId}/rewards/export${params ? `?${params}` : ''}`);
    },
    createReward: (soldierId, payload) => request(`/soldiers/${soldierId}/rewards`, { method: 'POST', body: JSON.stringify(payload) }),
    updateReward: (soldierId, recordId, payload) => request(`/soldiers/${soldierId}/rewards/${recordId}`, { method: 'PUT', body: JSON.stringify(payload) }),
    deleteReward: (soldierId, recordId) => request(`/soldiers/${soldierId}/rewards/${recordId}`, { method: 'DELETE' }),
    listDisciplines: (soldierId, query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/${soldierId}/discipline${params ? `?${params}` : ''}`);
    },
    exportDisciplinesCsv: (soldierId, query = {}) => {
      const params = new URLSearchParams(query).toString();
      return requestText(`/soldiers/${soldierId}/discipline/export${params ? `?${params}` : ''}`);
    },
    createDiscipline: (soldierId, payload) => request(`/soldiers/${soldierId}/discipline`, { method: 'POST', body: JSON.stringify(payload) }),
    updateDiscipline: (soldierId, recordId, payload) => request(`/soldiers/${soldierId}/discipline/${recordId}`, { method: 'PUT', body: JSON.stringify(payload) }),
    deleteDiscipline: (soldierId, recordId) => request(`/soldiers/${soldierId}/discipline/${recordId}`, { method: 'DELETE' }),
    listEquipmentManagerAssignments: (soldierId, query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/${soldierId}/equipment-manager-assignments${params ? `?${params}` : ''}`);
    },
    createEquipmentManagerAssignment: (soldierId, payload) => request(`/soldiers/${soldierId}/equipment-manager-assignments`, { method: 'POST', body: JSON.stringify(payload) }),
    updateEquipmentManagerAssignment: (assignmentId, payload) => request(`/soldiers/equipment-manager-assignments/${assignmentId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    equipmentManagersForScope: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/equipment-managers${params ? `?${params}` : ''}`);
    },
    equipmentManagerOverview: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/soldiers/equipment-managers/overview${params ? `?${params}` : ''}`);
    },
    sendBirthdayGreeting: (soldierId, payload = {}) => request(`/soldiers/${soldierId}/birthday-greeting`, { method: 'POST', body: JSON.stringify(payload) }),
    search: (q) => request(`/soldiers/search?q=${encodeURIComponent(q)}`)
  },
  equipment: {
    list: (query = {}) => {
      const params = new URLSearchParams();
      Object.entries(query || {}).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return;
        params.set(key, String(value));
      });
      const queryString = params.toString();
      return request(`/equipment${queryString ? `?${queryString}` : ''}`);
    },
    get: (id) => request(`/equipment/${id}`),
    summary: () => request('/equipment/summary/health'),
    lookups: () => request('/equipment/lookups'),
    managerCandidates: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/equipment/manager-candidates${params ? `?${params}` : ''}`);
    },
    exportCsv: () => requestText('/equipment/export/csv'),
    generateSerial: (payload) => request('/equipment/generate-serial', { method: 'POST', body: JSON.stringify(payload) }),
    seedBulkSample: (count = 15) => request('/equipment/sample/bulk', { method: 'POST', body: JSON.stringify({ count }) }),
    create: (payload) => request('/equipment', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => request(`/equipment/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    deleteAll: () => request('/equipment', { method: 'DELETE' }),
    delete: (id) => request(`/equipment/${id}`, { method: 'DELETE' }),
    maintenanceHistory: (id) => request(`/equipment/${id}/maintenance`),
    addMaintenance: (id, payload) => request(`/equipment/${id}/maintenance`, { method: 'POST', body: JSON.stringify(payload) }),
    maintenanceSchedules: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/equipment/maintenance/schedules${params ? `?${params}` : ''}`);
    },
    maintenanceHistoryList: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/equipment/maintenance/history${params ? `?${params}` : ''}`);
    },
    historyMaintenance: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/equipment/history/maintenance${params ? `?${params}` : ''}`);
    },
    historyMaintenanceDetail: (historyId) => request(`/equipment/history/maintenance/${encodeURIComponent(historyId)}`),
    deleteMaintenanceHistory: (historyId, payload = {}) => request(`/equipment/history/maintenance/${encodeURIComponent(historyId)}`, { method: 'DELETE', body: JSON.stringify(payload || {}) }),
    historyUsage: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/equipment/history/usage/training${params ? `?${params}` : ''}`);
    },
    historyUsageDetail: (historyId) => request(`/equipment/history/usage/${encodeURIComponent(historyId)}`),
    deleteUsageHistory: (historyId) => request(`/equipment/history/usage/${encodeURIComponent(historyId)}`, { method: 'DELETE' }),
    historyMovement: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/equipment/history/movement${params ? `?${params}` : ''}`);
    },
    createMovement: (payload) => request('/equipment/movements', { method: 'POST', body: JSON.stringify(payload) }),
    updateMovementStatus: (movementId, payload) => request(`/equipment/movements/${encodeURIComponent(movementId)}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
    deleteMovement: (movementId) => request(`/equipment/movements/${encodeURIComponent(movementId)}`, { method: 'DELETE' }),
    createMaintenanceSchedule: (payload) => request('/equipment/maintenance/schedules', { method: 'POST', body: JSON.stringify(payload) }),
    updateMaintenanceScheduleStatus: (id, payload) => request(`/equipment/maintenance/schedules/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
    usageHistory: (id) => request(`/equipment/${id}/usage`),
    addUsageHistory: (id, payload) => request(`/equipment/${id}/usage`, { method: 'POST', body: JSON.stringify(payload) }),
    inventory: (id) => request(`/equipment/${id}/inventory`),
    stockTransactions: (id) => request(`/equipment/${id}/stock-transactions`),
    addStockTransaction: (id, payload) => request(`/equipment/${id}/stock-transactions`, { method: 'POST', body: JSON.stringify(payload) })
  },
  payrolls: {
    list: (period, options = {}) => {
      const params = new URLSearchParams();
      if (period) params.set('period', period);
      if (options.autoSync === false) params.set('autoSync', 'false');
      const query = params.toString();
      return request(`/payrolls${query ? `?${query}` : ''}`);
    },
    sync: (payload = {}) => request('/payrolls/sync', { method: 'POST', body: JSON.stringify(payload) }),
    syncSoldier: (payload = {}) => request('/payrolls/sync/soldier', { method: 'POST', body: JSON.stringify(payload) }),
    approve: (payload = {}) => request('/payrolls/approve', { method: 'POST', body: JSON.stringify(payload) }),
    listAdjustments: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/payrolls/adjustments${params ? `?${params}` : ''}`);
    },
    createAdjustment: (payload = {}) => request('/payrolls/adjustments', { method: 'POST', body: JSON.stringify(payload) }),
    updateAdjustment: (adjustmentId, payload = {}) => request(`/payrolls/adjustments/${adjustmentId}`, { method: 'PUT', body: JSON.stringify(payload) }),
    deleteAdjustment: (adjustmentId) => request(`/payrolls/adjustments/${adjustmentId}`, { method: 'DELETE' }),
    updateAdjustmentStatus: (adjustmentId, payload = {}) => request(`/payrolls/adjustments/${adjustmentId}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
    recomputeAdjustments: (payload = {}) => request('/payrolls/adjustments/recompute', { method: 'POST', body: JSON.stringify(payload) }),
    sendPayslip: (payrollId, email) => request(`/payrolls/${payrollId}/send`, { method: 'POST', body: JSON.stringify(email ? { email } : {}) }),
    updateStatus: (payrollId, payload) => request(`/payrolls/${payrollId}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
    attendance: (soldierId, period) => request(`/payrolls/attendance/${soldierId}?period=${period}`),
    saveTimeline: (payload) => request('/payrolls/timeline/save', { method: 'POST', body: JSON.stringify(payload) })
  },
  training: {
    programs: {
      list: () => request('/training/programs'),
      create: (payload) => request('/training/programs', { method: 'POST', body: JSON.stringify(payload) }),
      update: (id, payload) => request(`/training/programs/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
      delete: (id) => request(`/training/programs/${id}`, { method: 'DELETE' })
    },
    assignments: {
      list: () => request('/training/assignments'),
      create: (payload) => request('/training/assignments', { method: 'POST', body: JSON.stringify(payload) }),
      update: (id, payload) => request(`/training/assignments/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
      delete: (id) => request(`/training/assignments/${id}`, { method: 'DELETE' })
    },
    schedule: (queryString = '') => request(`/training/schedule${queryString ? `?${queryString}` : ''}`),
    // Sessions
    sessions: {
      list: (q = {}) => {
        const params = new URLSearchParams(q).toString();
        return request(`/training/sessions${params ? `?${params}` : ''}`);
      },
      detail: (id) => request(`/training/sessions/${id}`),
      create: (payload) => request('/training/sessions', { method: 'POST', body: JSON.stringify(payload) }),
      update: (id, payload) => request(`/training/sessions/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
      delete: (id) => request(`/training/sessions/${id}`, { method: 'DELETE' })
    },
    // Results
    results: {
      list: (q = {}) => {
        const params = new URLSearchParams(q).toString();
        return request(`/training/results${params ? `?${params}` : ''}`);
      },
      upsert: (payload) => request('/training/results', { method: 'POST', body: JSON.stringify(payload) }),
      bulkUpsert: (results) => request('/training/results/bulk', { method: 'POST', body: JSON.stringify({ results }) }),
      delete: (id) => request(`/training/results/${id}`, { method: 'DELETE' })
    },
    // Evaluations
    evaluations: {
      list: (q = {}) => {
        const params = new URLSearchParams(q).toString();
        return request(`/training/evaluations${params ? `?${params}` : ''}`);
      },
      aggregate: (period) => request('/training/evaluations/aggregate', { method: 'POST', body: JSON.stringify({ period }) }),
      exclude: (soldierId, period) => {
        const normalizedSoldierId = encodeURIComponent(String(soldierId || '').trim());
        const normalizedPeriod = String(period || '').trim();
        const params = new URLSearchParams({ period: normalizedPeriod }).toString();
        return request(`/training/evaluations/${normalizedSoldierId}${params ? `?${params}` : ''}`, { method: 'DELETE' });
      }
    },
    // AI Analysis
    aiAnalysis: (q = {}) => {
      const params = new URLSearchParams(q).toString();
      return request(`/training/ai-analysis${params ? `?${params}` : ''}`);
    },
    aiAnalysisFromCsv: (payload) => request('/training/ai-analysis/from-csv', { method: 'POST', body: JSON.stringify(payload) }),
    aiAnalyzePayload: (payload) => request('/training/ai-analysis/analyze', { method: 'POST', body: JSON.stringify(payload) }),
    aiTrainModel: (payload = {}) => requestWithPathFallback(
      'training.aiTrainModel',
      ['/training/ai-analysis/train-model', '/training/train-model'],
      { method: 'POST', body: JSON.stringify(payload) }
    ),
    aiEvaluateModel: (payload = {}) => requestWithPathFallback(
      'training.aiEvaluateModel',
      ['/training/ai-analysis/evaluate-model', '/training/evaluate-model'],
      { method: 'POST', body: JSON.stringify(payload) }
    ),
    aiModelDashboard: () => requestWithPathFallback(
      'training.aiModelDashboard',
      ['/training/ai-analysis/model-dashboard', '/training/model-dashboard']
    ),
    aiAbCompare: (q = {}) => {
      const params = new URLSearchParams(q).toString();
      return requestWithPathFallback(
        'training.aiAbCompare',
        [
          `/training/ai-analysis/ab-compare${params ? `?${params}` : ''}`,
          `/training/ab-compare${params ? `?${params}` : ''}`
        ]
      );
    },
    aiExplainPrediction: (payload = {}) => requestWithPathFallback(
      'training.aiExplainPrediction',
      ['/training/ai-analysis/explain', '/training/explain'],
      { method: 'POST', body: JSON.stringify(payload) }
    ),
    aiSimulationHistory: (q = {}) => {
      const params = new URLSearchParams(sanitizeSimulationHistoryQuery(q)).toString();
      return request(`/training/ai-analysis/simulation-history${params ? `?${params}` : ''}`);
    },
    saveAiSimulationHistory: (payload) => request('/training/ai-analysis/simulation-history', { method: 'POST', body: JSON.stringify(payload) }),
    deleteAiSimulationHistory: (q = {}) => {
      const params = new URLSearchParams(q).toString();
      return request(`/training/ai-analysis/simulation-history${params ? `?${params}` : ''}`, { method: 'DELETE' });
    },
    aiWorkflowHistory: (q = {}) => {
      const params = new URLSearchParams(q).toString();
      return request(`/training/ai-analysis/workflow${params ? `?${params}` : ''}`);
    },
    updateAiWorkflow: (payload = {}) => request('/training/ai-analysis/workflow', { method: 'PATCH', body: JSON.stringify(payload) }),
    aiAnalysisExportCsv: (q = {}) => {
      const params = new URLSearchParams(q).toString();
      return requestText(`/training/ai-analysis/export-csv${params ? `?${params}` : ''}`);
    },
    // Dashboard
    dashboard: () => request('/training/dashboard'),
    // Soldier progress
    soldierProgress: (soldierId, periodFrom, periodTo) => {
      const q = new URLSearchParams({ ...(periodFrom && { period_from: periodFrom }), ...(periodTo && { period_to: periodTo }) }).toString();
      return request(`/training/soldiers/${soldierId}/progress${q ? `?${q}` : ''}`);
    }
  },
  ai: {
    fitnessData: () => request('/ai/fitness-data'),
    createBmiRecord: (payload) => request('/ai/bmi/records', { method: 'POST', body: JSON.stringify(payload) }),
    bmiTimeline: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/ai/bmi/timeline${params ? `?${params}` : ''}`);
    },
    workflowActions: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/ai/workflow/actions${params ? `?${params}` : ''}`);
    },
    demandWorkflowActions: (query = {}) => {
      const params = new URLSearchParams({ category: 'demand_coordination', ...(query || {}) }).toString();
      return request(`/ai/workflow/actions${params ? `?${params}` : ''}`);
    },
    createWorkflowAction: (payload) => request('/ai/workflow/actions', { method: 'POST', body: JSON.stringify(payload) }),
    upsertDemandWorkflowAction: (payload = {}) => request('/ai/workflow/actions', {
      method: 'POST',
      body: JSON.stringify({
        category: 'demand_coordination',
        action_type: 'demand_top3_coordination',
        ...(payload || {})
      })
    }),
    upsertDemandCoordinationActions: (payload = {}) => request('/ai/workflow/actions/demand-coordination', {
      method: 'POST',
      body: JSON.stringify(payload || {})
    }),
    updateWorkflowAction: (id, payload) => request(`/ai/workflow/actions/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    updateDemandWorkflowStatus: (id, status, note = '') => request(`/ai/workflow/actions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note })
    }),
    createStockWorkflow: (payload = {}) => request('/ai/stock/workflows', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
    listStockWorkflows: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/ai/stock/workflows${params ? `?${params}` : ''}`);
    },
    updateStockWorkflowStatus: (id, payload = {}) => request(`/ai/stock/workflows/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }),
    recomputeStockIntelligence: (payload = {}) => request('/ai/stock/recompute', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
    decisionEvents: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return requestWithPathFallback(
        'ai.decisionEvents',
        [
          `/ai/workflow/decision-events${params ? `?${params}` : ''}`,
          `/ai/workflow/actions${params ? `?${params}` : ''}`
        ]
      );
    },
    createDecisionEvent: async (payload = {}) => {
      try {
        return await request('/ai/workflow/decision-events', { method: 'POST', body: JSON.stringify(payload) });
      } catch (error) {
        if (error?.status !== 404) throw error;
        const equipmentId = payload?.equipment_id || payload?.source_ref?.equipment_id || null;
        const decision = String(payload?.decision || '').toLowerCase();
        const fallbackActionType = decision === 'replace' ? 'replacement_assessment' : decision === 'repair' ? 'repair_assessment' : 'review_assessment';
        return request('/ai/workflow/actions', {
          method: 'POST',
          body: JSON.stringify({
            category: 'equipment_maintenance',
            action_type: fallbackActionType,
            dedupe_key: equipmentId ? `legacy-decision-${equipmentId}-${decision || 'review'}` : undefined,
            title: payload?.equipment_name
              ? `${payload.equipment_name} - ${fallbackActionType}`
              : `Legacy decision - ${fallbackActionType}`,
            description: payload?.reason || 'Fallback decision event persisted via workflow action',
            priority: decision === 'replace' ? 'high' : 'medium',
            confidence: payload?.confidence,
            status: payload?.action_status || 'reviewing',
            source_ref: {
              equipment_id: equipmentId,
              source: payload?.source || 'legacy_fallback'
            },
            payload: {
              decision: decision || 'review',
              ...(payload?.payload && typeof payload.payload === 'object' ? payload.payload : {})
            }
          })
        });
      }
    },
    decisionTimeline: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/ai/workflow/decision-events/timeline${params ? `?${params}` : ''}`);
    },
    insights: () => request('/ai/insights/overview'),
    predictMaintenance: (payload) => request('/ai/maintenance/predict', { method: 'POST', body: JSON.stringify(payload) }),
    forecastUsage: (payload) => request('/ai/usage/forecast', { method: 'POST', body: JSON.stringify(payload) }),
    recommendAllocation: (payload) => request('/ai/equipment/recommend-allocation', { method: 'POST', body: JSON.stringify(payload) }),
    usageAnalysis: () => request('/ai/equipment/usage-analysis'),
    resourceOptimization: () => request('/ai/equipment/resource-optimization'),
    replacementRecommendation: (payload) => request('/ai/replacement/recommendation', { method: 'POST', body: JSON.stringify(payload) }),
    aiExplain: (payload = {}) => requestWithPathFallback(
      'ai.aiExplain',
      ['/ai/explain', '/ai/ai/explain'],
      { method: 'POST', body: JSON.stringify(payload) }
    ),
    listPredictions: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/ai/maintenance/predictions${params ? `?${params}` : ''}`);
    },
    predictionStats: () => request('/ai/maintenance/predictions/stats'),
    updatePrediction: (id, status) => request(`/ai/maintenance/predictions/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    deletePrediction: (id) => request(`/ai/maintenance/predictions/${id}`, { method: 'DELETE' }),
    equipmentForecastDashboard: () => request('/ai/equipment-forecast/dashboard'),
    analyzeEquipmentForecast: (payload) => request('/ai/equipment-forecast/analyze', { method: 'POST', body: JSON.stringify(payload) }),
    autoMaintenanceSchedules: () => request('/ai/equipment-forecast/maintenance-schedules'),
    createAutoMaintenanceSchedules: (payload = {}) => request('/ai/equipment-forecast/maintenance-schedules', { method: 'POST', body: JSON.stringify(payload) }),
    intelligenceDashboard: () => request('/ai/intelligence/dashboard'),
    commandDashboard: () => request('/ai/command/dashboard'),
    equipmentModelDashboard: () => request('/ai/equipment/model-dashboard'),
    forecast: (payload) => request('/ai/forecast', { method: 'POST', body: JSON.stringify(payload) }),
    maintenance: (payload) => request('/ai/maintenance', { method: 'POST', body: JSON.stringify(payload) }),
    inventory: (payload) => request('/ai/inventory', { method: 'POST', body: JSON.stringify(payload) }),
    replacement: (payload) => request('/ai/replacement', { method: 'POST', body: JSON.stringify(payload) }),
    createPredictionRun: (payload) => request('/ai/prediction-runs', { method: 'POST', body: JSON.stringify(payload) }),
    listPredictionRuns: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/ai/prediction-runs${params ? `?${params}` : ''}`);
    },
    clearPredictionRuns: () => request('/ai/prediction-runs', { method: 'DELETE' })
  },
  reports: {
    dashboard: () => request('/reports/dashboard'),
    soldiers: () => request('/reports/soldiers'),
    equipment: () => request('/reports/equipment'),
    training: () => request('/reports/training'),
    maintenance: () => request('/reports/maintenance'),
    compliance: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return request(`/reports/compliance${params ? `?${params}` : ''}`);
    },
    complianceCsv: (query = {}) => {
      const params = new URLSearchParams(query).toString();
      return requestText(`/reports/compliance/export${params ? `?${params}` : ''}`);
    }
  },
  support: {
    search: (q) => request(`/support/search?q=${encodeURIComponent(q)}`),
    notifications: () => request('/support/notifications'),
    createNotification: (payload) => request('/support/notifications', { method: 'POST', body: JSON.stringify(payload) }),
    updateNotification: (id, payload) => request(`/support/notifications/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    replyContactNotification: (id, payload) => request(`/support/notifications/${id}/reply`, { method: 'POST', body: JSON.stringify(payload) }),
    deleteAllNotifications: () => request('/support/notifications', { method: 'DELETE' }),
    deleteNotification: (id) => request(`/support/notifications/${id}`, { method: 'DELETE' }),
    configs: () => request('/support/configs'),
    updateConfig: (key, payload) => request(`/support/configs/${key}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    exportData: (type) => request(`/support/export?type=${encodeURIComponent(type || 'soldiers')}`)
  },
  personnelRequests: {
    list: (status) => {
      const params = new URLSearchParams();
      if (status && status !== 'all') params.set('status', status);
      const query = params.toString();
      return request(`/personnel-requests${query ? `?${query}` : ''}`);
    },
    create: (payload) => request('/personnel-requests', { method: 'POST', body: JSON.stringify(payload) }),
    updateStatus: (id, status) => request(`/personnel-requests/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    remove: (id) => request(`/personnel-requests/${id}`, { method: 'DELETE' })
  },
  calendarEvents: {
    list: () => request('/calendar-events'),
    create: (payload) => request('/calendar-events', { method: 'POST', body: JSON.stringify(payload) }),
    workflow: (id) => request(`/calendar-events/${id}/workflow`),
    updateSetup: (id, payload) => request(`/calendar-events/${id}/setup`, { method: 'PATCH', body: JSON.stringify(payload) }),
    submitInteraction: (id, payload) => request(`/calendar-events/${id}/interactions`, { method: 'POST', body: JSON.stringify(payload) }),
    processInteraction: (id, interactionId, payload) => request(`/calendar-events/${id}/interactions/${interactionId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    update: (id, payload) => request(`/calendar-events/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    remove: (id) => request(`/calendar-events/${id}`, { method: 'DELETE' })
  },
  news: {
    list: () => request('/news'),
    refresh: () => request('/news/refresh', { method: 'POST' })
  },
  videos: {
    latest: () => request('/videos/latest'),
    refresh: () => request('/videos/refresh', { method: 'POST' })
  },
  contact: {
    submit: (payload) => request('/contact', { method: 'POST', body: JSON.stringify(payload) })
  },
  dutySchedules: {
    list: (filters = {}) => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
      const q = params.toString();
      return request(`/duty-schedules${q ? `?${q}` : ''}`);
    },
    create: (payload) => request('/duty-schedules', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => request(`/duty-schedules/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    remove: (id) => request(`/duty-schedules/${id}`, { method: 'DELETE' }),
    updateResult: (id, payload) => request(`/duty-schedules/${id}/result`, { method: 'PATCH', body: JSON.stringify(payload) }),
    stats: (soldierId, period) => request(`/duty-schedules/stats/${soldierId}?period=${period}`),
    monitoring: (filters = {}) => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
      const q = params.toString();
      return request(`/duty-schedules/monitoring${q ? `?${q}` : ''}`);
    }
  },
  forceMonitoring: {
    snapshot: (filters = {}) => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') params.set(k, v); });
      const q = params.toString();
      return request(`/force-monitoring/snapshot${q ? `?${q}` : ''}`);
    },
    streamUrl: (filters = {}, token = '') => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') params.set(k, v); });
      if (token) params.set('token', token);
      const query = params.toString();
      return `${getPrimaryApiBase()}/force-monitoring/stream${query ? `?${query}` : ''}`;
    }
  }
};
