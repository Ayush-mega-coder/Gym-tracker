// Gym progress tracker — app logic. Data lives in Supabase (see supabase/schema.sql).
{
const cfg = window.APP_CONFIG || {};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pk = k => { const [a, b, c] = k.split('-').map(Number); return new Date(a, b - 1, c); };
const today = () => dkey(new Date());
const addDays = (k, n) => { const d = pk(k); d.setDate(d.getDate() + n); return dkey(d); };
const diffDays = (a, b) => Math.round((pk(b) - pk(a)) / 864e5);
const r1 = x => Math.round(x * 10) / 10;
const fmt = n => Math.round(n).toLocaleString('en-IN');
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
const DAYN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nice = k => { const d = pk(k); return DAYN[d.getDay()].slice(0, 3) + ', ' + d.getDate() + ' ' + MON[d.getMonth()]; };
const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner', 'Other'];
const DEF_CHECK = ['Gym workout done', 'Hit protein target', 'Stayed within calories', 'Drank 3+ L water', '8,000+ steps', 'Slept 7+ hours', 'No junk food or sugary drinks'];
const SAMPLE_PLAN = [
  { time: '6:45 AM', name: 'Pre-workout', meal: 'Breakfast', text: '1 banana, 1 black coffee' },
  { time: '9:00 AM', name: 'Breakfast', meal: 'Breakfast', text: '1 scoop whey, 2 moong dal chilla, 3 egg whites' },
  { time: '1:30 PM', name: 'Lunch', meal: 'Lunch', text: '2 phulka, 1 katori dal, 50g soya chunks, 1 tsp oil, 1 plate salad' },
  { time: '5:00 PM', name: 'Evening snack', meal: 'Snack', text: '1 green tea, 30g roasted chana' },
  { time: '8:30 PM', name: 'Dinner', meal: 'Dinner', text: '100g paneer, 1 tsp oil, 1 katori mixed veg, 1 phulka' },
  { time: '10:00 PM', name: 'Before bed', meal: 'Other', text: '200g greek yogurt' }
];
const BODY = [['weight', 'Weight', 'kg'], ['waist', 'Waist', 'cm'], ['chest', 'Chest', 'cm'], ['hips', 'Hips', 'cm'], ['arm', 'Arm', 'cm'], ['thigh', 'Thigh', 'cm'], ['body_fat', 'Body fat', '%']];

let sb = null, user = null, recovering = false;
const S = { profile: {}, custom: [], body: {}, food: {}, work: {}, daily: {}, loaded: new Set() };
let cur = today(), tab = 'today', metric = 'weight';
let FQ = [], WQ = [];
const EST = {};

function toast(msg, isErr) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false; t.setAttribute('role', isErr ? 'alert' : 'status'); t.style.background = isErr ? 'var(--red)' : '';
  clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, isErr ? 5000 : 2200);
}
async function run(p) { const { data, error } = await p; if (error) { toast(error.message || 'Something went wrong', true); throw error; } return data; }

// =============== auth ===============
let signup = false;
function showAuth() { $('#auth').hidden = false; $('#app').hidden = true; $('#setup').hidden = true; $('#loading').hidden = true; }
function showApp() { $('#auth').hidden = true; $('#loading').hidden = true; $('#app').hidden = false; }
function showLoading() { $('#auth').hidden = true; $('#app').hidden = true; $('#loading').hidden = false; }
function authMode(isSignup) {
  signup = isSignup;
  $('#authtitle').textContent = isSignup ? 'Create your account' : 'Log in';
  $('#authgo').textContent = isSignup ? 'Create account' : 'Log in';
  $('#namerow').hidden = !isSignup;
  $('#passrow').hidden = false;
  $('#apass').autocomplete = isSignup ? 'new-password' : 'current-password';
  $('#toggleauth').textContent = isSignup ? 'Already have an account? Log in' : 'New here? Create an account';
  $('#authmsg').textContent = '';
}
function amsg(t, err) { const m = $('#authmsg'); m.textContent = t; m.className = 'msg' + (err ? ' err' : ''); }

