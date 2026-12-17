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

// pickQuote: five full cycles over random films from an empty state, checked against the picking rules, defined here
// independently of quotes.js: tier 1 = every added line (r1/r2/r3 ids) plus the strong originals below; tier 2 = the
// other originals. Clusters (a line may be in several): river and thirst (listed ids), moon and stars (text contains
// "moon" / "star"), dream (theme dream or text contains "dream"), death (theme death).
const TIER1_ORIG = 'spaces reed chamber butterfly notevent whattime attention whitehorse horsegods handsome darius hoofs afterrace freeman something fromnothing starry ubuntu wretched muddy water whole swallow morningstar stream truth views departure knowself chaos'.split(' ');
for (const x of TIER1_ORIG) if (!(x in Q)) fail(`tier-1 original ${x} missing from Q`);
const tier = id => /^r\d/.test(id) || TIER1_ORIG.includes(id) ? 1 : 2;
const RIVER = ['river', 'stream', 'r1l3_leonardo_river_time', 'r1l2_no-time', 'r3l1_ecclesiastes_rivers'];
const THIRST = ['r1l0_kabir_fish', 'r2l1_dickinson_thirst'];
for (const x of [...RIVER, ...THIRST]) if (!(x in Q)) fail(`cluster line ${x} missing from Q`);
const CL = {
  river: id => RIVER.includes(id),
  moon: id => /moon/i.test(Q[id][0]),
  stars: id => /star/i.test(Q[id][0]),
  dream: id => Q[id][4].includes('dream') || /dream/i.test(Q[id][0]),
  death: id => Q[id][4].includes('death'),
  thirst: id => THIRST.includes(id),
};
const clusters = id => Object.keys(CL).filter(c => CL[c](id));
const clash = (a, b) => a != null && clusters(a).some(c => clusters(b).includes(c));
const score = (id, f) => Q[id][4].filter(t => FILM_THEMES[f].includes(t)).length;
const films = Object.keys(FILM_THEMES), st = { seen: [] }, CYCLES = 5;
let clashes = 0, unavoidable = 0, avoidable = 0, t2early = 0;
const n2 = ids.filter(i => tier(i) === 2).length;
for (let c = 0; c < CYCLES; c++) {
  const got = [], gotSet = new Set();
  for (let i = 0; i < ids.length; i++) {
    const f = films[Math.random() * films.length | 0], unseen = ids.filter(x => !gotSet.has(x)), prev = st.last;
    const id = pickQuote(f, st);
    if (!(id in Q)) { fail(`pickQuote returned unknown id ${id}`); break }
    if (gotSet.has(id)) { fail(`pickQuote repeated ${id} within cycle ${c + 1}`); break }
    // tier 2 only after a quarter of the cycle (unless forced by the end-of-cycle reserve)
    const u2 = unseen.filter(x => tier(x) === 2).length, u1 = unseen.length - u2, forced = u2 > 0 && u1 - 5 <= u2 - 1;
    if (tier(id) === 2 && got.length < ids.length / 4 && !forced) { t2early++; fail(`cycle ${c + 1}: tier-2 ${id} picked at ${got.length + 1}, before a quarter of the cycle`) }
    // consecutive picks in one cluster: allowed only if every unseen quote of the pick's tier would clash too
    // (prev is the previous pick, so the first pick of a cycle is checked against the last of the cycle before)
    if (clash(prev, id)) {
      clashes++;
      if (unseen.every(x => tier(x) !== tier(id) || clash(prev, x))) unavoidable++;
      else { avoidable++; fail(`cycle ${c + 1}: ${prev} then ${id} share a cluster although another choice existed`) }
    }
    // theme first: best theme match among the same-tier quotes it could take; tier 1 wins ties unless tier 2 is forced
    const avail = unseen.filter(x => !clash(prev, x));
    const pool = avail.length && !clash(prev, id) ? avail : unseen;
    const best = Math.max(...pool.filter(x => tier(x) === tier(id)).map(x => score(x, f)));
    if (score(id, f) !== best) fail(`cycle ${c + 1}: ${id} for ${f} is below the best theme match of its tier`);
    if (tier(id) === 2 && !forced && pool.some(x => tier(x) === 1 && score(x, f) >= score(id, f))) fail(`cycle ${c + 1}: tier-2 ${id} picked for ${f} while a tier-1 quote matched as well`);
    got.push(id); gotSet.add(id);
  }
  if (gotSet.size !== ids.length) fail(`cycle ${c + 1} covered ${gotSet.size} of ${ids.length} ids`);
  const tail = got.slice(-3).filter(x => tier(x) !== 1);
  if (tail.length) fail(`cycle ${c + 1}: last 3 picks include tier 2: ${tail.join(', ')}`);
}
// it suits the film: the first pick for eclipse from a fresh state shares a theme with it
{ const id = pickQuote('eclipse', { seen: [] }); if (!Q[id][4].some(t => FILM_THEMES.eclipse.includes(t))) fail('pickQuote ignores film themes') }

// status counts from the sources doc
const status = {};
for (const l of doc.split('\n')) {
  const m = l.match(/^\| `[^`]+` \|.*\| (verified, wording corrected|verified, excerpt trimmed|verified \(scholarly snippet\)|verified|paraphrase \(“after”\)|not traced) \| [^|]*\|$/);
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
console.log(`pickQuote: ${CYCLES} cycles of ${ids.length}, tier 1 ${ids.length - n2}, tier 2 ${n2}; same-cluster consecutive picks: ${clashes} (unavoidable ${unavoidable}, avoidable ${avoidable})`);
console.log('clusters:', Object.keys(CL).map(c => `${c} ${ids.filter(CL[c]).length}`).join(', '));
console.log(`paraphrase flag: ${ids.filter(i => Q[i][3]).length}`);
if (fails.length) { console.log(`\nFAIL (${fails.length})`); for (const f of fails) console.log('  ' + f); process.exit(1) }
console.log('\nOK');
