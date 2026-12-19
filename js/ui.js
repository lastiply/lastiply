/* Screens and game flow. */
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), overlay = $('#overlay');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = () => Store.profile;
const heroById = id => HEROES.find(h => h.id === id) || HEROES[0];
const islandOf = t => t === 'grand' ? GRAND : ISLANDS[t];
const tableLabel = t => t === 'grand' ? 'Grand Exam' : '× ' + t;
const newYear = () => { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); };

let S = null; // active quiz session

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200);
}

function starsHtml(n, max = 3) {
  let s = ''; for (let i = 0; i < max; i++) s += `<span class="${i < n ? 'on' : 'off'}">★</span>`;
  return `<span class="stars">${s}</span>`;
}

function heroAvatar(h, cls = '') {
  return `<span class="avatar ${cls}" style="--rc:${RARITY[h.rarity].color}">${h.emoji}</span>`;
}

/* ---------------- navigation ---------------- */

function go(name, arg) {
  closeOverlay();
  stopQuizTimers();
  app.className = 'screen-' + name;
  const r = { profiles: renderProfiles, home: renderHome, island: renderIsland, heroes: renderHeroes,
    shop: renderShop, parents: renderParents, blitz: renderBlitzIntro }[name];
  r(arg);
  window.scrollTo(0, 0);
}

function topbar() {
  const p = P(), L = levelInfo(p.xp), h = heroById(p.hero);
  return `<header class="topbar">
    <button class="me" data-act="profiles" aria-label="Switch player">
      ${heroAvatar(h)}
      <span class="me-info"><span class="me-name">${esc(p.name)}</span>
      <span class="lvl"><b>Lv ${L.lvl}</b><span class="bar"><i style="width:${(L.into / L.need * 100).toFixed(1)}%"></i></span></span></span>
    </button>
    <div class="pill" title="Trophies">🏆 <b>${p.trophies}</b></div>
    <div class="pill" title="Snowflakes">❄️ <b>${p.flakes}</b></div>
  </header>`;
}

function navbar(active) {
  const items = [['home', '🗺️', 'Map'], ['blitz', '⚡', 'Blitz'], ['heroes', '🦸', 'Heroes'], ['shop', '🎁', 'Shop']];
  return `<nav class="nav">
    ${items.map(([k, i, l]) => `<button class="${k === active ? 'on' : ''}" data-act="nav" data-to="${k}"><span>${i}</span>${l}</button>`).join('')}
    <button class="hold" data-hold="parents" aria-label="Parents: press and hold"><span>🔒</span>Parents<i class="holdfill"></i></button>
  </nav>`;
}

/* ---------------- profiles ---------------- */

function renderProfiles() {
  const d = Store.data, starters = HEROES.filter(h => h.rarity === 'common').slice(0, 6);
  app.innerHTML = `
    <div class="logo"><span class="logo-x">×</span>Lastiply<small>Times-Table Winter Quest</small></div>
    ${d.profiles.length ? `<h2 class="h">Who's playing?</h2>
      <div class="plist">${d.profiles.map(p => {
        const h = heroById(p.hero);
        return `<button class="pcard" data-act="pick" data-id="${p.id}">${heroAvatar(h, 'lg')}<b>${esc(p.name)}</b><small>🏆 ${p.trophies}</small></button>`;
      }).join('')}</div>` : `<p class="intro">Explore 10 frozen islands, beat the exams, collect heroes and celebrate every win with fireworks! 🎆</p>`}
    <form class="card newp" data-form="newp">
      <h2 class="h">${d.profiles.length ? 'New player' : 'Create your player'}</h2>
      <input name="name" maxlength="14" placeholder="Your name" autocomplete="off" required>
      <p class="sub">Pick your first hero</p>
      <div class="starters">${starters.map((h, i) => `<label><input type="radio" name="hero" value="${h.id}" ${i === 0 ? 'checked' : ''}>${heroAvatar(h, 'lg')}<small>${h.name}</small></label>`).join('')}</div>
      <button class="btn gold big" type="submit">Let's go! 🚀</button>
    </form>`;
}

/* ---------------- home / map ---------------- */

