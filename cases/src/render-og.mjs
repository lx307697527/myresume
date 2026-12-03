// 生成案例集的 1200×630 分享图:cases/og.png 与 cases/<slug>/og.png。
//   node cases/src/render-og.mjs
// 用本机已装的 Playwright(不引入依赖);数字与标题必须和页面、cases/README.md 的指标卡表一致。
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const cases = path.resolve(here, '..');
const cards = [
  { out: 'og.png', eyebrow: 'CASE STUDIES · 案例集', title: '三个真实交付，数字都带口径',
    sum: '本体问数 Agent · AllyOS 全流程系统 · AI 原生交付工作流', num: '3', unit: '个案例，每个标明证据等级' },
  { out: 'ontology-data-agent/og.png', eyebrow: '案例 01 · 社交电商 · BrandPal', title: '用本体让自然语言查数可核对',
    sum: 'BrandPal OS 的数据问数与洞察系统，按我的本体方案建成并上线。', num: '约 100 条', unit: '算法，绝大多数是确定性代码' },
  { out: 'allyos/og.png', eyebrow: '案例 02 · 营养补充剂代工 · AllyNutra', title: 'AllyOS：AI 写代码，撑起询盘到发货的全部流程',
    sum: '人拍板与验收，AI 执行开发；质量守卫与发布列车让它不出事。', num: '1,280', unit: '个需求走完同一条流水线（2026-11-28）' },
  { out: 'ai-native-delivery/og.png', eyebrow: '案例 03 · 方法论', title: 'AI 原生交付工作流：可安装的开发纪律',
    sum: '规格先行、守卫把关、列车上线；事故 → 规则 → 守卫。', num: '118 道', unit: '质量守卫，推送前全绿才放行（2026-11-28）' },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => { console.error('[pageerror]', e.message); process.exitCode = 1; });
await page.goto('file://' + path.join(here, 'og.html'));
for (const c of cards) {
  await page.evaluate((card) => window.setCard(card), c);
  await page.screenshot({ path: path.join(cases, c.out), type: 'png' });
  console.log('wrote', path.relative(process.cwd(), path.join(cases, c.out)));
}
await browser.close();
