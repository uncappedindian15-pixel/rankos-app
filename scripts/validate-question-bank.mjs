#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import katex from 'katex';

const HELP = `Usage: npm run validate:content -- <master-paper.json> [--out-dir <directory>]

The command validates one master paper and writes <testId>.public.json and
<testId>.private.json beside it (or inside --out-dir) only when every question passes.`;

function fail(message) {
  throw new Error(message);
}

function isObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function requireBilingual(value, label) {
  if (!isObject(value) || typeof value.en !== 'string' || !value.en.trim() || typeof value.hi !== 'string' || !value.hi.trim()) {
    fail(`${label} must contain non-empty bilingual strings at en and hi.`);
  }
  return { en: value.en, hi: value.hi };
}

function getQuestionText(question, index) {
  const value = question.question ?? question.stem ?? question.questionStem;
  if (value === undefined) fail(`Question #${index + 1} is missing question/stem.`);
  return requireBilingual(value, `Question #${index + 1} stem`);
}

function getOptions(question, index) {
  const value = question.options;
  if (!isObject(value)) fail(`Question #${index + 1} options must be an object with en and hi arrays.`);
  if (!Array.isArray(value.en) || !Array.isArray(value.hi) || value.en.length < 2 || value.en.length !== value.hi.length) {
    fail(`Question #${index + 1} options must have matching en/hi arrays with at least two options.`);
  }
  value.en.forEach((option, optionIndex) => {
    if (typeof option !== 'string' || !option.trim()) fail(`Question #${index + 1} option en[${optionIndex}] is empty.`);
  });
  value.hi.forEach((option, optionIndex) => {
    if (typeof option !== 'string' || !option.trim()) fail(`Question #${index + 1} option hi[${optionIndex}] is empty.`);
  });
  return { en: [...value.en], hi: [...value.hi] };
}

function getCorrectOption(question, index, optionCount) {
  const fields = ['correctOption', 'correct_option', 'correct_index', 'correctIndex'].filter((key) => question[key] !== undefined);
  if (fields.length !== 1) {
    fail(`Question #${index + 1} must provide exactly one correctOption index (found ${fields.length}: ${fields.join(', ') || 'none'}).`);
  }
  const value = question[fields[0]];
  if (!Number.isInteger(value) || value < 0 || value >= optionCount) {
    fail(`Question #${index + 1} correctOption must be an integer from 0 to ${optionCount - 1}.`);
  }
  return value;
}

function getSolutionFields(question, index) {
  const solution = isObject(question.solution) ? question.solution : {};
  const explanation = question.explanation ?? solution.detailed;
  const bilingualExplanation = requireBilingual(explanation, `Question #${index + 1} explanation`);
  const shortTrick = requireBilingual(solution.short_trick ?? question.short_trick, `Question #${index + 1} 10-second short trick`);
  const examTrap = requireBilingual(solution.exam_trap ?? question.exam_trap, `Question #${index + 1} exam trap`);
  return { explanation: bilingualExplanation, short_trick: shortTrick, exam_trap: examTrap };
}

function extractMathExpressions(value) {
  if (typeof value !== 'string') return [];
  const expressions = [];
  const patterns = [
    /\$\$([\s\S]+?)\$\$/g,
    /\\\[([\s\S]+?)\\\]/g,
    /\\\(([\s\S]+?)\\\)/g,
    /\$([^$\n]+?)\$/g
  ];
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(value))) expressions.push(match[1]);
  }
  const withoutMath = value
    .replace(/\$\$([\s\S]+?)\$\$/g, '')
    .replace(/\\\[([\s\S]+?)\\\]/g, '')
    .replace(/\\\(([\s\S]+?)\\\)/g, '')
    .replace(/\$([^$\n]+?)\$/g, '');
  if ((withoutMath.match(/\$/g) || []).length % 2 !== 0) fail(`Unclosed KaTeX delimiter in text: ${value}`);
  return expressions;
}

function validateMath(value, label) {
  for (const expression of extractMathExpressions(value)) {
    try {
      katex.renderToString(expression, { throwOnError: true, displayMode: false, strict: 'error' });
    } catch (error) {
      fail(`${label} contains invalid KaTeX: ${error.message}`);
    }
  }
}

