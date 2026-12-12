(function(){
'use strict';
var M = window.MOMENTS || [];
var $ = function(s, r){ return (r||document).querySelector(s); };

/* ---------- Travel log grid ---------- */
var grid = $('#mgrid');
var playIcon = '<svg aria-hidden="true" width="9" height="10" viewBox="0 0 9 10"><path d="M0 0 L9 5 L0 10 Z" fill="#C9A66B"/></svg>';
function countLabel(m){
  var p = 0, v = 0;
  m.items.forEach(function(it){ if (it.t === 'v') v++; else p++; });
  if (p === 0 && v === 1) return playIcon + ' Film';
  var s = p ? p + (p === 1 ? ' photo' : ' photos') : '';
  if (v) s += (s ? ' · ' : '') + v + ' ' + playIcon;
  return s;
}
M.forEach(function(m, i){
  if (m.hidden) return;
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'tile' + (m.featured ? ' feat' : '') + (i >= 9 ? ' more' : '');
  b.setAttribute('aria-label', 'Open ' + m.title + (m.date ? ', ' + m.date : ''));
  b.innerHTML =
    '<img src="t/' + m.key + '.jpg" alt="" loading="' + (i < 9 ? 'eager' : 'lazy') + '">' +
    (m.featured ? '<span class="play"><svg aria-hidden="true" width="72" height="72" viewBox="0 0 64 64"><circle cx="32" cy="32" r="31" fill="rgba(20,33,61,0.55)" stroke="#C9A66B" stroke-width="1.5"/><path d="M26 20 L46 32 L26 44 Z" fill="#C9A66B"/></svg></span>' : '') +
    '<span class="badge">' + (m.featured ? 'Featured' : countLabel(m)) + '</span>' +
    '<span class="cap"><span>' + m.title + '</span><span>' + (m.date || '') + '</span></span>';
  b.addEventListener('click', function(){ openViewer(i); });
  grid.appendChild(b);
});
var visible = M.filter(function(m){ return !m.hidden; }).length;
var showBtn = $('#showall');
if (showBtn) {
  showBtn.textContent = 'Show all ' + visible + ' moments';
  showBtn.addEventListener('click', function(){
    $('#log').classList.add('showall');
    var first = grid.querySelector('.tile.more');
    if (first) first.focus({preventScroll: true});
  });
}
document.querySelectorAll('[data-open]').forEach(function(el){
  el.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
  el.addEventListener('click', function(){
    var k = el.getAttribute('data-open');
    for (var i = 0; i < M.length; i++) if (M[i].key === k) { openViewer(i, +el.getAttribute('data-at') || 0); break; }
  });
});

/* ---------- Viewer ---------- */
var V = $('#viewer'), vlist = $('#vlist'), vbody = $('#vbody'), cur = -1, lastFocus = null;
var order = [];
M.forEach(function(m, i){ if (!m.hidden) order.push(i); });
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function render(i, at){
  var m = M[i], n = m.items.length;
  $('#vk').textContent = m.hidden ? 'Where it all began' : 'Travel log · Moment ' + (order.indexOf(i) + 1) + ' of ' + order.length;
  $('#vt').textContent = m.title;
  $('#vd').textContent = [m.date, m.sub].filter(Boolean).join(' · ');
  vlist.innerHTML = m.items.map(function(it, k){
    var media;
    if (it.t === 'v') {
      media = it.loop
        ? '<video src="v/' + it.f + '.mp4" poster="v/' + it.f + '.jpg" autoplay muted loop playsinline preload="metadata"></video>'
        : '<video src="v/' + it.f + '.mp4" poster="v/' + it.f + '.jpg" controls playsinline preload="none"></video>';
    } else {
      media = '<img src="p/' + it.f + '.jpg" alt="' + esc(it.c || m.title) + '" loading="' + (k < 2 ? 'eager' : 'lazy') + '">';
    }
    return '<figure>' + media + '<figcaption>' + (it.d ? '<span class="dt">' + esc(it.d) + '</span>' : '') + (it.c ? '<span class="c">' + esc(it.c) + '</span>' : '') +
      (n > 1 ? '<span class="n">' + (k + 1) + ' / ' + n + '</span>' : '') + '</figcaption></figure>';
  }).join('');
  var pos = order.indexOf(i);
  $('#vprev').disabled = m.hidden || pos <= 0;
  $('#vnext').disabled = m.hidden || pos >= order.length - 1;
  vbody.scrollTop = 0;
  if (at) { var f = vlist.children[at]; if (f) setTimeout(function(){ f.scrollIntoView(); }, 50); }
  if (m.items.length === 1 && m.items[0].t === 'v' && !m.items[0].loop) {
    var v = vlist.querySelector('video'); if (v) { var p = v.play(); if (p && p.catch) p.catch(function(){}); }
  }
}
function openViewer(i, at){
  if (cur < 0) { lastFocus = document.activeElement; history.pushState({v: 1}, ''); }
  cur = i; render(i, at);
  V.classList.add('open'); document.body.style.overflow = 'hidden';
  $('#vclose').focus();
}
function stopMedia(){ vlist.querySelectorAll('video').forEach(function(v){ v.pause(); }); }
function closeViewer(fromPop){
  if (cur < 0) return;
  stopMedia(); vlist.innerHTML = '';
  V.classList.remove('open'); document.body.style.overflow = '';
  cur = -1;
  if (!fromPop) history.back();
  if (lastFocus) lastFocus.focus({preventScroll: true});
}
function step(d){
  var pos = order.indexOf(cur) + d;
  if (pos < 0 || pos >= order.length) return;
  stopMedia(); cur = order[pos]; render(cur);
}
$('#vclose').addEventListener('click', function(){ closeViewer(false); });
$('#vprev').addEventListener('click', function(){ step(-1); });
$('#vnext').addEventListener('click', function(){ step(1); });
window.addEventListener('popstate', function(){ if (cur >= 0) closeViewer(true); });
document.addEventListener('keydown', function(e){
  if (cur < 0) return;
  if (e.key === 'Escape') closeViewer(false);
  else if (e.key === 'ArrowRight' && !M[cur].hidden) step(1);
  else if (e.key === 'ArrowLeft' && !M[cur].hidden) step(-1);
  else if (e.key === 'Tab') {
    var f = V.querySelectorAll('button:not([disabled]),video[controls]');
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
});

/* ---------- Part two: sealed until 00:00 New York time, 13 Dec 2026 ---------- */
var UNLOCK = Date.UTC(2026, 11, 13, 5, 0, 0);   // 00:00 EST = 05:00 UTC
var offset = 0, opened = false, preview = false;
function now(){ return Date.now() + offset; }
function syncClock(){
  // Use the web server's clock (not the phone's), so changing the phone's time doesn't open it early.
  return fetch(location.pathname + '?clock=' + Date.now(), {method: 'HEAD', cache: 'no-store'})
    .then(function(r){ var d = Date.parse(r.headers.get('date')); if (!isNaN(d)) offset = d - Date.now(); })
    .catch(function(){});
}
function sha256hex(s){
  if (!(window.crypto && crypto.subtle)) return Promise.resolve('');
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function(b){
    return Array.prototype.map.call(new Uint8Array(b), function(x){ return ('0' + x.toString(16)).slice(-2); }).join('');
  });
}
function unscramble(){
  var k = window.P2K, raw = atob(window.P2), out = new Uint8Array(raw.length);
  for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i) ^ k.charCodeAt(i % k.length);
  return new TextDecoder().decode(out);
}
function setLanded(){
  var s = $('#arrstatus'); if (s) s.textContent = 'Landed';
  $('#seal-k').innerHTML = 'Connecting flight<span class="sep"> · </span><br class="mbr">' + (preview ? 'Preview for Saloni' : 'Now boarding');
  $('#seal-h').innerHTML = 'You have landed in <span class="nw">thirty-three</span>';
  $('#seal-p').textContent = 'It is now your birthday in New York too. The second half of your gift is waiting.';
  var b = $('#seal-b'); b.disabled = false; b.textContent = 'Open part two'; b.classList.remove('ghost');
  b.onclick = openArrival;
}
/* ---------- Happy Birthday, played on a soft music box (synthesised in the browser) ---------- */
var actx = null, songNodes = [], songOn = false, songTimer = null, master = null;
function songVolume(v, secs){            // smooth fade, never an abrupt cut
  if (!master) return; var t = actx.currentTime;
  master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(v, t + (secs || .8));
}
var N = {F2:87.31,G2:98,C3:130.81,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25,F5:698.46,G5:783.99};
var MEL = [['G4',.75],['G4',.25],['A4',1],['G4',1],['C5',1],['B4',2],['G4',.75],['G4',.25],['A4',1],['G4',1],['D5',1],['C5',2],
  ['G4',.75],['G4',.25],['G5',1],['E5',1],['C5',1],['B4',1],['A4',2],['F5',.75],['F5',.25],['E5',1],['C5',1],['D5',1],['C5',3]];
var BASS = {2:'C3',5:'G2',8:'G2',11:'C3',14:'C3',17:'F2',18:'F2',21:'C3',23:'G2',24:'C3'};
function bell(f, t, d, vol){
  var o = actx.createOscillator(), o2 = actx.createOscillator(), g = actx.createGain();
  o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2;
  var g2 = actx.createGain(); g2.gain.value = .25;
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(master);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(.5, d * 1.6));
  o.start(t); o2.start(t); o.stop(t + d * 1.7 + .1); o2.stop(t + d * 1.7 + .1);
  o._end = o2._end = t + d * 1.7 + .1;
  songNodes.push(o, o2);
}
function schedulePass(t0){
  var beat = .5, t = t0;
  MEL.forEach(function(m, i){
    bell(N[m[0]], t, m[1] * beat, .16);
    if (BASS[i]) bell(N[BASS[i]], t, Math.max(1, m[1]) * beat * 1.4, .12);
    t += m[1] * beat;
  });
  return t + beat * 2;            // short pause, then the song starts again
}
function playSong(){
  try {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createGain(); master.connect(actx.destination);
      // iPhone can pause the audio when the microphone switches on; pick it back up
      actx.onstatechange = function(){ if (songOn && !document.hidden && actx.state !== 'running' && actx.state !== 'closed') actx.resume(); };
    }
    if (actx.state !== 'running') actx.resume();
  } catch (e) { return; }
  stopSong();
  master.gain.cancelScheduledValues(actx.currentTime); master.gain.setValueAtTime(1, actx.currentTime);
  songOn = true; setMusicBtn();
  (function loop(start){
    var end = schedulePass(start);
    songTimer = setTimeout(function(){
      if (!songOn) return;
      songNodes = songNodes.filter(function(o){ return o._end > actx.currentTime; });
      loop(end);
    }, Math.max(0, (end - actx.currentTime - .6) * 1000));
  })(actx.currentTime + .15);
}
function stopSong(){
  clearTimeout(songTimer);
  songNodes.forEach(function(o){ try { o.stop(); } catch (e) {} });
  songNodes = []; songOn = false; setMusicBtn();
}
document.addEventListener('visibilitychange', function(){
  if (!actx) return;
  if (document.hidden) actx.suspend(); else if (songOn) actx.resume();
});
function setMusicBtn(){
  var b = $('#music'); if (!b) return;
  b.classList.add('on');
  b.innerHTML = songOn ? '<span class="mi">&#10074;&#10074;</span><span class="ml">Stop the song</span>' : '<span class="mi">&#9835;</span><span class="ml">Play the birthday song</span>';
  b.setAttribute('aria-label', songOn ? 'Stop the birthday song' : 'Play the birthday song');
}
document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('#music')) { songOn ? stopSong() : playSong(); } });

