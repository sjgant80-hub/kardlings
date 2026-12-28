// tools/quotes.mjs — a small firm's quotes, MADE UP with a fixed seed, so the checks, the pictures and the brochure all
// show the same sheet and say what it is. Who wins the job turns on the reply time, the distance, repeat custom, where
// the customer came from and the size of the job.
export const QUOTE_HEAD = ['Quote', 'Value GBP', 'Days to reply', 'Miles away', 'Repeat customer', 'Source', 'Won'];
export function quotes(n = 900) {
  let s = 20261228; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), one = (a) => a[Math.floor(r() * a.length)], rows = [];
  for (let i = 1; i <= n; i++) { const value = Math.round((400 + r() * r() * 14000) / 10) * 10, days = Math.floor(r() * r() * 21), miles = Math.round(r() * 60), repeat = r() < 0.3 ? 'yes' : 'no', source = one(['Google', 'Referral', 'Leaflet']), z = 0.9 - days * 0.22 - miles * 0.02 + (repeat === 'yes' ? 1.3 : 0) + (source === 'Referral' ? 0.8 : 0) - value / 9000; rows.push(['Q' + (1000 + i), value, days, miles, repeat, source, r() < 1 / (1 + Math.exp(-z)) ? 'Yes' : 'No']); }
  return { head: QUOTE_HEAD, rows };
}
/** a sheet as a file is saved */
export const asCsv = (head, rows) => [head, ...rows].map((r) => r.join(',')).join('\r\n');
