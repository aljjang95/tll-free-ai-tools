import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(__dirname, '..', 'ai-scene-free-samples-v1.html');
const readmePath = path.join(__dirname, '..', 'README.md');

const REQUIRED_MICRO_SLUGS = [
  'shorts-916-safezone-pro',
  'rig-25d-offline-html-pass',
  'obs-alpha-chroma-inspector',
  'shorts-pip-avatar-composer',
  'webgl-sprite-vram-packer',
  'mobile-easypay-csp-guard'
];

const REQUIRED_R2_REELS = [
  'https://media.tllhouse.com/scenes/celtoon-npr-12s.mp4',
  'https://media.tllhouse.com/scenes/voronoi-physics-12s.mp4',
  'https://media.tllhouse.com/scenes/fluid-sdf-12s.mp4',
  'https://media.tllhouse.com/scenes/lantern-cinema-12s.mp4'
];

test('ai-scene-free-samples-v1.html meets 100/100 production size and zero-dummy-link standards', () => {
  const stat = fs.statSync(htmlPath);
  assert.ok(stat.size >= 30000, `Expected HTML >= 30000 bytes, got ${stat.size}`);
  const readmeStat = fs.statSync(readmePath);
  assert.ok(readmeStat.size >= 3500, `Expected README.md >= 3500 bytes, got ${readmeStat.size}`);

  const html = fs.readFileSync(htmlPath, 'utf8');
  const dummyHrefRe = new RegExp('href=["\']#["\']');
  const wrapperRe = new RegExp('google\\.com/' + 'url|/' + '\\?ou' + 'id=', 'i');
  assert.doesNotMatch(html, dummyHrefRe, 'Must not contain dummy hash-only anchor links');
  assert.doesNotMatch(html, wrapperRe, 'Must not contain redirect wrapper query links');
});

test('1-click conversion bridge wires all 6 flagship /micro/ SKUs, /micro/ store hub, and KRW/USD toggle', () => {
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(html.includes('https://outwork.tllhouse.com/micro/'), 'Missing /micro/ hub URL');
  assert.ok(html.includes('https://tllhouse.com/open'), 'Missing open builder lounge URL');
  assert.ok(html.includes('https://moeumi.tllhouse.com/agent/try'), 'Missing Moeumi 10s trial URL');
  assert.ok(html.includes('?lang=en'), 'Missing USD ?lang=en Dual-PG routing logic');

  for (const slug of REQUIRED_MICRO_SLUGS) {
    const fullUrl = `https://outwork.tllhouse.com/micro/${slug}/`;
    assert.ok(html.includes(fullUrl), `Missing direct 1-click SKU bridge URL: ${fullUrl}`);
  }
});

test('WebGL 4-preset procedural shader engine, standalone exporter, 6-stage builder, and 4 R2 reels are embedded', () => {
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(html.includes('voronoi('), 'Missing Voronoi procedural GLSL shader function');
  assert.ok(html.includes('btnExportShader'), 'Missing standalone WebGL HTML exporter button');
  assert.ok(html.includes('customPromptOut'), 'Missing interactive 6-stage prompt composer output');

  for (const tag of ['[SHOT]', '[SUBJECT]', '[ACTION]', '[STYLE]', '[CAMERA]', '[AUDIO]']) {
    assert.ok(html.includes(tag), `Missing 6-stage camera tag ${tag}`);
  }
  for (const reel of REQUIRED_R2_REELS) {
    assert.ok(html.includes(reel), `Missing R2 reference MP4 reel ${reel}`);
  }
});