$('#toggleauth').onclick = e => { e.preventDefault(); authMode(!signup); };
$('#forgot').onclick = async e => {
  e.preventDefault();
  const email = $('#aemail').value.trim();
  if (!email) { amsg('Type your email above first, then tap “Forgot password?” again.', true); $('#aemail').focus(); return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  amsg(error ? error.message : 'Check your email for a link to set a new password.', !!error);
};
$('#authform').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('#aemail').value.trim(), password = $('#apass').value;
  if (!email || password.length < 6) { amsg('Enter your email and a password of at least 6 characters.', true); return; }
  $('#authgo').disabled = true; amsg(signup ? 'Creating your account…' : 'Logging in…');
  try {
    if (signup) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name: $('#aname').value.trim() }, emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      if (!data.session) amsg('Almost done: open the link we emailed you to confirm your account, then log in.');
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
  } catch (err) { amsg(err.message || 'Could not sign in', true); }
  $('#authgo').disabled = false;
});
$('#google').onclick = async () => {
  amsg('Opening Google…');
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
  if (error) amsg(/provider is not enabled|Unsupported provider/i.test(error.message) ? 'Google login is not switched on yet. Use email for now.' : error.message, true);
};
$('#showpw').onclick = () => { const i = $('#apass'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; $('#showpw').textContent = on ? 'Hide' : 'Show'; $('#showpw').setAttribute('aria-pressed', on); $('#showpw').setAttribute('aria-label', on ? 'Hide password' : 'Show password'); };
(function readAuthError() {
  const p = new URLSearchParams(location.hash.slice(1) + '&' + location.search.slice(1));
  const d = p.get('error_description');
  if (d) { setTimeout(() => amsg(/provider is not enabled|Unsupported provider/i.test(d) ? 'Google login is not switched on yet. Use email for now.' : d.replace(/\+/g, ' '), true), 0); history.replaceState(null, '', location.pathname); }
})();
$('#resetform').addEventListener('submit', async e => {
  e.preventDefault();
  const password = $('#newpass').value;
  if (password.length < 6) { $('#resetmsg').textContent = 'Use at least 6 characters.'; return; }
  const { error } = await sb.auth.updateUser({ password });
  $('#resetmsg').textContent = error ? error.message : 'Password saved.';
  if (!error) { recovering = false; $('#resetform').hidden = true; $('#authform').hidden = false; user = null; const { data } = await sb.auth.getSession(); handleSession(data.session); }
});
$('#signout').onclick = async () => { await sb.auth.signOut(); };

async function handleSession(session) {
  const u = session?.user || null;
  if (recovering) return;
  if (handleSession.ran && (u?.id || null) === (user?.id || null)) return;
  handleSession.ran = true;
  user = u;
  if (!user) { Object.assign(S, { profile: {}, custom: [], body: {}, food: {}, work: {}, daily: {}, loaded: new Set() }); authMode(false); showAuth(); return; }
  showLoading();
  try { await loadAll(); } catch (e) { showApp(); return; }
  showApp(); applyTheme();
  cur = today(); renderAll(); setTab(location.hash.slice(1) || 'today');
}

// =============== data ===============
const rowF = r => ({ n: r.name, u: r.unit || '1 serving', kc: +r.kcal || 0, p: +r.protein || 0, c: +r.carbs || 0, f: +r.fat || 0, g: r.grams ? +r.grams : null, own: r.id });
const allFoods = () => [...S.custom.map(rowF), ...FOODS];
const food = n => allFoods().find(f => f.n === n);
const P = () => S.profile;
const checklist = () => Array.isArray(P().checklist) ? P().checklist : DEF_CHECK;
const plan = () => Array.isArray(P().diet_plan) ? P().diet_plan : SAMPLE_PLAN;
const day = k => S.daily[k] || { checks: {}, water: 0, plan_ex: {} };
const foods = k => S.food[k] || [];
const works = k => S.work[k] || [];
const group = (rows, out) => { for (const r of rows) (out[r.date] ||= []).push(r); return out; };

async function loadAll() {
  const since = addDays(today(), -60), wsince = addDays(today(), -365);
  const [p, cf, b, f, w, d] = await Promise.all([
    run(sb.from('profiles').select('*').eq('id', user.id).maybeSingle()),
    run(sb.from('custom_foods').select('*').order('created_at', { ascending: false })),
    run(sb.from('body_logs').select('*').order('date')),
    run(sb.from('food_logs').select('*').gte('date', since).order('created_at')),
    run(sb.from('workouts').select('*').gte('date', wsince).order('created_at')),
    run(sb.from('daily').select('*').gte('date', since))
  ]);
  S.profile = p || await run(sb.from('profiles').upsert({ id: user.id, name: user.user_metadata?.name || user.user_metadata?.full_name || null }).select().single());
  S.custom = cf; S.body = {}; for (const r of b) S.body[r.date] = r;
  S.food = group(f, {}); S.work = group(w, {}); S.daily = {}; for (const r of d) S.daily[r.date] = r;
  S.loaded = new Set(); for (let k = since; k <= today(); k = addDays(k, 1)) S.loaded.add(k);
}
async function ensureDay(k) {
  if (S.loaded.has(k)) return;
  const [f, w, d] = await Promise.all([
    run(sb.from('food_logs').select('*').eq('date', k).order('created_at')),
    run(sb.from('workouts').select('*').eq('date', k).order('created_at')),
    run(sb.from('daily').select('*').eq('date', k).maybeSingle())
  ]);
  S.food[k] = f; S.work[k] = w; if (d) S.daily[k] = d; S.loaded.add(k);
}

const dailyTimers = {};
function editDaily(k, fn) {
  const d = S.daily[k] || (S.daily[k] = { date: k, checks: {}, water: 0, plan_ex: {} });
  fn(d);
  clearTimeout(dailyTimers[k]);
  dailyTimers[k] = setTimeout(() => run(sb.from('daily').upsert({ user_id: user.id, date: k, checks: d.checks || {}, water: d.water || 0, plan_ex: d.plan_ex || {} }, { onConflict: 'user_id,date' })).catch(() => {}), 500);
}
let profPending = {}, profTimer;
function editProfile(fields) {
  Object.assign(S.profile, fields); Object.assign(profPending, fields);
  clearTimeout(profTimer);
  profTimer = setTimeout(async () => { const f = profPending; profPending = {}; try { await run(sb.from('profiles').update(f).eq('id', user.id)); } catch (e) {} }, 600);
}
async function saveBody(date, fields) {
  const row = { user_id: user.id, date };
  for (const [k] of BODY) row[k] = k in fields ? fields[k] : (S.body[date]?.[k] ?? null);
  row.note = 'note' in fields ? fields.note : (S.body[date]?.note ?? null);
  if (BODY.every(([k]) => row[k] == null) && !row.note) { if (S.body[date]) await deleteBody(date); return; }
  const data = await run(sb.from('body_logs').upsert(row, { onConflict: 'user_id,date' }).select().single());
  S.body[date] = data;
}
async function deleteBody(date) { const r = S.body[date]; if (!r) return; await run(sb.from('body_logs').delete().eq('id', r.id)); delete S.body[date]; }
async function addFoodRows(date, items) {
  const rows = items.map(({ f, q, meal, src }) => ({ user_id: user.id, date, meal, name: f.n.slice(0, 80), unit: String(f.u).slice(0, 40), qty: Math.max(0.01, Math.round(q * 100) / 100), kcal: f.kc, protein: f.p, carbs: f.c, fat: f.f, source: src || 'list' }));
  const data = await run(sb.from('food_logs').insert(rows).select());
  (S.food[date] ||= []).push(...data);
}

// =============== parsing ===============
const norm = x => x.toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
const sing = x => x.split(' ').map(w => w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w).join(' ');
const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
function gramsOf(f) { if (f.g) return f.g; if (GR[f.n]) return GR[f.n]; const m = String(f.u).match(/(\d+(?:\.\d+)?)\s*(g|gm|ml)\b/i); return m ? +m[1] : null; }
function longest(texts, pairs) { let best = null, bl = 0; for (const text of texts) { const t = ' ' + text + ' '; for (const [a, v] of pairs) if (a.length > bl && t.includes(' ' + a)) { best = v; bl = a.length; } } return best; }
function matchFood(raw) {
  const s = norm(raw), z = sing(s); if (!s) return null;
  const own = S.custom.find(f => [s, z].includes(norm(f.name)) || [s, z].includes(sing(norm(f.name))));
  if (own) return rowF(own);
  const ownPairs = S.custom.map(r => [norm(r.name), r]).filter(([a]) => a.length > 2);
  const o2 = longest([s, z], ownPairs); if (o2) return rowF(o2);
  const n = longest([s, z], Object.entries(ALIAS)); if (n) return food(n);
  const words = z.split(' ').filter(w => w.length > 2); let bf = null, bs = 0;
  for (const f of FOODS) { const fn = norm(f.n); const sc = words.filter(w => fn.includes(w)).length; if (sc > bs) { bs = sc; bf = f; } }
  return bs ? bf : null;
}
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, half: 0.5, quarter: 0.25, a: 1, an: 1 };
const FU = 'kgs?|kilos?|grams?|gms?|gm|g|mls?|litres?|liters?|ltrs?|ltr|l|cups?|katoris?|bowls?|plates?|scoops?|tbsps?|tablespoons?|tsps?|teaspoons?|slices?|pieces?|pcs?|pc|glass(?:es)?|servings?|nos?|x';
const FRE = new RegExp('(\\d+(?:\\.\\d+)?(?:\\/\\d+)?)\\s*(' + FU + ')?(?![a-z])');
const isMass = u => /^(kgs?|kilos?|g|gm|gms|grams?|mls?|l|ltrs?|ltr|litres?|liters?)$/.test(u);
const toGrams = (n, u) => /^(kgs?|kilos?)$/.test(u) ? (n > 3 ? n : n * 1000) : /^(l|ltrs?|ltr|litres?|liters?)$/.test(u) ? n * 1000 : n;
function parseFood(chunk) {
  let s = ' ' + chunk.toLowerCase().replace(/½/g, ' 0.5 ') + ' ';
  s = s.replace(/\bhalf an?\b/g, ' 0.5 ').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|half|quarter|an|a)\b(?=\s)/g, m => ' ' + NUMW[m] + ' ');
  const m = s.match(FRE); let n = null, unit = '';
  if (m) { n = m[1].includes('/') ? m[1].split('/').reduce((a, b) => a / b) : +m[1]; unit = m[2] || ''; s = s.replace(m[0], ' '); }
  const name = s.replace(/\b(of|ka|ki|ke|and)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const it = { raw: chunk.trim(), name, n, unit };
  const f = matchFood(name);
  if (!f) return it;
  let q = n ?? 1, note = '';
  if (isMass(unit)) {
    const g = toGrams(n, unit);
    if (/^(kgs?|kilos?)$/.test(unit) && n > 3) note = `Read “${n} kg” as ${n} g`;
    const per = gramsOf(f);
    if (per) q = g / per; else { q = n; note = 'No gram weight known, counted as servings'; }
  } else if (/^(tbsps?|tablespoons?)$/.test(unit) && /tsp/.test(f.u)) q = n * 3;
  else if (/^(tsps?|teaspoons?)$/.test(unit) && /tbsp/.test(f.u)) q = n / 3;
  else if (n != null && /^(|pieces?|pcs?|pc|nos?)$/.test(unit)) { const c = String(f.u).match(/^(\d+)\s*(pieces?|pcs)/); if (c && +c[1] > 1) q = n / +c[1]; }
  q = Math.round(q * 100) / 100;
  return { ...it, f, q, note, src: f.own ? 'mine' : 'list', amt: unit && !/^(x|nos?|pieces?|pcs?|pc)$/.test(unit) ? `${n} ${unit}` : `${q} × ${f.u}` };
}
const splitText = t => t.split(/\n|,|;|\+|\band\b/).map(x => x.trim()).filter(Boolean);
const resolveFood = chunk => { const it = parseFood(chunk); if (!it.f && EST[it.raw]) return { ...it, ...EST[it.raw] }; return it; };

