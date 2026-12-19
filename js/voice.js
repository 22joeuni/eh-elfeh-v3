/* علي صوتك — إجابات بالصوت، وأعلى صوت = نقط أكتر */
(function () {
  'use strict';
  var QSEC = 7;        /* ثواني السؤال */
  var CAL = 1600;      /* مدة قياس السكوت */
  var QN = 8;          /* عدد الأسئلة في الجولة */
  var V = { stream: null, ctx: null, an: null, buf: null, base: 0.006, deck: [], i: 0, pts: 0, team: false, peak: 0, timer: null, raf: 0, on: false };

  function stop() {
    V.on = false;
    if (V.raf) { cancelAnimationFrame(V.raf); V.raf = 0; }
    if (V.timer) { clearInterval(V.timer); V.timer = null; }
    if (V.stream) { try { V.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} V.stream = null; }
    if (V.ctx) { try { V.ctx.close(); } catch (e) {} V.ctx = null; }
    V.an = null; V.buf = null;
  }

  function rmsNow() {
    if (!V.an || !V.buf) return 0;
    V.an.getFloatTimeDomainData(V.buf);
    var s = 0;
    for (var k = 0; k < V.buf.length; k++) s += V.buf[k] * V.buf[k];
    return Math.sqrt(s / V.buf.length);
  }

  /* الفرق بالديسيبل عن سكوت البداية — مش مستوى مطلق، عشان يشتغل على أي موبايل */
  function dbOf(r) { return 20 * Math.log10(Math.max(r, 1e-6) / Math.max(V.base, 1e-6)); }

  /* ١ مسموع / ٢ عالي / ٣ عالي جدًا / ٤ أقصى حاجة */
  function ptsOf(d) { return d >= 24 ? 4 : d >= 18 ? 3 : d >= 12 ? 2 : d >= 6 ? 1 : 0; }

  function micFail(err) {
    stop();
    var name = (err && (err.name || err.code)) || '';
    var msg = 'المتصفح مش عارف يفتح المايك.';
    if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') {
      msg = 'المايك مرفوض. المود ده كله بالصوت، فمن غير إذن المايك مش هيشتغل.';
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      msg = 'مفيش مايك متوصل بالتليفون.';
    } else if (name === 'NotReadableError' || name === 'TrackStartError') {
      msg = 'المايك مشغول بتطبيق تاني. اقفل المكالمة أو التطبيق وجرب.';
    } else if (name === 'NotSupportedError' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      msg = 'المتصفح ده مش بيدعم تسجيل الصوت. جرّب كروم أو سفاري.';
    }
    screen(
      topbar(backBtn(), pill('علي صوتك')) +
      '<h1>محتاجين المايك</h1>' +
      '<p class="lede">' + esc(msg) + '</p>' +
      '<div class="micnote"><b>إزاي تسمح بالمايك:</b><br>' +
      'من علامة القفل جنب العنوان ← الأذونات ← المايك ← اسمح، وبعدين اضغط «جرّب تاني».</div>' +
      '<div class="btnrow" style="margin-top:12px">' +
      '<button class="btn primary" data-act="v-retry">جرّب تاني</button>' +
      '<button class="btn ghost" data-act="home">الرئيسية</button></div>'
    );
  }

  function open() {
    stop();
    screen(
      topbar(backBtn(), pill('مود جديد')) +
      '<h1>علي صوتك</h1>' +
      '<p class="lede">مفيش كتابة. بتتكلم والإجابة بتتسمع. أعلى صوت = نقط أكتر (من ١ لـ ٤ لكل سؤال).</p>' +
      '<div class="btnrow" style="margin-top:10px">' +
      '<button class="btn primary" data-act="v-go" data-team="0">سينجل — لوحدي</button></div>' +
      '<div class="btnrow" style="margin-top:10px">' +
      '<button class="btn ghost" data-act="v-go" data-team="1">شلة — كلكم مع بعض</button></div>' +
      '<p class="foot" style="margin-top:14px">كل سؤال ليه ' + num(QSEC) + ' ثواني. لو مسمعناش صوت، السؤال بيتلغي.</p>'
    );
  }

  /* الإذن بيتطلب من اللمسة نفسها، والتايمر مش بيبدأ غير بعد ما الإذن يخلص */
  function begin(team) {
    V.team = !!team;
    screen(
      topbar(backBtn(), pill('علي صوتك')) +
      '<h1>بنفتح المايك…</h1>' +
      '<p class="lede">المتصفح هيسألك إذن المايك. وافق، وبعدها هنقيس السكوت ثانيتين وبعدين نبدأ.</p>'
    );
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return micFail({ name: 'NotSupportedError' });
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    }).then(function (st) {
      V.stream = st;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return micFail({ name: 'NotSupportedError' });
      V.ctx = new AC();
      if (V.ctx.state === 'suspended') { try { V.ctx.resume(); } catch (e) {} }
      var src = V.ctx.createMediaStreamSource(st);
      V.an = V.ctx.createAnalyser();
      V.an.fftSize = 2048;
      V.an.smoothingTimeConstant = 0.2;
      V.buf = new Float32Array(V.an.fftSize);
      src.connect(V.an);
      calibrate();
    }).catch(function (e) { micFail(e); });
  }

  /* قياس سكوت البداية */
  function calibrate() {
    screen(
      topbar(backBtn(), pill('علي صوتك')) +
      '<h1>اسكتوا لحظة</h1>' +
      '<p class="lede">بنسجل مستوى السكوت عندكم عشان النقط تبقى عادلة على أي موبايل. خليكوا ساكتين ثانيتين.</p>' +
      '<div class="vtime"><i id="calbar" style="width:0%"></i></div>'
    );
    var t0 = performance.now(), sum = 0, n = 0, mx = 0;
    V.on = true;
    (function loop() {
      if (!V.on) return;
      var r = rmsNow();
      sum += r; n++; if (r > mx) mx = r;
      var p = Math.min(100, (performance.now() - t0) / CAL * 100);
      var b = document.getElementById('calbar');
      if (b) b.style.width = p.toFixed(1) + '%';
      if (performance.now() - t0 < CAL) { V.raf = requestAnimationFrame(loop); return; }
      var avg = n ? sum / n : 0.005;
      /* سكوت أعلى شوية من المتوسط + أرضية صغيرة */
      V.base = Math.max(avg * 1.6, 0.004, Math.min(mx * 1.2, avg * 4));
      V.deck = deckFor(S.cat, QN);
      V.i = 0; V.pts = 0;
      if (!V.deck.length) { stop(); toast('مفيش أسئلة في القسم ده'); return renderHome(); }
      renderQ();
    })();
  }

  function renderQ() {
    if (V.i >= V.deck.length) return renderEnd();
    var it = V.deck[V.i];
    V.peak = 0;
    screen(
      topbar(backBtn(), pill('سؤال ' + num(V.i + 1) + ' من ' + num(V.deck.length))) +
      qCard(it, { label: 'علي صوتك' }) +
      '<p class="lede" id="vmsg">' + (V.team ? 'كلكم مع بعض، صوتوا بأعلى حاجة عندكم' : 'اتكلم بصوت عالي') + '</p>' +
      '<div class="vmeter"><i id="vbar"></i></div>' +
      '<div class="vtime"><i id="vtime"></i></div>' +
      '<div class="vpts" id="vpts">٠ نقط</div>'
    );
    round(it);
  }

  function round(it) {
    var left = QSEC * 1000, t0 = performance.now(), lastPts = 0;
    V.on = true;
    if (V.timer) clearInterval(V.timer);
    V.timer = setInterval(function () {
      if (!V.on) return;
      var r = rmsNow();
      var d = dbOf(r);
      if (d > V.peak) V.peak = d;
      var bar = document.getElementById('vbar');
      if (bar) bar.style.width = Math.max(0, Math.min(100, d / 30 * 100)).toFixed(1) + '%';
      var p = ptsOf(V.peak);
      if (p !== lastPts) {
        lastPts = p;
        var vp = document.getElementById('vpts');
        if (vp) vp.textContent = num(p) + ' نقط';
        if (p >= 1) buzz(12);
      }
      var el = performance.now() - t0;
      var leftp = Math.max(0, 100 - el / (QSEC * 1000) * 100);
      var tb = document.getElementById('vtime');
      if (tb) tb.style.width = leftp.toFixed(1) + '%';
      if (p >= 4 || el >= QSEC * 1000) {
        clearInterval(V.timer); V.timer = null;
        V.pts += p;
        if (p > 0) sfx('correct'); else sfx('wrong');
        showResult(it, p);
      }
    }, 100);
  }

  function showResult(it, p) {
    var line = p === 0 ? 'مسمعناش صوت — السؤال اتلغى' :
      p === 1 ? 'مسموع — نقطة' : p === 2 ? 'عالي — نقطتين' : p === 3 ? 'عالي جدًا — ٣ نقط' : 'أعلى حاجة — ٤ نقط';
    screen(
      topbar(backBtn(), pill('سؤال ' + num(V.i + 1))) +
      '<h1 class="vres ' + (p ? 'good' : 'bad') + '">' + esc(line) + '</h1>' +
      '<div class="ansbox big"><span class="lbl">الإجابة</span><span class="val">' + esc(it.answer) + '</span>' +
      (it.src ? '<span class="src">' + esc(it.src) + '</span>' : '') + '</div>' +
      '<div class="scorebar"><span class="lbl">مجموعك</span>' +
      '<span class="val"><b>' + num(V.pts) + '</b><i>من ' + num(V.deck.length * 4) + '</i></span></div>' +
      '<div class="btnrow" style="margin-top:10px">' +
      '<button class="btn primary" data-act="v-next">السؤال اللي بعده</button></div>'
    );
  }

  function next() { V.i++; if (V.i >= V.deck.length) return renderEnd(); renderQ(); }

  function renderEnd() {
    stop();
    var max = V.deck.length * 4;
    var g = (window.ACC && ACC.group) ? ACC.group() : null;
    var saved = false;
    if (V.team && g && window.ACC && ACC.voiceEnd) { ACC.voiceEnd(V.pts, max); saved = true; }
    var note = V.team
      ? (saved ? 'اتسجلت لشلة «' + esc(g.name) + '» في الداشبورد.' : 'سجّل دخولك وشلتك عشان النقط تتسجل في الداشبورد.')
      : 'مود السينجل بالصوت مش بيدخل ترتيب سينجل بائس، عشان الترتيب لسه على الكتابة.';
    sfx(V.pts >= max / 2 ? 'win' : 'tap');
    if (V.pts >= max / 2) confetti(60);
    screen(
      topbar(backBtn(), pill('خلصت الجولة')) +
      '<h1>' + num(V.pts) + ' من ' + num(max) + '</h1>' +
      '<p class="lede">' + esc(note) + '</p>' +
      '<div class="btnrow" style="margin-top:10px">' +
      '<button class="btn primary" data-act="v-again">جولة تانية</button>' +
      '<button class="btn ghost" data-act="home">الرئيسية</button></div>'
    );
  }

  function onAction(act, el) {
    if (act === 'v-go') { begin(el.dataset.team === '1'); return true; }
    if (act === 'v-retry') { begin(V.team); return true; }
    if (act === 'v-next') { next(); return true; }
    if (act === 'v-again') { open(); return true; }
    return false;
  }

  window.VOICE = { start: open, stop: stop, handle: onAction, mic: function () { return !!V.stream; } };
})();
