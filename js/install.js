/* حفظ اللعبة على الهوم سكرين + زرار الـAPK */
(function () {
  'use strict';
  var DEF = null;

  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isAndroid() { return /Android/i.test(navigator.userAgent || ''); }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    DEF = e;
  });
  window.addEventListener('appinstalled', function () {
    DEF = null;
    try { if (window.STATS) STATS.install(); } catch (err) {}
    try { toast('تمام — اللعبة بقت على الشاشة الرئيسية'); } catch (err) {}
  });

  function sheet(title, lines, note) {
    var old = document.querySelector('.isheet-wrap');
    if (old) old.remove();
    var w = document.createElement('div');
    w.className = 'isheet-wrap';
    w.innerHTML =
      '<div class="isheet" role="dialog" aria-modal="true">' +
      '<h2>' + title + '</h2>' +
      '<ol>' + lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ol>' +
      (note ? '<p class="isnote">' + note + '</p>' : '') +
      '<button class="btn primary" type="button" id="isheet-ok">فهمت</button>' +
      '</div>';
    document.body.appendChild(w);
    w.addEventListener('click', function (e) { if (e.target === w) w.remove(); });
    w.querySelector('#isheet-ok').addEventListener('click', function () { w.remove(); });
  }

  function install() {
    if (isStandalone()) { try { toast('اللعبة متحفظة عندك خلاص'); } catch (e) {} return; }
    if (DEF) {
      var d = DEF; DEF = null;
      try { d.prompt(); } catch (e) {}
      if (d.userChoice && d.userChoice.then) {
        d.userChoice.then(function (r) {
          if (r && r.outcome === 'accepted') {
            try { if (window.STATS) STATS.install(); } catch (e) {}
            try { toast('تمام — اللعبة بقت على الشاشة الرئيسية'); } catch (e) {}
          }
        }).catch(function () {});
      }
      return;
    }
    if (isIOS()) {
      sheet('حفظ على الشاشة الرئيسية', [
        'اضغط زرار المشاركة (المربع اللي فيه سهم طالع) تحت في سفاري.',
        'انزل واختار «إضافة إلى الشاشة الرئيسية».',
        'اضغط «إضافة» — وهتلاقي أيقونة اللعبة على شاشتك.'
      ], 'لازم تفتح الصفحة من سفاري، مش من جوّه تطبيق تاني.');
      return;
    }
    if (isAndroid()) {
      sheet('حفظ على الشاشة الرئيسية', [
        'اضغط النقط التلاتة (⋮) فوق في كروم.',
        'اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
        'اضغط «تثبيت».'
      ], 'لو مالقيتش الاختيار، جرّب تفتح الصفحة من كروم مش من جوّه تطبيق تاني.');
      return;
    }
    sheet('حفظ على الشاشة الرئيسية', [
      'من قائمة المتصفح (⋮ أو •••) اختار «تثبيت» أو «إضافة إلى الشاشة الرئيسية».',
      'أو افتح اللعبة من موبايلك عشان تثبتها كتطبيق.'
    ], '');
  }

  /* ملف الـAPK والنسخة — لما تطلع نسخة جديدة غيّر السطرين دول وابعت الملف الجديد معاه */
  var APK = { file: 'apk/eh-elfeh-1.0.0.apk', version: '1.0.0' };

  function apk() {
    var old = document.querySelector('.isheet-wrap');
    if (old) old.remove();
    var w = document.createElement('div');
    w.className = 'isheet-wrap';
    w.innerHTML =
      '<div class="isheet" role="dialog" aria-modal="true">' +
      '<h2>تحميل الـAPK</h2>' +
      '<p class="isnote" style="margin-top:0">نسخة ' + APK.version + ' — نفس اللعبة كتطبيق أندرويد — بتفتح على طول من غير متصفح.</p>' +
      '<a class="btn primary" href="' + APK.file + '" download style="margin-top:6px">نزّل الملف</a>' +
      '<p class="isnote">أندرويد بس. أول مرة الموبايل هيسألك تسمح بالتثبيت من مصدر غير معروف — اختار «السماح».</p>' +
      '<button class="btn ghost" type="button" id="isheet-ok">تمام</button>' +
      '</div>';
    document.body.appendChild(w);
    w.addEventListener('click', function (e) { if (e.target === w) w.remove(); });
    w.querySelector('#isheet-ok').addEventListener('click', function () { w.remove(); });
  }

  function handle(act) {
    if (act === 'install') { install(); return true; }
    if (act === 'apk') { apk(); return true; }
    return false;
  }

  window.INSTALL = { handle: handle, open: install, apk: apk, prompt: function () { return !!DEF; }, standalone: isStandalone };
})();