function openArrival(){
  if (!opened) { playSong();
    var ft = document.querySelector('footer'); if (ft) ft.textContent = 'Happy birthday, Yash · From Pune to New York · All my love, Saloni';
    $('#arrival').innerHTML = unscramble();
    opened = true;
    initCandles();
  }
  var a = $('#arrival'); a.classList.add('open');
  a.scrollIntoView({behavior: 'smooth'});
}
/* ---------- Live flight tracker: departs 00:00 IST, lands 00:00 ET ---------- */
var DEPART = Date.UTC(2026, 11, 12, 18, 30, 0);  // 00:00 IST, 13 Dec
var LEGS = [[.06,'Climbing out of Pune'],[.2,'Over the Arabian Sea'],[.38,'Over the Middle East'],[.6,'Cruising over Europe'],
  [.9,'Over the Atlantic Ocean'],[1,'Descending into New York']];
function dur(ms){
  var m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60); m = m % 60;
  return h ? h + 'h' + (m ? ' ' + m + 'm' : '') : m + 'm';
}
function drawTrack(){
  var arc = $('#tk-arc'); if (!arc) return;
  var t = now(), landed = preview || t >= UNLOCK;
  var f = landed ? 1 : Math.max(0, Math.min(1, (t - DEPART) / (UNLOCK - DEPART)));
  var L = arc.getTotalLength(), p = arc.getPointAtLength(L * f);
  var a = arc.getPointAtLength(Math.max(0, L * f - 2)), b = arc.getPointAtLength(Math.min(L, L * f + 2));
  var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  $('#tk-plane').setAttribute('transform', 'translate(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ') rotate(' + (ang + 90).toFixed(1) + ')');
  var done = $('#tk-done'); done.style.strokeDasharray = (L * f) + ' ' + L;
  var where, eta;
  if (landed) { where = 'Landed at JFK'; eta = 'Welcome to New York · on time'; }
  else if (t < DEPART) { where = 'Boarding at Pune'; eta = 'Departs in ' + dur(DEPART - t); }
  else { for (var i = 0; i < LEGS.length; i++) if (f <= LEGS[i][0]) { where = LEGS[i][1]; break; }
    eta = 'Landing in ' + dur(UNLOCK - t) + ' · ' + Math.floor(f * 100) + '% of the way'; }
  $('#tk-where').textContent = where; $('#tk-eta').textContent = eta;
  var cal = $('#cal'); if (cal) cal.style.display = landed ? 'none' : '';
}
setInterval(drawTrack, 30000);
document.addEventListener('visibilitychange', function(){ if (!document.hidden) drawTrack(); });
function check(){ if (preview || now() >= UNLOCK) { setLanded(); drawTrack(); return true; } return false; }

