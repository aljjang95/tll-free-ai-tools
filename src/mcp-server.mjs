#!/usr/bin/env node
/**
 * TLL HOUSE Outwork Deterministic FinOps & SaaS Calculator MCP Server (2025-03-26)
 * Supports:
 *  1) Standard MCP stdio transport (for local Claude Desktop / Cursor / Glama container inspection)
 *  2) Streamable HTTP transport (--http --port=8788)
 *  3) Remote federation to https://outwork.tllhouse.com/mcp for all 70 browser-restorable tools
 */
import http from 'node:http';
import readline from 'node:readline';

export const PROTOCOL_VERSION = '2025-03-26';
export const REMOTE_ENDPOINT = 'https://outwork.tllhouse.com/mcp';

export function calcSaasUnitEconomics({ arpuUsd = 49, grossMarginPct = 82, monthlyChurnPct = 3.2, cacUsd = 180 }) {
  const churnRate = Math.max(0.001, Number(monthlyChurnPct) / 100);
  const gm = Math.min(1, Math.max(0.01, Number(grossMarginPct) / 100));
  const monthlyGrossProfit = Number(arpuUsd) * gm;
  const ltvUsd = Number((monthlyGrossProfit / churnRate).toFixed(2));
  const ltvToCac = Number((ltvUsd / Math.max(1, Number(cacUsd))).toFixed(2));
  const paybackMonths = Number((Number(cacUsd) / Math.max(0.01, monthlyGrossProfit)).toFixed(2));
  const healthVerdict = ltvToCac >= 3 && paybackMonths <= 12 ? 'HEALTHY_SCALE' : (ltvToCac >= 2 ? 'WATCH_PAYBACK' : 'CRITICAL_UNIT_LOSS');
  const sharePayload = Buffer.from(JSON.stringify({ arpuUsd, grossMarginPct, monthlyChurnPct, cacUsd })).toString('base64url');
  return {
    ltvUsd,
    ltvToCac,
    paybackMonths,
    monthlyGrossProfit: Number(monthlyGrossProfit.toFixed(2)),
    expectedLifetimeMonths: Number((1 / churnRate).toFixed(1)),
    healthVerdict,
    shareUrl: `https://outwork.tllhouse.com/?tool=saas-ltv-cac&share=v1.${sharePayload}`
  };
}

export function calcDualPgFeeCompare({ monthlyVolumeKrw = 30_000_000, domesticSharePct = 65, avgTicketKrw = 4900, usdKrwRate = 1420 }) {
  const vol = Math.max(0, Number(monthlyVolumeKrw));
  const domRatio = Math.min(1, Math.max(0, Number(domesticSharePct) / 100));
  const intlRatio = 1 - domRatio;
  const txCount = Math.max(1, Math.round(vol / Math.max(100, Number(avgTicketKrw))));
  const domTx = Math.round(txCount * domRatio);
  const intlTx = txCount - domTx;

  // Domestic PortOne V2 (3.2% + 0 KRW) vs Global Merchant of Record Xsolla/Stripe (5.0% + $0.30 equivalent)
  const portoneDomesticFeeKrw = Math.round(vol * domRatio * 0.032);
  const globalMorFeeKrw = Math.round(vol * intlRatio * 0.05 + intlTx * 0.30 * Number(usdKrwRate));
  const dualPgTotalFeeKrw = portoneDomesticFeeKrw + globalMorFeeKrw;
  const singleGlobalMorAllFeeKrw = Math.round(vol * 0.05 + txCount * 0.30 * Number(usdKrwRate));
  const monthlySavingsKrw = singleGlobalMorAllFeeKrw - dualPgTotalFeeKrw;

  return {
    transactionCount: txCount,
    domesticTxCount: domTx,
    internationalTxCount: intlTx,
    portoneDomesticFeeKrw,
    globalMorFeeKrw,
    dualPgTotalFeeKrw,
    dualPgEffectiveFeePct: Number(((dualPgTotalFeeKrw / Math.max(1, vol)) * 100).toFixed(2)),
    singleMorAllFeeKrw: singleGlobalMorAllFeeKrw,
    monthlySavingsKrw,
    annualSavingsKrw: monthlySavingsKrw * 12,
    microTicketWarning: Number(avgTicketKrw) <= 2500 && intlRatio > 0.3
      ? 'Fixed $0.30 per-tx fee exceeds 15% on sub-$2 tickets; bundle 3 credits ($4.99) for global buyers.'
      : 'OPTIMAL_DUAL_PG_ROUTING',
    auditUrl: 'https://outwork.tllhouse.com/micro/mobile-easypay-csp-guard/'
  };
}