async function offLookup(x) {
  try {
    const url = 'https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=8&fields=product_name,brands,nutriments,serving_quantity&search_terms=' + encodeURIComponent(x.name || x.raw);
    const r = await fetch(url); if (!r.ok) return null;
    const j = await r.json();
    const p = (j.products || []).find(p => p.product_name && p.nutriments && p.nutriments['energy-kcal_100g'] != null);
    if (!p) return null;
    const nu = p.nutriments;
    const f = { n: (p.product_name + (p.brands ? ' (' + p.brands.split(',')[0] + ')' : '')).slice(0, 70), u: '100 g', kc: +nu['energy-kcal_100g'] || 0, p: +nu.proteins_100g || 0, c: +nu.carbohydrates_100g || 0, f: +nu.fat_100g || 0 };
    let grams, amt;
    if (isMass(x.unit)) { grams = toGrams(x.n, x.unit); amt = `${x.n} ${x.unit}`; }
    else if (+p.serving_quantity > 0) { grams = (x.n || 1) * p.serving_quantity; amt = `${x.n || 1} × ${p.serving_quantity} g`; }
    else { grams = 100 * (x.n || 1); amt = `${grams} g (assumed)`; }
    return { f, q: Math.round(grams / 100 * 100) / 100, amt, src: 'Open Food Facts' };
  } catch (e) { return null; }
}
async function estimateUnknown() {
  const unk = FQ.filter(x => !x.f && !EST[x.raw]?.f);
  if (!unk.length) return;
  const b = $('#fqest'); b.disabled = true; b.textContent = 'Estimating…';
  let done = false;
  try {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch('/api/estimate', { method: 'POST', headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ items: unk.map(x => x.raw) }) });
    if (r.ok) {
      const j = await r.json();
      for (const o of j.items || []) EST[o.raw] = { f: { n: o.name, u: o.serving, kc: o.kcal, p: o.protein, c: o.carbs, f: o.fat }, q: 1, amt: o.serving, src: 'AI estimate', note: '' };
      done = true;
    } else if (![404, 405, 501].includes(r.status)) { const j = await r.json().catch(() => ({})); toast(j.error || 'Estimate failed, trying the food database', true); }
  } catch (e) {}
  if (!done) for (const x of unk) EST[x.raw] = (await offLookup(x)) || { err: 'Not found. Save it as your own food below.' };
  b.disabled = false; b.textContent = 'Estimate unknown foods';
  renderQuick();
}

function matchEx(name) { const t = norm(name), z = sing(t); const pairs = []; for (const e of EXDB) for (const a of e.a) pairs.push([a, e]); return longest([t, z], pairs); }
function bodyWeight(k) { const ws = weights().filter(x => x.k <= (k || '9999')); return ws.length ? ws[ws.length - 1].w : (+P().start_weight || 70); }
function parseEx(chunk) {
  let s = ' ' + chunk.toLowerCase().replace(/×/g, 'x').replace(/\*/g, 'x') + ' '; let m, kg = null, sets = null, reps = null, min = null;
  if (m = s.match(/(\d+(?:\.\d+)?)\s*(kgs?|kilos?|lbs?|pounds?)\b/)) { kg = +m[1] * (/^(lb|pound)/.test(m[2]) ? 0.4536 : 1); s = s.replace(m[0], ' '); }
  if (m = s.match(/(\d+)\s*x\s*(\d+)/)) { sets = +m[1]; reps = +m[2]; s = s.replace(m[0], ' '); }
  if (m = s.match(/(\d+)\s*sets?\b/)) { sets = +m[1]; s = s.replace(m[0], ' '); }
  if (m = s.match(/(\d+)\s*(reps?|times)\b/)) { reps = +m[1]; s = s.replace(m[0], ' '); }
  if (m = s.match(/(\d+(?:\.\d+)?)\s*(minutes?|mins?|m)\b/)) { min = +m[1]; s = s.replace(m[0], ' '); }
  if (m = s.match(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|hr|h)\b/)) { min = (min || 0) + m[1] * 60; s = s.replace(m[0], ' '); }
  if (reps == null && (m = s.match(/\bof\s*(\d+)\b/))) { reps = +m[1]; s = s.replace(m[0], ' '); }
  if (m = s.match(/\b(\d+(?:\.\d+)?)\b/)) { const v = +m[1]; if (sets != null && reps == null) reps = v; else if (kg == null) kg = v; s = s.replace(m[0], ' '); }
  const name = s.replace(/\b(with|for|of|at|did|done|each|side)\b|@|-|:/g, ' ').replace(/\s+/g, ' ').trim();
  const e = matchEx(name);
  const t = e ? e.t : (min && !sets ? 'c' : 's');
  const met = e ? e.met : (t === 'c' ? 6 : 5);
  const as = [];
  if (t === 's') { if (!sets) { sets = 3; as.push('3 sets'); } if (!reps) { reps = 10; as.push('10 reps'); } if (!min) min = sets * 2.5; }
  else if (!min) { min = 10; as.push('10 min'); }
  return { raw: chunk.trim(), name: name ? cap(name) : (e ? e.n : 'Workout'), type: t, muscle: e ? e.g : (t === 'c' ? 'Cardio' : 'Other'), kg: kg ? r1(kg) : null, sets: t === 's' ? sets : null, reps: t === 's' ? reps : null, minutes: r1(min), kcal: Math.round(met * 3.5 * bodyWeight(cur) / 200 * min), as: as.join(', '), known: !!e };
}
const orm = w => w.kg && w.reps ? w.kg * (1 + Math.min(w.reps, 15) / 30) : 0;
function bestBefore(n, k) { let b = 0; for (const d of Object.keys(S.work)) if (d < k) for (const w of S.work[d]) if (norm(w.name) === norm(n)) b = Math.max(b, orm(w)); return b; }
const wDesc = w => w.type === 's' ? `${w.kg ? w.kg + ' kg · ' : ''}${w.sets} × ${w.reps}` : `${w.minutes} min`;

