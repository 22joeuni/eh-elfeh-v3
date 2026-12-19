/* ايه الإفيه v0.3 — حسابات اللاعبين والشلل */
(function () {
  'use strict';
  var SB = 'https://pafrvbjcejxhthtafgsy.supabase.co';
  var KEY = 'sb_publishable_I22c_OOIwS0slj7kNybYiA_IExDOsES';
  var KEY_LS = 'efeh_acct_v1';
  var A = { player: null, group: null, groups: [] };

  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY_LS) || 'null');
      if (d && d.player) { A.player = d.player; A.group = d.group || null; }
    } catch (e) {}
  }
  function save() {
    try { localStorage.setItem(KEY_LS, JSON.stringify({ player: A.player, group: A.group })); } catch (e) {}
  }
  function rpc(fn, body) {
    return fetch(SB + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error((d && (d.message || d.hint)) || 'مشكلة في الاتصال');
        return d;
      });
    });
  }
  function get(path) {
    return fetch(SB + '/rest/v1/' + path, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
      .then(function (r) { return r.json(); });
  }
  function toast2(msg) { try { if (typeof toast === 'function') toast(msg); } catch (e) {} }
  function back() { return '<button class="back" data-act="home">‹ الرئيسية</button>'; }

  /* ---------- شاشة الحساب ---------- */
  function open() {
    if (!A.player) return renderForm();
    if (!A.group) return renderGroups();
    return renderGroupHome();
  }

  function chip() {
    if (!A.player) return '<button class="pill" data-act="account" style="margin-inline-start:6px">👤 حساب</button>';
    return '<button class="pill teal" data-act="account" style="margin-inline-start:6px">👤 ' + esc(A.player.username) + '</button>';
  }

  function renderForm() {
    screen(
      topbar(back(), pill('حساب جديد')) +
      '<h1>مين معانا؟</h1>' +
      '<p class="lede">اسمك ورقم موبايلك وبس. مفيش باسورد.</p>' +
      '<div class="field"><label>الاسم</label><input id="acc-un" type="text" maxlength="24" placeholder="اسمك في اللعبة" autocomplete="nickname"></div>' +
      '<div class="field"><label>رقم الموبايل</label><input id="acc-ph" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" dir="ltr" autocomplete="tel"></div>' +
      '<div id="acc-err" class="lede" style="color:var(--red);min-height:20px"></div>' +
      '<button class="btn primary" data-act="acc-save" style="margin-top:6px">يلا</button>'
    );
  }

  function savePlayer() {
    var un = (document.getElementById('acc-un') || {}).value || '';
    var ph = (document.getElementById('acc-ph') || {}).value || '';
    var err = document.getElementById('acc-err');
    un = un.trim(); ph = ph.trim();
    if (un.length < 2) { if (err) err.textContent = 'اكتب اسمك (حرفين على الأقل)'; return; }
    if (ph.replace(/\D/g, '').length < 8) { if (err) err.textContent = 'اكتب رقم موبايل صح'; return; }
    if (err) err.textContent = '';
    rpc('player_upsert', { p_username: un, p_phone: ph }).then(function (d) {
      if (!d.ok) {
        var m = { username_taken: 'الاسم ده متاخد، جرب اسم تاني', bad_phone: 'رقم الموبايل مش صح', bad_username: 'اكتب اسمك' }[d.error] || 'مش عارف أسجلك';
        if (err) err.textContent = m;
        return;
      }
      A.player = d.player;
      save();
      renderGroups();
    }).catch(function (e) { if (err) err.textContent = e.message; });
  }

  /* ---------- اختيار الشلة ---------- */
  function renderGroups() {
    rpc('player_groups', { p_player: A.player.id }).then(function (d) {
      A.groups = (d && d.groups) || [];
      var list = A.groups.map(function (g) {
        return '<button class="mode" data-act="acc-pick" data-id="' + g.id + '" data-name="' + esc(g.name) + '" data-code="' + esc(g.code) + '">' +
          '<span class="body"><span class="txt"><span class="name">' + esc(g.name) + '</span>' +
          '<span class="desc">' + num(g.members) + ' عضو · كود ' + esc(g.code) + '</span></span></span></button>';
      }).join('');
      screen(
        topbar(back(), pill(A.player.username)) +
        '<h1>شلتك مين؟</h1>' +
        '<p class="lede">شلة جديدة بيطلع لها كود، أو ادخل بكود شلة موجودة.</p>' +
        (list ? '<div class="modes">' + list + '</div>' : '') +
        '<div class="btnrow" style="margin-top:10px">' +
        '<button class="btn primary" data-act="acc-new">شلة جديدة</button>' +
        '<button class="btn ghost" data-act="acc-join">عندي كود</button></div>' +
        '<p class="foot" style="margin-top:14px"><button class="btn ghost" data-act="acc-out">خروج من الحساب</button></p>'
      );
    }).catch(function () {
      screen(topbar(back(), '') + '<h1>مش عارف أجيب الشلل</h1><p class="lede">جرب تاني.</p>');
    });
  }

  function renderNewGroup() {
    screen(
      topbar(back(), pill('شلة جديدة')) +
      '<h1>اسم الشلة؟</h1>' +
      '<p class="lede">هيطلع لك كود تبعته لأصحابك.</p>' +
      '<div class="field"><label>اسم الشلة</label><input id="grp-name" type="text" maxlength="30" placeholder="مثال: شلة الشارع"></div>' +
      '<div id="acc-err" class="lede" style="color:var(--red);min-height:20px"></div>' +
      '<button class="btn primary" data-act="acc-make">اعمل الشلة</button>'
    );
  }

  function renderJoin() {
    screen(
      topbar(back(), pill('كود الشلة')) +
      '<h1>اكتب الكود</h1>' +
      '<p class="lede">الكود ٦ حروف/أرقام.</p>' +
      '<div class="field"><label>كود الشلة</label><input id="grp-code" type="text" maxlength="6" dir="ltr" style="text-transform:uppercase;letter-spacing:3px;text-align:center;font-size:24px" placeholder="ABC123"></div>' +
      '<div id="acc-err" class="lede" style="color:var(--red);min-height:20px"></div>' +
      '<button class="btn primary" data-act="acc-dojoin">ادخل</button>'
    );
  }

  function makeGroup() {
    var nm = ((document.getElementById('grp-name') || {}).value || '').trim();
    var err = document.getElementById('acc-err');
    if (nm.length < 2) { if (err) err.textContent = 'اكتب اسم الشلة'; return; }
    rpc('group_create', { p_player: A.player.id, p_name: nm }).then(function (d) {
      if (!d.ok) { if (err) err.textContent = 'مش عارف أعمل الشلة'; return; }
      A.group = d.group; save(); renderGroupHome();
    }).catch(function (e) { if (err) err.textContent = e.message; });
  }

  function doJoin() {
    var cd = ((document.getElementById('grp-code') || {}).value || '').trim().toUpperCase();
    var err = document.getElementById('acc-err');
    if (cd.length < 4) { if (err) err.textContent = 'اكتب الكود كامل'; return; }
    rpc('group_join', { p_player: A.player.id, p_code: cd }).then(function (d) {
      if (!d.ok) { if (err) err.textContent = d.error === 'no_group' ? 'مفيش شلة بالكود ده' : 'مش عارف أدخلك'; return; }
      A.group = d.group; save(); renderGroupHome();
    }).catch(function (e) { if (err) err.textContent = e.message; });
  }

  /* ---------- شاشة الشلة ---------- */
  function renderGroupHome() {
    var g = A.group;
    var head = topbar(back(), pill(g.code));
    screen(head + '<h1>' + esc(g.name) + '</h1>' +
      '<p class="lede">كود الشلة: <b dir="ltr" style="font-size:19px;letter-spacing:2px">' + esc(g.code) + '</b> — ابعته لأصحابك يدخلوا بيه.</p>' +
      '<h2 style="margin:6px 0">الترتيب</h2>' +
      '<div id="acc-board" class="board"><p class="lede">بيحمّل…</p></div>' +
      '<div class="btnrow" style="margin-top:14px">' +
      '<button class="btn primary" data-act="home">العب</button>' +
      '<button class="btn ghost" data-act="acc-switch">شلة تانية</button></div>' +
      '<p class="foot" style="margin-top:12px"><button class="btn ghost" data-act="acc-out">خروج من الحساب</button></p>');
    loadBoard();
  }

  function loadBoard() {
    if (!A.group) return;
    var rank = [];
    get('group_ranking?select=player_id,username,points,games,best&group_id=eq.' + A.group.id + '&order=points.desc,username.asc')
      .then(function (rows) {
        rank = rows || [];
        var box = document.getElementById('acc-board');
        if (!box) return;
        if (!rows || !rows.length) { box.innerHTML = '<p class="lede">لسه محدش لعب.</p>'; return; }
        box.innerHTML = rows.map(function (r, i) {
          return '<div class="row' + (i === 0 && r.points > 0 ? ' win' : '') + '"><span>' + num(i + 1) + '. ' + esc(r.username) +
            '</span><b>' + num(r.points) + '</b></div>';
        }).join('') + '<p class="lede" style="margin-top:8px;font-size:12px">النقط = مجموع اللي جابه في سينجل بائس. الجلسات الجماعية بتتسجل في النشاط.</p>';
        return get('game_results?select=mode,points,total,winner_name,played_at,player_id&group_id=eq.' + A.group.id + '&order=played_at.desc&limit=6');
      })
      .then(function (res) {
        if (!res || !res.length) return;
        var box = document.getElementById('acc-board');
        if (!box) return;
        var names = { single: 'سينجل', judge: 'حكم', pass: 'عالمكشوف', nowords: 'صوتك ميطلعش' };
        box.innerHTML += '<h2 style="margin:14px 0 6px;font-size:16px">آخر الجلسات</h2>' + res.map(function (r) {
          var pname = '';
          for (var k = 0; k < rank.length; k++) { if (rank[k].player_id === r.player_id) pname = rank[k].username; }
          var who = r.winner_name ? ('الكسبان: ' + esc(r.winner_name)) : (pname ? esc(pname) : 'جلسة');
          var pts = (r.points != null) ? (' — ' + num(r.points) + (r.total ? '/' + num(r.total) : '') + ' نقط') : '';
          return '<p class="lede" style="margin:2px 0">' + esc(names[r.mode] || r.mode) + ': ' + who + pts + '</p>';
        }).join('');
      })
      .catch(function () {});
  }

  /* ---------- تسجيل النتايج ---------- */
  function record(mode, points, total, winner) {
    if (!A.player || !A.group) return;
    rpc('result_add', {
      p_player: A.player.id, p_group: A.group.id, p_mode: mode,
      p_points: (points == null ? null : points), p_total: (total == null ? null : total),
      p_winner: winner || null
    }).catch(function () {});
  }

  function onAction(act, el) {
    if (act === 'account') { open(); return true; }
    if (act === 'acc-save') { savePlayer(); return true; }
    if (act === 'acc-new') { renderNewGroup(); return true; }
    if (act === 'acc-join') { renderJoin(); return true; }
    if (act === 'acc-make') { makeGroup(); return true; }
    if (act === 'acc-dojoin') { doJoin(); return true; }
    if (act === 'acc-pick') {
      A.group = { id: el.dataset.id, name: el.dataset.name, code: el.dataset.code };
      save(); renderGroupHome(); return true;
    }
    if (act === 'acc-switch') { A.group = null; save(); renderGroups(); return true; }
    if (act === 'acc-out') {
      A.player = null; A.group = null; save();
      if (typeof renderHome === 'function') renderHome();
      return true;
    }
    return false;
  }

  load();
  window.ACC = {
    chip: chip,
    open: open,
    handle: onAction,
    singleEnd: function (score, target) { record('single', score, target, null); },
    groupEnd: function (mode, winner) { record(mode || 'group', null, null, winner); },
    player: function () { return A.player; },
    group: function () { return A.group; }
  };
})();
