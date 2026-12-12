import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROTOCOL_VERSION,
  handleJsonRpc,
  calcSaasUnitEconomics,
  calcDualPgFeeCompare,
  calcRoasBreakEven,
  calcPppPricingMatrix,
  calcCloudFinopsEdgeVsVm,
  calcKrSoloFounderTaxEstimate
} from '../src/mcp-server.mjs';

test('MCP initialize returns 2025-03-26 protocol and serverInfo', () => {
  const res = handleJsonRpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  assert.equal(res.result.protocolVersion, PROTOCOL_VERSION);
  assert.equal(res.result.serverInfo.name, 'com.tllhouse/outwork-mcp');
});

test('MCP tools/list exposes all 6 deterministic local FinOps/SaaS calculators', () => {
  const res = handleJsonRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal(res.result.tools.length, 6);
  assert.ok(res.result.tools.every(t => t.name && t.inputSchema.type === 'object'));
});

test('saas_unit_economics computes deterministic LTV:CAC and shareUrl', () => {
  const r = calcSaasUnitEconomics({ arpuUsd: 50, grossMarginPct: 80, monthlyChurnPct: 4, cacUsd: 200 });
  assert.equal(r.ltvUsd, 1000);
  assert.equal(r.ltvToCac, 5);
  assert.equal(r.paybackMonths, 5);
  assert.equal(r.healthVerdict, 'HEALTHY_SCALE');
  assert.ok(r.shareUrl.startsWith('https://outwork.tllhouse.com/?tool=saas-ltv-cac&share=v1.'));
});

test('dual_pg_fee_optimizer flags sub-$2 international fixed-fee erosion and computes savings', () => {
  const r = calcDualPgFeeCompare({ monthlyVolumeKrw: 20_000_000, domesticSharePct: 50, avgTicketKrw: 1900, usdKrwRate: 1420 });
  assert.ok(r.monthlySavingsKrw > 0);
  assert.ok(r.microTicketWarning.includes('Fixed $0.30'));
});

test('roas_breakeven_calculator computes accurate contribution margin and break-even ROAS', () => {
  const r = calcRoasBreakEven({ priceKrw: 50000, cogsKrw: 10000, pgFeePct: 3.0, shippingKrw: 3000, returnRatePct: 0 });
  assert.equal(r.unitContributionKrw, 35500);
  assert.ok(r.breakEvenRoasPct > 140 && r.breakEvenRoasPct < 142);
});

test('ppp_global_pricing_matrix enforces minFloorUsd across all 6 currencies', () => {
  const r = calcPppPricingMatrix({ basePriceUsd: 9.99, minFloorUsd: 3.99 });
  assert.equal(r.recommendations.length, 6);
  assert.ok(r.recommendations.every(x => x.usdEquivalent >= 3.99));
});

test('cloud_finops_edge_vs_vm quantifies zero-egress Cloudflare savings', () => {
  const r = calcCloudFinopsEdgeVsVm({ monthlyRequests: 15_000_000, avgCpuMs: 5, egressGb: 500 });
  assert.ok(r.monthlySavingsUsd > 50);
  assert.equal(r.recommendedArchitecture, 'CLOUDFLARE_WORKERS_D1_R2');
});

test('kr_solo_founder_tax_estimate & MCP tools/call roundtrip succeed', () => {
  const tax = calcKrSoloFounderTaxEstimate({ annualRevenueKrw: 120_000_000, expenseRatioPct: 45, isYouthStartup: true });
  assert.ok(tax.totalEstimatedTaxKrw > 0);
  const rpc = handleJsonRpc({
    jsonrpc: '2.0',
    id: 99,
    method: 'tools/call',
    params: { name: 'dual_pg_fee_optimizer', arguments: { monthlyVolumeKrw: 50_000_000, domesticSharePct: 70 } }
  });
  assert.ok(!rpc.error);
  const parsed = JSON.parse(rpc.result.content[0].text);
  assert.ok(parsed.annualSavingsKrw > 0);
});