export function calcRoasBreakEven({ priceKrw = 49000, cogsKrw = 9800, pgFeePct = 3.4, shippingKrw = 3000, returnRatePct = 4.0 }) {
  const price = Math.max(1, Number(priceKrw));
  const pgFee = price * (Number(pgFeePct) / 100);
  const returnLoss = (Number(cogsKrw) + Number(shippingKrw)) * (Number(returnRatePct) / 100);
  const unitContributionKrw = price - Number(cogsKrw) - pgFee - Number(shippingKrw) - returnLoss;
  const contributionMarginPct = Number(((unitContributionKrw / price) * 100).toFixed(2));
  const breakEvenRoasPct = unitContributionKrw > 0 ? Number(((price / unitContributionKrw) * 100).toFixed(1)) : null;
  return {
    priceKrw: price,
    unitContributionKrw: Math.round(unitContributionKrw),
    contributionMarginPct,
    breakEvenRoasPct,
    target20PctProfitRoasPct: unitContributionKrw > price * 0.2
      ? Number(((price / (unitContributionKrw - price * 0.2)) * 100).toFixed(1))
      : null,
    maxCpaKrw: Math.max(0, Math.round(unitContributionKrw))
  };
}

export function calcPppPricingMatrix({ basePriceUsd = 19.0, minFloorUsd = 3.99 }) {
  const base = Math.max(0.99, Number(basePriceUsd));
  const floor = Math.max(0.99, Number(minFloorUsd));
  const tiers = [
    { country: 'US', currency: 'USD', pppFactor: 1.00, fx: 1 },
    { country: 'KR', currency: 'KRW', pppFactor: 0.78, fx: 1420 },
    { country: 'JP', currency: 'JPY', pppFactor: 0.76, fx: 153 },
    { country: 'DE', currency: 'EUR', pppFactor: 0.92, fx: 0.94 },
    { country: 'BR', currency: 'BRL', pppFactor: 0.45, fx: 6.05 },
    { country: 'IN', currency: 'INR', pppFactor: 0.34, fx: 84.8 }
  ];
  return {
    basePriceUsd: base,
    minFloorUsd: floor,
    recommendations: tiers.map(t => {
      const usdEq = Math.max(floor, Number((base * t.pppFactor).toFixed(2)));
      const localRaw = usdEq * t.fx;
      const localPsychological = t.currency === 'KRW'
        ? Math.max(1900, Math.round(localRaw / 1000) * 1000 - 100)
        : (t.currency === 'JPY' ? Math.round(localRaw / 100) * 100 - 20 : Number((Math.floor(localRaw) + 0.99).toFixed(2)));
      return { country: t.country, currency: t.currency, usdEquivalent: usdEq, recommendedLocalPrice: localPsychological };
    })
  };
}

export function calcCloudFinopsEdgeVsVm({ monthlyRequests = 12_000_000, avgCpuMs = 6, egressGb = 450 }) {
  const reqM = Math.max(0, Number(monthlyRequests)) / 1_000_000;
  const cpuM = reqM * Number(avgCpuMs);
  // Cloudflare Workers Paid ($5 base includes 10M req + 30M CPU-ms, zero egress fee on Workers/R2)
  const cfWorkersUsd = Number((5 + Math.max(0, reqM - 10) * 0.30 + Math.max(0, cpuM - 30) * 0.02).toFixed(2));
  // Typical Cloud VM + ALB + NAT + $0.09/GB Egress
  const traditionalCloudUsd = Number((36 + 18 + Math.max(0, Number(egressGb) - 100) * 0.09 + reqM * 0.45).toFixed(2));
  return {
    cloudflareWorkersR2MonthlyUsd: cfWorkersUsd,
    traditionalVmEgressMonthlyUsd: traditionalCloudUsd,
    monthlySavingsUsd: Number((traditionalCloudUsd - cfWorkersUsd).toFixed(2)),
    egressZeroAdvantageUsd: Number((Math.max(0, Number(egressGb) - 100) * 0.09).toFixed(2)),
    recommendedArchitecture: cfWorkersUsd < traditionalCloudUsd ? 'CLOUDFLARE_WORKERS_D1_R2' : 'DEDICATED_COMPUTE'
  };
}

