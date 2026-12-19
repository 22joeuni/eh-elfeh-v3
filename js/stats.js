/* ايه الإفيه — عدّاد زوار وتحميلات بسيط. مفيش كوكيز ومفيش بيانات شخصية. */
(function () {
  'use strict';
  var SB = 'https://pafrvbjcejxhthtafgsy.supabase.co';
  var KEY = 'sb_publishable_I22c_OOIwS0slj7kNybYiA_IExDOsES';
  var VERSION = 'v0.3';
  var EP = SB + '/rest/v1/page_events';

  function vid() {
    try {
      var k = 'eh_vid', v = localStorage.getItem(k);
      if (!v) {
        v = 'v' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        localStorage.setItem(k, v);
      }
      return v;
    } catch (e) { return null; }
  }
  function standalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function post(row) {
    try {
      fetch(EP, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          apikey: KEY,
          Authorization: 'Bearer ' + KEY,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(row)
      }).catch(function () {});
    } catch (e) {}
  }
  function seen() {
    post({ version: VERSION, kind: 'view', vid: vid(), standalone: standalone() });
  }
  function installed() {
    try {
      if (localStorage.getItem('eh_inst')) return;
      localStorage.setItem('eh_inst', '1');
    } catch (e) {}
    post({ version: VERSION, kind: 'install', vid: vid(), standalone: true });
  }

  window.STATS = { install: installed, view: seen };
  window.addEventListener('appinstalled', installed);

  function later() { setTimeout(seen, 1200); }
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later);
})();