// =============== calculations ===============
const weights = () => Object.keys(S.body).filter(k => S.body[k].weight > 0).sort().map(k => ({ k, w: +S.body[k].weight }));
function calc() {
  const p = P(), w = bodyWeight(), h = +p.height_cm, age = +p.age;
  const complete = !!(h && age && (p.start_weight || weights().length));
  const bmr = complete ? 10 * w + 6.25 * h - 5 * age + (p.sex === 'f' ? -161 : 5) : 0;
  const tdee = bmr * (+p.activity || 1.55);
  const floor = p.sex === 'f' ? 1200 : 1500;
  const auto = complete ? Math.max(floor, Math.round((tdee - 500) / 50) * 50) : 2000;
  const kcal = +p.kcal_target > 0 ? +p.kcal_target : auto;
  const protein = +p.protein_target > 0 ? +p.protein_target : complete ? Math.round(1.8 * (+p.goal_weight || w) / 5) * 5 : 100;
  const fat = Math.round(kcal * .25 / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { complete, w, h, bmr, tdee, auto, kcal, protein, fat, carbs, bmi: h ? w / ((h / 100) ** 2) : 0, water: r1(w * .035), floor };
}
const totals = rows => rows.reduce((a, f) => (a.kc += f.kcal * f.qty, a.p += f.protein * f.qty, a.c += f.carbs * f.qty, a.f += f.fat * f.qty, a), { kc: 0, p: 0, c: 0, f: 0 });
function trend(key = 'weight') {
  const ws = Object.keys(S.body).filter(k => S.body[k][key] > 0).sort().map(k => ({ k, w: +S.body[k][key] }));
  if (ws.length < 2) return null;
  const last = ws[ws.length - 1].k; const pts = ws.filter(x => diffDays(x.k, last) <= 28); if (pts.length < 2) return null;
  const xs = pts.map(x => diffDays(pts[0].k, x.k)), ys = pts.map(x => x.w); const n = xs.length;
  const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  let nu = 0, de = 0; xs.forEach((x, i) => { nu += (x - mx) * (ys[i] - my); de += (x - mx) ** 2; });
  return de ? nu / de * 7 : null;
}

// =============== render ===============
function renderHeader() {
  const t = calc(), s = totals(foods(cur)), p = P();
  $('#whoname').textContent = p.name || user?.email || '';
  $('#dlabel').textContent = cur === today() ? 'Today · ' + nice(cur) : nice(cur);
  $('#next').disabled = cur >= today(); $('#pickdate').value = cur; $('#pickdate').max = today();
  const dn = p.start_date ? diffDays(p.start_date, cur) + 1 : 0;
  $('#sub').textContent = dn >= 1 ? 'Day ' + dn + ' of your plan' : 'Your fitness tracker';
  const left = t.kcal - s.kc;
  $('#rleft').textContent = fmt(Math.abs(left)); $('#rlab').textContent = left >= 0 ? 'kcal left' : 'kcal over';
  const c = $('#ringc'); c.setAttribute('stroke-dasharray', (Math.min(1, s.kc / t.kcal) * 326.7).toFixed(1) + ' 327'); c.setAttribute('stroke', left < 0 ? '#ffc93c' : '#fff'); c.style.opacity = s.kc > 0 ? 1 : 0;
  $('#seat').textContent = fmt(s.kc); $('#stgt').textContent = fmt(t.kcal); $('#sprot').textContent = Math.round(s.p) + ' g';
  $('#sburn').textContent = fmt(works(cur).reduce((a, w) => a + (+w.kcal || 0), 0));
  $('#macros').innerHTML = [['Protein', s.p, t.protein], ['Carbs', s.c, t.carbs], ['Fat', s.f, t.fat]].map(([n, v, g]) =>
    `<div class="row"><span>${n}</span><div class="bar"><i class="${v > g * 1.05 && n !== 'Protein' ? 'over' : ''}" style="width:${Math.min(100, v / g * 100)}%"></i></div><span>${Math.round(v)} / ${g} g</span></div>`).join('');
  $('#gotoday').hidden = cur === today();
  renderOnboard();
}

function renderQuick() {
  FQ = splitText($('#fq').value).map(resolveFood);
  const ok = FQ.filter(x => x.f), unk = FQ.filter(x => !x.f);
  $('#fqpv').innerHTML = FQ.map((x, i) => x.f
    ? `<div class="pr"><span>${esc(x.f.n)}<small>${esc(x.amt || '')} · ${r1(x.f.p * x.q)} g protein · ${r1(x.f.c * x.q)} g carbs · ${r1(x.f.f * x.q)} g fat${x.src && x.src !== 'list' ? ' · ' + esc(x.src === 'mine' ? 'my food' : x.src) : ''}${x.note ? ' · ' + esc(x.note) : ''}</small></span><b>${fmt(x.f.kc * x.q)} kcal</b></div>`
    : `<div class="pr bad"><span>“${esc(x.raw)}”<small>${esc(x.err || 'Not in the food list. Tap “Estimate unknown foods”.')}</small></span><span class="act"><button data-manual="${i}">Save as my food</button></span></div>`).join('');
  const T = ok.reduce((a, x) => (a.kc += x.f.kc * x.q, a.p += x.f.p * x.q, a.c += x.f.c * x.q, a.f += x.f.f * x.q, a), { kc: 0, p: 0, c: 0, f: 0 });
  $('#fqtot').innerHTML = ok.length > 1 ? `<span>Total ${fmt(T.kc)} kcal</span><span>${r1(T.p)} g protein</span><span class="muted">${r1(T.c)} g carbs · ${r1(T.f)} g fat</span>` : '';
  $('#fqest').hidden = !unk.some(x => !x.err);
  $('#fqadd').disabled = !ok.length;
  $('#fqadd').textContent = ok.length ? `Add ${ok.length} item${ok.length > 1 ? 's' : ''} to ${$('#qm').value}` : 'Add to log';
}

function renderLog() {
  const rows = foods(cur);
  renderCopyY();
  if (!rows.length) { $('#log').innerHTML = '<p class="muted small">Nothing logged for this day yet. Type what you ate on the left, or log a meal from My diet plan.</p>'; return; }
  $('#log').innerHTML = MEALS.map(m => {
    const fs = rows.filter(f => (MEALS.includes(f.meal) ? f.meal : 'Other') === m); if (!fs.length) return '';
    const kc = fs.reduce((a, f) => a + f.kcal * f.qty, 0);
    return `<div class="meal"><h4><span>${m}</span><span class="muted">${fmt(kc)} kcal</span></h4>` + fs.map(f =>
      `<div class="pr" style="margin-bottom:6px"><span>${esc(f.name)}<small>${+f.qty} × ${esc(f.unit)} · ${fmt(f.kcal * f.qty)} kcal · ${r1(f.protein * f.qty)} g protein</small></span><span class="act qty"><button data-fq="${f.id}" data-d="-0.5" aria-label="Less">−</button><button data-fq="${f.id}" data-d="0.5" aria-label="More">+</button><button class="x" data-fdel="${f.id}" aria-label="Remove">✕</button></span></div>`).join('') + '</div>';
  }).join('');
}

function renderChecklist() {
  const d = day(cur), items = checklist(), checks = d.checks || {};
  const done = items.filter(i => checks[i]).length;
  $('#chkcount').textContent = done + ' of ' + items.length + ' done' + (done === items.length && items.length ? ' — great day!' : '');
  $('#chkbar').style.width = (items.length ? done / items.length * 100 : 0) + '%';
  const t = calc(), s = totals(foods(cur)), wk = works(cur);
  const hint = { 'Hit protein target': Math.round(s.p) + ' / ' + t.protein + ' g so far', 'Stayed within calories': fmt(s.kc) + ' / ' + fmt(t.kcal) + ' kcal', 'Drank 3+ L water': r1((d.water || 0) * .25) + ' L logged' };
  if (wk.length) hint['Gym workout done'] = wk.length + ' exercises logged · ' + fmt(wk.reduce((a, w) => a + (+w.kcal || 0), 0)) + ' kcal burned';
  $('#checklist').innerHTML = items.map((it, i) => `<label class="${checks[it] ? 'done' : ''}"><input type="checkbox" data-chk="${i}" ${checks[it] ? 'checked' : ''}><span>${esc(it)}${hint[it] ? `<small>${esc(hint[it])}</small>` : ''}</span></label>`).join('') || '<p class="muted small">Add habits in Profile.</p>';
}

function renderBodyToday() {
  const d = day(cur), t = calc(), w = S.body[cur]?.weight;
  const el = $('#wt'); if (document.activeElement !== el) el.value = w ?? '';
  const prev = weights().filter(x => x.k < cur).pop();
  $('#wthint').textContent = w && prev ? `${w - prev.w <= 0 ? 'Down' : 'Up'} ${Math.abs(r1(w - prev.w))} kg since ${nice(prev.k)}. Daily weight jumps with water and salt; watch the weekly trend.` : 'Weigh after the toilet, before eating, same time each day. Daily or weekly is fine.';
  const g = d.water || 0;
  $('#wl').textContent = r1(g * .25) + ' L'; $('#wgoal').textContent = 'of ' + t.water + ' L';
  $('#cups').innerHTML = Array.from({ length: Math.max(12, g) }, (_, i) => `<i class="${i < g ? 'f' : ''}"></i>`).join('');
}

function fillBodyForm(date) {
  const r = S.body[date] || {};
  $('#b_date').value = date;
  for (const [k] of BODY) $('#b_' + k).value = r[k] ?? '';
  $('#b_note').value = r.note ?? '';
  $('#bformh').textContent = S.body[date] ? 'Edit entry for ' + nice(date) : 'Log weight or measurements';
}

function renderProgress() {
  const p = P(), t = calc(), ws = weights(), sw = +p.start_weight || (ws[0]?.w ?? t.w), gw = +p.goal_weight || 0;
  const lost = sw - t.w, togo = gw ? t.w - gw : 0, rate = trend();
  let eta = '—';
  if (gw && togo <= 0 && ws.length) eta = 'Reached!';
  else if (rate && rate < -0.05 && togo > 0) { const d = new Date(); d.setDate(d.getDate() + Math.round(togo / -rate * 7)); eta = d.getDate() + ' ' + MON[d.getMonth()]; }
  $('#ptitle').textContent = ws.length ? (lost > 0.05 ? `Down ${r1(lost)} kg so far` : lost < -0.05 ? `Up ${r1(-lost)} kg so far` : 'Weight & body') : 'Log your first weigh-in';
  $('#kpis').innerHTML = [['Current', ws.length ? r1(t.w) + ' kg' : '—'], ['Change', ws.length ? (Math.abs(lost) < 0.05 ? '0 kg' : (lost > 0 ? '−' : '+') + r1(Math.abs(lost)) + ' kg') : '—', 1], ['To goal', gw ? r1(Math.max(0, togo)) + ' kg' : 'Set goal'], ['Goal date (trend)', eta]].map(([a, b, r]) => `<div><span>${a}</span><b class="${r ? 'red' : ''}">${b}</b></div>`).join('');
  $('#metric').innerHTML = BODY.map(([k, l]) => `<button data-metric="${k}" aria-pressed="${k === metric}">${l}</button>`).join('');
  const mr = trend(metric), unit = BODY.find(b => b[0] === metric)[2];
  $('#chartnote').textContent = mr === null ? 'Log at least 2 entries to see a trend.' : `Last 4 weeks: ${mr <= 0 ? 'down' : 'up'} ${Math.abs(r1(mr))} ${unit} per week.` + (metric === 'weight' ? ' A healthy fat-loss pace is 0.4–0.9 kg per week.' : '');
  drawChart();
  const keys = Object.keys(S.body).sort().reverse();
  $('#hist').innerHTML = keys.length ? keys.map(k => { const r = S.body[k]; return `<tr><td data-l="Date"><b>${nice(k)}</b>${r.note ? `<br><span class="small muted">${esc(r.note)}</span>` : ''}</td>${BODY.map(([b, l, u]) => `<td data-l="${l} (${u})">${r[b] ?? ''}</td>`).join('')}<td data-l=""><button data-bedit="${k}">Edit</button> <button class="x" data-bdel="${k}" aria-label="Delete ${nice(k)}">✕</button></td></tr>`; }).join('') : '<tr><td colspan="9" class="muted small">No entries yet.</td></tr>';
  const tgt = t.kcal, rows = [];
  for (let i = 13; i >= 0; i--) { const k = addDays(today(), -i); rows.push({ k, kc: totals(foods(k)).kc }); }
  const mx = Math.max(tgt * 1.3, ...rows.map(r => r.kc));
  $('#cbars').innerHTML = rows.map(r => `<div class="cbar"><span>${pk(r.k).getDate()} ${MON[pk(r.k).getMonth()]}</span><div class="t"><i class="${r.kc > tgt ? 'o' : ''}" style="width:${r.kc / mx * 100}%"></i><u style="left:${tgt / mx * 100}%"></u></div><span>${r.kc ? fmt(r.kc) : '–'}</span></div>`).join('');
}
function drawChart() {
  const svg = $('#chart'); const W = svg.clientWidth || 500, H = 260; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const pts = Object.keys(S.body).filter(k => S.body[k][metric] > 0).sort().map(k => ({ k, w: +S.body[k][metric] }));
  const gw = metric === 'weight' ? +P().goal_weight : 0;
  if (!pts.length) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="currentColor" opacity=".6" font-size="15">No entries yet</text>`; return; }
  const vals = [...pts.map(x => x.w), gw].filter(v => v > 0);
  const lo = Math.floor(Math.min(...vals) - 1), hi = Math.ceil(Math.max(...vals) + 1);
  const k0 = pts[0].k, span = Math.max(7, diffDays(k0, pts[pts.length - 1].k));
  const L = 40, R = W - 14, T = 14, B = H - 28;
  const x = k => L + diffDays(k0, k) / span * (R - L), y = v => T + (hi - v) / (hi - lo) * (B - T);
  let g = ''; const step = Math.max(1, Math.ceil((hi - lo) / 5));
  for (let v = lo; v <= hi; v += step) g += `<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".12"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${v}</text>`;
  if (gw > 0) g += `<line x1="${L}" x2="${R}" y1="${y(gw)}" y2="${y(gw)}" stroke="#1d7a4a" stroke-dasharray="6 5" stroke-width="2"/><text x="${R}" y="${y(gw) - 6}" text-anchor="end" font-size="12" fill="#1d7a4a" font-weight="700">Goal ${gw} kg</text>`;
  g += `<text x="${L}" y="${H - 6}" font-size="12" fill="currentColor" opacity=".6">${nice(k0)}</text><text x="${R}" y="${H - 6}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${nice(pts[pts.length - 1].k)}</text>`;
  g += `<polyline fill="none" stroke="#e23d28" stroke-width="3" stroke-linejoin="round" points="${pts.map(p => x(p.k) + ',' + y(p.w)).join(' ')}"/>` + pts.map(p => `<circle cx="${x(p.k)}" cy="${y(p.w)}" r="4" fill="#e23d28"><title>${nice(p.k)}: ${p.w}</title></circle>`).join('');
  svg.innerHTML = g;
}
new ResizeObserver(() => { if (tab === 'progress') drawChart(); }).observe($('#chart'));

function renderWorkout() {
  WQ = splitText($('#wq').value).map(parseEx);
  $('#wqpv').innerHTML = WQ.map(w => `<div class="pr"><span>${esc(w.name)}<small>${esc(wDesc(w))} · ${esc(w.muscle)}${w.as ? ' · assumed ' + esc(w.as) : ''}${w.known ? '' : ' · not recognised, general estimate'}</small></span><b>${fmt(w.kcal)} kcal</b></div>`).join('');
  $('#wqadd').disabled = !WQ.length; $('#wqadd').textContent = WQ.length ? `Add ${WQ.length} to ${cur === today() ? "today's" : nice(cur) + "'s"} log` : 'Add to workout log';
  const L = works(cur);
  const kc = L.reduce((a, w) => a + (+w.kcal || 0), 0), min = L.reduce((a, w) => a + (+w.minutes || 0), 0), sets = L.reduce((a, w) => a + (w.sets || 0), 0), vol = L.reduce((a, w) => a + (w.kg && w.sets && w.reps ? w.kg * w.sets * w.reps : 0), 0);
  $('#wsumh').textContent = (cur === today() ? "Today's" : nice(cur) + "'s") + ' workout';
  $('#wsum').innerHTML = [['Burned', fmt(kc) + ' kcal', 1], ['Time', Math.round(min) + ' min'], ['Sets', sets], ['Volume', fmt(vol) + ' kg']].map(([a, b, r]) => `<div><span>${a}</span><b class="${r ? 'red' : ''}">${b}</b></div>`).join('');
  $('#wlog').innerHTML = L.length ? L.map(w => {
    const o = orm(w), b = bestBefore(w.name, cur), pr = o && b && o > b + 0.01;
    return `<div class="pr" style="margin-bottom:6px"><span>${esc(w.name)}${pr ? ' <b style="color:var(--ok)">New best!</b>' : ''}<small>${esc(wDesc(w))}${w.kg && w.sets ? ' · volume ' + fmt(w.kg * w.sets * w.reps) + ' kg' : ''}${o ? ' · est. 1-rep max ' + r1(o) + ' kg' : ''}</small></span><span class="act"><b>${fmt(w.kcal)} kcal</b><button class="x" data-wdel="${w.id}" aria-label="Remove ${esc(w.name)}">✕</button></span></div>`;
  }).join('') : '<p class="small muted">Nothing logged yet for this day.</p>';
  const gs = [...new Set(L.map(w => w.muscle).filter(g => g && g !== 'Other'))];
  $('#wmus').textContent = gs.length ? 'Worked: ' + gs.join(', ') + '.' : '';

  const wd = pk(cur).getDay(), pl = SPLIT[wd], pe = day(cur).plan_ex || {};
  $('#wtitle').textContent = (cur === today() ? 'Today' : nice(cur)) + ': ' + pl.t;
  $('#wday').textContent = 'Suggested for ' + DAYN[wd] + ' · ' + pl.t;
  $('#exlist').innerHTML = pl.ex.map(([n, s, c], i) => { const e = pe[n] || {};
    return `<div class="ex"><input type="checkbox" id="ex${i}" data-ex="${i}" ${e.done ? 'checked' : ''}><label for="ex${i}">${esc(n)}<small>${esc(s)}</small></label>${c ? '<span></span>' : `<input type="number" step="0.5" inputmode="decimal" data-kg="${i}" placeholder="kg" value="${esc(e.kg || '')}" aria-label="Weight for ${esc(n)}">`}</div>`; }).join('');
  $('#weektbl').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(i => `<tr class="${i === wd ? 'now' : ''}"><td data-l="Day"><b>${DAYN[i]}</b></td><td data-l="Focus">${esc(SPLIT[i].t)}</td><td data-l="Exercises">${SPLIT[i].ex.map(e => esc(e[0]) + ' <span class="muted">' + esc(e[1]) + '</span>').join('<br>')}</td></tr>`).join('');
}

function mealCalc(text) {
  const items = splitText(text || '').map(parseFood);
  const T = items.filter(x => x.f).reduce((a, x) => (a.kc += x.f.kc * x.q, a.p += x.f.p * x.q, a), { kc: 0, p: 0 });
  return { items, T, bad: items.filter(x => !x.f).map(x => x.raw) };
}
function mealLine(text) { const { T, bad } = mealCalc(text); return `${fmt(T.kc)} kcal · ${Math.round(T.p)} g protein${bad.length ? ' · not recognised: ' + bad.join(', ') + ' (save it under My foods)' : ''}`; }
function renderDietTotals() {
  let kc = 0, p = 0; for (const m of plan()) { const { T } = mealCalc(m.text); kc += T.kc; p += T.p; }
  const t = calc();
  $('#dtot').innerHTML = `<span>Plan total: ${fmt(kc)} kcal</span><span>${Math.round(p)} g protein</span><span class="muted">Target: ${fmt(t.kcal)} kcal · ${t.protein} g</span>`;
}
function renderDiet() {
  $('#meals').innerHTML = plan().map((m, i) => `<div class="ml"><div class="hd">
      <input data-pm="${i}" data-f="time" value="${esc(m.time)}" aria-label="Time" placeholder="Time">
      <input data-pm="${i}" data-f="name" value="${esc(m.name)}" aria-label="Meal name" placeholder="Meal">
      <select data-pm="${i}" data-f="meal" aria-label="Log as">${MEALS.map(x => `<option ${x === m.meal ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
    <div><textarea data-pm="${i}" data-f="text" aria-label="Foods in ${esc(m.name)}" placeholder="e.g. 2 roti, 1 katori dal, salad">${esc(m.text)}</textarea>
      <div class="k" id="mk${i}">${esc(mealLine(m.text))}</div>
      <div class="act"><button class="go" data-plog="${i}">Log meal</button><button class="x" data-pdel="${i}">Remove</button></div></div></div>`).join('') || '<p class="muted small">No meals yet. Add one below.</p>';
  renderDietTotals();
}

function renderProfile() {
  const p = P();
  for (const f of ['name', 'sex', 'age', 'height_cm', 'start_weight', 'goal_weight', 'start_date', 'activity', 'kcal_target', 'protein_target']) {
    const el = $('#p_' + f); if (document.activeElement !== el) el.value = p[f] ?? (f === 'activity' ? '1.55' : f === 'sex' ? 'm' : '');
  }
  const t = calc();
  $('#acct').textContent = 'Logged in as ' + (user?.email || '') + '.';
  if (!t.complete) {
    $('#nums').innerHTML = ''; $('#tips').innerHTML = '<li>Fill in age, height and start weight to see your calorie burn, targets and tips.</li>';
  } else {
    const def = t.tdee - t.kcal, wkLoss = def * 7 / 7700;
    $('#nums').innerHTML = [['BMI', r1(t.bmi)], ['Burn at rest (BMR)', fmt(t.bmr)], ['Daily burn (TDEE)', fmt(t.tdee)], ['Calorie target', fmt(t.kcal)], ['Protein', t.protein + ' g'], ['Water', t.water + ' L']].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
    const tips = [];
    const cat = t.bmi < 18.5 ? 'underweight' : t.bmi < 23 ? 'in the healthy range for Asian adults (18.5–23)' : t.bmi < 25 ? 'overweight by Asian cut-offs (23–25)' : t.bmi < 30 ? 'in the overweight range' : 'in the obese range';
    tips.push(`Your BMI of ${r1(t.bmi)} is ${cat}. Waist size and strength tell you more than BMI: log your waist every 2 weeks.`);
    if (def > 50) tips.push(`Your target is about ${fmt(def)} kcal below what you burn: roughly ${r1(wkLoss)} kg of fat loss a week.` + (wkLoss > t.w * .01 ? ' That is faster than 1% of body weight a week; you may lose muscle, so consider eating 150–250 kcal more.' : ''));
    else if (def < -50) tips.push(`Your target is about ${fmt(-def)} kcal above what you burn, which suits building muscle. Aim to gain 0.25–0.5 kg a month to keep fat gain low.`);
    else tips.push('Your target is close to what you burn, so your weight should stay about the same.');
    if (t.kcal < t.floor) tips.push(`Your target is below ${t.floor} kcal. That makes it hard to get enough nutrients; raise it unless a doctor or dietitian set it.`);
    tips.push(`Aim for ${t.protein} g protein (${r1(t.protein / t.w)} g per kg). Get 25–40 g in each main meal: dal + curd, paneer, soya, eggs, chicken or whey.`);
    tips.push(`Drink about ${t.water} L water a day, more on gym days and in summer.`);
    const rate = trend();
    if (rate !== null && weights().length >= 5 && def > 50) {
      if (rate > -0.15) tips.push('Your weight has barely moved in 4 weeks. Check you are logging oil, ghee and snacks; if so, cut 150 kcal or add 2,000 steps a day.');
      else if (rate < -t.w * .012) tips.push('You are losing fast. Add 150–200 kcal (an extra roti or a banana) to protect muscle.');
    }
    tips.push('Fill half the plate with sabzi or salad, a quarter with protein, a quarter with roti or rice. Measure oil with a teaspoon.');
    tips.push('Sleep 7–8 hours. Short sleep raises hunger and makes any diet harder.');
    $('#tips').innerHTML = tips.map(x => `<li>${esc(x)}</li>`).join('');
  }
  $('#chked').innerHTML = checklist().map((c, i) => `<div class="edl"><span>${esc(c)}</span><button data-rmchk="${i}" aria-label="Remove ${esc(c)}">Remove</button></div>`).join('') || '<p class="small muted">No habits yet.</p>';
  $('#myfoods').innerHTML = S.custom.length ? S.custom.map(f => `<div class="edl"><span>${esc(f.name)} <span class="muted">(${esc(f.unit)}${f.grams ? ', ' + f.grams + ' g' : ''}: ${fmt(f.kcal)} kcal, ${r1(f.protein)} g protein)</span></span><button data-rmfood="${f.id}">Remove</button></div>`).join('') : '<p class="muted">Foods you save show up here and are recognised when you type them.</p>';
}

function renderOnboard() {
  const t = calc(), p = P(), ob = $('#onboard');
  const show = !t.complete;
  if (show && ob.hidden) {
    $('#ob_name').value = p.name || user?.user_metadata?.full_name || user?.user_metadata?.name || '';
    $('#ob_sex').value = p.sex || 'm'; $('#ob_age').value = p.age ?? ''; $('#ob_h').value = p.height_cm ?? '';
    $('#ob_w').value = p.start_weight ?? ''; $('#ob_g').value = p.goal_weight ?? ''; $('#ob_act').value = String(p.activity || 1.55);
  }
  ob.hidden = !show;
  let dismissed = false; try { dismissed = localStorage.getItem('gt-start-' + user.id) === '1'; } catch (e) {}
  const anyFood = Object.values(S.food).some(a => a.length), anyWork = Object.values(S.work).some(a => a.length);
  const anyMeas = Object.values(S.body).some(r => BODY.some(([k]) => k !== 'weight' && r[k] != null));
  const steps = [
    ['Log your first meal', 'Type what you ate, like “2 roti, 1 katori dal”.', anyFood, 'today', '#fq'],
    ['Log a workout', 'Type your sets, like “Leg press 100kg 4x10”.', anyWork, 'workout', '#wq'],
    ['Add body measurements', 'Waist, chest, arms… once a week is enough.', anyMeas, 'progress', '#b_waist'],
    ['Make your diet plan', 'Write your usual meals once, log them in one tap.', Array.isArray(p.diet_plan), 'diet', '#addmeal']
  ];
  $('#starter').hidden = show || dismissed;
  const left = steps.filter(x => !x[2]).length;
  $('#sth').textContent = left ? `Getting started · ${4 - left} of 4 done` : 'All set! You can hide this.';
  $('#steps').innerHTML = steps.map(([h, d, done, tb, f]) => `<li class="${done ? 'done' : ''}"><b>${h}</b><span class="small muted">${d}</span>${done ? '' : `<button data-go="${tb}" data-focus="${f}">Start</button>`}</li>`).join('');
}
$('#obform').addEventListener('submit', async e => {
  e.preventDefault();
  const age = num($('#ob_age').value), w = num($('#ob_w').value), g = num($('#ob_g').value);
  let h = num($('#ob_h').value);
  if (h != null && $('#ob_hu').value === 'ft') { const [ft, inch = '0'] = $('#ob_h').value.split('.'); h = Math.round(((+ft || 0) * 12 + (+inch || 0)) * 2.54); }
  const bad = [];
  if (!age || age < 10 || age > 100) bad.push('age (10–100)');
  if (!h || h < 100 || h > 250) bad.push('height');
  if (!w || w < 25 || w > 350) bad.push('current weight');
  if (g != null && (g < 25 || g > 350)) bad.push('goal weight');
  if (bad.length) { $('#obmsg').textContent = 'Please check: ' + bad.join(', ') + '.'; return; }
  $('#obmsg').textContent = '';
  const fields = { name: $('#ob_name').value.trim() || null, sex: $('#ob_sex').value, age, height_cm: h, start_weight: r1(w), goal_weight: g ? r1(g) : null, activity: +$('#ob_act').value, start_date: P().start_date || today() };
  try {
    await run(sb.from('profiles').update(fields).eq('id', user.id));
    Object.assign(S.profile, fields);
    if (!S.body[today()]?.weight) await saveBody(today(), { weight: r1(w) });
    const t = calc();
    toast(`Done! Your target: ${fmt(t.kcal)} kcal and ${t.protein} g protein a day.`);
    renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {}
});
$('#ob_hu').addEventListener('change', e => { $('#ob_h').placeholder = e.target.value === 'ft' ? '5.7' : '170'; $('#ob_h').step = e.target.value === 'ft' ? '0.01' : '1'; });
$('#stclose').onclick = () => { try { localStorage.setItem('gt-start-' + user.id, '1'); } catch (e) {} $('#starter').hidden = true; };

function applyTheme(t) {
  try { if (t) localStorage.setItem('gt-theme', t); t = localStorage.getItem('gt-theme') || 'auto'; } catch (e) { t = t || 'auto'; }
  if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  document.querySelectorAll('[data-theme-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.themeSet === t));
}

function renderCopyY() {
  const y = addDays(cur, -1);
  $('#copyy').hidden = !(foods(cur).length === 0 && foods(y).length > 0);
}

function renderAll() { renderCopyY(); renderHeader(); renderQuick(); renderLog(); renderChecklist(); renderBodyToday(); renderWorkout(); renderDiet(); renderProfile(); if (tab === 'progress') renderProgress(); }

// =============== actions ===============
const TABS = ['today', 'progress', 'workout', 'diet', 'profile'];
function setTab(t) {
  if (!TABS.includes(t)) t = 'today';
  tab = t;
  document.querySelectorAll('nav [data-tab]').forEach(b => { const on = b.dataset.tab === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  document.querySelectorAll('section.tab').forEach(s => s.classList.toggle('on', s.id === t));
  if (t === 'progress') { if (!$('#b_date').value) fillBodyForm(today()); renderProgress(); }
  if (location.hash.slice(1) !== t) history.replaceState(null, '', '#' + t);
}
async function setDate(k) {
  cur = k > today() ? today() : k;
  try { await ensureDay(cur); } catch (e) {}
  renderAll();
}
function defMeal() { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 18 ? 'Snack' : 'Dinner'; }

$('#qm').innerHTML = MEALS.map(m => `<option>${m}</option>`).join(''); $('#qm').value = defMeal();
$('#fqex').innerHTML = ['2 rotis, 1 katori dal, 100g paneer', '1 scoop protein, 1 banana', '2 eggs, 2 slices brown bread, 1 glass milk'].map(x => `<button data-fqex="${esc(x)}">${esc(x)}</button>`).join('');
$('#wqex').innerHTML = ['Dumbbell press 10kg 3x12', 'Leg press 100kg 4x10', 'Treadmill 20 min'].map(x => `<button data-wqex="${esc(x)}">${esc(x)}</button>`).join('');
$('#prev').onclick = () => setDate(addDays(cur, -1));
$('#next').onclick = () => setDate(addDays(cur, 1));
$('#gotoday').onclick = () => setDate(today());
$('#dlabel').onclick = () => { const p = $('#pickdate'); try { p.showPicker(); } catch (e) { p.focus(); p.click(); } };
$('#pickdate').addEventListener('change', e => { if (e.target.value) setDate(e.target.value); });
$('#fq').addEventListener('input', renderQuick); $('#qm').addEventListener('change', renderQuick);
$('#wq').addEventListener('input', renderWorkout);
$('#fqest').onclick = estimateUnknown;
document.querySelector('nav [role=tablist]').addEventListener('keydown', e => {
  const i = TABS.indexOf(tab), n = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: TABS.length - 1 - i }[e.key];
  if (n === undefined) return; e.preventDefault();
  const t = TABS[(i + n + TABS.length) % TABS.length]; setTab(t); $('#t-' + t).focus();
});
$('#copyy').onclick = async () => {
  const y = addDays(cur, -1), rows = foods(y); if (!rows.length) return;
  $('#copyy').disabled = true;
  try { await addFoodRows(cur, rows.map(r => ({ f: { n: r.name, u: r.unit, kc: +r.kcal, p: +r.protein, c: +r.carbs, f: +r.fat }, q: +r.qty, meal: r.meal, src: 'copied' }))); toast(rows.length + ' items copied from ' + nice(y)); renderLog(); renderHeader(); renderChecklist(); renderOnboard(); } catch (e) {}
  $('#copyy').disabled = false;
};

$('#fqadd').onclick = async () => {
  const ok = FQ.filter(x => x.f); if (!ok.length) return;
  const b = $('#fqadd'); b.disabled = true;
  try {
    await addFoodRows(cur, ok.map(x => ({ f: x.f, q: x.q, meal: $('#qm').value, src: x.src })));
    $('#fq').value = FQ.filter(x => !x.f).map(x => x.raw).join(', ');
    toast(ok.length + ' added'); renderOnboard(); renderQuick(); renderHeader(); renderLog(); renderChecklist();
  } catch (e) { b.disabled = false; }
};
$('#wqadd').onclick = async () => {
  if (!WQ.length) return;
  const rows = WQ.map(({ raw, as, known, ...w }) => ({ ...w, user_id: user.id, date: cur }));
  $('#wqadd').disabled = true;
  try { const data = await run(sb.from('workouts').insert(rows).select()); (S.work[cur] ||= []).push(...data); $('#wq').value = ''; toast('Workout saved'); renderOnboard(); renderWorkout(); renderHeader(); renderChecklist(); }
  catch (e) { $('#wqadd').disabled = false; }
};
$('#cfadd').onclick = async () => {
  const name = $('#cfn').value.trim(), kcal = num($('#cfk').value);
  if (!name || kcal == null) { toast('Add at least a name and calories', true); return; }
  const row = { user_id: user.id, name: name.slice(0, 80), unit: $('#cfu').value.trim().slice(0, 40) || '1 serving', grams: num($('#cfg').value), kcal, protein: num($('#cfp').value) || 0, carbs: num($('#cfc').value) || 0, fat: num($('#cff').value) || 0 };
  try {
    const data = await run(sb.from('custom_foods').insert(row).select().single());
    S.custom.unshift(data);
    ['#cfn', '#cfu', '#cfg', '#cfk', '#cfp', '#cfc', '#cff'].forEach(s => $(s).value = '');
    toast('Saved. Type its name to log it.'); renderQuick(); renderProfile(); renderDiet();
  } catch (e) {}
};
async function saveTodayWeight() {
  const v = num($('#wt').value);
  if (v != null && (v < 25 || v > 350)) { toast('That weight looks off', true); return; }
  try { await saveBody(cur, { weight: v == null ? null : r1(v) }); toast('Weight saved'); renderBodyToday(); renderHeader(); renderProfile(); if (tab === 'progress') renderProgress(); } catch (e) {}
}
$('#wtsave').onclick = saveTodayWeight;
$('#wt').addEventListener('keydown', e => { if (e.key === 'Enter') saveTodayWeight(); });
$('#wplus').onclick = () => { editDaily(cur, d => d.water = (d.water || 0) + 1); renderBodyToday(); renderChecklist(); };
$('#wminus').onclick = () => { editDaily(cur, d => d.water = Math.max(0, (d.water || 0) - 1)); renderBodyToday(); renderChecklist(); };
$('#b_date').addEventListener('change', e => { if (e.target.value) fillBodyForm(e.target.value > today() ? today() : e.target.value); });
$('#bsave').onclick = async () => {
  const date = $('#b_date').value || today();
  const f = {}; for (const [k] of BODY) f[k] = num($('#b_' + k).value); f.note = $('#b_note').value.trim() || null;
  if (f.weight != null && (f.weight < 25 || f.weight > 350)) { toast('That weight looks off', true); return; }
  try { await saveBody(date, f); toast('Entry saved for ' + nice(date)); renderOnboard(); fillBodyForm(date); renderProgress(); renderBodyToday(); renderHeader(); renderProfile(); } catch (e) {}
};
$('#addchk').onclick = () => { const v = $('#newchk').value.trim(); if (!v) return; const c = checklist(); if (!c.includes(v)) editProfile({ checklist: [...c, v] }); $('#newchk').value = ''; renderChecklist(); renderProfile(); };
$('#newchk').addEventListener('keydown', e => { if (e.key === 'Enter') $('#addchk').click(); });
$('#addmeal').onclick = () => { editProfile({ diet_plan: [...plan(), { time: '', name: 'New meal', meal: 'Snack', text: '' }] }); renderDiet(); };
$('#resetplan').onclick = () => { editProfile({ diet_plan: SAMPLE_PLAN.map(m => ({ ...m })) }); renderDiet(); toast('Sample plan loaded. Edit it to suit you.'); };
$('#hconvb').onclick = () => { const ft = num($('#hft').value) || 0, inch = num($('#hin').value) || 0; if (!ft && !inch) return; const cm = Math.round((ft * 12 + inch) * 2.54); $('#p_height_cm').value = cm; editProfile({ height_cm: cm }); renderAll(); };
$('#copyall').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify({ profile: S.profile, custom_foods: S.custom, body: S.body, food: S.food, workouts: S.work, daily: S.daily }, null, 1)); $('#copymsg').textContent = 'Copied.'; } catch (e) { $('#copymsg').textContent = 'Copy was blocked by the browser.'; } };
const PNUM = ['age', 'height_cm', 'start_weight', 'goal_weight', 'activity', 'kcal_target', 'protein_target'];
for (const f of ['name', 'sex', 'age', 'height_cm', 'start_weight', 'goal_weight', 'start_date', 'activity', 'kcal_target', 'protein_target'])
  $('#p_' + f).addEventListener('change', e => { const v = e.target.value; editProfile({ [f]: PNUM.includes(f) ? num(v) : (v || null) }); renderAll(); });

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const ds = b.dataset;
  if (ds.tab) { setTab(ds.tab); if (b.closest('nav')) window.scrollTo({ top: document.querySelector('header').offsetHeight - 10, behavior: 'smooth' }); }
  else if (ds.go) { setTab(ds.go); const f = $(ds.focus); if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => f.focus({ preventScroll: true }), 300); } }
  else if (ds.themeSet) applyTheme(ds.themeSet);
  else if (ds.fqex !== undefined) { const t = $('#fq'); t.value = (t.value.trim() ? t.value.trim() + ', ' : '') + ds.fqex; renderQuick(); }
  else if (ds.wqex !== undefined) { const t = $('#wq'); t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + ds.wqex; renderWorkout(); }
  else if (ds.manual !== undefined) { const it = FQ[+ds.manual]; const det = $('#today details'); det.open = true; $('#cfn').value = it ? cap(it.name || it.raw) : ''; $('#cfk').focus(); det.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  else if (ds.fdel) { const id = +ds.fdel; try { await run(sb.from('food_logs').delete().eq('id', id)); S.food[cur] = foods(cur).filter(f => f.id !== id); renderLog(); renderHeader(); renderChecklist(); } catch (err) {} }
  else if (ds.fq) { const r = foods(cur).find(f => f.id === +ds.fq); if (!r) return; const q = Math.max(0.5, r1(+r.qty + +ds.d)); try { await run(sb.from('food_logs').update({ qty: q }).eq('id', r.id)); r.qty = q; renderLog(); renderHeader(); renderChecklist(); } catch (err) {} }
  else if (ds.wdel) { const id = +ds.wdel; try { await run(sb.from('workouts').delete().eq('id', id)); S.work[cur] = works(cur).filter(w => w.id !== id); renderWorkout(); renderHeader(); renderChecklist(); } catch (err) {} }
  else if (ds.metric) { metric = ds.metric; renderProgress(); }
  else if (ds.bedit) { fillBodyForm(ds.bedit); $('#bformh').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (ds.bdel) { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Delete?'; setTimeout(() => { b.dataset.sure = ''; b.textContent = '✕'; }, 3000); return; }
    try { await deleteBody(ds.bdel); renderProgress(); renderBodyToday(); renderHeader(); if ($('#b_date').value === ds.bdel) fillBodyForm(ds.bdel); } catch (err) {} }
  else if (ds.plog !== undefined) { const m = plan()[+ds.plog]; const { items } = mealCalc(m.text); const ok = items.filter(x => x.f); if (!ok.length) { toast('Nothing recognised in this meal', true); return; }
    try { await addFoodRows(cur, ok.map(x => ({ f: x.f, q: x.q, meal: m.meal || 'Other', src: x.src }))); b.textContent = 'Logged ✓'; toast(`${m.name || 'Meal'} logged for ${nice(cur)}`); renderHeader(); renderLog(); renderChecklist(); } catch (err) {} }
  else if (ds.pdel !== undefined) { editProfile({ diet_plan: plan().filter((_, i) => i !== +ds.pdel) }); renderDiet(); }
  else if (ds.rmchk !== undefined) { editProfile({ checklist: checklist().filter((_, i) => i !== +ds.rmchk) }); renderChecklist(); renderProfile(); }
  else if (ds.rmfood) { const id = +ds.rmfood; try { await run(sb.from('custom_foods').delete().eq('id', id)); S.custom = S.custom.filter(f => f.id !== id); renderProfile(); renderQuick(); renderDiet(); } catch (err) {} }
});
document.addEventListener('change', e => {
  const ds = e.target.dataset;
  if (ds.chk !== undefined) { const it = checklist()[+ds.chk]; editDaily(cur, d => { d.checks = { ...(d.checks || {}), [it]: e.target.checked }; }); renderChecklist(); }
  else if (ds.ex !== undefined) { const n = SPLIT[pk(cur).getDay()].ex[+ds.ex][0]; editDaily(cur, d => { d.plan_ex = { ...(d.plan_ex || {}), [n]: { ...(d.plan_ex?.[n] || {}), done: e.target.checked } }; }); }
  else if (ds.kg !== undefined) { const n = SPLIT[pk(cur).getDay()].ex[+ds.kg][0]; editDaily(cur, d => { d.plan_ex = { ...(d.plan_ex || {}), [n]: { ...(d.plan_ex?.[n] || {}), kg: num(e.target.value) } }; }); }
  else if (ds.pm !== undefined && ds.f === 'meal') { const p = plan().map(m => ({ ...m })); p[+ds.pm].meal = e.target.value; editProfile({ diet_plan: p }); }
});
document.addEventListener('input', e => {
  const ds = e.target.dataset;
  if (ds.pm !== undefined && ds.f !== 'meal') {
    const i = +ds.pm, p = plan().map(m => ({ ...m })); p[i][ds.f] = e.target.value; editProfile({ diet_plan: p });
    if (ds.f === 'text') { $('#mk' + i).textContent = mealLine(e.target.value); renderDietTotals(); }
  }
});
addEventListener('hashchange', () => { if (user) setTab(location.hash.slice(1)); });

// =============== start ===============
(async function boot() {
  applyTheme();
  if (!window.supabase || !cfg.SUPABASE_URL || /YOUR-/.test(cfg.SUPABASE_URL + cfg.SUPABASE_ANON_KEY)) { $('#setup').hidden = false; return; }
  sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  $('#google').hidden = cfg.GOOGLE_LOGIN === false;
  $('#ordiv').hidden = $('#google').hidden;
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') { recovering = true; $('#auth').hidden = false; $('#app').hidden = true; $('#authform').hidden = true; $('#resetform').hidden = false; return; }
    setTimeout(() => handleSession(session), 0);
  });
  const { data: { session } } = await sb.auth.getSession();
  handleSession(session);
})();
}
