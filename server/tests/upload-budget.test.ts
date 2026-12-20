import { createUploadBudget } from '../src/upload-budget.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
test('two authenticated accounts can each admit two photo uploads', () => {
  const budget = createUploadBudget();
  for (const [account, id] of [['one', 'a'], ['one', 'b'], ['two', 'c'], ['two', 'd']]) {
    assert.equal(budget.admit(account, id), true);
  }
  assert.equal(budget.admit('one', 'e'), false);
  budget.release('a');
  budget.release('a');
  assert.equal(budget.admit('one', 'e'), true);
  assert.equal(budget.admit('one', 'f'), false);
});
test('process cap stays separate and releases completed requests', () => {
  const budget = createUploadBudget(2, 4);
  for (const [account, id] of [['one', 'a'], ['one', 'b'], ['two', 'c'], ['two', 'd']]) {
    assert.equal(budget.admit(account, id), true);
  }
  assert.equal(budget.admit('three', 'e'), false);
  budget.release('d');
  assert.equal(budget.admit('three', 'e'), true);
});
