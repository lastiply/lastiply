/* Sound: synthesized effects (Web Audio) + the exam victory music.
 *
 * Victory music: "Last Christmas" by Wham!, played from the official video on YouTube
 * (privacy-enhanced youtube-nocookie.com player), always from the very beginning.
 * The player is prepared when an exam starts so it is ready the moment the child passes.
 * If YouTube cannot load (offline, blocked), an original festive jingle is synthesized instead.
 */
const Sound = (() => {
  let ctx = null, master = null, unlocked = false;
  const SONG = { id: 'E8gmARGvPlI', title: 'Last Christmas · Wham!' };
  let ytApi = null, player = null, playerReady = false, pendingPlay = false, playToken = 0;

  let jingleNodes = [];

  const sfxOn = () => Store.data.settings.sfx;
  const musicOn = () => Store.data.settings.music;

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Browsers (especially iOS) only allow audio after a user gesture: unlock on the first tap.
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    ac();
  }

  /* ---- YouTube player for the victory song ---- */
  const box = () => document.getElementById('music');
  function status(msg) { const el = document.getElementById('music-status'); if (el) el.textContent = msg; }
  function showBox(on) { box().hidden = !on; document.body.classList.toggle('music-on', on); }

  function loadYT() {
    if (ytApi) return ytApi;
    ytApi = new Promise((resolve, reject) => {
      if (window.YT && YT.Player) return resolve();
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = reject;
      document.head.appendChild(s);
      setTimeout(() => reject(new Error('timeout')), 8000);
    });
    ytApi.catch(() => { ytApi = null; });
    return ytApi;
  }

  function createPlayer() {
    if (player) return;
    player = new YT.Player('ytp', {
      host: 'https://www.youtube-nocookie.com',
      videoId: SONG.id, width: '100%', height: '100%',
      playerVars: { autoplay: 0, start: 0, playsinline: 1, rel: 0, controls: 1, fs: 0, iv_load_policy: 3 },
      events: {
        onReady: () => { playerReady = true; if (pendingPlay) { pendingPlay = false; startSong(playToken); } },
        onStateChange: e => { if (e.data === YT.PlayerState.PLAYING) status(''); },
        onError: () => fallback(playToken),
      },
    });
  }

  function startSong(token) {
    if (token !== playToken || !player) return;
    try { player.unMute(); player.setVolume(100); player.seekTo(0, true); player.playVideo(); } catch (e) { return fallback(token); }
    setTimeout(() => {
      if (token !== playToken || !player || !player.getPlayerState) return;
      if (player.getPlayerState() !== YT.PlayerState.PLAYING) status('Tap ▶ on the video to play the song!');
    }, 2500);
  }

  function fallback(token) {
    if (token !== playToken) return;
    showBox(false);
    playJingle();
  }

  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function tone(freq, t, dur, type = 'sine', vol = 0.3, dest) {
    const c = ac(); if (!c) return null;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || master);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }

  function bell(m, t, dur, vol, dest) {
    const a = tone(mtof(m), t, dur, 'sine', vol, dest);
    const b = tone(mtof(m) * 2.76, t, dur * 0.4, 'sine', vol * 0.25, dest);
    const c = tone(mtof(m) * 5.4, t, dur * 0.2, 'sine', vol * 0.1, dest);
    return [a, b, c];
  }

  let noiseBuf = null;
  function shaker(t, vol, dest) {
    const c = ac(); if (!c) return null;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 0.2, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    s.connect(f); f.connect(g); g.connect(dest || master);
    s.start(t); s.stop(t + 0.15);
    return s;
  }

  function sfx(fn) { if (!sfxOn()) return; const c = ac(); if (c) fn(c.currentTime); }

  const api = {
    unlock,
    tap: () => sfx(t => tone(900, t, 0.05, 'triangle', 0.08)),
    correct: () => sfx(t => { bell(88, t, 0.35, 0.22); bell(93, t + 0.08, 0.5, 0.2); }),
    wrong: () => sfx(t => { tone(220, t, 0.18, 'triangle', 0.18); tone(185, t + 0.12, 0.25, 'triangle', 0.15); }),
    combo: () => sfx(t => [84, 88, 91, 96].forEach((m, i) => bell(m, t + i * 0.06, 0.3, 0.15))),
    coin: () => sfx(t => { tone(1318, t, 0.08, 'square', 0.06); tone(1760, t + 0.07, 0.2, 'square', 0.06); }),
    thud: () => sfx(t => { tone(110, t, 0.25, 'sine', 0.4); shaker(t, 0.15); }),
    reveal: () => sfx(t => [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => { bell(m, t + i * 0.07, 0.6, 0.16); shaker(t + i * 0.07, 0.05); })),
    tick: () => sfx(t => tone(1500, t, 0.03, 'square', 0.04)),
    fanfare: () => sfx(t => [72, 76, 79, 84].forEach((m, i) => bell(m, t + i * 0.12, i === 3 ? 0.9 : 0.3, 0.2))),

    // Load the YouTube player in the background (called when an exam starts).
    prepareVictory() {
      if (!musicOn()) return;
      loadYT().then(createPlayer).catch(() => {});
    },

    playVictory() {
      api.stopVictory();
      if (!musicOn()) return;
      const token = ++playToken;
      showBox(true);
      status('Loading the song…');
      loadYT().then(() => {
        if (token !== playToken) return;
        createPlayer();
        if (playerReady) startSong(token); else pendingPlay = true;
      }).catch(() => fallback(token));
    },

    stopVictory() {
      playToken++;
      pendingPlay = false;
      jingleNodes.forEach(n => { try { n.stop(); } catch (e) {} });
      jingleNodes = [];
      if (player && playerReady) { try { player.stopVideo(); } catch (e) {} }
      if (box()) showBox(false);
    },

    isVictoryPlaying: () => jingleNodes.length > 0 ||
      !!(player && playerReady && player.getPlayerState && player.getPlayerState() === YT.PlayerState.PLAYING),
    victoryPosition: () => (player && playerReady && player.getCurrentTime ? player.getCurrentTime() : 0),
    songTitle: SONG.title,
  };

  // Original festive jingle (bells, bass, sleigh shaker). ~26 seconds.
  function playJingle() {
    const c = ac(); if (!c) return;
    const beat = 0.4, t0 = c.currentTime + 0.1;
    const bus = c.createGain(); bus.gain.value = 1; bus.connect(master);
    const melody = [
      [67, .5], [72, .5], [76, .5], [79, .5], [81, 1], [79, 1],
      [77, .5], [76, .5], [74, .5], [76, .5], [72, 2],
      [69, .5], [72, .5], [77, .5], [81, .5], [84, 1], [81, 1],
      [79, .5], [77, .5], [76, .5], [74, .5], [79, 2],
      [67, .5], [72, .5], [76, .5], [79, .5], [81, 1], [79, 1],
      [77, .5], [76, .5], [74, .5], [76, .5], [81, 2],
      [84, .5], [83, .5], [81, .5], [79, .5], [77, .5], [76, .5], [74, .5], [71, .5],
      [72, 1], [76, 1], [79, 1], [84, 1],
    ];
    const bass = [48, 43, 41, 43, 48, 41, 43, 48];
    const nodes = [];
    for (let rep = 0; rep < 2; rep++) {
      const base = t0 + rep * 32 * beat, up = rep ? 12 : 0;
      let t = base;
      melody.forEach(([m, d]) => { nodes.push(...bell(m + up, t, Math.max(0.5, d * beat * 1.6), 0.2, bus)); t += d * beat; });
      bass.forEach((m, i) => {
        nodes.push(tone(mtof(m), base + i * 4 * beat, 2 * beat, 'triangle', 0.22, bus));
        nodes.push(tone(mtof(m + 7), base + (i * 4 + 2) * beat, 2 * beat, 'triangle', 0.16, bus));
      });
      for (let i = 0; i < 64; i++) nodes.push(shaker(base + i * beat / 2, i % 2 ? 0.04 : 0.08, bus));
    }
    // final chord
    const end = t0 + 64 * beat;
    [72, 76, 79, 84, 88].forEach(m => nodes.push(...bell(m, end, 2.5, 0.14, bus)));
    jingleNodes = nodes.filter(Boolean);
  }

  return api;
})();
