/* Learning engine: per-fact mastery (accuracy + speed) and adaptive question selection. */

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function weightedPick(items, wfn) {
  const ws = items.map(wfn), total = ws.reduce((s, w) => s + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
const ONE_TO_TEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const Engine = {
  FAST_MS: 3500,   // a correct answer this fast means the fact is memorised, not counted
  OK_MS: 7000,

  key(a, b) { return a + 'x' + b; },

  fact(p, a, b) { return p.facts[this.key(a, b)] || { lvl: 0, seen: 0, right: 0, ms: 0 }; },

  // Mastery level 0..5. Fast + correct climbs quickly, slow + correct climbs slowly, wrong drops.
  record(p, a, b, ok, ms) {
    const upd = (x, y) => {
      const k = this.key(x, y);
      const f = p.facts[k] || { lvl: 0, seen: 0, right: 0, ms: 0 };
      f.seen++;
      if (ok) { f.right++; f.lvl = Math.min(5, f.lvl + (ms < this.FAST_MS ? 1 : ms < this.OK_MS ? 0.5 : 0.25)); }
      else f.lvl = Math.max(0, f.lvl - 1.5);
      f.ms = f.ms ? Math.round(f.ms * 0.7 + ms * 0.3) : ms;
      f.last = Date.now();
      p.facts[k] = f;
    };
    upd(a, b);
    if (a !== b) upd(b, a); // 3 × 7 and 7 × 3 are the same fact
  },

  weight(p, a, b) {
    const f = this.fact(p, a, b);
    return Math.pow(6 - f.lvl, 2) + (f.seen ? 0 : 4);
  },

  q(a, b) {
    const flip = a !== b && Math.random() < 0.5;
    return { a, b, x: flip ? b : a, y: flip ? a : b, ans: a * b };
  },

  practice(p, t, n = 10) {
    const out = []; let prev = null;
    for (let i = 0; i < n; i++) {
      const b = weightedPick(ONE_TO_TEN.filter(x => x !== prev), b => this.weight(p, t, b));
      out.push(this.q(t, b)); prev = b;
    }
    return out;
  },

  // Exam: every fact of the table once, plus the 2 weakest again. 12 questions.
  exam(p, t) {
    const qs = shuffle(ONE_TO_TEN.slice()).map(b => this.q(t, b));
    const weak = ONE_TO_TEN.slice().sort((x, y) => this.fact(p, t, x).lvl - this.fact(p, t, y).lvl).slice(0, 2);
    weak.forEach(b => qs.splice(5 + Math.floor(Math.random() * (qs.length - 5)), 0, this.q(t, b)));
    return qs;
  },

  grand(p) {
    const out = [], seen = new Set();
    while (out.length < 20) {
      const a = 2 + Math.floor(Math.random() * 8);
      const b = weightedPick([2, 3, 4, 5, 6, 7, 8, 9], b => this.weight(p, a, b));
      const k = Math.min(a, b) + 'x' + Math.max(a, b);
      if (seen.has(k) && seen.size < 30) continue;
      seen.add(k); out.push(this.q(a, b));
    }
    return out;
  },

  blitzNext(p) {
    const tables = this.unlockedTables(p);
    const a = tables[Math.floor(Math.random() * tables.length)];
    return this.q(a, weightedPick(ONE_TO_TEN, b => this.weight(p, a, b)));
  },

  unlockedTables(p) {
    if (p.unlockAll) return TABLE_ORDER.slice();
    const out = [];
    for (const t of TABLE_ORDER) { out.push(t); if (!p.passed[t]) break; }
    return out;
  },
  isUnlocked(p, t) { return t === 'grand' ? this.grandUnlocked(p) : this.unlockedTables(p).includes(t); },
  grandUnlocked(p) { return p.unlockAll || TABLE_ORDER.every(t => p.passed[t]); },
  nextTable(p) { return TABLE_ORDER.find(t => !p.passed[t]); },

  tableMastery(p, t) {
    return ONE_TO_TEN.reduce((s, b) => s + this.fact(p, t, b).lvl, 0) / 50;
  },
  masteredCount(p) {
    let n = 0;
    for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) if (this.fact(p, a, b).lvl >= 4) n++;
    return n;
  },
  weakest(p, n = 6) {
    const list = [];
    for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) {
      const f = this.fact(p, a, b);
      if (f.seen) list.push({ a, b, lvl: f.lvl, acc: f.right / f.seen });
    }
    return list.filter(x => x.lvl < 4).sort((x, y) => x.lvl - y.lvl || x.acc - y.acc).slice(0, n);
  },

  rollHero(p, kind) {
    const odds = GIFT_ODDS[kind] || GIFT_ODDS.normal;
    const pool = r => HEROES.filter(h => h.rarity === r && !h.special && !p.owned.includes(h.id));
    const rs = Object.keys(odds).filter(r => pool(r).length);
    if (!rs.length) return null;
    const c = pool(weightedPick(rs, r => odds[r]));
    return c[Math.floor(Math.random() * c.length)];
  },
};
