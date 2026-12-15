// A tiny shop used only by the eval suite, so evals do not depend on an outside site.
// It has a deliberate bug: product search is case-sensitive (EVAL-1 AC2 says it must not be).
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
  if (url.pathname === '/api/products') return json(200, { data: search(url.searchParams.get('q') || ''), total: search(url.searchParams.get('q') || '').length });
  const m = url.pathname.match(/^\/api\/products\/([^/]+)$/);
  if (m) {
    const p = PRODUCTS.find((x) => x.id === m[1]);
    return p ? json(200, p) : json(404, { message: 'Product not found' });
  }
  return json(404, { message: 'Not found' });
}).listen(port, '127.0.0.1', () => console.log(`eval app on http://127.0.0.1:${port}`));
