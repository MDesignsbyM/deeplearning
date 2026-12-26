import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const app = strip(readFileSync('app/css/app.css', 'utf8'));
const theme = strip(readFileSync('app/css/theme.css', 'utf8'));
// Set per element by the page's script (category colors, swipe stamps, big word size, grain, hero scale).
const RUNTIME_VARS = ['--c', '--t', '--yes', '--no', '--bs', '--g', '--hk', '--low', '--bh'];

test('app.css uses theme variables only', () => {
  assert.doesNotMatch(app, /#[0-9a-fA-F]{3,8}\b/, 'literal hex color');
  assert.doesNotMatch(app, /\b(rgb|hsl)a?\(/, 'literal rgb/hsl color');
  assert.doesNotMatch(app, /font-family:\s*(?!var\()/, 'literal font family');
  assert.doesNotMatch(app, /[{;\s]font:\s*(?!var\(|inherit)/, 'literal font shorthand');
  assert.doesNotMatch(app, /\b\d+(\.\d+)?m?s\b/, 'literal duration');
  assert.doesNotMatch(app, /font-size:\s*(?!var\()/, 'literal font size');
  assert.doesNotMatch(app, /border-radius:\s*(?!var\(|0[;}])/, 'literal radius');
  assert.doesNotMatch(app, /box-shadow:\s*(?!var\(|none)/, 'literal shadow');
});

test('theme.css defines every variable app.css uses', () => {
  // Variables app.css derives itself (like --bsz from --bs) count as defined.
  const defined = new Set([...theme.matchAll(/(--[\w-]+)\s*:/g), ...app.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
  for (const [, v] of app.matchAll(/var\((--[\w-]+)/g)) if (!RUNTIME_VARS.includes(v)) assert.ok(defined.has(v), v);
});