var q = new URLSearchParams(location.search).get('preview');
(q ? sha256hex(q) : Promise.resolve('')).then(function(h){
  preview = !!h && h === window.PREVIEW_HASH;
  return syncClock();
}).then(function(){
  drawTrack();
  if (!check()) {
    var t = setInterval(function(){ if (check()) clearInterval(t); }, 15000);
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) syncClock().then(check); });
  }
});

/* ---------- Candles, confetti, wish ---------- */
function initCandles(){
  var cake = $('#cake'); if (!cake) return;
  var html = '', rows = [10, 11, 12], n = 0;
  for (var r = 0; r < 3; r++) {
    html += '<div class="crow r' + r + '">';
    for (var c = 0; c < rows[r]; c++) { n++; html += '<button type="button" class="candle" aria-label="Candle ' + n + '"><span class="flame"></span><span class="wick"></span><span class="stick"></span></button>'; }
    html += '</div>';
  }
  cake.innerHTML = html + '<svg class="body" viewBox="0 0 440 300" aria-hidden="true"><ellipse cx="220" cy="288" rx="216" ry="11" fill="#DDD4C4"/><ellipse cx="220" cy="280" rx="200" ry="16" fill="#0F1A31"/><rect x="20" y="168" width="400" height="112" fill="#14213D"/><ellipse cx="220" cy="168" rx="200" ry="22" fill="#1D2D50"/><path d="M20 232 H420" stroke="#C9A66B" stroke-width="1.5"/><path d="M20 240 H420" stroke="#C9A66B" stroke-width=".75"/><text x="220" y="266" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-style="italic" font-size="22" fill="#C9A66B">Happy Birthday, Yash</text><ellipse cx="220" cy="170" rx="170" ry="20" fill="#EFE7D6"/><rect x="50" y="62" width="340" height="108" fill="#FBF7EE"/><path d="M50 62 V170 M390 62 V170" stroke="#E6DFD2"/><path d="M50 150 H390" stroke="#C9A66B" stroke-width="1" stroke-dasharray="2 6"/><ellipse cx="220" cy="62" rx="170" ry="40" fill="#FFFDF8" stroke="#E6DFD2"/><path d="M50 62.0 Q58.5 109.7 67 79.4 Q75.5 108.7 84 86.0 Q92.5 126.9 101 90.6 Q109.5 114.8 118 94.0 Q126.5 130.6 135 96.6 Q143.5 126.5 152 98.7 Q160.5 137.9 169 100.2 Q177.5 126.3 186 101.2 Q194.5 136.7 203 101.8 Q211.5 130.7 220 102.0 Q228.5 140.3 237 101.8 Q245.5 127.1 254 101.2 Q262.5 135.9 271 100.2 Q279.5 128.3 288 98.7 Q296.5 136.1 305 96.6 Q313.5 121.0 322 94.0 Q330.5 127.6 339 90.6 Q347.5 117.3 356 86.0 Q364.5 121.5 373 79.4 Q381.5 106.5 390 62.0 L390 58.0 L380 71.5 L370 76.8 L360 80.7 L350 83.8 L340 86.3 L330 88.5 L320 90.3 L310 91.9 L300 93.3 L290 94.5 L280 95.4 L270 96.2 L260 96.9 L250 97.4 L240 97.7 L230 97.9 L220 98.0 L210 97.9 L200 97.7 L190 97.4 L180 96.9 L170 96.2 L160 95.4 L150 94.5 L140 93.3 L130 91.9 L120 90.3 L110 88.5 L100 86.3 L90 83.8 L80 80.7 L70 76.8 L60 71.5 L50 58.0 Z" fill="#C9A66B" opacity=".92"/><text x="220" y="140" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="34" fill="#A8834A">33</text></svg>';
  var candles = Array.prototype.slice.call(cake.querySelectorAll('.candle'));
  var left = candles.length, done = false, micStop = null;
  var counter = $('#ccount');
  function upd(){ counter.textContent = left ? left + ' of 33 still burning' : 'All 33 out. Happy birthday, Yash!'; }
  function blow(el){
    if (el.classList.contains('out')) return;
    el.classList.add('out'); left--; upd();
    if (!left && !done) finish();
  }
  candles.forEach(function(el){ el.addEventListener('click', function(){ blow(el); }); });
  function blowSome(n){
    var lit = candles.filter(function(c){ return !c.classList.contains('out'); });
    for (var i = 0; i < n && lit.length; i++) blow(lit.splice(Math.floor(Math.random() * lit.length), 1)[0]);
  }
  $('#tapblow').addEventListener('click', function(){
    var t = setInterval(function(){ blowSome(2); if (!left) clearInterval(t); }, 70);
  });
  $('#micblow').addEventListener('click', function(){
    var btn = this, hint = $('#michint');
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { hint.textContent = 'Your browser won’t share the microphone here. Tap the button below instead.'; return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) {}
    navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: false, autoGainControl: false}}).then(function(stream){
      var AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
      var src = ac.createMediaStreamSource(stream), an = ac.createAnalyser();
      an.fftSize = 1024; src.connect(an);
      var buf = new Float32Array(an.fftSize), streak = 0, raf;
      btn.disabled = true; hint.textContent = 'Listening… take a deep breath and blow hard at your phone!';
      if (songOn) { if (actx.state !== 'running') actx.resume(); songVolume(.3, 1.2); }
      (function loop(){
        an.getFloatTimeDomainData(buf);
        var s = 0; for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i];
        var rms = Math.sqrt(s / buf.length);
        streak = rms > 0.07 ? streak + 1 : 0;
        if (streak > 3 && streak % 3 === 0) blowSome(rms > 0.25 ? 3 : 1);
        if (left) raf = requestAnimationFrame(loop);
      })();
      micStop = function(){
        cancelAnimationFrame(raf); stream.getTracks().forEach(function(t){ t.stop(); }); ac.close();
        // iPhone keeps the volume turned down after using the mic; switch back to normal playback
        setTimeout(function(){
          try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
          if (actx && actx.state !== 'running') actx.resume();
        }, 250);
      };
    }).catch(function(err){ hint.textContent = (err && err.name === 'NotAllowedError') ? 'The microphone is switched off for this page. Tap the button below instead, or allow the microphone in your browser settings and reload.' : 'No microphone? No problem. Tap the button below.'; });
  });
  function finish(){
    done = true; if (micStop) micStop(); if (songOn) songVolume(1, 1.5); else setTimeout(playSong, 900); $('#micblow').disabled = true; $('#micblow').style.display = 'none'; $('#tapblow').style.display = 'none';
    $('#michint').textContent = 'Close your eyes. Make a wish.';
    confetti();
    setTimeout(function(){ var w = $('#wish'); w.classList.add('show'); }, 1200);
  }
  upd();
  $('#wishsend').addEventListener('click', function(){
    var t = $('#wishtext').value.trim();
    var msg = t ? 'My birthday wish 🎂: ' + t : 'I blew out all 33 candles 🎂 (my wish is a secret)';
    window.open('https://wa.me/' + window.WA + '?text=' + encodeURIComponent(msg), '_blank');
  });
  $('#wishkeep').addEventListener('click', function(){
    $('#wish').innerHTML = '<p style="margin:0;font-family:\'Cormorant Garamond\',serif;font-size:26px;text-align:center">Your secret is safe with the stars.</p>';
  });
}
function confetti(){
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var c = $('#confetti'), x = c.getContext('2d'), W, H, dpr = Math.min(window.devicePixelRatio || 1, 2);
  function size(){ W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size();
  var cols = ['#C9A66B', '#A8834A', '#14213D', '#E9DFC9', '#D98E8E', '#F2B544'], P = [];
  for (var i = 0; i < 220; i++) P.push({x: Math.random() * W, y: -20 - Math.random() * H * .6, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, vy: 2 + Math.random() * 3, vx: -1.5 + Math.random() * 3, r: Math.random() * 6, vr: -.2 + Math.random() * .4, c: cols[i % cols.length]});
  var t0 = performance.now();
  (function f(t){
    x.clearRect(0, 0, W, H);
    var alive = false;
    P.forEach(function(p){
      p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += .03;
      if (p.y < H + 20) alive = true;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r))); x.restore();
    });
    if (alive && t - t0 < 7000) requestAnimationFrame(f); else x.clearRect(0, 0, W, H);
  })(t0);
}
})();
