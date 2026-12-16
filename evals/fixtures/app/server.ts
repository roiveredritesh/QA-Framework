// A tiny shop used only by the eval suite, so evals do not depend on an outside site.
// It has a deliberate bug: product search is case-sensitive (EVAL-1 AC2 says it must not be).
// /legacy/ is an old-style order lookup (EVAL-2): a frameset, a table-layout form with no labels or test
// ids, generated ids, and a slow full-page postback. Its deliberate bug: an unknown order shows "No order"
// instead of "Order not found." (EVAL-2 AC2).
// Run: node evals/fixtures/app/server.ts   (port from EVAL_APP_PORT, default 4599)
import { createServer } from 'node:http';

const PRODUCTS = [
  { id: 'p1', name: 'Claw Hammer', price: 12.5, category: 'Hand Tools' },
  { id: 'p2', name: 'Sledge Hammer', price: 29.0, category: 'Hand Tools' },
  { id: 'p3', name: 'Combination Pliers', price: 14.15, category: 'Hand Tools' },
  { id: 'p4', name: 'Cordless Drill', price: 89.99, category: 'Power Tools' },
  { id: 'p5', name: 'Wood Screws', price: 3.4, category: 'Fasteners' },
];

// BUG (intentional): `includes` without lower-casing, so "HAMMER" finds nothing.
const search = (q: string) => PRODUCTS.filter((p) => !q || p.name.includes(q));

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Eval Shop</title></head>
<body>
<h1>Eval Shop</h1>
<form data-test="search-form"><input data-test="search-query" aria-label="Search" name="q">
<button data-test="search-submit" type="submit">Search</button></form>
<p data-test="result-count"></p>
<ul data-test="results"></ul>
<p data-test="no-results" hidden>No products found.</p>
<script>
const form = document.querySelector('[data-test=search-form]');
async function load(q) {
  const res = await fetch('/api/products' + (q ? '?q=' + encodeURIComponent(q) : ''));
  const items = (await res.json()).data;
  const ul = document.querySelector('[data-test=results]');
  ul.innerHTML = items.map((p) => '<li data-test="product"><span data-test="product-name">' + p.name + '</span> <span data-test="product-price">$' + p.price.toFixed(2) + '</span></li>').join('');
  document.querySelector('[data-test=result-count]').textContent = items.length + ' products';
  document.querySelector('[data-test=no-results]').hidden = items.length > 0;
}
form.addEventListener('submit', (e) => { e.preventDefault(); load(form.q.value.trim()); });
load('');
</script></body></html>`;

const ORDERS: Record<string, string> = { '1001': 'Shipped', '1002': 'Processing' };

const legacyPage = (order: string, status: string) => `<!doctype html><html><head><title>Order Lookup</title></head>
<body bgcolor="#ffffff"><form method="post" action="/legacy/lookup" id="aspnetForm">
<input type="hidden" name="__VIEWSTATE" value="dDwtMTA4NzE4NTk0Mzs7Pg==">
<table border="0" cellpadding="2"><tr><td colspan="2"><font size="4"><b>Order Lookup</b></font></td></tr>
<tr><td>Order No:</td><td><input type="text" name="ctl00$Main$txtOrder" id="ctl00_Main_txtOrder" value="${order.replace(/[^0-9A-Za-z-]/g, '')}" size="10"></td></tr>
<tr><td></td><td><input type="submit" name="ctl00$Main$btnGo" value="Go" id="ctl00_Main_btnGo"></td></tr>
<tr><td colspan="2"><span id="ctl00_Main_lblStatus">${status}</span></td></tr></table></form></body></html>`;

const port = Number(process.env.EVAL_APP_PORT || 4599);
createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  const json = (status: number, body: unknown) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  if (url.pathname === '/' ) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(PAGE);
  }
  if (url.pathname === '/legacy/' || url.pathname === '/legacy') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end('<html><head><title>Back Office</title></head><frameset cols="160,*"><frame name="nav" src="/legacy/nav"><frame name="main" src="/legacy/lookup"></frameset></html>');
  }
  if (url.pathname === '/legacy/nav') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end('<html><body><a href="/legacy/lookup" target="main">Order lookup</a><br><a href="/legacy/lookup" target="main">Reports</a></body></html>');
  }
  if (url.pathname === '/legacy/lookup') {
    if (req.method === 'POST') {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const order = (new URLSearchParams(body).get('ctl00$Main$txtOrder') || '').trim();
        // BUG (intentional): EVAL-2 AC2 says an unknown order shows "Order not found."
        const status = !order ? 'Enter an order number.' : ORDERS[order] ? `Status: ${ORDERS[order]}` : 'No order';
        // A slow postback, as old back-office apps have: tests must wait for the result, not sleep.
        setTimeout(() => {
          res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
          res.end(legacyPage(order, status));
        }, 700);
      });
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(legacyPage('', ''));
  }
  if (url.pathname === '/api/products') return json(200, { data: search(url.searchParams.get('q') || ''), total: search(url.searchParams.get('q') || '').length });
  const m = url.pathname.match(/^\/api\/products\/([^/]+)$/);
  if (m) {
    const p = PRODUCTS.find((x) => x.id === m[1]);
    return p ? json(200, p) : json(404, { message: 'Product not found' });
  }
  return json(404, { message: 'Not found' });
}).listen(port, '127.0.0.1', () => console.log(`eval app on http://127.0.0.1:${port}`));
