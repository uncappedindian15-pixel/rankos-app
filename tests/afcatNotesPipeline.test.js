import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

const read = (p) => fs.readFileSync(p, 'utf8');
const run = (args, opts = {}) => spawnSync('node', args, { encoding: 'utf8', ...opts });

function makeValidNote(spec, overrides = {}) {
  const mkLines = (prefix, count, padWord) => Array.from({ length: count }, (_, i) => `${prefix} ${i + 1}: ${padWord}`).join('\n');
  const codes = spec.must_cover.map((m) => m.code);
  const chunk = (i) => codes.filter((_, idx) => idx % 5 === i);
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#111"/></svg>').toString('base64');

  const sections = [0, 1, 2, 3, 4].map((i) => ({
    heading: [`Pattern ${i + 1}`, `पैटर्न ${i + 1}`],
    evidence: spec.evidence_default,
    covers: chunk(i),
    core_concept: [
      mkLines(`Rule ${i + 1}`, 4, 'Check exact wording, base value, exception, and unit before picking.'),
      mkLines(`नियम ${i + 1}`, 4, 'विकल्प चुनने से पहले सटीक शब्द, आधार मान, अपवाद और मात्रक जाँचें।'),
    ],
    table: i < 2 ? {
      head: [['Item', 'मद'], ['Key Fact', 'मुख्य तथ्य']],
      rows: [
        [[`Case A${i}`, `स्थिति A${i}`], [`Value ${10 + i}`, `मान ${10 + i}`]],
        [[`Case B${i}`, `स्थिति B${i}`], [`Value ${20 + i}`, `मान ${20 + i}`]],
        [[`Case C${i}`, `स्थिति C${i}`], [`Value ${30 + i}`, `मान ${30 + i}`]],
      ],
    } : undefined,
    image_url: spec.requires_diagram && i === 0 ? `data:image/svg+xml;base64,${svg}` : undefined,
    diagram_caption: spec.requires_diagram && i === 0 ? ['Reference circle diagram.', 'संदर्भ वृत्त आरेख।'] : undefined,
    formulas: [[`Key ${i + 1}: Base = 100%, check inverse`, `सूत्र ${i + 1}: आधार = 100%, व्युत्क्रम जाँचें`]],
    example: {
      q: [`Sample item ${i + 1} with input ${25 + i} and rate 10%`, `नमूना प्रश्न ${i + 1} जिसमें मान ${25 + i} और दर 10% है`],
      a: [`Step 1: compute ${25 + i} × 10% = ${(25 + i) / 10}. Answer verified.`, `चरण 1: गणना ${25 + i} × 10% = ${(25 + i) / 10}। उत्तर सत्यापित।`],
    },
    short_trick: [`Use base ${100 + i} first to eliminate 2 wrong options quickly.`, `तेज़ हल हेतु पहले आधार ${100 + i} मानें और 2 गलत विकल्प हटाएँ।`],
    exam_trap: [`Do not confuse step ${i + 1} total with intermediate value ${10 + i}.`, `चरण ${i + 1} के कुल मान को मध्यवर्ती मान ${10 + i} से न मिलाएँ।`],
  })).map((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)));

  return {
    estimated_read_mins: 5,
    exam_lens: [
      'Official AFCAT asks direct rule and statement checks.\nSpot the key signal in the stem first.',
      'आधिकारिक AFCAT सीधे नियम और कथन प्रश्न पूछता है।\nपहले प्रश्न में मुख्य संकेत पहचानें।',
    ],
    summary: [
      mkLines('Point', 4, 'verify base, compare confusable pairs, and watch traps.'),
      mkLines('बिंदु', 4, 'आधार जाँचें, भ्रमित जोड़े मिलाएँ और जाल पहचानें।'),
    ],
    sections,
    quick_check: [1, 2, 3, 4, 5].map((n) => ({
      q: [`Quick check ${n}: what is rule ${n}?`, `त्वरित जाँच ${n}: नियम ${n} क्या है?`],
      a: [`Rule ${n} checks key ${n} first.`, `नियम ${n} पहले कुंजी ${n} जाँचता है।`],
    })),
    checked_on: '2026-12-25',
    sources: 'https://www.india.gov.in/ https://ncert.nic.in/',
    ...overrides,
  };
}

