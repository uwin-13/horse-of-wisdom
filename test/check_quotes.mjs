// Checks src/quotes.js against the rules for the page's quotes and against docs/quote-sources.md.
// usage: node test/check_quotes.mjs   (exit 1 on any failure)
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url);
// load src/quotes.js as an ES module from its text (the package has no "type": "module")
const src = readFileSync(new URL('src/quotes.js', root), 'utf8');
const { Q, THEMES, FILM_THEMES, pickQuote } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const doc = readFileSync(new URL('docs/quote-sources.md', root), 'utf8');
const fails = [];
const fail = m => fails.push(m);
const words = t => t.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
const ALLOWED = ['time', 'death', 'self', 'memory', 'sky', 'water', 'animal', 'attention', 'silence', 'wonder', 'solitude', 'change', 'dream', 'love', 'light', 'nature', 'knowledge'];

const ids = Object.keys(Q);
if (ids.length < 150) fail(`only ${ids.length} quotes (need >= 150)`);
if (THEMES.join() !== ALLOWED.join()) fail('THEMES differs from the allowed list');

const byAuthor = {};
let longest = [0, ''];
for (const id of ids) {
  const q = Q[id];
  if (!Array.isArray(q) || q.length !== 5) { fail(`${id}: entry is not [text, author, credit, paraphrase, themes]`); continue }
  const [text, author, credit, para, themes] = q;
  if (!text || !author || !credit) fail(`${id}: empty text, author or credit`);
  if (para !== 0 && para !== 1) fail(`${id}: paraphrase flag must be 0 or 1`);
  const n = words(text);
  if (n >= 30) fail(`${id}: ${n} words (must be under 30)`);
  if (n > longest[0]) longest = [n, id];
  if (/["']|\.\.\.|\s{2}|^\s|\s$/.test(text)) fail(`${id}: straight quotes, "...", or stray spaces in text`);
  byAuthor[author] = (byAuthor[author] || 0) + 1;
  if (!Array.isArray(themes) || !themes.length) fail(`${id}: no themes`);
  else for (const t of themes) if (!ALLOWED.includes(t)) fail(`${id}: theme "${t}" not allowed`);
  // the id must have a row in the sources doc with an http(s) link
  const row = doc.split('\n').find(l => l.startsWith('| `' + id + '` |'));
  if (!row) fail(`${id}: missing from docs/quote-sources.md`);
  else if (!/\]\(https?:\/\//.test(row)) fail(`${id}: no http link in docs/quote-sources.md`);
}
const maxAuthor = Object.entries(byAuthor).sort((a, b) => b[1] - a[1])[0];
for (const [a, n] of Object.entries(byAuthor)) if (n > 5) fail(`${a} has ${n} quotes (max 5)`);
for (const [f, ts] of Object.entries(FILM_THEMES)) for (const t of ts) if (!ALLOWED.includes(t)) fail(`FILM_THEMES.${f}: theme "${t}" not allowed`);

// pickQuote: three full cycles over random films, from an empty state
const films = Object.keys(FILM_THEMES), st = { seen: [] };
for (let c = 0; c < 3; c++) {
  const got = new Set();
  for (let i = 0; i < ids.length; i++) {
    const id = pickQuote(films[Math.random() * films.length | 0], st);
    if (!(id in Q)) { fail(`pickQuote returned unknown id ${id}`); break }
    if (got.has(id)) { fail(`pickQuote repeated ${id} within cycle ${c + 1}`); break }
    got.add(id);
  }
  if (got.size !== ids.length) fail(`cycle ${c + 1} covered ${got.size} of ${ids.length} ids`);
}
// the first collection (ids without an r1/r2/r3 prefix) is picked only when no unseen added quote matches the film as well
{
  const isAdded = id => /^r\d/.test(id), score = (id, f) => Q[id][4].filter(t => FILM_THEMES[f].includes(t)).length;
  const s = { seen: [] };
  for (let i = 0; i < ids.length; i++) {
    const f = films[Math.random() * films.length | 0], unseen = ids.filter(x => !s.seen.includes(x));
    const id = pickQuote(f, s);
    const best = Math.max(...unseen.map(x => score(x, f)));
    if (score(id, f) !== best) { fail(`pickQuote chose ${id} for ${f} below the best theme match`); break }
    if (!isAdded(id) && unseen.some(x => isAdded(x) && score(x, f) === best)) { fail(`pickQuote chose original ${id} for ${f} while an added quote tied`); break }
  }
}
// it suits the film: the first pick for eclipse from a fresh state shares a theme with it
{ const id = pickQuote('eclipse', { seen: [] }); if (!Q[id][4].some(t => FILM_THEMES.eclipse.includes(t))) fail('pickQuote ignores film themes') }

// status counts from the sources doc
const status = {};
for (const l of doc.split('\n')) {
  const m = l.match(/^\| `[^`]+` \|.*\| (verified, wording corrected|verified \(scholarly snippet\)|verified|paraphrase \(“after”\)|not traced) \| [^|]*\|$/);
  if (m) status[m[1]] = (status[m[1]] || 0) + 1;
}
const nStatus = Object.values(status).reduce((a, b) => a + b, 0);
if (nStatus !== ids.length) fail(`docs/quote-sources.md has ${nStatus} status rows for ${ids.length} quotes`);
for (const id of ids) if (Q[id][3] === 1 && !doc.split('\n').some(l => l.startsWith('| `' + id + '` |') && /paraphrase|not traced/.test(l))) fail(`${id}: flagged paraphrase but the doc does not say so`);

console.log(`total: ${ids.length}`);
console.log(`authors: ${Object.keys(byAuthor).length}`);
console.log(`max per author: ${maxAuthor[1]} (${Object.entries(byAuthor).filter(e => e[1] === maxAuthor[1]).map(e => e[0]).join(', ')})`);
console.log(`longest: ${longest[0]} words (${longest[1]})`);
console.log('status:', Object.entries(status).map(([k, v]) => `${k} ${v}`).join('; '));
console.log(`paraphrase flag: ${ids.filter(i => Q[i][3]).length}`);
if (fails.length) { console.log(`\nFAIL (${fails.length})`); for (const f of fails) console.log('  ' + f); process.exit(1) }
console.log('\nOK');
