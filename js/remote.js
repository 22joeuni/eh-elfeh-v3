/* كروت ايه الإفيه من سوبابيز — لو مفيش نت أو الداتا فاضية، اللعبة بتكمل بكروت js/content.js */
(function () {
  var SB = 'https://pafrvbjcejxhthtafgsy.supabase.co';
  var KEY = 'sb_publishable_I22c_OOIwS0slj7kNybYiA_IExDOsES';
  window.ITEMS_READY = fetch(SB + '/rest/v1/cards?select=*&active=eq.true&order=position.asc,created_at.asc', {
    headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }
  }).then(function (r) {
    if (!r.ok) return null;
    return r.json();
  }).then(function (rows) {
    if (!Array.isArray(rows) || !rows.length) return null;
    var items = rows.map(function (c) {
      var it = { cat: c.cat, prompt: c.prompt, answer: c.answer };
      if (c.hint) it.hint = c.hint;
      if (c.src) it.src = c.src;
      if (c.img) it.img = c.img;
      if (c.reveal) it.reveal = c.reveal;
      if (Array.isArray(c.extra_answers) && c.extra_answers.length) it.extras = c.extra_answers;
      if (c.video_id) it.video = { id: c.video_id, start: c.video_start || 0, end: c.video_end || 0 };
      return it;
    });
    window.ITEMS = items;
    return items;
  }).catch(function () { return null; });
})();