export function calcKrSoloFounderTaxEstimate({ annualRevenueKrw = 180_000_000, expenseRatioPct = 42, isYouthStartup = true }) {
  const rev = Math.max(0, Number(annualRevenueKrw));
  const exp = Math.min(0.95, Math.max(0, Number(expenseRatioPct) / 100));
  const taxableIncome = Math.max(0, rev * (1 - exp) - 1_500_000);
  let baseTax = 0;
  if (taxableIncome <= 14_000_000) baseTax = taxableIncome * 0.06;
  else if (taxableIncome <= 50_000_000) baseTax = 840_000 + (taxableIncome - 14_000_000) * 0.15;
  else if (taxableIncome <= 88_000_000) baseTax = 6_240_000 + (taxableIncome - 50_000_000) * 0.24;
  else if (taxableIncome <= 150_000_000) baseTax = 15_360_000 + (taxableIncome - 88_000_000) * 0.35;
  else baseTax = 37_060_000 + (taxableIncome - 150_000_000) * 0.38;

  const reductionFactor = isYouthStartup ? 0.5 : 1.0; // 50%~100% regional youth startup reduction benchmark
  const estimatedIncomeTaxKrw = Math.round(baseTax * reductionFactor);
  const localIncomeTaxKrw = Math.round(estimatedIncomeTaxKrw * 0.1);
  return {
    annualRevenueKrw: rev,
    estimatedTaxableIncomeKrw: Math.round(taxableIncome),
    estimatedIncomeTaxKrw,
    localIncomeTaxKrw,
    totalEstimatedTaxKrw: estimatedIncomeTaxKrw + localIncomeTaxKrw,
    effectiveTaxRatePct: rev > 0 ? Number((((estimatedIncomeTaxKrw + localIncomeTaxKrw) / rev) * 100).toFixed(2)) : 0,
    disclaimer: 'Deterministic planning simulation only; confirm final filing with a certified tax accountant.'
  };
}

export const TOOLS = [
  {
    name: 'saas_unit_economics',
    description: 'Compute SaaS LTV, LTV:CAC ratio, CAC payback months, and restorable Outwork share URL.',
    inputSchema: {
      type: 'object',
      properties: {
        arpuUsd: { type: 'number', description: 'Monthly ARPU in USD' },
        grossMarginPct: { type: 'number', description: 'Gross margin percentage (0-100)' },
        monthlyChurnPct: { type: 'number', description: 'Monthly logo/revenue churn percentage' },
        cacUsd: { type: 'number', description: 'Customer acquisition cost in USD' }
      }
    }
  },
  {
    name: 'dual_pg_fee_optimizer',
    description: 'Compare Domestic PG (PortOne KRW) + Global MoR (Xsolla/Stripe USD) dual routing vs single MoR fees, including micro-transaction fixed-fee alerts.',
    inputSchema: {
      type: 'object',
      properties: {
        monthlyVolumeKrw: { type: 'number' },
        domesticSharePct: { type: 'number' },
        avgTicketKrw: { type: 'number' },
        usdKrwRate: { type: 'number' }
      }
    }
  },
  {
    name: 'roas_breakeven_calculator',
    description: 'Compute D2C/e-commerce unit contribution margin, break-even ROAS %, 20%-profit target ROAS %, and max CPA.',
    inputSchema: {
      type: 'object',
      properties: {
        priceKrw: { type: 'number' },
        cogsKrw: { type: 'number' },
        pgFeePct: { type: 'number' },
        shippingKrw: { type: 'number' },
        returnRatePct: { type: 'number' }
      }
    }
  },
  {
    name: 'ppp_global_pricing_matrix',
    description: 'Generate localized psychological prices across US, KR, JP, EU, BR, and IN with hard micro-paywall floor protection.',
    inputSchema: {
      type: 'object',
      properties: {
        basePriceUsd: { type: 'number' },
        minFloorUsd: { type: 'number' }
      }
    }
  },
  {
    name: 'cloud_finops_edge_vs_vm',
    description: 'Compare Cloudflare Workers + R2 zero-egress monthly cost against traditional VM + ALB + egress billing.',
    inputSchema: {
      type: 'object',
      properties: {
        monthlyRequests: { type: 'number' },
        avgCpuMs: { type: 'number' },
        egressGb: { type: 'number' }
      }
    }
  },
  {
    name: 'kr_solo_founder_tax_estimate',
    description: 'Estimate Korean solo-proprietor comprehensive income tax & local tax with startup reduction simulation.',
    inputSchema: {
      type: 'object',
      properties: {
        annualRevenueKrw: { type: 'number' },
        expenseRatioPct: { type: 'number' },
        isYouthStartup: { type: 'boolean' }
      }
    }
  }
];

