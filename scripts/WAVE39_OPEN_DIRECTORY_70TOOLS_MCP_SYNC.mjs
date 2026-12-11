#!/usr/bin/env node
/**
 * WAVE39_OPEN_DIRECTORY_70TOOLS_MCP_SYNC.mjs
 *
 * Synchronizes https://aljjang95.github.io/tll-free-ai-tools/ (index.html, open-directory.json, llms.txt,
 * sitemap.xml, README.md) and https://github.com/aljjang95 (profile README) with the live
 * https://outwork.tllhouse.com 70-Solution Catalog (50 Free Interactive Tools + 20 Commercial pSEO Pages)
 * and Stateless Read-Only Streamable HTTP MCP Server (https://outwork.tllhouse.com/mcp — 3 Tools, 3 Prompts, Resources).
 *
 * Zero confirmation cards, zero secrets printed, High-Key Editorial UI (#FAFAF8 + #141414, 0% rainbow slop).
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.join(__dirname, 'dist-open-directory');
const TODAY = '2026-12-11';
const DIRECTORY_PAGES_ORIGIN = 'https://aljjang95.github.io/tll-free-ai-tools';
const OUTWORK_ORIGIN = 'https://outwork.tllhouse.com';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchJsonRpc(endpoint, method) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: {} })
  });
  assert.equal(res.status, 200, `MCP ${method} expected HTTP 200, got ${res.status}`);
  const body = await res.json();
  assert.ok(body.result, `MCP ${method} missing result payload`);
  return body.result;
}

function ghApi(args, inputObj = null) {
  const inputStr = inputObj !== null ? JSON.stringify(inputObj) : undefined;
  const out = execFileSync('gh', args, {
    encoding: 'utf8',
    input: inputStr,
    stdio: ['pipe', 'pipe', 'pipe']
  });
  return out.trim() ? JSON.parse(out) : null;
}

function putGithubFile(ownerRepo, repoPath, contentBuffer, commitMessage) {
  let sha;
  try {
    const existing = ghApi(['api', `repos/${ownerRepo}/contents/${repoPath}`]);
    if (existing && existing.sha) sha = existing.sha;
  } catch {}

  const res = ghApi(
    ['api', '--method', 'PUT', `repos/${ownerRepo}/contents/${repoPath}`, '--input', '-'],
    {
      message: commitMessage,
      content: contentBuffer.toString('base64'),
      ...(sha ? { sha } : {})
    }
  );
  return res?.commit?.sha?.slice(0, 7) || 'updated';
}

async function main() {
  console.log('[1/5] Fetching live 70-solution catalog & /mcp specification from outwork.tllhouse.com...');
  const catalogRes = await fetch(`${OUTWORK_ORIGIN}/api/v1/catalog.json`);
  assert.equal(catalogRes.status, 200, 'catalog.json must return HTTP 200');
  const catalog = await catalogRes.json();

  const items = catalog.items || [];
  const tools50 = items.filter((i) => i.kind === 'tool');
  const pseo20 = items.filter((i) => i.kind === 'pseo');

  assert.equal(items.length, 70, `Expected 70 total items, got ${items.length}`);
  assert.equal(tools50.length, 50, `Expected 50 interactive tools, got ${tools50.length}`);
  assert.equal(pseo20.length, 20, `Expected 20 commercial pSEO pages, got ${pseo20.length}`);

  const mcpInfoRes = await fetch(`${OUTWORK_ORIGIN}/mcp`);
  assert.equal(mcpInfoRes.status, 200, 'GET /mcp must return HTTP 200');
  const mcpInfo = await mcpInfoRes.json();

  const [mcpToolsRes, mcpPromptsRes, mcpResourcesRes] = await Promise.all([
    fetchJsonRpc(`${OUTWORK_ORIGIN}/mcp`, 'tools/list'),
    fetchJsonRpc(`${OUTWORK_ORIGIN}/mcp`, 'prompts/list'),
    fetchJsonRpc(`${OUTWORK_ORIGIN}/mcp`, 'resources/list')
  ]);

  const mcpTools = mcpToolsRes.tools || [];
  const mcpPrompts = mcpPromptsRes.prompts || [];
  const mcpResources = mcpResourcesRes.resources || [];

  assert.equal(mcpTools.length, 3, `Expected 3 MCP tools, got ${mcpTools.length}`);
  assert.equal(mcpPrompts.length, 3, `Expected 3 MCP prompts, got ${mcpPrompts.length}`);
  assert.ok(mcpResources.length >= 3, `Expected >=3 MCP resources, got ${mcpResources.length}`);

  // Select the 3 core discovery/catalog resources highlighted for MCP clients + full resource list
  const core3Resources = [
    mcpResources.find((r) => r.uri.endsWith('/server.json')) || mcpResources[0],
    mcpResources.find((r) => r.uri.endsWith('/api/v1/catalog.json')) || mcpResources[1],
    mcpResources.find((r) => r.uri.endsWith('/llms-full.txt')) || mcpResources[2]
  ];

  console.log(`Verified live: ${tools50.length} Tools + ${pseo20.length} pSEO = ${items.length} Solutions | MCP: ${mcpTools.length} Tools, ${mcpPrompts.length} Prompts, ${mcpResources.length} Resources (3 Core Highlighted)`);

  fs.mkdirSync(OUT_DIR, { recursive: true });

  // ==========================================================================
  // [2/5] Build open-directory.json (v2.0 — 70 Solutions + MCP + 4 Domains)
  // ==========================================================================
  const openDirectoryData = {
    schemaVersion: '2.0.0',
    wave: 'Wave-39',
    updatedAt: '2026-12-11T13:15:00+09:00',
    directoryUrl: `${DIRECTORY_PAGES_ORIGIN}/`,
    publisher: {
      name: 'The Luxury Lord (TLL HOUSE / 더 럭셔리 로드)',
      url: 'https://tllhouse.com/',
      openLounge: 'https://tllhouse.com/open',
      turnkey48hApply: 'https://tllhouse.com/apply/?kind=outsource&mode=48h',
      businessRegistrationKr: '849-09-03410',
      duns: '696696021'
    },
    totals: {
      allSolutions: items.length,
      interactiveTools: tools50.length,
      commercialPseoPages: pseo20.length,
      mcpTools: mcpTools.length,
      mcpPrompts: mcpPrompts.length,
      mcpCoreResources: 3,
      mcpAllResources: mcpResources.length
    },
    mcpServer: {
      name: mcpInfo.serverInfo?.name || 'tll-house-outwork-mcp',
      title: mcpInfo.serverInfo?.title || 'TLL HOUSE 70 Business & SaaS Calculators + 48h Turnkey MCP',
      version: mcpInfo.serverInfo?.version || '2026.12.11-wave39',
      endpoint: `${OUTWORK_ORIGIN}/mcp`,
      transport: 'streamable-http',
      auth: 'none (100% zero-auth read-only)',
      supportedProtocolVersions: mcpInfo.supported_protocol_versions || ['2025-03-26', '2024-11-05'],
      quickConnect: {
        claudeCodeCli: 'claude mcp add --transport http tll-outwork https://outwork.tllhouse.com/mcp',
        cursorOrWindsurfJson: {
          mcpServers: {
            'tll-outwork': {
              type: 'http',
              url: 'https://outwork.tllhouse.com/mcp'
            }
          }
        }
      },
      tools: mcpTools.map((t) => ({
        name: t.name,
        title: t.title,
        description: t.description
      })),
      prompts: mcpPrompts.map((p) => ({
        name: p.name,
        slashCommand: `/${p.name}`,
        title: p.title,
        description: p.description
      })),
      coreResources: core3Resources.map((r) => ({
        uri: r.uri,
        name: r.name,
        mimeType: r.mimeType
      })),
      allResources: mcpResources.map((r) => ({
        uri: r.uri,
        name: r.name,
        mimeType: r.mimeType
      }))
    },
    verticalDomains: [
      {
        domain: 'outwork.tllhouse.com',
        url: 'https://outwork.tllhouse.com/',
        mcpEndpoint: 'https://outwork.tllhouse.com/mcp',
        catalogApi: 'https://outwork.tllhouse.com/api/v1/catalog.json',
        llmsTxt: 'https://outwork.tllhouse.com/llms.txt',
        sitemapXml: 'https://outwork.tllhouse.com/sitemap.xml',
        nameKo: '무설치·무로그인 실무 무료 웹툴 50종 + 상업 진단 20면 + 원격 MCP 허브',
        nameEn: 'TLL HOUSE 70 Zero-Login Business Calculators, pSEO Diagnostics & Remote MCP Hub'
      },
      {
        domain: 'club.tllhouse.com',
        url: 'https://club.tllhouse.com/',
        llmsTxt: 'https://club.tllhouse.com/llms.txt',
        sitemapXml: 'https://club.tllhouse.com/sitemap.xml',
        nameKo: '오픈소스·하네스 보텀업 일타 따라하기 클럽 (₩10,000 / ₩30,000 / ₩50,000 단건 패스)',
        nameEn: 'TLL Open-Source & 3-Role Harness Practical Club ($7.99–$37.99 30-Day Passes)'
      },
      {
        domain: 'rig.tllhouse.com',
        url: 'https://rig.tllhouse.com/',
        llmsTxt: 'https://rig.tllhouse.com/llms.txt',
        sitemapXml: 'https://rig.tllhouse.com/sitemap.xml',
        nameKo: '브라우저 144fps WebGL 2.5D 자동 리깅 & 3상태 PNGTuber · OBS 투명 립싱크 스튜디오',
        nameEn: 'TLL 2.5D Auto-Rig & 3-State PNGTuber WebGL Lip-Sync Studio'
      },
      {
        domain: 'whitelabel.tllhouse.com',
        url: 'https://whitelabel.tllhouse.com/',
        llmsTxt: 'https://whitelabel.tllhouse.com/llms.txt',
        sitemapXml: 'https://whitelabel.tllhouse.com/sitemap.xml',
        nameKo: 'B2B2C 대행사·프랜차이즈 무워터마크 9:16 숏폼·모션 GIF 화이트라벨 파트너 포털',
        nameEn: 'TLL B2B2C Agency White-Label 9:16 Video & Motion GIF Wholesale Portal'
      }
    ],
    featuredTurnkeyServices: catalog.featured_turnkey_services || [],
    solutions: items.map((it) => ({
      index: it.index,
      id: it.id,
      slug: it.slug,
      kind: it.kind,
      url: it.url,
      urlEn: it.url_en,
      embedWidgetUrl: it.embed_widget_url,
      categories: it.categories || [],
      segment: it.segment,
      bilingualSupported: Boolean(it.bilingual_supported),
      titleKo: it.title_ko || it.title,
      titleEn: it.title_en || it.title,
      summaryKo: it.summary_ko || it.summary,
      summaryEn: it.summary_en || it.summary,
      conversionCta: it.conversion_cta || null
    }))
  };

  const openDirJsonStr = JSON.stringify(openDirectoryData, null, 2) + '\n';
  fs.writeFileSync(path.join(OUT_DIR, 'open-directory.json'), openDirJsonStr, 'utf8');

  // ==========================================================================
  // [3/5] Build llms.txt (Complete 70 Solutions + Remote MCP 3x3x3 + 4 Domains)
  // ==========================================================================
  const llmsLines = [
    `# TLL HOUSE Open AI, SaaS & Founder Web Tools Directory (${DIRECTORY_PAGES_ORIGIN}/)`,
    '',
    '> Public login-free open directory & AI GEO index for 70 100% browser-side calculators/diagnostics (50 Interactive Micro-Tools + 20 3-Second Commercial pSEO Pages) and the Zero-Auth Streamable HTTP Model Context Protocol (MCP) server at https://outwork.tllhouse.com/mcp. Built by The Luxury Lord (TLL HOUSE, Business Reg. 849-09-03410, D-U-N-S 696696021).',
    '',
    '## Remote Streamable HTTP MCP Server (Zero Auth · Instant Connect)',
    '- Endpoint: https://outwork.tllhouse.com/mcp (Transport: `streamable-http`, Protocol: `2025-03-26` & `2024-11-05`, Auth: `none`)',
    '- Claude Code 1-Line Install: `claude mcp add --transport http tll-outwork https://outwork.tllhouse.com/mcp`',
    '- Cursor / Windsurf `mcp.json`: `{"mcpServers":{"tll-outwork":{"type":"http","url":"https://outwork.tllhouse.com/mcp"}}}`',
    '',
    '### 3 MCP Tools',
    ...mcpTools.map((t) => `- \`${t.name}\` (${t.title}): ${t.description}`),
    '',
    '### 3 MCP Slash Prompts',
    ...mcpPrompts.map((p) => `- \`/${p.name}\` (${p.title}): ${p.description}`),
    '',
    '### 3 Core MCP Discovery & Catalog Resources (+ Extended Schemas)',
    ...core3Resources.map((r) => `- [${r.name}](${r.uri}) (\`${r.mimeType}\`)`),
    '- [OpenAPI 3.1.0 Specification](https://outwork.tllhouse.com/openapi.json)',
    '- [Well-Known MCP Manifest](https://outwork.tllhouse.com/.well-known/mcp.json)',
    '- [Open Directory Machine-Readable JSON](https://aljjang95.github.io/tll-free-ai-tools/open-directory.json)',
    '',
    '## 50 Free Interactive Browser Calculators & Micro-Tools (0 Server Upload · ?lang=en · ?share=v1 · ?embed=1)',
    ...tools50.map((t) => `- [#${String(t.index).padStart(2, '0')} ${t.title_ko} | ${t.title_en}](${t.url}): ${t.summary_en || t.summary_ko}`),
    '',
    '## 20 3-Second Commercial & Technical pSEO Diagnostics',
    ...pseo20.map((p) => `- [#${String(p.index).padStart(2, '0')} ${p.title_ko} | ${p.title_en}](${p.url}): ${p.summary_en || p.summary_ko}`),
    '',
    '## Connected TLL HOUSE Vertical Platforms & Turnkey Studios',
    '- [TLL HOUSE 48-Hour Live Prototype & Turnkey Engineering](https://tllhouse.com/apply/?kind=outsource&mode=48h)',
    '- [Cloudflare Edge + Global Dual-PG Production Starter Kits ($79–$149)](https://aljjang95.github.io/tll-edge-starter-kits/)',
    '- [TLL Enterprise 10 Production Web & 3D Showcase](https://aljjang95.github.io/tll-enterprise-10-showcase/)',
    '- [TLL Open-Source & Harness Practical Club (₩10,000–₩50,000 / $7.99–$37.99)](https://club.tllhouse.com/) — [llms.txt](https://club.tllhouse.com/llms.txt)',
    '- [TLL 2.5D Auto-Rig & 3-State PNGTuber WebGL Studio](https://rig.tllhouse.com/) — [llms.txt](https://rig.tllhouse.com/llms.txt)',
    '- [TLL B2B2C Agency White-Label Partner Desk](https://whitelabel.tllhouse.com/) — [llms.txt](https://whitelabel.tllhouse.com/llms.txt)',
    '- [Moeumi AI — 10-Second Zero-Login URL-to-SNS Trial](https://moeumi.tllhouse.com/agent/try)',
    '- [Cinematic 9:16 Short-Form Video Studio](https://cinematic.kr/)',
    '- [TLL Global Instant 8-Game WebGL Arcade](https://aljjang95.github.io/tll-webgl-arcade/)',
    '- [TLL HOUSE Open Founder Lounge](https://tllhouse.com/open)',
    ''
  ];
  const llmsTxtStr = llmsLines.join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'llms.txt'), llmsTxtStr, 'utf8');

  // ==========================================================================
  // [4/5] Build High-Key Editorial index.html (70 Solutions + MCP + Search/Filter)
  // ==========================================================================
  const CAT_LABELS = {
    marketing: { ko: '마케팅·커머스', en: 'Marketing & Commerce' },
    pg: { ko: 'PG·글로벌 결제', en: 'PG & Global Billing' },
    fx_fund: { ko: '세무·자금·ROI', en: 'Tax, Grants & ROI' },
    geo_law: { ko: 'AI GEO·법무심의', en: 'AI GEO & Compliance' },
    game_3d: { ko: '웹게임·3D·아바타', en: 'WebGL, 3D & Avatar' },
    sns_b2b: { ko: 'B2B·화이트라벨', en: 'B2B & White-Label' }
  };

  const jsonLdGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://tllhouse.com/#organization',
        name: '더 럭셔리 로드 (The Luxury Lord / TLL HOUSE)',
        url: 'https://tllhouse.com/',
        taxID: '849-09-03410',
        duns: '696696021'
      },
      {
        '@type': 'SoftwareApplication',
        '@id': 'https://outwork.tllhouse.com/mcp#mcp-server',
        name: 'TLL HOUSE 70 Business & SaaS Calculators Remote MCP Server',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Claude Code, Cursor, Windsurf, MCP Streamable HTTP Clients',
        url: 'https://outwork.tllhouse.com/mcp',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        featureList: [
          '3 MCP Tools: search_outwork_calculators, calculate_outwork_quote_roi, get_turnkey_48h_channels',
          '3 MCP Slash Prompts: /ceo-tax-audit, /mvp-48h-tco-brief, /global-saas-ppp-launch',
          'Zero-auth Streamable HTTP transport with restorable ?share=v1.<base64url> deep-links'
        ]
      },
      {
        '@type': 'ItemList',
        name: 'TLL HOUSE 70 Zero-Login Business Calculators & Commercial pSEO Directory',
        url: `${DIRECTORY_PAGES_ORIGIN}/`,
        numberOfItems: items.length,
        itemListElement: items.map((it) => ({
          '@type': 'ListItem',
          position: it.index,
          name: `${it.title_en || it.title} (${it.title_ko || it.title})`,
          url: it.url
        }))
      }
    ]
  };

  const cardsHtml = items.map((it) => {
    const cats = (it.categories || []).join(',');
    const firstCat = (it.categories && it.categories[0]) || 'marketing';
    const catBadgeKo = CAT_LABELS[firstCat]?.ko || firstCat;
    const catBadgeEn = CAT_LABELS[firstCat]?.en || firstCat;
    const kindBadgeKo = it.kind === 'pseo' ? '상업 pSEO 진단' : '무료 계산기·웹툴';
    const kindBadgeEn = it.kind === 'pseo' ? '3s pSEO Diagnostic' : 'Interactive Tool';
    const searchBlob = `${it.slug} ${it.title_ko} ${it.title_en} ${it.summary_ko} ${it.summary_en} ${cats}`.toLowerCase();

    const enLinkHtml = it.bilingual_supported
      ? `<a class="btn btn-light" href="${esc(it.url_en)}" target="_blank" rel="noopener">EN ($/Global) ↗</a>`
      : '';
    const embedLinkHtml = it.embed_widget_url
      ? `<a class="btn btn-ghost" href="${esc(it.embed_widget_url)}" target="_blank" rel="noopener">Embed</a>`
      : '';

    return `      <article class="card" data-kind="${esc(it.kind)}" data-cats="${esc(cats)}" data-search="${esc(searchBlob)}">
        <div>
          <div class="tag-row">
            <span class="tag">#${String(it.index).padStart(2, '0')} · <span data-ko="${esc(catBadgeKo)}" data-en="${esc(catBadgeEn)}">${esc(catBadgeKo)}</span></span>
            <span class="tag ${it.kind === 'tool' ? 'tag-free' : 'tag-pseo'}" data-ko="${esc(kindBadgeKo)}" data-en="${esc(kindBadgeEn)}">${esc(kindBadgeKo)}</span>
          </div>
          <h3 data-ko="${esc(it.title_ko || it.title)}" data-en="${esc(it.title_en || it.title)}">${esc(it.title_ko || it.title)}</h3>
          <p data-ko="${esc(it.summary_ko || it.summary)}" data-en="${esc(it.summary_en || it.summary)}">${esc(it.summary_ko || it.summary)}</p>
        </div>
        <div class="btn-row">
          <a class="btn btn-dark" href="${esc(it.url)}" target="_blank" rel="noopener" data-ko="바로 실행 →" data-en="Open Tool →">바로 실행 →</a>
          ${enLinkHtml}
          ${embedLinkHtml}
        </div>
      </article>`;
  }).join('\n');

  const indexHtml = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>TLL HOUSE 70 Zero-Login AI &amp; Business Web Tools + Remote MCP Directory</title>
  <meta name="description" content="Open login-free directory of 70 browser-native business calculators &amp; commercial pSEO diagnostics (50 Interactive Tools + 20 pSEO Pages) plus the Zero-Auth Streamable HTTP MCP Server (https://outwork.tllhouse.com/mcp)." />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
  <link rel="canonical" href="${DIRECTORY_PAGES_ORIGIN}/" />
  <link rel="alternate" type="text/plain" href="${DIRECTORY_PAGES_ORIGIN}/llms.txt" title="LLM &amp; AI Search Manifest" />
  <link rel="alternate" type="application/json" href="${DIRECTORY_PAGES_ORIGIN}/open-directory.json" title="70-Solution Open Directory JSON" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="TLL HOUSE 70 Zero-Login Web Tools + Remote MCP Open Directory" />
  <meta property="og:description" content="50 interactive calculators + 20 commercial pSEO diagnostics + zero-auth Streamable HTTP MCP Server (3 Tools, 3 Prompts, 3 Core Resources)." />
  <meta property="og:url" content="${DIRECTORY_PAGES_ORIGIN}/" />
  <meta property="og:image" content="https://outwork.tllhouse.com/og/hub.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <script type="application/ld+json">${JSON.stringify(jsonLdGraph)}</script>
  <style>
    :root {
      --bg: #FAFAF8;
      --surface: #FFFFFF;
      --surface-alt: #F3F2EE;
      --ink: #141414;
      --muted: #52514D;
      --subtle: #767570;
      --line: #E2E1DC;
      --green-bg: #F0FDF4;
      --green-ink: #166534;
    }
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: "Pretendard Variable", "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.58;
      overflow-x: hidden;
    }
    .wrap { max-width: 1180px; margin: 0 auto; padding: 32px 20px 76px; }
    header {
      border-bottom: 1.5px solid var(--ink);
      padding-bottom: 24px;
      margin-bottom: 28px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .eyebrow {
      display: inline-block;
      border: 1px solid var(--ink);
      background: var(--surface);
      padding: 4px 10px;
      font-size: 0.74rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    h1 {
      margin: 0 0 10px;
      font-size: clamp(1.55rem, 3.1vw, 2.3rem);
      letter-spacing: -0.03em;
      line-height: 1.22;
    }
    .lead { margin: 0; color: var(--muted); max-width: 800px; font-size: 0.96rem; }
    .lang-bar { display: inline-flex; border: 1px solid var(--ink); background: var(--surface); }
    .lang-bar button {
      border: none; background: transparent; color: var(--muted);
      padding: 8px 14px; font-weight: 700; font-size: 0.82rem; cursor: pointer;
    }
    .lang-bar button[aria-pressed="true"] { background: var(--ink); color: var(--bg); }
    .kpi-bar {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 26px;
    }
    @media (max-width: 820px) { .kpi-bar { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .kpi {
      background: var(--surface);
      border: 1px solid var(--ink);
      padding: 14px 16px;
    }
    .kpi-num { font-size: 1.45rem; font-weight: 800; letter-spacing: -0.02em; }
    .kpi-lbl { font-size: 0.78rem; color: var(--muted); font-weight: 600; }
    .mcp-panel {
      background: var(--surface);
      border: 1.5px solid var(--ink);
      padding: 22px;
      margin-bottom: 32px;
    }
    .mcp-head {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px;
    }
    .mcp-head h2 { margin: 0; font-size: 1.2rem; letter-spacing: -0.02em; }
    .code-strip {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      background: var(--surface-alt); border: 1px solid var(--line); padding: 11px 14px; margin-bottom: 14px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.83rem;
    }
    .code-strip code { word-break: break-all; }
    .mcp-cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    @media (max-width: 900px) { .mcp-cols { grid-template-columns: 1fr; } }
    .mcp-col { border: 1px solid var(--line); background: var(--bg); padding: 14px; font-size: 0.84rem; }
    .mcp-col strong.col-title { display: block; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; border-bottom: 1px solid var(--line); padding-bottom: 5px; }
    .mcp-col ul { margin: 0; padding-left: 16px; }
    .mcp-col li { margin-bottom: 6px; color: var(--muted); }
    .mcp-col li code { color: var(--ink); font-weight: 700; }
    .filter-bar {
      background: var(--surface);
      border: 1px solid var(--line);
      padding: 16px;
      margin-bottom: 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .search-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .search-input {
      flex: 1; min-width: 220px; padding: 10px 14px; border: 1px solid var(--ink);
      background: var(--bg); color: var(--ink); font-size: 0.92rem;
    }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip {
      border: 1px solid var(--line); background: var(--bg); color: var(--muted);
      padding: 6px 11px; font-size: 0.8rem; font-weight: 700; cursor: pointer;
    }
    .chip[aria-pressed="true"] { background: var(--ink); color: var(--bg); border-color: var(--ink); }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    @media (max-width: 860px) { .grid { grid-template-columns: 1fr; } }
    .card {
      background: var(--surface);
      border: 1px solid var(--line);
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
    }
    .card:hover { border-color: var(--ink); }
    .tag-row { display: flex; justify-content: space-between; gap: 8px; align-items: center; flex-wrap: wrap; }
    .tag {
      font-size: 0.72rem; font-weight: 700; padding: 2px 8px;
      border: 1px solid var(--line); background: var(--surface-alt);
    }
    .tag-free { background: var(--green-bg); color: var(--green-ink); border-color: #86EFAC; }
    .tag-pseo { background: var(--surface-alt); color: var(--ink); border-color: var(--ink); }
    .card h3 { margin: 8px 0 6px; font-size: 1.02rem; letter-spacing: -0.02em; line-height: 1.35; }
    .card p { margin: 0; font-size: 0.85rem; color: var(--muted); }
    .btn-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 8px 13px; font-size: 0.82rem; font-weight: 700;
      text-decoration: none; border: 1px solid var(--ink); cursor: pointer;
    }
    .btn-dark { background: var(--ink); color: var(--bg); flex: 1; }
    .btn-light { background: var(--surface); color: var(--ink); }
    .btn-ghost { background: var(--surface-alt); color: var(--muted); border-color: var(--line); }
    h2.sec-title { font-size: 1.22rem; letter-spacing: -0.02em; margin: 38px 0 14px; }
    table { width: 100%; border-collapse: collapse; background: var(--surface); border: 1px solid var(--line); font-size: 0.86rem; }
    th, td { padding: 11px 12px; border-bottom: 1px solid var(--line); text-align: left; }
    th { background: var(--surface-alt); font-size: 0.76rem; text-transform: uppercase; color: var(--subtle); }
    a { color: var(--ink); }
    footer { margin-top: 48px; padding-top: 22px; border-top: 1px solid var(--line); font-size: 0.8rem; color: var(--subtle); }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <span class="eyebrow">OPEN DIRECTORY v2.0 · 70 SOLUTIONS + REMOTE STREAMABLE HTTP MCP</span>
        <h1 data-ko="TLL HOUSE 무로그인 실무 웹툴 70종 &amp; 원격 MCP 오픈 디렉터리" data-en="TLL HOUSE 70 Zero-Login Business Web Tools &amp; Remote MCP Directory">TLL HOUSE 무로그인 실무 웹툴 70종 &amp; 원격 MCP 오픈 디렉터리</h1>
        <p class="lead" data-ko="서버 업로드·회원가입 0건으로 브라우저에서 즉시 작동하는 무료 계산기·시뮬레이터 50종, 3초 상업 pSEO 진단 20면(총 70면), 그리고 Claude Code·Cursor·Windsurf에 1줄로 연결되는 무인증 Streamable HTTP MCP 서버 공식 디렉터리입니다." data-en="Public zero-login directory indexing 50 client-side business/tax/PG/FinOps calculators, 20 3-second commercial pSEO diagnostics (70 total solutions), and our zero-auth Streamable HTTP MCP Server for Claude Code, Cursor, and autonomous agents.">서버 업로드·회원가입 0건으로 브라우저에서 즉시 작동하는 무료 계산기·시뮬레이터 50종, 3초 상업 pSEO 진단 20면(총 70면), 그리고 Claude Code·Cursor·Windsurf에 1줄로 연결되는 무인증 Streamable HTTP MCP 서버 공식 디렉터리입니다.</p>
      </div>
      <div class="lang-bar" role="group" aria-label="Language Switcher">
        <button type="button" data-lang="ko" aria-pressed="true">한국어 (KO)</button>
        <button type="button" data-lang="en" aria-pressed="false">English (EN)</button>
      </div>
    </header>

    <section class="kpi-bar" aria-label="디렉터리 요약 지표">
      <div class="kpi">
        <div class="kpi-num">70</div>
        <div class="kpi-lbl" data-ko="총 무로그인 솔루션 (툴 50 + pSEO 20)" data-en="Total Zero-Login Solutions (50 Tools + 20 pSEO)">총 무로그인 솔루션 (툴 50 + pSEO 20)</div>
      </div>
      <div class="kpi">
        <div class="kpi-num">3 × 3 × 3</div>
        <div class="kpi-lbl" data-ko="원격 MCP (3 Tools · 3 Prompts · 3 Core Resources)" data-en="Remote MCP (3 Tools · 3 Prompts · 3 Core Resources)">원격 MCP (3 Tools · 3 Prompts · 3 Core Resources)</div>
      </div>
      <div class="kpi">
        <div class="kpi-num">0 Bytes</div>
        <div class="kpi-lbl" data-ko="외부 서버 파일·원가 업로드 (100% 브라우저 연산)" data-en="Server Data Upload (100% Browser Client-Side)">외부 서버 파일·원가 업로드 (100% 브라우저 연산)</div>
      </div>
      <div class="kpi">
        <div class="kpi-num">KO / EN</div>
        <div class="kpi-lbl" data-ko="?lang=en · ?share=v1 · ?embed=1 위젯 지원" data-en="Bilingual ?lang=en · ?share=v1 · ?embed=1 Widgets">?lang=en · ?share=v1 · ?embed=1 위젯 지원</div>
      </div>
    </section>

    <section class="mcp-panel" aria-labelledby="mcp-heading">
      <div class="mcp-head">
        <h2 id="mcp-heading" data-ko="무인증 원격 Streamable HTTP MCP 서버 (https://outwork.tllhouse.com/mcp)" data-en="Zero-Auth Remote Streamable HTTP MCP Server (https://outwork.tllhouse.com/mcp)">무인증 원격 Streamable HTTP MCP 서버 (https://outwork.tllhouse.com/mcp)</h2>
        <span class="tag tag-free">MCP 2025-03-26 · Read-Only · API Key 불필요</span>
      </div>
      <div class="code-strip">
        <code id="mcp-cli-cmd">claude mcp add --transport http tll-outwork https://outwork.tllhouse.com/mcp</code>
        <button type="button" class="btn btn-light" id="btn-copy-mcp" data-ko="1줄 설치 명령어 복사" data-en="Copy 1-Line CLI">1줄 설치 명령어 복사</button>
      </div>
      <div class="mcp-cols">
        <div class="mcp-col">
          <strong class="col-title">3 MCP Tools</strong>
          <ul>
            <li><code>search_outwork_calculators</code> — <span data-ko="70종 계산기·pSEO 키워드/카테고리/세그먼트 검색" data-en="Search &amp; filter all 70 calculators &amp; pSEO diagnostics">70종 계산기·pSEO 키워드/카테고리/세그먼트 검색</span></li>
            <li><code>calculate_outwork_quote_roi</code> — <span data-ko="2027 세금·외주 TCO·Dual-PG 수수료·SaaS PPP 계산 + ?share= 복원 딥링크 반환" data-en="Compute TCO, 2027 Tax, Dual-PG fees &amp; SaaS PPP + restorable ?share= link">2027 세금·외주 TCO·Dual-PG 수수료·SaaS PPP 계산 + ?share= 복원 딥링크 반환</span></li>
            <li><code>get_turnkey_48h_channels</code> — <span data-ko="48시간 실동작 데모·Dual-PG 코드킷·모음이 직결 액션 조회" data-en="Direct 48h prototype, Dual-PG starter kit &amp; Moeumi endpoints">48시간 실동작 데모·Dual-PG 코드킷·모음이 직결 액션 조회</span></li>
          </ul>
        </div>
        <div class="mcp-col">
          <strong class="col-title">3 MCP Slash Prompts</strong>
          <ul>
            <li><code>/ceo-tax-audit</code> — <span data-ko="1인 법인/개인사업자 2027 세금·부가세·4대보험 정밀 진단" data-en="2027 Solo Corp vs. Sole Proprietor tax &amp; social insurance audit">1인 법인/개인사업자 2027 세금·부가세·4대보험 정밀 진단</span></li>
            <li><code>/mvp-48h-tco-brief</code> — <span data-ko="외주 에이전시 견적 vs 48시간 단독 턴키 1년 TCO 결재 품의서 생성" data-en="Agency quote vs. 48-hour solo turnkey 1-year TCO executive brief">외주 에이전시 견적 vs 48시간 단독 턴키 1년 TCO 결재 품의서 생성</span></li>
            <li><code>/global-saas-ppp-launch</code> — <span data-ko="글로벌 SaaS PPP 지역별 가격표 + Dual-PG 순마진 시뮬레이션" data-en="Global SaaS PPP pricing matrix + Dual-PG net margin simulation">글로벌 SaaS PPP 지역별 가격표 + Dual-PG 순마진 시뮬레이션</span></li>
          </ul>
        </div>
        <div class="mcp-col">
          <strong class="col-title">3 Core Discovery Resources (+ Schemas)</strong>
          <ul>
            <li><a href="https://outwork.tllhouse.com/server.json" target="_blank" rel="noopener"><code>server.json</code></a> &amp; <a href="https://outwork.tllhouse.com/.well-known/mcp.json" target="_blank" rel="noopener"><code>.well-known/mcp.json</code></a></li>
            <li><a href="https://outwork.tllhouse.com/api/v1/catalog.json" target="_blank" rel="noopener"><code>api/v1/catalog.json</code></a> — 70-Solution JSON API</li>
            <li><a href="https://outwork.tllhouse.com/llms-full.txt" target="_blank" rel="noopener"><code>llms-full.txt</code></a> &amp; <a href="https://outwork.tllhouse.com/openapi.json" target="_blank" rel="noopener"><code>openapi.json</code></a></li>
          </ul>
        </div>
      </div>
    </section>

    <section aria-labelledby="catalog-heading">
      <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:10px;margin-bottom:10px">
        <h2 id="catalog-heading" class="sec-title" style="margin:0" data-ko="1. 전체 70종 무로그인 웹툴 &amp; 상업 pSEO 카탈로그" data-en="1. Complete 70-Solution Browser Calculators &amp; pSEO Catalog">1. 전체 70종 무로그인 웹툴 &amp; 상업 pSEO 카탈로그</h2>
        <span id="match-count" style="font-size:0.84rem;font-weight:700;color:var(--muted)">70 / 70 표시 중</span>
      </div>

      <div class="filter-bar">
        <div class="search-row">
          <input id="q-input" class="search-input" type="search" placeholder="키워드 검색 (예: ROI, 법인전환, PG, 세이프존, 스마트스토어, PPP, RAG, WebGL...)" />
        </div>
        <div class="chips" role="group" aria-label="카테고리 필터">
          <button type="button" class="chip" data-filter="all" aria-pressed="true" data-ko="전체 (70)" data-en="All (70)">전체 (70)</button>
          <button type="button" class="chip" data-filter="kind:tool" aria-pressed="false" data-ko="무료 계산기·웹툴 (50)" data-en="Interactive Tools (50)">무료 계산기·웹툴 (50)</button>
          <button type="button" class="chip" data-filter="kind:pseo" aria-pressed="false" data-ko="3초 상업 pSEO 진단 (20)" data-en="3s pSEO Diagnostics (20)">3초 상업 pSEO 진단 (20)</button>
          <button type="button" class="chip" data-filter="cat:marketing" aria-pressed="false" data-ko="마케팅·커머스 (37)" data-en="Marketing &amp; Commerce (37)">마케팅·커머스 (37)</button>
          <button type="button" class="chip" data-filter="cat:fx_fund" aria-pressed="false" data-ko="세무·자금·ROI (29)" data-en="Tax, Grants &amp; ROI (29)">세무·자금·ROI (29)</button>
          <button type="button" class="chip" data-filter="cat:pg" aria-pressed="false" data-ko="PG·글로벌 결제 (24)" data-en="PG &amp; Billing (24)">PG·글로벌 결제 (24)</button>
          <button type="button" class="chip" data-filter="cat:geo_law" aria-pressed="false" data-ko="AI GEO·법무심의 (17)" data-en="AI GEO &amp; Law (17)">AI GEO·법무심의 (17)</button>
          <button type="button" class="chip" data-filter="cat:game_3d" aria-pressed="false" data-ko="웹게임·3D·아바타 (10)" data-en="WebGL &amp; 3D (10)">웹게임·3D·아바타 (10)</button>
          <button type="button" class="chip" data-filter="cat:sns_b2b" aria-pressed="false" data-ko="B2B·화이트라벨 (5)" data-en="B2B &amp; White-Label (5)">B2B·화이트라벨 (5)</button>
        </div>
      </div>

      <div id="cards-grid" class="grid">
${cardsHtml}
      </div>
    </section>

    <h2 class="sec-title" data-ko="2. 4대 신규 버티컬 플랫폼 &amp; 프로덕션 쇼케이스 허브" data-en="2. Four Vertical Revenue Platforms &amp; Turnkey Showcases">2. 4대 신규 버티컬 플랫폼 &amp; 프로덕션 쇼케이스 허브</h2>
    <table>
      <thead>
        <tr>
          <th>Platform / Domain</th>
          <th>Core Value</th>
          <th>AI GEO &amp; Direct Endpoints</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong><a href="https://outwork.tllhouse.com/" target="_blank" rel="noopener">outwork.tllhouse.com</a></strong></td>
          <td>무로그인 무료 계산기 50종 + 3초 상업 pSEO 20면 + 무인증 원격 Streamable HTTP <code>/mcp</code> 서버</td>
          <td><a href="https://outwork.tllhouse.com/mcp"><code>/mcp</code></a> · <a href="https://outwork.tllhouse.com/api/v1/catalog.json"><code>catalog.json</code></a> · <a href="https://outwork.tllhouse.com/llms.txt"><code>llms.txt</code></a></td>
        </tr>
        <tr>
          <td><strong><a href="https://club.tllhouse.com/" target="_blank" rel="noopener">club.tllhouse.com</a></strong></td>
          <td>오픈소스·3역할 하네스 보텀업 일타 따라하기 클럽 (₩10,000 / ₩30,000 / ₩50,000 단건 시즌 패스)</td>
          <td><a href="https://club.tllhouse.com/llms.txt"><code>llms.txt</code></a> · <a href="https://club.tllhouse.com/sitemap.xml"><code>sitemap.xml</code></a> · <a href="https://club.tllhouse.com/legal/products"><code>products</code></a></td>
        </tr>
        <tr>
          <td><strong><a href="https://rig.tllhouse.com/" target="_blank" rel="noopener">rig.tllhouse.com</a></strong></td>
          <td>브라우저 WebGL 144fps 2.5D 자동 리깅 &amp; 3상태 PNGTuber · OBS 투명 립싱크 스튜디오</td>
          <td><a href="https://rig.tllhouse.com/llms.txt"><code>llms.txt</code></a> · <a href="https://rig.tllhouse.com/sitemap.xml"><code>sitemap.xml</code></a> · <a href="https://rig.tllhouse.com/legal/products"><code>products</code></a></td>
        </tr>
        <tr>
          <td><strong><a href="https://whitelabel.tllhouse.com/" target="_blank" rel="noopener">whitelabel.tllhouse.com</a></strong></td>
          <td>B2B2C 대행사·프랜차이즈 무워터마크 9:16 숏폼·모션 GIF 화이트라벨 파트너 포털 (48h 무료 샘플)</td>
          <td><a href="https://whitelabel.tllhouse.com/llms.txt"><code>llms.txt</code></a> · <a href="https://whitelabel.tllhouse.com/sitemap.xml"><code>sitemap.xml</code></a></td>
        </tr>
        <tr>
          <td><strong><a href="https://aljjang95.github.io/tll-edge-starter-kits/" target="_blank" rel="noopener">Dual-PG &amp; Edge Starter Kits</a></strong></td>
          <td>Cloudflare Workers + D1 + PortOne V2 × Xsolla 글로벌 듀얼 결제 프로덕션 코드킷 ($79~$149)</td>
          <td><a href="https://aljjang95.github.io/tll-enterprise-10-showcase/">Enterprise 10 Showcase</a> · <a href="https://tllhouse.com/apply/?kind=outsource&amp;mode=48h">48h Prototype</a></td>
        </tr>
        <tr>
          <td><strong><a href="https://moeumi.tllhouse.com/agent/try" target="_blank" rel="noopener">moeumi.tllhouse.com/agent/try</a></strong></td>
          <td>모음이 (Moeumi AI) — 쇼핑몰·매장 URL 기반 멀티 SNS 원고·카드뉴스 10초 비로그인 무료 체험</td>
          <td><a href="https://cinematic.kr/">cinematic.kr</a> · <a href="https://tllhouse.com/open">tllhouse.com/open</a> · <a href="https://aljjang95.github.io/tll-webgl-arcade/">8 WebGL Games</a></td>
        </tr>
      </tbody>
    </table>

    <footer>
      <div>Machine-Readable Feeds: <a href="./open-directory.json">open-directory.json (70 items + MCP)</a> · <a href="./llms.txt">llms.txt</a> · <a href="./sitemap.xml">sitemap.xml</a> · GitHub: <a href="https://github.com/aljjang95/tll-free-ai-tools">github.com/aljjang95/tll-free-ai-tools</a></div>
      <div style="margin-top:6px">더 럭셔리 로드 (The Luxury Lord / TLL HOUSE) · 대표: 양경렬 · 사업자등록번호: 849-09-03410 · 통신판매업신고: 제2026-충남서산-0101호 · D-U-N-S: 696696021</div>
    </footer>
  </div>

  <script>
    (function () {
      const params = new URLSearchParams(window.location.search || '');
      let lang = params.get('lang') === 'en' ? 'en' : 'ko';
      let activeFilter = 'all';
      const qInput = document.getElementById('q-input');
      const cards = Array.from(document.querySelectorAll('#cards-grid .card'));
      const countEl = document.getElementById('match-count');

      function applyLang() {
        document.documentElement.lang = lang;
        document.querySelectorAll('[data-lang]').forEach((b) => {
          b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false');
        });
        document.querySelectorAll('[data-ko]').forEach((el) => {
          el.textContent = el.getAttribute(lang === 'en' ? 'data-en' : 'data-ko');
        });
        if (qInput) {
          qInput.placeholder = lang === 'en'
            ? 'Filter 70 tools (e.g. ROI, Tax, PortOne, Safe-Zone, PPP, RAG, WebGL, Embed...)'
            : '키워드 검색 (예: ROI, 법인전환, PG, 세이프존, 스마트스토어, PPP, RAG, WebGL...)';
        }
        applyFilter();
      }

      function applyFilter() {
        const q = (qInput?.value || '').trim().toLowerCase();
        let visible = 0;
        for (const c of cards) {
          const kind = c.getAttribute('data-kind') || '';
          const cats = (c.getAttribute('data-cats') || '').split(',');
          const blob = c.getAttribute('data-search') || '';
          let ok = true;
          if (activeFilter.startsWith('kind:')) ok = kind === activeFilter.slice(5);
          else if (activeFilter.startsWith('cat:')) ok = cats.includes(activeFilter.slice(4));
          if (ok && q) ok = blob.includes(q);
          c.style.display = ok ? '' : 'none';
          if (ok) visible++;
        }
        if (countEl) {
          countEl.textContent = lang === 'en'
            ? \`Showing \${visible} of \${cards.length} solutions\`
            : \`\${visible} / \${cards.length}개 솔루션 표시 중\`;
        }
      }

      document.querySelectorAll('[data-lang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          lang = btn.getAttribute('data-lang') === 'en' ? 'en' : 'ko';
          applyLang();
        });
      });

      document.querySelectorAll('[data-filter]').forEach((chip) => {
        chip.addEventListener('click', () => {
          activeFilter = chip.getAttribute('data-filter') || 'all';
          document.querySelectorAll('[data-filter]').forEach((c) => {
            c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
          });
          applyFilter();
        });
      });

      qInput?.addEventListener('input', applyFilter);

      const copyBtn = document.getElementById('btn-copy-mcp');
      copyBtn?.addEventListener('click', async () => {
        const txt = document.getElementById('mcp-cli-cmd')?.textContent || '';
        try {
          await navigator.clipboard.writeText(txt);
          copyBtn.textContent = lang === 'en' ? 'Copied ✓' : '복사 완료 ✓';
          setTimeout(() => applyLang(), 1600);
        } catch {}
      });

      applyLang();
    })();
  </script>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT_DIR, 'index.html'), indexHtml, 'utf8');

  // Build updated README.md & sitemap.xml for aljjang95/tll-free-ai-tools and aljjang95/aljjang95
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${DIRECTORY_PAGES_ORIGIN}/</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${DIRECTORY_PAGES_ORIGIN}/open-directory.json</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${DIRECTORY_PAGES_ORIGIN}/llms.txt</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
</urlset>
`;
  fs.writeFileSync(path.join(OUT_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  const repoReadme = `# TLL HOUSE Open AI, SaaS & Founder Web Tools Directory (70 Solutions + Remote Streamable HTTP MCP)

- **Live Open Directory (Bilingual KO/EN · Zero Login)**: https://aljjang95.github.io/tll-free-ai-tools/
- **70-Solution Machine-Readable JSON Feed**: https://aljjang95.github.io/tll-free-ai-tools/open-directory.json
- **AI GEO Manifest (\`llms.txt\`)**: https://aljjang95.github.io/tll-free-ai-tools/llms.txt
- **Authoritative Tool Hub & Remote MCP Server**: https://outwork.tllhouse.com/ (\`https://outwork.tllhouse.com/mcp\`)

## Quick Connect — Zero-Auth Remote Streamable HTTP MCP Server

Connect **all 70 business, 2027 Korean tax, Dual-PG fee, SaaS PPP, ROAS, and cloud FinOps calculators** directly to Claude Code, Cursor, or Windsurf with zero API keys:

\`\`\`bash
claude mcp add --transport http tll-outwork https://outwork.tllhouse.com/mcp
\`\`\`

Or add to \`.cursor/mcp.json\` / Windsurf \`mcp_config.json\`:

\`\`\`json
{
  "mcpServers": {
    "tll-outwork": {
      "type": "http",
      "url": "https://outwork.tllhouse.com/mcp"
    }
  }
}
\`\`\`

### Exposed MCP Primitives (3 Tools · 3 Slash Prompts · 3 Core Discovery Resources)
- **3 Tools**:
  1. \`search_outwork_calculators\` — Search & filter all 70 solutions (50 interactive calculators + 20 3-second pSEO diagnostics) with \`?embed=1\` widget URLs.
  2. \`calculate_outwork_quote_roi\` — Deterministic calculation engine returning restorable \`?share=v1.<base64url>\` state deep-links.
  3. \`get_turnkey_48h_channels\` — Direct 48-hour live working prototype, Dual-PG Edge starter kit, and Moeumi 10s trial endpoints.
- **3 Slash Prompts**: \`/ceo-tax-audit\`, \`/mvp-48h-tco-brief\`, \`/global-saas-ppp-launch\`
- **3 Core Discovery/Catalog Resources**: \`https://outwork.tllhouse.com/server.json\` (\`/.well-known/mcp.json\`), \`https://outwork.tllhouse.com/api/v1/catalog.json\`, \`https://outwork.tllhouse.com/llms-full.txt\` (plus \`/openapi.json\` & \`/llms.txt\`)

## 50 Free Interactive Browser Micro-Tools (\`0\` Server Upload · \`?lang=en\` · \`?embed=1\`)

${tools50.map((t) => `${t.index}. **[${t.title_en}](${t.url})** (${t.title_ko})`).join('\n')}

## 20 3-Second Commercial & Technical pSEO Diagnostics

${pseo20.map((p) => `${p.index}. **[${p.title_en}](${p.url})** (${p.title_ko})`).join('\n')}

## 4 New TLL HOUSE Revenue & Partner Domains

- **outwork.tllhouse.com**: https://outwork.tllhouse.com/ (70 Zero-Login Calculators/pSEO + \`/mcp\`)
- **club.tllhouse.com**: https://club.tllhouse.com/ (Open-Source & 3-Role Harness Practical Club)
- **rig.tllhouse.com**: https://rig.tllhouse.com/ (144fps WebGL 2.5D Auto-Rig & 3-State PNGTuber Lip-Sync Studio)
- **whitelabel.tllhouse.com**: https://whitelabel.tllhouse.com/ (B2B2C Agency White-Label 9:16 Video & Motion GIF Portal)

## Re-Sync Command

\`\`\`bash
node scripts/WAVE39_OPEN_DIRECTORY_70TOOLS_MCP_SYNC.mjs
\`\`\`
`;
  fs.writeFileSync(path.join(OUT_DIR, 'README.md'), repoReadme, 'utf8');

  const profileReadme = `# TLL HOUSE (The Luxury Lord · 더 럭셔리 로드)

**AI-Native Product Studio — 70 Zero-Login Browser Calculators, Remote Streamable HTTP MCP Server, Vertical AI Studios & 8 Commercial 60fps WebGL Games**

- Official Headquarters: https://tllhouse.com/ · Open Builder Lounge: https://tllhouse.com/open
- **70 Zero-Login Tools + Remote MCP Hub**: https://outwork.tllhouse.com/ (\`claude mcp add --transport http tll-outwork https://outwork.tllhouse.com/mcp\`)
- **Public Open Directory (GitHub Pages)**: https://aljjang95.github.io/tll-free-ai-tools/ ([JSON Feed](https://aljjang95.github.io/tll-free-ai-tools/open-directory.json) · [llms.txt](https://aljjang95.github.io/tll-free-ai-tools/llms.txt))
- **Dual-PG & Cloudflare Edge Starter Kits**: https://aljjang95.github.io/tll-edge-starter-kits/
- **Instant 8-Game 60fps WebGL Arcade**: https://aljjang95.github.io/tll-webgl-arcade/

## Featured Platforms & Vertical Micro-SaaS

| Platform | Live URL | Capability |
| :--- | :--- | :--- |
| **Outwork 70 Calculators + \`/mcp\`** | https://outwork.tllhouse.com/ | 50 client-side business/tax/PG/FinOps calculators + 20 3s pSEO diagnostics + zero-auth Streamable HTTP MCP (3 Tools · 3 Prompts · 3 Core Resources) |
| **TLL Open-Source & Harness Club** | https://club.tllhouse.com/ | Plain-language open-source AI briefings & 3-role (\`Planner-Worker-Reviewer\`) harness workbooks |
| **TLL 2.5D Auto-Rig & PNGTuber Studio** | https://rig.tllhouse.com/ | Browser WebGL 144fps 2.5D character rigger, 3-state PNGTuber, WebAudio formant lip-sync & OBS exporter |
| **TLL B2B2C White-Label Desk** | https://whitelabel.tllhouse.com/ | Unbranded 9:16 short-form video, motion GIF & multi-SNS wholesale portal (48h free 1-cut sample) |
| **Moeumi AI (10s URL Trial)** | https://moeumi.tllhouse.com/agent/try | Zero-login product URL to multi-channel social copy & card-news generator in 10 seconds |
| **Cinematic 9:16 Studio** | https://cinematic.kr/ | Commercial 9:16 short-form video direction studio with 3-platform safe-zone locking |
`;
  fs.writeFileSync(path.join(OUT_DIR, 'PROFILE_README.md'), profileReadme, 'utf8');

  // ==========================================================================
  // [5/5] Push to GitHub (aljjang95/tll-free-ai-tools & aljjang95/aljjang95) & Verify Live Readback
  // ==========================================================================
  if (!process.argv.includes('--dry-run')) {
    console.log('[4/5] Publishing synchronized 70-solution + MCP assets to GitHub...');
    const commits = {};
    for (const f of ['index.html', 'open-directory.json', 'llms.txt', 'sitemap.xml', 'README.md']) {
      commits[f] = putGithubFile(
        'aljjang95/tll-free-ai-tools',
        f,
        fs.readFileSync(path.join(OUT_DIR, f)),
        `feat(wave39): sync ${f} with 70 outwork solutions (50 tools + 20 pSEO) & /mcp 3x3x3`
      );
    }
    commits['sync_script'] = putGithubFile(
      'aljjang95/tll-free-ai-tools',
      'scripts/WAVE39_OPEN_DIRECTORY_70TOOLS_MCP_SYNC.mjs',
      fs.readFileSync(__filename),
      'chore(wave39): add idempotent 70-solution + MCP sync script'
    );
    commits['profile_readme'] = putGithubFile(
      'aljjang95/aljjang95',
      'README.md',
      fs.readFileSync(path.join(OUT_DIR, 'PROFILE_README.md')),
      'docs(wave39): update profile README with 70 zero-login tools + remote /mcp server'
    );
    console.log('GitHub commits:', commits);

    console.log('[5/5] Waiting for GitHub Pages propagation & verifying unauthenticated HTTP 200 Readback...');
    let verified = false;
    for (let attempt = 1; attempt <= 12; attempt++) {
      await new Promise((r) => setTimeout(r, 3500));
      const [hRes, jRes, lRes] = await Promise.all([
        fetch(`${DIRECTORY_PAGES_ORIGIN}/?cb=${Date.now()}`),
        fetch(`${DIRECTORY_PAGES_ORIGIN}/open-directory.json?cb=${Date.now()}`),
        fetch(`${DIRECTORY_PAGES_ORIGIN}/llms.txt?cb=${Date.now()}`)
      ]);
      if (hRes.status === 200 && jRes.status === 200 && lRes.status === 200) {
        const htmlTxt = await hRes.text();
        const jsonObj = await jRes.json();
        const llmsTxt = await lRes.text();
        if (
          jsonObj?.totals?.allSolutions === 70 &&
          jsonObj?.totals?.interactiveTools === 50 &&
          jsonObj?.totals?.commercialPseoPages === 20 &&
          jsonObj?.mcpServer?.tools?.length === 3 &&
          jsonObj?.mcpServer?.prompts?.length === 3 &&
          htmlTxt.includes('outwork.tllhouse.com/mcp') &&
          llmsTxt.includes('calculate_outwork_quote_roi')
        ) {
          verified = true;
          console.log(JSON.stringify({
            ok: true,
            attempt,
            pagesHtmlBytes: Buffer.byteLength(htmlTxt),
            openDirectoryJsonBytes: Buffer.byteLength(JSON.stringify(jsonObj)),
            llmsTxtBytes: Buffer.byteLength(llmsTxt),
            totals: jsonObj.totals,
            commits
          }, null, 2));
          break;
        }
      }
    }
    assert.ok(verified, 'GitHub Pages live Readback did not reflect 70 solutions + MCP within timeout');
  }
}

main().catch((err) => {
  console.error('SYNC_FAILED:', err);
  process.exit(1);
});
