/* Profiles and progress, stored only in this browser (localStorage). No accounts, no server. */

function todayKey(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function dayKeyOffset(n) { const d = new Date(); d.setDate(d.getDate() + n); return todayKey(d); }

function levelInfo(xp) {
  let lvl = 1, acc = 0, need = 100;
  while (xp >= acc + need) { acc += need; lvl++; need = 100 + (lvl - 1) * 50; }
  return { lvl, into: xp - acc, need };
}

function leagueFor(trophies) {
  let cur = LEAGUES[0], next = null;
  for (let i = 0; i < LEAGUES.length; i++) {
    if (trophies >= LEAGUES[i].min) { cur = LEAGUES[i]; next = LEAGUES[i + 1] || null; }
  }
  return { cur, next };
}

const Store = (() => {
  const KEY = 'lastiply.v1';
  let data = null;

  function load() {
    try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { data = null; }
    if (!data || !Array.isArray(data.profiles)) data = { profiles: [], activeId: null, settings: {} };
    data.settings = Object.assign({ sfx: true, music: true }, data.settings || {});
    data.profiles.forEach(migrate);
  }

  function migrate(p) {
    const defaults = { xp: 0, flakes: 50, trophies: 0, gifts: 0, facts: {}, passed: {}, history: [], days: {},
      streak: { count: 0, last: null }, blitzBest: 0, mission: { day: null, done: 0, claimed: false },
      goal: 30, unlockAll: false, owned: [] };
    for (const k in defaults) if (p[k] === undefined) p[k] = defaults[k];
    if (!p.owned.includes(p.hero)) p.owned.push(p.hero);
  }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked */ } }

  function newProfile(name, hero) {
    const p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, hero, created: Date.now() };
    migrate(p);
    data.profiles.push(p);
    data.activeId = p.id;
    save();
    return p;
  }

  function deleteProfile(id) {
    data.profiles = data.profiles.filter(p => p.id !== id);
    if (data.activeId === id) data.activeId = data.profiles[0] ? data.profiles[0].id : null;
    save();
  }

  function resetProfile(p) {
    const keep = { id: p.id, name: p.name, hero: p.hero, created: p.created };
    for (const k of Object.keys(p)) delete p[k];
    Object.assign(p, keep, { owned: [keep.hero] });
    migrate(p);
    save();
  }

  // Daily bookkeeping: streak, time practiced, daily mission.
  function today(p) {
    const k = todayKey();
    if (!p.days[k]) p.days[k] = { secs: 0, answers: 0, right: 0 };
    if (p.mission.day !== k) p.mission = { day: k, done: 0, claimed: false };
    return p.days[k];
  }

  function logAnswer(p, ok, ms) {
    const d = today(p);
    d.answers++; if (ok) d.right++;
    d.secs += Math.min(ms, 20000) / 1000;
    if (ok) p.mission.done++;
    const k = todayKey();
    if (p.streak.last !== k) {
      p.streak.count = p.streak.last === dayKeyOffset(-1) ? p.streak.count + 1 : 1;
      p.streak.last = k;
    }
  }

  function streakAlive(p) {
    return p.streak.last === todayKey() || p.streak.last === dayKeyOffset(-1) ? p.streak.count : 0;
  }

  return {
    load, save, newProfile, deleteProfile, resetProfile, today, logAnswer, streakAlive,
    get data() { return data; },
    get profile() { return data.profiles.find(p => p.id === data.activeId) || null; },
    setActive(id) { data.activeId = id; save(); },
  };
})();