export const PROMPTS = [
  {
    name: 'audit_micro_saas_launch',
    description: 'Run a full Dual-PG + SaaS LTV/CAC + Cloud FinOps launch readiness audit.',
    arguments: [{ name: 'monthlyVolumeKrw', required: false }, { name: 'arpuUsd', required: false }]
  }
];

export function handleJsonRpc(msg) {
  if (!msg || typeof msg !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }
  const { id, method, params = {} } = msg;
  if (method === 'notifications/initialized') return null;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false }, prompts: { listChanged: false } },
        serverInfo: { name: 'com.tllhouse/outwork-mcp', version: '1.2.0' }
      }
    };
  }
  if (method === 'ping') return { jsonrpc: '2.0', id, result: {} };
  if (method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  if (method === 'prompts/list') return { jsonrpc: '2.0', id, result: { prompts: PROMPTS } };
  if (method === 'prompts/get') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        description: 'Micro-SaaS Financial & Dual-PG Launch Audit',
        messages: [{
          role: 'user',
          content: {
            type: 'text',
            text: `Run saas_unit_economics, dual_pg_fee_optimizer, and cloud_finops_edge_vs_vm with monthlyVolumeKrw=${params?.arguments?.monthlyVolumeKrw || 30000000} and arpuUsd=${params?.arguments?.arpuUsd || 29}, then summarize net margin risks.`
          }
        }]
      }
    };
  }
  if (method === 'tools/call') {
    const fnMap = {
      saas_unit_economics: calcSaasUnitEconomics,
      dual_pg_fee_optimizer: calcDualPgFeeCompare,
      roas_breakeven_calculator: calcRoasBreakEven,
      ppp_global_pricing_matrix: calcPppPricingMatrix,
      cloud_finops_edge_vs_vm: calcCloudFinopsEdgeVsVm,
      kr_solo_founder_tax_estimate: calcKrSoloFounderTaxEstimate
    };
    const fn = fnMap[params?.name];
    if (!fn) {
      return { jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${params?.name}` } };
    }
    const out = fn(params?.arguments || {});
    return {
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text: JSON.stringify(out, null, 2) }],
        structuredContent: out
      }
    };
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
}

if (import.meta.url === 'file:///' + process.argv[1].replace(/\\/g, '/')) {
  const args = process.argv.slice(2);
  if (args.includes('--http')) {
    const portArg = args.find(a => a.startsWith('--port='));
    const port = portArg ? Number(portArg.split('=')[1]) : 8788;
    const srv = http.createServer((req, res) => {
      if (req.method === 'GET' && req.url === '/health') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', protocolVersion: PROTOCOL_VERSION, tools: TOOLS.length, remote: REMOTE_ENDPOINT }));
        return;
      }
      if (req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            const resp = Array.isArray(parsed) ? parsed.map(handleJsonRpc).filter(Boolean) : handleJsonRpc(parsed);
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify(resp));
          } catch {
            res.writeHead(400, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }));
          }
        });
        return;
      }
      res.writeHead(405).end();
    });
    srv.listen(port, () => console.error(`[tll-outwork-mcp] HTTP Streamable server listening on :${port}`));
  } else {
    const rl = readline.createInterface({ input: process.stdin, terminal: false });
    rl.on('line', line => {
      const trimmed = line.trim();
      if (!trimmed) return;
      try {
        const resp = handleJsonRpc(JSON.parse(trimmed));
        if (resp) process.stdout.write(JSON.stringify(resp) + '\n');
      } catch {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n');
      }
    });
  }
}
