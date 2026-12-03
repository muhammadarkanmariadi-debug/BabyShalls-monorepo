import fs from 'node:fs';
import path from 'node:path';

const APPS_ROOT = process.cwd();
const GLOBALS_CSS_PATH = path.join(APPS_ROOT, 'app', 'globals.css');

// Functional neutrals and semantic borders derived from BabyShalls surfaces
const EXTRA_ALLOWED_HEXES = new Set([
  '#FFFFFF',
  '#000000',
  '#FDF0ED',
  '#F5C2B8',
  '#A7DBB8',
  '#F0F0F0',
]);

function loadAllowedHexes() {
  const allowed = new Set(EXTRA_ALLOWED_HEXES);
  if (!fs.existsSync(GLOBALS_CSS_PATH)) {
    return allowed;
  }

  const css = fs.readFileSync(GLOBALS_CSS_PATH, 'utf8');
  const matches = css.matchAll(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g);
  for (const match of matches) {
    allowed.add(match[0].toUpperCase());
  }
  return allowed;
}

function collectTsxFiles(targetPath) {
  const resolved = path.resolve(APPS_ROOT, targetPath);
  if (!fs.existsSync(resolved)) {
    return [];
  }

  const stat = fs.statSync(resolved);
  if (stat.isFile()) {
    return resolved.endsWith('.tsx') ? [resolved] : [];
  }

  const results = [];
  for (const entry of fs.readdirSync(resolved, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next') continue;
    const full = path.join(resolved, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

const OFF_BRAND_TAILWIND_RE =
  /\b(?:bg|text|border|ring|from|via|to)-(?:indigo|purple|violet|fuchsia|cyan|slate|zinc|sky|rose|emerald)-\d{2,3}\b/g;
const GRADIENT_RE = /\bbg-gradient-to-[trbl]{1,2}\b/g;
const ANY_RE = /(:\s*any\b|\bas\s+any\b)/g;
const HEX_RE = /#(?:[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b/g;

function checkFile(filePath, allowedHexes) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const violations = [];

  lines.forEach((line, idx) => {
    const lineNumber = idx + 1;

    for (const m of line.matchAll(HEX_RE)) {
      const hex = m[0].toUpperCase();
      if (!allowedHexes.has(hex)) {
        violations.push({
          line: lineNumber,
          rule: 'OFF_PALETTE_HEX',
          detail: `Hex "${hex}" is not in apps/app/globals.css allowlist.`,
        });
      }
    }

    for (const m of line.matchAll(OFF_BRAND_TAILWIND_RE)) {
      violations.push({
        line: lineNumber,
        rule: 'OFF_BRAND_TAILWIND_COLOR',
        detail: `Class "${m[0]}" violates BabyShalls palette guardrails.`,
      });
    }

    for (const m of line.matchAll(GRADIENT_RE)) {
      violations.push({
        line: lineNumber,
        rule: 'DECORATIVE_GRADIENT',
        detail: `Gradient "${m[0]}" is disallowed under BabyShalls anti-slop guardrails.`,
      });
    }

    for (const m of line.matchAll(ANY_RE)) {
      violations.push({
        line: lineNumber,
        rule: 'EXPLICIT_ANY',
        detail: `TypeScript "${m[0].trim()}" should be replaced with a proper type.`,
      });
    }
  });

  return violations;
}

const args = process.argv.slice(2);
const targets = args.length > 0 ? args : ['app', 'src'];
const files = Array.from(new Set(targets.flatMap((t) => collectTsxFiles(t))));
const allowedHexes = loadAllowedHexes();

if (files.length === 0) {
  console.log('No .tsx files matched for UI guardrails check.');
  process.exit(0);
}

let totalViolations = 0;

for (const file of files) {
  const rel = path.relative(APPS_ROOT, file);
  const violations = checkFile(file, allowedHexes);
  if (violations.length > 0) {
    totalViolations += violations.length;
    console.error(`\n[UI-GUARDRAILS FAIL] ${rel}`);
    for (const v of violations) {
      console.error(`  L${v.line} [${v.rule}] ${v.detail}`);
    }
  }
}

if (totalViolations > 0) {
  console.error(
    `\nFound ${totalViolations} UI guardrail violation(s) across ${files.length} file(s).`
  );
  process.exit(1);
}

console.log(
  `[UI-GUARDRAILS PASS] Checked ${files.length} .tsx file(s) with 0 violations.`
);

