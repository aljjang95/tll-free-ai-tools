# TLL HOUSE Outwork FinOps & SaaS Calculators — MCP Server & Open Directory

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-aljjang95-tll-free-ai-tools-c1d96dc6/badge.svg)](https://www.tensorblock.co/mcp/servers/github-aljjang95-tll-free-ai-tools-c1d96dc6)

[![Protocol](https://img.shields.io/badge/MCP-2025--03--26-0a7ea4)](https://outwork.tllhouse.com/mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Live Endpoint](https://img.shields.io/badge/Streamable_HTTP-outwork.tllhouse.com%2Fmcp-2ea44f)](https://outwork.tllhouse.com)

Production **Model Context Protocol (`2025-03-26`)** server providing **deterministic financial, SaaS unit economics, Dual-PG (PortOne KRW × Global MoR USD) fee optimization, PPP global pricing, e-commerce break-even ROAS, and zero-egress Cloud FinOps calculators**.

Runs **zero-auth remotely** via Cloudflare Workers Streamable HTTP (`https://outwork.tllhouse.com/mcp`, exposing all 70 restorable browser calculators) **or locally offline** via Node.js `stdio` / Docker container (`Dockerfile` included).

## Architecture

```
+---------------------------+        stdio (JSON-RPC 2.0)        +-----------------------------------+
| Claude / Cursor / Glama   | <--------------------------------> | Local Container / Node CLI        |
| MCP Host Client           |                                    | src/mcp-server.mjs (Zero-Dep)     |
+---------------------------+                                    +-----------------------------------+
              |
              | Streamable HTTP POST (Zero-Auth, Stateless, <5ms Edge Startup)
              v
+----------------------------------------------------------------------------------------------------+
| https://outwork.tllhouse.com/mcp (Cloudflare Workers Edge — 70 Calculators + ?share=v1. State URL) |
| Registry Metadata: https://outwork.tllhouse.com/server.json | /.well-known/glama.json              |
+----------------------------------------------------------------------------------------------------+
```

## Quickstart

### Option 1: Zero-Install Remote Streamable HTTP (`https://outwork.tllhouse.com/mcp`)

Add directly to any MCP client supporting Streamable HTTP:

```json
{
  "mcpServers": {
    "tll-outwork": {
      "url": "https://outwork.tllhouse.com/mcp"
    }
  }
}
```

Verify live from your terminal:

```bash
curl -sS -X POST https://outwork.tllhouse.com/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"verify","version":"1.0"}}}'
```

### Option 2: Local `stdio` or Docker Container

```bash
git clone https://github.com/aljjang95/tll-free-ai-tools.git
cd tll-free-ai-tools
npm test

# Run over stdio
node src/mcp-server.mjs

# Or build & run with Docker
docker build -t tllhouse/outwork-mcp .
docker run -i --rm tllhouse/outwork-mcp
```

## Built-in Deterministic Tools (`src/mcp-server.mjs`)

| Tool Name | Purpose | Key Outputs |
| :--- | :--- | :--- |
| `saas_unit_economics` | SaaS LTV, LTV:CAC, and CAC payback months | `ltvUsd`, `ltvToCac`, `paybackMonths`, `healthVerdict`, restorable `shareUrl` |
| `dual_pg_fee_optimizer` | Domestic PG (PortOne KRW) + Global MoR (Xsolla/Stripe USD) routing vs single MoR | `dualPgEffectiveFeePct`, `annualSavingsKrw`, sub-$2 fixed-fee erosion alert |
| `roas_breakeven_calculator` | D2C contribution margin, break-even ROAS %, and 20%-margin target ROAS | `unitContributionKrw`, `breakEvenRoasPct`, `target20PctProfitRoasPct`, `maxCpaKrw` |
| `ppp_global_pricing_matrix` | Psychological localized pricing across US, KR, JP, EU, BR, IN with floor guard | `recommendations[]` with local currency psychological price points |
| `cloud_finops_edge_vs_vm` | Cloudflare Workers + R2 zero-egress cost vs traditional VM + ALB + egress | `cloudflareWorkersR2MonthlyUsd`, `monthlySavingsUsd`, `egressZeroAdvantageUsd` |
| `kr_solo_founder_tax_estimate` | Korean solo-founder comprehensive income tax & youth startup reduction simulator | `totalEstimatedTaxKrw`, `effectiveTaxRatePct` |

## Commercial Micro-Utilities & Vertical Platforms

- **Outwork 70 Calculator Hub**: https://outwork.tllhouse.com/
- **Micro-Tool Hard Paywall Store** (Mobile EasyPay CSP Guard, 9:16 Shorts Safe-Zone Pro, 2.5D Offline HTML Rig Pass): https://outwork.tllhouse.com/micro/
- **48-Hour Turnkey Fast-Sprint Showroom**: https://outwork.tllhouse.com/fast-sprint/
- **2.5D PNGTuber & Spine-Class Auto-Rig Engine**: https://rig.tllhouse.com/?shop=1
- **Enterprise White-Label Licensing**: https://whitelabel.tllhouse.com/

## Verification & Quality Gate

```bash
npm test
node C:/Users/heart/.tll-ops/tll_92pt_submission_gate.mjs .
```

## License

MIT © TLL HOUSE (The Luxury Lord, Gyeongryeol Yang — `gyeongryeol@tllhouse.com`)
