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
    return '<figure>' + media + '<figcaption>' + (it.c ? '<span class="c">' + esc(it.c) + '</span>' : '') +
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
  $('#seal-k').textContent = preview ? 'Connecting flight · Preview for Saloni' : 'Connecting flight · Now boarding';
  $('#seal-h').textContent = 'You have landed in thirty-three';
  $('#seal-p').textContent = 'It is now your birthday in New York too. The second half of your gift is waiting.';
  var b = $('#seal-b'); b.disabled = false; b.textContent = 'Open part two'; b.classList.remove('ghost');
  b.onclick = openArrival;
}
function openArrival(){
  if (!opened) {
    $('#arrival').innerHTML = unscramble();
    opened = true;
    initCandles();
  }
  var a = $('#arrival'); a.classList.add('open');
  a.scrollIntoView({behavior: 'smooth'});
}
function check(){ if (preview || now() >= UNLOCK) { setLanded(); return true; } return false; }
var q = new URLSearchParams(location.search).get('preview');
(q ? sha256hex(q) : Promise.resolve('')).then(function(h){
  preview = !!h && h === window.PREVIEW_HASH;
  return syncClock();
}).then(function(){
  if (!check()) {
    var t = setInterval(function(){ if (check()) clearInterval(t); }, 15000);
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) syncClock().then(check); });
  }
});

/* ---------- Candles, confetti, wish ---------- */
function initCandles(){
  var cake = $('#cake'); if (!cake) return;
  var html = '';
  for (var r = 0; r < 3; r++) {
    html += '<div class="crow">';
    for (var c = 0; c < 11; c++) html += '<button type="button" class="candle" aria-label="Candle ' + (r * 11 + c + 1) + '"><span class="flame"></span><span class="wick"></span><span class="stick"></span></button>';
    html += '</div>';
  }
  cake.innerHTML = html + '<div style="height:18px"></div>';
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
    navigator.mediaDevices.getUserMedia({audio: true}).then(function(stream){
      var AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
      var src = ac.createMediaStreamSource(stream), an = ac.createAnalyser();
      an.fftSize = 1024; src.connect(an);
      var buf = new Float32Array(an.fftSize), streak = 0, raf;
      btn.disabled = true; hint.textContent = 'Listening… blow gently at the bottom of your phone.';
      (function loop(){
        an.getFloatTimeDomainData(buf);
        var s = 0; for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i];
        var rms = Math.sqrt(s / buf.length);
        streak = rms > 0.09 ? streak + 1 : 0;
        if (streak > 2 && streak % 3 === 0) blowSome(rms > 0.25 ? 3 : 1);
        if (left) raf = requestAnimationFrame(loop);
      })();
      micStop = function(){ cancelAnimationFrame(raf); stream.getTracks().forEach(function(t){ t.stop(); }); ac.close(); };
    }).catch(function(){ hint.textContent = 'No microphone? No problem. Tap the button below.'; });
  });
  function finish(){
    done = true; if (micStop) micStop(); $('#micblow').disabled = true; $('#tapblow').style.display = 'none';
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
