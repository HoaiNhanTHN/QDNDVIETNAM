import test from 'node:test';
import assert from 'node:assert/strict';
import { hasUnsavedRecordInput, toggleSort } from './rewardDisciplineUiLogic.js';

test('toggleSort toggles order when same column is selected', () => {
  const next = toggleSort('decision_date', 'asc', 'decision_date');
  assert.equal(next.sortBy, 'decision_date');
  assert.equal(next.sortOrder, 'desc');
});

test('toggleSort defaults to ascending when changing column', () => {
  const next = toggleSort('decision_date', 'desc', 'status');
  assert.equal(next.sortBy, 'status');
  assert.equal(next.sortOrder, 'asc');
});

test('hasUnsavedRecordInput ignores soldier_id and detects non-empty fields', () => {
  assert.equal(hasUnsavedRecordInput({ soldier_id: 'abc', notes: '' }), false);
  assert.equal(hasUnsavedRecordInput({ soldier_id: 'abc', reason: 'Khen thuong dot xuat' }), true);
});

test('hasUnsavedRecordInput treats unchanged defaults as clean when baseline is provided', () => {
  const initial = {
    soldier_id: 'S01',
    status: 'pending',
    reason: '',
    attachments: []
  };
  const current = {
    soldier_id: 'S01',
    status: 'pending',
    reason: '',
    attachments: []
  };
  assert.equal(hasUnsavedRecordInput(current, ['soldier_id'], initial), false);
  assert.equal(hasUnsavedRecordInput({ ...current, reason: 'Noi dung moi' }, ['soldier_id'], initial), true);
});