describe('AFCAT chapter-wise notes pipeline', () => {
  it('notes-plan.json aligns 58/58 with blueprint, tracker, evidence, and is_free rule', () => {
    const out = execFileSync('node', ['content-engine/afcat/notes-next.mjs', '--validate-plan'], { encoding: 'utf8' });
    assert.match(out, /58\/58 chapters aligned/);

    const plan = JSON.parse(read('content-engine/afcat/notes-plan.json'));
    const free = plan.chapters.filter((c) => c.is_free).sort((a, b) => a.n - b.n);
    assert.deepEqual(free.map((c) => c.n), [1, 2, 3, 4, 5]);
    assert.equal(plan.chapters.filter((c) => c.tier === 'A').length, 19);
    assert.equal(plan.chapters.filter((c) => c.tier === 'B').length, 22);
    assert.equal(plan.chapters.filter((c) => c.tier === 'C').length, 8);
    assert.equal(plan.chapters.filter((c) => c.tier === 'S').length, 9);
  });

  it('notes-next.mjs prints status and valid task prompt without mutating ICG files', () => {
    const status = execFileSync('node', ['content-engine/afcat/notes-next.mjs', '--status'], { encoding: 'utf8' });
    assert.match(status, /TOTAL\s+live\s+\d+\s+·\s+draft\s+\d+\s+·\s+pending\s+\d+\s*\/\s*58/);
    assert.match(status, /next: |ALL 58 NOTES DONE/);

    const task = execFileSync('node', ['content-engine/afcat/notes-next.mjs', 'defence-knowledge'], { encoding: 'utf8' });
    assert.match(task, /slug: afcat-defence-knowledge-notes/);
    assert.match(task, /is_free = false/);
    assert.match(task, /is_published = false/);
    assert.match(task, /dated_facts true/);
    assert.doesNotMatch(task, /undefined|NaN|icg/i);

    const runnerSrc = read('content-engine/afcat/notes-next.mjs');
    assert.equal((runnerSrc.match(/writeFileSync/g) || []).length, 1);
    assert.ok(runnerSrc.includes('writeFileSync(root + TRACKER'));
  });

  it('check-note.mjs passes a valid note, emits draft SQL with exact md5, and catches quality defects', () => {
    const plan = JSON.parse(read('content-engine/afcat/notes-plan.json'));
    const polity = plan.chapters.find((c) => c.slug === 'indian-polity-constitution');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'afcat-notes-test-'));
    try {
      const okPath = path.join(dir, 'indian-polity-constitution.json');
      fs.writeFileSync(okPath, JSON.stringify(makeValidNote(polity)));
      const okRes = run(['content-engine/afcat/check-note.mjs', okPath, '--sql']);
      assert.equal(okRes.status, 0, okRes.stdout + okRes.stderr);
      assert.match(okRes.stdout, /score (9[0-9]|100)\/100/);
      assert.match(okRes.stdout, /\bOK\b/);
      assert.match(okRes.stdout, /md5 [a-f0-9]{32}/);

      const emittedSql = read(path.join(dir, 'indian-polity-constitution.insert.sql'));
      assert.ok(emittedSql.includes("'afcat-indian-polity-constitution-notes'"));
      assert.ok(emittedSql.includes("'afcat'"));
      assert.ok(emittedSql.includes('true,\n  false')); // is_free=true, is_published=false
      assert.ok(emittedSql.includes('WHERE NOT n.is_published'));

      // Missing must_cover code fails
      const badCov = makeValidNote(polity);
      badCov.sections[0].covers = [];
      const badCovPath = path.join(dir, 'indian-polity-constitution.json');
      fs.writeFileSync(badCovPath, JSON.stringify(badCov));
      const badCovRes = run(['content-engine/afcat/check-note.mjs', badCovPath]);
      assert.equal(badCovRes.status, 1);
      assert.match(badCovRes.stdout, /must_cover code not covered/);

      // Dated GA chapter rejects "currently" without "as of <Month YYYY>"
      const ca = plan.chapters.find((c) => c.slug === 'current-affairs');
      const badDate = makeValidNote(ca);
      badDate.sections[0].core_concept[0] = 'India currently leads this grouping with 10 active bilateral working groups and 2 yearly summits.';
      const badDatePath = path.join(dir, 'current-affairs.json');
      fs.writeFileSync(badDatePath, JSON.stringify(badDate));
      const badDateRes = run(['content-engine/afcat/check-note.mjs', badDatePath]);
      assert.equal(badDateRes.status, 1);
      assert.match(badDateRes.stdout, /as of <Month YYYY>/);

      // Bank overlap detector blocks copied stems
      const bankPath = path.join(dir, 'polity.bank.json');
      fs.writeFileSync(bankPath, 'Sample item 1 with input 25 and rate 10% verified option\n');
      fs.writeFileSync(okPath, JSON.stringify(makeValidNote(polity)));
      const overlapRes = run(['content-engine/afcat/check-note.mjs', okPath, '--bank', bankPath]);
      assert.equal(overlapRes.status, 1);
      assert.match(overlapRes.stdout, /overlap with existing AFCAT question bank/);

      // SVG chapter accepts valid base64 SVG & blocks broken SVG
      const mat = plan.chapters.find((c) => c.slug === 'rotated-figures-cubes-and-dice');
      const matPath = path.join(dir, 'rotated-figures-cubes-and-dice.json');
      fs.writeFileSync(matPath, JSON.stringify(makeValidNote(mat)));
      const matOk = run(['content-engine/afcat/check-note.mjs', matPath]);
      assert.equal(matOk.status, 0, matOk.stdout + matOk.stderr);
      assert.match(matOk.stdout, /diagrams 1/);
      const badMat = makeValidNote(mat);
      badMat.sections[0].image_url = 'data:image/svg+xml;base64,' + Buffer.from('not-svg').toString('base64');
      fs.writeFileSync(matPath, JSON.stringify(badMat));
      const matBad = run(['content-engine/afcat/check-note.mjs', matPath]);
      assert.equal(matBad.status, 1);
      assert.match(matBad.stdout, /does not decode to valid <svg>/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('keeps AFCAT notes SQL isolated, non-destructive, and explicit draft-only', () => {
    for (const f of ['notes-questions.sql', 'insert-notes.sql', 'verify-notes.sql', 'notes-status.sql']) {
      const sql = read(`content-engine/afcat/sql/${f}`);
      assert.ok(sql.includes("'afcat'"), `${f} must filter exam_id = 'afcat'`);
      assert.doesNotMatch(sql, /\bicg\b/i, `${f} must not mention ICG`);
      assert.doesNotMatch(sql, /\b(DELETE|DROP|TRUNCATE)\b/i, `${f} must not contain destructive SQL`);
    }
    const insertSql = read('content-engine/afcat/sql/insert-notes.sql');
    assert.ok(insertSql.includes('is_published)'));
    assert.ok(insertSql.includes('WHERE NOT n.is_published'));
  });
});