function renderHome() {
  const p = P(); Store.today(p);
  const { cur, next } = leagueFor(p.trophies);
  const next_t = Engine.nextTable(p), m = p.mission, streak = Store.streakAlive(p);
  const lgPct = next ? (p.trophies - cur.min) / (next.min - cur.min) * 100 : 100;

  const islands = TABLE_ORDER.map((t, i) => {
    const I = ISLANDS[t], locked = !Engine.isUnlocked(p, t), pass = p.passed[t];
    return `<button class="isl ${locked ? 'locked' : ''} ${t === next_t && !locked ? 'current' : ''} ${i % 2 ? 'r' : 'l'}" data-act="island" data-t="${t}" style="--c:${I.color}">
      <span class="isl-bubble"><span class="isl-icon">${locked ? '🔒' : I.icon}</span><b class="isl-num">×${t}</b></span>
      <span class="isl-text"><b>${I.name}</b>${pass ? starsHtml(pass.stars) : locked ? '<small>Locked</small>' : '<small class="go">▶ Play</small>'}</span>
    </button>`;
  }).join('');
  const gLocked = !Engine.grandUnlocked(p);

  app.innerHTML = `${topbar()}
    <div class="row2">
      <div class="card league"><span class="lg-icon">${cur.icon}</span><div><b>${cur.name}</b>
        <span class="bar gold"><i style="width:${lgPct}%"></i></span><small>${next ? `${next.min - p.trophies} 🏆 to ${next.name}` : 'Top league!'}</small></div></div>
      <div class="card streak ${streak ? 'hot' : ''}"><span>🔥</span><b>${streak}</b><small>day${streak === 1 ? '' : 's'}</small></div>
    </div>
    ${p.gifts > 0 ? `<button class="card giftbar" data-act="openGift" data-kind="normal"><span class="wob">🎁</span><b>You have ${p.gifts} gift${p.gifts > 1 ? 's' : ''}!</b><span class="btn gold sm">Open</span></button>` : ''}
    <div class="card mission">
      <div class="mhead"><b>🎄 Daily Mission</b><small>${Math.min(m.done, p.goal)}/${p.goal} right answers</small></div>
      <span class="bar green"><i style="width:${Math.min(100, m.done / p.goal * 100)}%"></i></span>
      ${m.claimed ? '<small class="done">✅ Done! A new mission arrives tomorrow.</small>'
        : m.done >= p.goal ? '<button class="btn gold sm" data-act="claimMission">Claim 100 ❄️</button>'
        : '<small>Reward: 100 ❄️ snowflakes</small>'}
    </div>
    <div class="map">
      ${islands}
      <button class="isl castle ${gLocked ? 'locked' : 'current'}" data-act="island" data-t="grand" style="--c:${GRAND.color}">
        <span class="isl-bubble"><span class="isl-icon">${gLocked ? '🔒' : GRAND.icon}</span></span>
        <span class="isl-text"><b>${GRAND.name}</b>${p.grandPassed ? starsHtml(p.grandPassed.stars) : '<small>Grand Exam · free Mega Santa</small>'}</span>
      </button>
    </div>
    ${navbar('home')}`;
}

/* ---------------- island ---------------- */

function renderIsland(t) {
  const p = P(), I = islandOf(t), grand = t === 'grand';
  if (!Engine.isUnlocked(p, t)) {
    toast(grand ? 'Pass all 10 island exams to open the castle!' : 'Pass the exam on the island before to unlock this one!');
    return renderHome();
  }
  const pass = grand ? p.grandPassed : p.passed[t];
  const chips = grand ? '' : `<div class="chips">${ONE_TO_TEN.map(b => {
    const f = Engine.fact(p, t, b);
    return `<span class="chip m${Math.floor(f.lvl)}">${t}×${b}</span>`;
  }).join('')}</div><small class="legend">Facts turn green when you know them fast ⚡</small>`;
  const mastery = grand ? Engine.masteredCount(p) : Math.round(Engine.tableMastery(p, t) * 100);

  app.innerHTML = `
    <div class="ihead" style="--c:${I.color}">
      <button class="back" data-act="nav" data-to="home">‹</button>
      <span class="ibig">${I.icon}</span>
      <h1 class="outline">${I.name}</h1>
      <div class="itable">${grand ? 'ALL TABLES' : '× ' + t + ' TABLE'}</div>
      ${pass ? `<div>${starsHtml(pass.stars)}</div>` : ''}
    </div>
    <div class="card tip"><b>💡 Secret trick</b><p>${I.tip}</p></div>
    <div class="card">
      <div class="mhead"><b>Mastery</b><small>${grand ? mastery + ' / 100 facts' : mastery + '%'}</small></div>
      <span class="bar green"><i style="width:${grand ? mastery : mastery}%"></i></span>
      ${chips}
    </div>
    <div class="actions">
      ${grand ? '' : `<button class="btn green big" data-act="start" data-mode="practice" data-t="${t}">🎯 Practice<small>10 questions · no timer</small></button>`}
      <button class="btn gold big" data-act="start" data-mode="${grand ? 'grand' : 'exam'}" data-t="${t}">🏆 ${grand ? 'Grand Exam' : 'Take the Exam'}<small>${grand ? '20' : '12'} questions · 3 ❤️ · ${grand ? 12 : 15}s each</small></button>
    </div>`;
}

/* ---------------- quiz ---------------- */

