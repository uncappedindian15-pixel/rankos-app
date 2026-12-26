import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const screenFiles = [
  'src/features/admin/DeckStudio.jsx',
  'src/features/admin/OwnerAdminStudio.jsx',
  'src/features/admin/PartnersAdminPanel.jsx',
  'src/features/admin/PassManager.jsx',
  'src/features/admin/ReportsQueue.jsx',
  'src/features/admin/WeeklyPayoutsPanel.jsx',
  'src/features/growth/PartnerStudioScreen.jsx',
  'src/features/growth/ReferEarnScreen.jsx',
];

test('admin and growth screens keep readable text at the 12px design floor', async () => {
  for (const file of screenFiles) {
    const source = await readFile(new URL(file, root), 'utf8');
    assert.doesNotMatch(source, /text-\[(?:8|8\.5|9|9\.5|10|10\.5)px\]/, file);
    assert.doesNotMatch(source, /fontSize:\s*(?:8|8\.5|9|9\.5|10|10\.5)\b/, file);
  }
});

test('dense admin and growth controls have scoped 44px touch-target rules', async () => {
  const css = await readFile(new URL('index.css', root), 'utf8');
  assert.match(css, /\.rv-admin-studio button,[\s\S]*?\.rk-growth-screen textarea\s*\{[\s\S]*?min-height:\s*44px;/);
  assert.match(css, /\.rv-admin-studio button,\s*\.rk-growth-screen button,\s*\.rk-growth-screen a\s*\{[\s\S]*?min-width:\s*44px;/);

  const ownerStudio = await readFile(new URL('src/features/admin/OwnerAdminStudio.jsx', root), 'utf8');
  assert.match(ownerStudio, /className="rv-admin-studio/);
  for (const file of ['src/features/growth/PartnerStudioScreen.jsx', 'src/features/growth/ReferEarnScreen.jsx']) {
    const source = await readFile(new URL(file, root), 'utf8');
    assert.match(source, /rk-growth-screen/, file);
  }
});

test('admin content checkboxes expose a 44px label hit area', async () => {
  const source = await readFile(new URL('src/features/admin/OwnerAdminStudio.jsx', root), 'utf8');
  const hitAreas = source.match(/min-w-\[44px\] min-h-\[44px\]/g) || [];
  assert.equal(hitAreas.length, 3);
  assert.equal((source.match(/type="checkbox"/g) || []).length, 3);
});