function validateAllStrings(value, label) {
  if (typeof value === 'string') {
    validateMath(value, label);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => validateAllStrings(item, `${label}[${index}]`));
    return;
  }
  if (isObject(value)) {
    Object.entries(value).forEach(([key, item]) => validateAllStrings(item, `${label}.${key}`));
  }
}

function flattenQuestions(master) {
  if (Array.isArray(master)) return master;
  if (!isObject(master)) fail('Master paper must be a JSON object or an array of questions.');
  if (Array.isArray(master.questions)) return master.questions;
  if (Array.isArray(master.sets)) {
    return master.sets.flatMap((set, setIndex) => {
      if (!Array.isArray(set.questions)) fail(`Set #${setIndex + 1} is missing a questions array.`);
      return set.questions;
    });
  }
  if (Array.isArray(master.papers)) return master.papers.flatMap(flattenQuestions);
  fail('Master paper must contain a questions or sets[].questions array.');
}

function testIdFor(master, inputPath) {
  const value = isObject(master) && (master.testId || master.test_id || master.id);
  return String(value || path.basename(inputPath, path.extname(inputPath))).replace(/[^a-zA-Z0-9._-]/g, '-');
}

function makeArtifacts(master, testId, questions) {
  const publicMetadataKeys = new Set([
    'title', 'exam_id', 'examId', 'subject', 'category', 'topic', 'year',
    'duration_minutes', 'marks_positive', 'marks_negative', 'versionHash'
  ]);
  const metadata = isObject(master) && !Array.isArray(master)
    ? Object.fromEntries(Object.entries(master).filter(([key]) => publicMetadataKeys.has(key)))
    : {};
  return {
    publicArtifact: {
      ...metadata,
      testId,
      questions: questions.map(({ id, question, stem, questionStem, options }) => ({
        id: id || undefined,
        question: question ?? stem ?? questionStem,
        options
      }))
    },
    privateArtifact: {
      testId,
      exam_id: metadata.exam_id || metadata.examId || undefined,
      questions: questions.map((question, index) => {
        const solution = getSolutionFields(question, index);
        return {
          id: question.id || `q-${index + 1}`,
          correctOption: getCorrectOption(question, index, question.options.en.length),
          explanation: solution.explanation,
          short_trick: solution.short_trick,
          exam_trap: solution.exam_trap
        };
      })
    }
  };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log(HELP);
    return;
  }
  const input = args.find((arg) => !arg.startsWith('--'));
  if (!input) fail(HELP);
  const outIndex = args.indexOf('--out-dir');
  const outDir = outIndex >= 0 && args[outIndex + 1] ? args[outIndex + 1] : path.dirname(input);
  const absoluteInput = path.resolve(input);
  const raw = await fs.readFile(absoluteInput, 'utf8');
  let master;
  try {
    master = JSON.parse(raw);
  } catch (error) {
    fail(`JSON Syntax Error: ${error.message}`);
  }

  const questions = flattenQuestions(master);
  if (questions.length === 0) fail('Question bank cannot be empty.');
  questions.forEach((question, index) => {
    if (!isObject(question)) fail(`Question #${index + 1} must be an object.`);
    const stem = getQuestionText(question, index);
    const options = getOptions(question, index);
    getCorrectOption(question, index, options.en.length);
    getSolutionFields(question, index);
    validateAllStrings({ stem, options, solution: question.solution, explanation: question.explanation }, `Question #${index + 1}`);
  });

  const id = testIdFor(master, absoluteInput);
  const { publicArtifact, privateArtifact } = makeArtifacts(master, id, questions);
  await fs.mkdir(path.resolve(outDir), { recursive: true });
  const publicPath = path.resolve(outDir, `${id}.public.json`);
  const privatePath = path.resolve(outDir, `${id}.private.json`);
  await fs.writeFile(publicPath, `${JSON.stringify(publicArtifact, null, 2)}\n`);
  await fs.writeFile(privatePath, `${JSON.stringify(privateArtifact, null, 2)}\n`);
  console.log(`Validated ${questions.length} questions for ${id}.`);
  console.log(`Public artifact:  ${publicPath}`);
  console.log(`Private artifact: ${privatePath}`);
}

main().catch((error) => {
  console.error(`Question bank validation failed: ${error.message}`);
  process.exitCode = 1;
});
