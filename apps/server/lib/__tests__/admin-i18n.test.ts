import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ADMIN_EN_MESSAGES,
  ADMIN_ID_MESSAGES,
} from '../../../src/features/admin/i18n/dictionaries';
import {
  ADMIN_FONT_SCALES,
  formatAdminMessage,
  isAdminFontScale,
  isAdminLocale,
  stepAdminFontScale,
} from '../../../src/features/admin/i18n/types';

function extractPlaceholders(text: string): string[] {
  return Array.from(text.matchAll(/\{\{(\w+)\}\}/g))
    .map((m) => m[1])
    .sort();
}

test('EN and ID admin dictionaries have 100% key parity and non-empty values', () => {
  const enKeys = Object.keys(ADMIN_EN_MESSAGES).sort();
  const idKeys = Object.keys(ADMIN_ID_MESSAGES).sort();

  assert.deepEqual(idKeys, enKeys);
  assert.ok(enKeys.length >= 100, `Expected comprehensive dictionary, got ${enKeys.length} keys`);

  for (const key of enKeys as Array<keyof typeof ADMIN_EN_MESSAGES>) {
    assert.ok(ADMIN_EN_MESSAGES[key].trim().length > 0, `Empty EN value for key ${key}`);
    assert.ok(ADMIN_ID_MESSAGES[key].trim().length > 0, `Empty ID value for key ${key}`);
    assert.deepEqual(
      extractPlaceholders(ADMIN_ID_MESSAGES[key]),
      extractPlaceholders(ADMIN_EN_MESSAGES[key]),
      `Placeholder mismatch for key ${key}`
    );
  }
});

test('formatAdminMessage interpolates variables and preserves unknown placeholders', () => {
  assert.equal(
    formatAdminMessage('Showing {{start}}-{{end}} of {{total}}', {
      start: 1,
      end: 10,
      total: 42,
    }),
    'Showing 1-10 of 42'
  );
  assert.equal(formatAdminMessage('Hello {{missing}}', {}), 'Hello {{missing}}');
});

test('stepAdminFontScale clamps strictly within allowed scale bounds', () => {
  assert.deepEqual(ADMIN_FONT_SCALES, ['sm', 'md', 'lg', 'xl']);
  assert.equal(stepAdminFontScale('sm', -1), 'sm');
  assert.equal(stepAdminFontScale('sm', 1), 'md');
  assert.equal(stepAdminFontScale('md', 1), 'lg');
  assert.equal(stepAdminFontScale('lg', 1), 'xl');
  assert.equal(stepAdminFontScale('xl', 1), 'xl');
  assert.equal(isAdminFontScale('lg'), true);
  assert.equal(isAdminFontScale('xxl'), false);
  assert.equal(isAdminLocale('id'), true);
  assert.equal(isAdminLocale('fr'), false);
});