function startQuiz(mode, t) {
  Sound.stopVictory();
  const p = P();
  if (t !== 'grand') t = +t;
  S = { mode, t, i: 0, input: '', right: 0, wrong: 0, hearts: 3, combo: 0, bestCombo: 0, xp: 0, flakes: 0,
    missed: [], locked: false, t0: 0, timers: [], requeued: 0 };
  if (mode === 'practice') S.qs = Engine.practice(p, t, 10);
  else if (mode === 'exam') S.qs = Engine.exam(p, t);
  else if (mode === 'grand') S.qs = Engine.grand(p);
  else if (mode === 'blitz') { S.qs = [Engine.blitzNext(p)]; S.endAt = Date.now() + 60000; }
  S.limit = mode === 'exam' ? 15000 : mode === 'grand' ? 12000 : 0;
  if (mode === 'exam' || mode === 'grand') Sound.prepareVictory(); // song ready the moment they pass

  const modeLabel = { practice: 'Practice', exam: 'Exam', grand: 'Grand Exam', blitz: 'Blizzard Blitz' }[mode];
  app.className = 'screen-quiz';
  closeOverlay();
  app.innerHTML = `<div class="quiz mode-${mode}">
    <div class="qhead">
      <button class="x" data-act="quit" aria-label="Quit">✕</button>
      <div class="qprog"><i id="qbar"></i></div>
      <div class="qstat" id="qstat"></div>
    </div>
    <div class="qmode">${modeLabel}${t && mode !== 'blitz' ? ' · ' + tableLabel(t) : ''}</div>
    <div class="qcard" id="qcard">
      <div class="qtext" id="qtext"></div>
      <div class="qans" id="qans"></div>
      <div class="qtimer"><i id="qtimer"></i></div>
    </div>
    <div class="qfeed" id="qfeed"></div>
    <div class="pad" id="pad">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-key="${n}">${n}</button>`).join('')}
      <button data-key="del" class="del" aria-label="Delete">⌫</button>
      <button data-key="0">0</button>
      <button data-key="ok" class="ok" aria-label="Check">✔</button>
    </div>
  </div>`;
  if (mode === 'blitz') S.timers.push(setInterval(blitzTick, 250));
  showQ();
}

function stopQuizTimers() {
  if (!S) return;
  S.timers.forEach(id => { clearInterval(id); clearTimeout(id); });
  S.timers = [];
  clearTimeout(S.qTimeout);
}

function cur() { return S.qs[S.i]; }

function updateStat() {
  const st = $('#qstat'); if (!st) return;
  if (S.mode === 'exam' || S.mode === 'grand') st.innerHTML = [0, 1, 2].map(i => `<span class="${i < S.hearts ? '' : 'lost'}">❤️</span>`).join('');
  else if (S.mode === 'blitz') st.innerHTML = `⏱ <b id="bt">${Math.max(0, Math.ceil((S.endAt - Date.now()) / 1000))}</b> · ✅ ${S.right}`;
  else st.innerHTML = `${Math.min(S.i + 1, S.qs.length)}/${S.qs.length}`;
  const bar = $('#qbar');
  if (bar) bar.style.width = S.mode === 'blitz' ? Math.max(0, (S.endAt - Date.now()) / 600) + '%' : (S.i / S.qs.length * 100) + '%';
}

function showQ() {
  const q = cur();
  S.input = ''; S.locked = false; S.t0 = Date.now();
  $('#qtext').textContent = `${q.x} × ${q.y}`;
  $('#qans').textContent = '?';
  $('#qans').className = 'qans';
  $('#qcard').className = 'qcard pop';
  $('#qfeed').innerHTML = '';
  $('#pad').classList.remove('off');
  updateStat();
  const tb = $('#qtimer');
  if (S.limit) {
    tb.style.transition = 'none'; tb.style.width = '100%';
    void tb.offsetWidth;
    tb.style.transition = `width ${S.limit}ms linear`; tb.style.width = '0%';
    clearTimeout(S.qTimeout);
    S.qTimeout = setTimeout(() => { if (!S.locked) { S.input = S.input || '⏰'; submit(true); } }, S.limit);
  } else tb.style.width = '0%';
}

function key(k) {
  if (!S || S.locked) return;
  if (k === 'del') S.input = S.input.slice(0, -1);
  else if (k === 'ok') return submit();
  else if (S.input.length < 3) S.input += k;
  Sound.tap();
  $('#qans').textContent = S.input || '?';
  if (S.input.length >= String(cur().ans).length) submit();
}

function submit(timeout) {
  if (!S || S.locked || !S.input) return;
  S.locked = true;
  clearTimeout(S.qTimeout);
  const q = cur(), ms = Date.now() - S.t0, ok = !timeout && +S.input === q.ans, p = P();
  Engine.record(p, q.a, q.b, ok, ms);
  Store.logAnswer(p, ok, ms);
  $('#pad').classList.add('off');
  const tb = $('#qtimer'); tb.style.transition = 'none'; tb.style.width = getComputedStyle(tb).width;

  if (ok) {
    S.right++; S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo);
    const gain = 10 + Math.min(S.combo, 10);
    S.xp += gain; S.flakes += S.mode === 'blitz' ? 1 : 2;
    $('#qans').className = 'qans good';
    $('#qcard').className = 'qcard good';
    const fast = ms < Engine.FAST_MS;
    let msg = `+${gain} XP${fast ? ' ⚡' : ''}`;
    if (S.combo >= 3) msg = `🔥 COMBO ×${S.combo}! ` + msg;
    $('#qfeed').innerHTML = `<div class="cheer">${S.combo % 5 === 0 ? CHEERS[Math.floor(Math.random() * CHEERS.length)] + ' ' : ''}${msg}</div>`;
    if (S.combo % 5 === 0) { Sound.combo(); const r = $('#qcard').getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2); }
    else Sound.correct();
    Store.save();
    S.timers.push(setTimeout(next, S.mode === 'blitz' ? 300 : 650));
    return;
  }

  S.wrong++; S.combo = 0;
  S.missed.push(q);
  Sound.wrong();
  $('#qans').className = 'qans bad';
  $('#qans').textContent = timeout ? '⏰' : S.input;
  $('#qcard').className = 'qcard bad';
  if (S.mode === 'exam' || S.mode === 'grand') S.hearts--;
  updateStat();
  Store.save();

  const hint = hintHtml(q);
  if (S.mode === 'practice') {
    if (S.requeued < 4) { S.qs.splice(Math.min(S.qs.length, S.i + 3), 0, Engine.q(q.a, q.b)); S.requeued++; }
    $('#qfeed').innerHTML = `${hint}<button class="btn blue" data-act="gotit">Got it 👍</button>`;
  } else {
    $('#qfeed').innerHTML = hint;
    S.timers.push(setTimeout(next, S.mode === 'blitz' ? 1300 : 2200));
  }
}

function hintHtml(q) {
  let dots = '';
  if (q.x * q.y <= 100) {
    dots = `<div class="dots" style="grid-template-columns:repeat(${q.y},1fr)">${'<i></i>'.repeat(q.x * q.y)}</div>`;
  }
  return `<div class="hint"><div class="hint-ans">${q.x} × ${q.y} = <b>${q.ans}</b></div>${dots}<small>${q.x} rows of ${q.y}</small></div>`;
}

function next() {
  if (!S) return;
  if ((S.mode === 'exam' || S.mode === 'grand') && S.hearts <= 0) return endQuiz();
  if (S.mode === 'blitz') {
    if (Date.now() >= S.endAt) return endQuiz();
    S.qs.push(Engine.blitzNext(P()));
  }
  S.i++;
  if (S.i >= S.qs.length) return endQuiz();
  showQ();
}

function blitzTick() {
  updateStat();
  const left = S.endAt - Date.now();
  if (left <= 5000 && left > 0 && Math.ceil(left / 1000) !== S.lastTick) { S.lastTick = Math.ceil(left / 1000); Sound.tick(); }
  if (left <= 0 && !S.locked) { S.locked = true; endQuiz(); }
}

function endQuiz() {
  if (!S || S.ended) return;
  S.ended = true;
  stopQuizTimers();
  const p = P();
  p.xp += S.xp; p.flakes += S.flakes;
  const lvlBefore = levelInfo(p.xp - S.xp).lvl, lvlAfter = levelInfo(p.xp).lvl;
  Store.save();

  if (S.mode === 'practice') return renderPracticeResult(lvlAfter > lvlBefore);
  if (S.mode === 'blitz') return renderBlitzResult();
  if (S.hearts > 0) return examPassed();
  return renderExamFail();
}

function quitQuiz() {
  if (!S) return go('home');
  const t = S.t, mode = S.mode;
  stopQuizTimers();
  const p = P(); p.xp += S.xp; p.flakes += S.flakes; Store.save();
  S = null;
  if (mode === 'blitz') go('blitz'); else go('island', t);
}

/* ---------------- results ---------------- */

function resultShell(icon, title, body) {
  app.className = 'screen-result';
  app.innerHTML = `<div class="result"><div class="rbig">${icon}</div><h1 class="outline">${title}</h1>${body}</div>`;
}

function renderPracticeResult(levelUp) {
  const total = S.right + S.wrong, acc = total ? S.right / total : 0;
  const stars = acc >= 0.95 ? 3 : acc >= 0.8 ? 2 : acc >= 0.5 ? 1 : 0;
  Sound.fanfare(); if (stars >= 2) FX.confetti(80);
  resultShell(stars === 3 ? '🌟' : stars ? '⛄' : '💪', stars === 3 ? 'Perfect!' : stars ? 'Nice work!' : 'Keep going!', `
    ${starsHtml(stars)}
    <div class="rstats"><div><b>${S.right}</b><small>right</small></div><div><b>+${S.xp}</b><small>XP</small></div><div><b>+${S.flakes}</b><small>❄️</small></div><div><b>${S.bestCombo}</b><small>best combo</small></div></div>
    ${levelUp ? `<div class="card lvlup">⬆️ LEVEL UP! You are now level ${levelInfo(P().xp).lvl}</div>` : ''}
    <div class="actions">
      <button class="btn gold big" data-act="start" data-mode="exam" data-t="${S.t}">🏆 Ready for the exam?</button>
      <button class="btn green" data-act="start" data-mode="practice" data-t="${S.t}">🎯 Practice again</button>
      <button class="btn blue" data-act="nav" data-to="home">🗺️ Map</button>
    </div>`);
}

function renderExamFail() {
  const uniq = [], seen = new Set();
  S.missed.forEach(q => { const k = q.a + 'x' + q.b; if (!seen.has(k)) { seen.add(k); uniq.push(q); } });
  resultShell('🧊', 'So close!', `
    <p class="sub">You answered ${S.right} right. No worries — every champion trains first!<br>Practice these and try again:</p>
    <div class="missed">${uniq.map(q => `<span>${q.x} × ${q.y} = <b>${q.ans}</b></span>`).join('')}</div>
    <div class="actions">
      ${S.t !== 'grand' ? `<button class="btn green big" data-act="start" data-mode="practice" data-t="${S.t}">🎯 Practice</button>` : ''}
      <button class="btn gold" data-act="start" data-mode="${S.mode}" data-t="${S.t}">🔁 Try again</button>
      <button class="btn blue" data-act="nav" data-to="home">🗺️ Map</button>
    </div>`);
}

function renderBlitzResult() {
  const p = P(), best = S.right > p.blitzBest;
  if (best) { p.blitzBest = S.right; Store.save(); FX.confetti(100); Sound.fanfare(); } else Sound.fanfare();
  resultShell(best ? '🥇' : '⚡', best ? 'New record!' : 'Time!', `
    <div class="rstats"><div><b>${S.right}</b><small>right</small></div><div><b>${p.blitzBest}</b><small>best</small></div><div><b>+${S.flakes}</b><small>❄️</small></div></div>
    <div class="actions">
      <button class="btn gold big" data-act="start" data-mode="blitz">⚡ Again!</button>
      <button class="btn blue" data-act="nav" data-to="home">🗺️ Map</button>
    </div>`);
}

/* ---------------- exam passed: celebration ---------------- */

function examPassed() {
  const p = P(), grand = S.mode === 'grand', t = S.t;
  const mistakes = 3 - S.hearts, stars = 3 - mistakes;
  const prev = grand ? p.grandPassed : p.passed[t];
  const first = !prev;
  let trophies, gift = false, extra = '';

  if (first) {
    trophies = grand ? 200 : 40 + stars * 10;
    gift = true;
  } else {
    const newStars = Math.max(0, stars - prev.stars);
    trophies = 5 + newStars * 10;
    if (stars === 3 && prev.stars < 3) gift = true;
  }
  const rec = { stars: Math.max(stars, prev ? prev.stars : 0), date: prev ? prev.date : Date.now(), last: Date.now() };
  if (grand) p.grandPassed = rec; else p.passed[t] = rec;
  p.history.unshift({ t, stars, right: S.right, total: S.i + 1, date: Date.now() });
  p.history = p.history.slice(0, 50);
  p.trophies += trophies;
  if (gift) p.gifts++;
  if (!gift && !grand) { p.flakes += 30; extra = '<span>+30 ❄️</span>'; }
  let santa = false;
  if (grand && !p.owned.includes('santa')) { p.owned.push('santa'); santa = true; }
  Store.save();

  // background: island map, so closing the celebration lands somewhere sensible
  go('home');
  const I = islandOf(t), Y = newYear();
  const nextT = Engine.nextTable(p);
  const unlockedMsg = !grand && first && nextT ? `<div class="unlock">🔓 New island: <b>${ISLANDS[nextT].icon} ${ISLANDS[nextT].name}</b></div>`
    : !grand && first && !nextT ? `<div class="unlock">🏰 The <b>North Pole Castle</b> is open!</div>` : '';

  overlay.innerHTML = `<div class="celebrate">
    <div class="sleigh" aria-hidden="true">🦌🦌🛷🎅</div>
    <div class="garland" aria-hidden="true">🎄 ✨ 🎁 ✨ 🎄</div>
    <h1 class="cele-title">CONGRATULATIONS!</h1>
    <div class="cele-sub">${grand ? 'You beat the GRAND EXAM! You are a Times-Table Master! 👑' : `You passed the <b>${tableLabel(t)}</b> exam on ${I.name}!`}</div>
    <div class="cele-stars">${starsHtml(stars)}</div>
    <div class="ny"><span>🎆 Happy New Year ${Y}! 🎆</span><span>🎄 Merry Christmas! 🎄</span></div>
    <div class="rewards"><span>+${trophies} 🏆</span><span>+${S.xp} XP</span>${extra}</div>
    ${santa ? `<div class="card newhero">${heroAvatar(heroById('santa'), 'lg')}<b>Mega Santa joined your team!</b></div>` : ''}
    ${unlockedMsg}
    <div class="actions">
      ${gift ? '<button class="btn gold big" data-act="openGift" data-kind="normal">Open your gift 🎁</button>' : ''}
      <button class="btn ${gift ? 'blue' : 'gold big'}" data-act="closeCele">Continue ▶</button>
    </div>
    <button class="mute" data-act="toggleMusic" aria-label="Music on or off">${Store.data.settings.music ? '🔊' : '🔇'}</button>
  </div>`;
  overlay.hidden = false;
  Sound.playVictory();
  FX.fireworks(9000);
  FX.confetti(160);
  S = null;
}

function closeOverlay() { if (!overlay.hidden) Sound.stopVictory(); overlay.hidden = true; overlay.innerHTML = ''; }

/* ---------------- gifts (loot box reveal) ---------------- */

function openGift(kind) {
  const p = P();
  if (kind === 'normal' && p.gifts <= 0) return toast('No gifts yet. Pass an exam to earn one!');
  overlay.hidden = false;
  overlay.innerHTML = `<div class="gift">
    <p class="sub">Tap the gift to open it!</p>
    <button class="giftbox ${kind}" data-act="tapGift" data-kind="${kind}" data-taps="0">${kind === 'mega' ? '🎁' : '🎁'}</button>
    <div class="taps"><i></i><i></i><i></i></div>
  </div>`;
}

function tapGift(el) {
  const n = +el.dataset.taps + 1;
  el.dataset.taps = n;
  overlay.querySelectorAll('.taps i').forEach((d, i) => d.classList.toggle('on', i < n));
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake', 'g' + n);
  Sound.thud();
  if (n < 3) return;
  const p = P(), kind = el.dataset.kind;
  if (kind === 'normal') p.gifts--;
  const h = Engine.rollHero(p, kind);
  let html;
  if (h) {
    p.owned.push(h.id);
    const R = RARITY[h.rarity];
    html = `<div class="reveal r-${h.rarity}" style="--rc:${R.color}">
      <div class="rays"></div>
      <div class="rlabel">${R.label}</div>
      <div class="remoji">${h.emoji}</div>
      <h2 class="outline">${h.name}</h2>
      <p class="sub">${h.power}</p>
      <div class="actions"><button class="btn gold big" data-act="useHero" data-id="${h.id}">Use this hero</button>
      <button class="btn blue" data-act="closeCele">Collect ✔</button></div>
    </div>`;
  } else {
    p.flakes += 200;
    html = `<div class="reveal r-common" style="--rc:#7fdcff"><div class="rays"></div><div class="remoji">❄️</div>
      <h2 class="outline">+200 Snowflakes</h2><p class="sub">You own every hero! Amazing!</p>
      <div class="actions"><button class="btn gold big" data-act="closeCele">Collect ✔</button></div></div>`;
  }
  Store.save();
  setTimeout(() => {
    overlay.innerHTML = `<div class="gift">${html}</div>`;
    Sound.reveal();
    FX.burst(innerWidth / 2, innerHeight * 0.35); FX.confetti(60);
  }, 350);
}

/* ---------------- heroes / shop / blitz ---------------- */

function renderHeroes() {
  const p = P();
  app.innerHTML = `${topbar()}
    <h2 class="h">Your heroes <small>${p.owned.length}/${HEROES.length}</small></h2>
    <div class="heroes">${HEROES.map(h => {
      const own = p.owned.includes(h.id), R = RARITY[h.rarity];
      return `<button class="hcard ${own ? '' : 'missing'} ${p.hero === h.id ? 'sel' : ''}" style="--rc:${R.color}" data-act="${own ? 'useHero' : 'lockedHero'}" data-id="${h.id}">
        <span class="hem">${own ? h.emoji : '❔'}</span><b>${own ? h.name : '???'}</b><small>${R.label}</small></button>`;
    }).join('')}</div>
    <p class="sub center">Win gifts by passing exams. Mega Santa only joins after the Grand Exam!</p>
    ${navbar('heroes')}`;
}

function renderShop() {
  const p = P();
  app.innerHTML = `${topbar()}
    <h2 class="h">Gift Shop</h2>
    <div class="shop">
      <div class="card item"><span class="ibox">🎁</span><div><b>Gift Box</b><small>A random hero</small></div>
        <button class="btn gold sm" data-act="buy" data-kind="normal" ${p.flakes < PRICES.gift ? 'disabled' : ''}>${PRICES.gift} ❄️</button></div>
      <div class="card item mega"><span class="ibox">💎</span><div><b>Mega Gift</b><small>Better chance of Epic & Legendary</small></div>
        <button class="btn purple sm" data-act="buy" data-kind="mega" ${p.flakes < PRICES.mega ? 'disabled' : ''}>${PRICES.mega} ❄️</button></div>
    </div>
    <div class="card odds"><b>How to earn ❄️</b><small>+2 for every right answer · +100 for the Daily Mission · Blitz answers · Exam replays</small></div>
    ${navbar('shop')}`;
}

function renderBlitzIntro() {
  const p = P();
  app.innerHTML = `${topbar()}
    <div class="blitz-intro">
      <div class="rbig">⚡</div>
      <h1 class="outline">Blizzard Blitz</h1>
      <p class="sub">60 seconds. As many as you can! Facts come from all your unlocked islands.</p>
      <div class="card best">🥇 Your best: <b>${p.blitzBest}</b></div>
      <button class="btn gold big" data-act="start" data-mode="blitz">Start! ⚡</button>
    </div>
    ${navbar('blitz')}`;
}

/* ---------------- parents ---------------- */

function renderParents() {
  const d = Store.data, p = P();
  const mastered = Engine.masteredCount(p), passedN = TABLE_ORDER.filter(t => p.passed[t]).length;
  const week = []; for (let i = 6; i >= 0; i--) { const k = dayKeyOffset(-i); week.push({ k, d: p.days[k] || { secs: 0, answers: 0, right: 0 } }); }
  const wkMin = Math.round(week.reduce((s, x) => s + x.d.secs, 0) / 60);
  const maxSecs = Math.max(60, ...week.map(x => x.d.secs));
  const weak = Engine.weakest(p);
  let grid = '<span></span>' + ONE_TO_TEN.map(b => `<span class="hd">${b}</span>`).join('');
  for (let a = 1; a <= 10; a++) {
    grid += `<span class="hd">${a}</span>`;
    for (let b = 1; b <= 10; b++) {
      const f = Engine.fact(p, a, b);
      grid += `<span class="cell ${f.seen ? 'm' + Math.floor(f.lvl) : 'unseen'}" title="${a}×${b}: ${f.seen ? Math.round(f.right / f.seen * 100) + '% right, ~' + (f.ms / 1000).toFixed(1) + 's' : 'not practised yet'}"></span>`;
    }
  }
  const dayName = k => new Date(k + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' });

  app.innerHTML = `
    <div class="phead"><button class="back" data-act="nav" data-to="home">‹</button><h1>Parent dashboard</h1></div>
    ${d.profiles.length > 1 ? `<div class="kids">${d.profiles.map(k => `<button class="${k.id === p.id ? 'on' : ''}" data-act="parentPick" data-id="${k.id}">${heroById(k.hero).emoji} ${esc(k.name)}</button>`).join('')}</div>` : ''}
    <div class="kpis">
      <div class="card"><b>${mastered}<small>/100</small></b><small>facts mastered</small></div>
      <div class="card"><b>${passedN}<small>/10</small></b><small>exams passed</small></div>
      <div class="card"><b>${wkMin}<small> min</small></b><small>this week</small></div>
      <div class="card"><b>${Store.streakAlive(p)}</b><small>day streak</small></div>
    </div>
    <div class="card">
      <div class="mhead"><b>Times-table map</b><small>row × column</small></div>
      <div class="heat">${grid}</div>
      <div class="hkey"><span class="cell unseen"></span>not yet <span class="cell m0"></span>struggling <span class="cell m2"></span>learning <span class="cell m4"></span>mastered (fast & right)</div>
    </div>
    <div class="card">
      <div class="mhead"><b>Needs practice</b></div>
      ${weak.length ? `<div class="missed">${weak.map(w => `<span>${w.a} × ${w.b} = <b>${w.a * w.b}</b></span>`).join('')}</div>
        <small>Try asking these out loud in the car or at dinner. Short and often works best.</small>` : '<small>Nothing flagged yet. Play a few rounds first.</small>'}
    </div>
    <div class="card">
      <div class="mhead"><b>Last 7 days</b><small>minutes practised</small></div>
      <div class="week">${week.map(x => `<div><i style="height:${Math.max(3, x.d.secs / maxSecs * 100)}%"></i><small>${Math.round(x.d.secs / 60)}</small><small>${dayName(x.k)}</small></div>`).join('')}</div>
    </div>
    <div class="card">
      <div class="mhead"><b>Exam history</b></div>
      ${p.history.length ? `<ul class="hist">${p.history.slice(0, 10).map(h => `<li><b>${h.t === 'grand' ? '🏰 Grand' : '× ' + h.t}</b> ${starsHtml(h.stars)} <small>${new Date(h.date).toLocaleDateString()}</small></li>`).join('')}</ul>` : '<small>No exams passed yet.</small>'}
    </div>
    <div class="card settings">
      <div class="mhead"><b>Settings for ${esc(p.name)}</b></div>
      <label>Daily mission (right answers)
        <select data-change="goal">${[15, 30, 50, 80].map(n => `<option ${p.goal === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Unlock all islands <input type="checkbox" data-change="unlockAll" ${p.unlockAll ? 'checked' : ''}></label>
      <label>Sound effects <input type="checkbox" data-change="sfx" ${d.settings.sfx ? 'checked' : ''}></label>
      <label>Victory music <input type="checkbox" data-change="music" ${d.settings.music ? 'checked' : ''}></label>
      <div class="music-test">
        <small>Exam victory song: <b>${Sound.songTitle}</b>, from the official video on YouTube (privacy-enhanced player, always from the start). Without internet a built-in jingle plays.</small>
        <div class="row-btns"><button class="btn blue sm" data-act="testMusic">▶ Test</button><button class="btn sm" data-act="stopMusic">■ Stop</button></div>
      </div>
      <div class="row-btns">
        <button class="btn sm" data-act="profiles">👥 Add / switch child</button>
        <button class="btn red sm" data-act="resetProfile">Reset progress</button>
        <button class="btn red sm" data-act="deleteProfile">Delete profile</button>
      </div>
    </div>
    <div class="card about">
      <b>How Lastiply teaches</b>
      <small>Each fact (like 7×8) is tracked on its own. Right <i>and fast</i> answers mean it is memorised; slow ones mean your child is still counting, so the fact comes back more often. Exams unlock the next island, and every pass is celebrated. 5–10 minutes a day beats one long session. All progress stays on this device: no account, no ads, no tracking. The victory song streams from YouTube's privacy-enhanced player only when an exam is taken.</small>
    </div>`;
}

/* ---------------- events ---------------- */

const actions = {
  nav: el => go(el.dataset.to),
  profiles: () => go('profiles'),
  pick: el => { Store.setActive(el.dataset.id); go('home'); },
  island: el => go('island', el.dataset.t === 'grand' ? 'grand' : +el.dataset.t),
  start: el => startQuiz(el.dataset.mode, el.dataset.t),
  quit: () => quitQuiz(),
  gotit: () => next(),
  claimMission: () => {
    const p = P();
    if (p.mission.claimed || p.mission.done < p.goal) return;
    p.mission.claimed = true; p.flakes += 100; Store.save();
    Sound.coin(); FX.confetti(60); toast('+100 ❄️ Mission complete!'); renderHome();
  },
  openGift: el => openGift(el.dataset.kind || 'normal'),
  tapGift: el => tapGift(el),
  closeCele: () => {
    FX.stop();
    const s = app.className.replace('screen-', '');
    go(s === 'heroes' || s === 'shop' ? s : 'home');
  },
  toggleMusic: el => {
    const s = Store.data.settings; s.music = !s.music; Store.save();
    el.textContent = s.music ? '🔊' : '🔇';
    if (s.music) Sound.playVictory(); else Sound.stopVictory(true);
  },
  useHero: el => {
    const p = P(); p.hero = el.dataset.id; Store.save();
    toast(heroById(p.hero).name + ' is your hero!');
    if (!overlay.hidden) { closeOverlay(); go('heroes'); } else renderHeroes();
  },
  lockedHero: () => toast('Open gifts to unlock this hero! 🎁'),
  buy: el => {
    const p = P(), kind = el.dataset.kind, price = kind === 'mega' ? PRICES.mega : PRICES.gift;
    if (p.flakes < price) return toast('Not enough snowflakes yet ❄️');
    p.flakes -= price; Store.save(); Sound.coin();
    openGift(kind);
  },
  parentPick: el => { Store.setActive(el.dataset.id); renderParents(); },
  testMusic: () => Sound.playVictory(),
  stopMusic: () => Sound.stopVictory(true),
  resetProfile: () => {
    const p = P();
    if (confirm(`Reset all progress for ${p.name}? This cannot be undone.`)) { Store.resetProfile(p); renderParents(); toast('Progress reset'); }
  },
  deleteProfile: () => {
    const p = P();
    if (confirm(`Delete ${p.name}'s profile? This cannot be undone.`)) { Store.deleteProfile(p.id); boot(); }
  },
};

document.addEventListener('pointerdown', () => Sound.unlock(), { once: true, capture: true });
document.addEventListener('keydown', () => Sound.unlock(), { once: true, capture: true });

let suppressClickUntil = 0;
document.addEventListener('click', e => {
  if (Date.now() < suppressClickUntil) { e.preventDefault(); e.stopPropagation(); return; }
  const k = e.target.closest('[data-key]');
  if (k) return key(k.dataset.key);
  const el = e.target.closest('[data-act]');
  if (el && actions[el.dataset.act]) { e.preventDefault(); actions[el.dataset.act](el); }
  else if (e.target.closest('[data-hold]')) toast('Grown-ups: press and hold 🔒 for 2 seconds');
});

document.addEventListener('submit', e => {
  if (e.target.dataset.form !== 'newp') return;
  e.preventDefault();
  const f = new FormData(e.target), name = String(f.get('name') || '').trim();
  if (!name) return toast('Type your name first!');
  Store.newProfile(name, f.get('hero') || 'pup');
  Sound.fanfare(); FX.confetti(80);
  go('home');
});

document.addEventListener('change', e => {
  const c = e.target.dataset.change; if (!c) return;
  const p = P(), s = Store.data.settings;
  if (c === 'goal') p.goal = +e.target.value;
  else if (c === 'unlockAll') p.unlockAll = e.target.checked;
  else if (c === 'sfx') s.sfx = e.target.checked;
  else if (c === 'music') { s.music = e.target.checked; if (!s.music) Sound.stopVictory(true); }
  Store.save();
});

// Physical keyboard support during quizzes
document.addEventListener('keydown', e => {
  if (!S || app.className !== 'screen-quiz') return;
  if (/^[0-9]$/.test(e.key)) key(e.key);
  else if (e.key === 'Backspace') key('del');
  else if (e.key === 'Enter') { if (S.locked && $('[data-act="gotit"]')) next(); else key('ok'); }
});

// Press-and-hold gate for the parent area
let holdTimer = null;
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('[data-hold]'); if (!h) return;
  h.classList.add('holding');
  holdTimer = setTimeout(() => {
    h.classList.remove('holding'); Sound.tap();
    suppressClickUntil = Date.now() + 600; // the finger lifting must not tap something on the new screen
    go(h.dataset.hold);
  }, 1800);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => document.addEventListener(ev, () => {
  clearTimeout(holdTimer);
  document.querySelectorAll('.holding').forEach(x => x.classList.remove('holding'));
}, true));
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });

function boot() {
  Store.load();
  if (P()) go('home'); else go('profiles');
}
boot();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
