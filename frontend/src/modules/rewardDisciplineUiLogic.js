export function toggleSort(currentSortBy, currentSortOrder, nextSortBy) {
  const sameColumn = String(currentSortBy || '') === String(nextSortBy || '');
  const nextOrder = sameColumn && String(currentSortOrder || '').toLowerCase() === 'asc' ? 'desc' : 'asc';
  return {
    sortBy: nextSortBy,
    sortOrder: nextOrder
  };
}

export function hasUnsavedRecordInput(form = {}, ignoredKeys = ['soldier_id']) {
  const initialState = arguments.length > 2 ? (arguments[2] || {}) : null;

  return Object.entries(form || {}).some(([key, value]) => {
    if (ignoredKeys.includes(key)) return false;

    if (initialState && Object.prototype.hasOwnProperty.call(initialState, key)) {
      const initialValue = initialState[key];
      const currentValue = Array.isArray(value) ? value.join(',') : String(value ?? '').trim();
      const baselineValue = Array.isArray(initialValue) ? initialValue.join(',') : String(initialValue ?? '').trim();
      return currentValue !== baselineValue;
    }

    return String(value || '').trim() !== '';
  });
}
