/* افغان‌بازار — بیلبورد تبلیغاتی
   - ۷ جای ثابت تبلیغ در صفحه‌ها (data-bb در index.html + دو جای «بین آگهی‌ها» که draw() می‌سازد)
   - دادهٔ بیلبوردها در جدول Supabase به نام billboards (خواندن: همه، نوشتن: فقط ادمین؛ supabase_billboards.sql)
   - ادمین: روی هر بیلبورد دکمهٔ «روشن/خاموش» و «ویرایش» می‌بیند + دکمهٔ شناور 🪧 و دکمه‌ای در پروفایل
   - بعد از app.js بارگذاری می‌شود (از esc, toast, sb, myId, adminFlag, compressImage, uploadImg, SAFE_IMG آن استفاده می‌کند) */
(function () {
  'use strict';
  var CACHE_KEY = 'ab_bb_cache';
  var SLOTS = [
    { id: 'r-top',    fa: 'پرچون — بالای صفحه',   ps: 'پرچون — د پاڼې سر' },
    { id: 'r-feed',   fa: 'پرچون — بین آگهی‌ها',  ps: 'پرچون — د اعلانونو ترمنځ' },
    { id: 'r-bottom', fa: 'پرچون — پایین صفحه',   ps: 'پرچون — د پاڼې لاندې' },
    { id: 'w-top',    fa: 'عمده — بالای صفحه',    ps: 'عمده — د پاڼې سر' },
    { id: 'w-feed',   fa: 'عمده — بین آگهی‌ها',   ps: 'عمده — د اعلانونو ترمنځ' },
    { id: 'm-top',    fa: 'طبابت — بالای صفحه',   ps: 'طبابت — د پاڼې سر' },
    { id: 'm-feed',   fa: 'طبابت — بین آگهی‌ها',  ps: 'طبابت — د اعلانونو ترمنځ' }
  ];
  var L = {
    fa: { ad: 'تبلیغات', edit: 'ویرایش', on: 'روشن', off: 'خاموش', empty: 'خالی (برای عموم دیده نمی‌شود)',
      fab: '🪧 بیلبورد', mgr: '🪧 مدیریت بیلبوردهای تبلیغاتی', close: 'بستن', save: 'ذخیره', del: 'حذف بیلبورد',
      pick: 'انتخاب عکس', rm: 'حذف عکس', size: 'اندازهٔ پیشنهادی عکس: ۱۲۰۰×۳۰۰ (عرضی). بدون عکس هم می‌شود؛ فقط متن نمایش داده می‌شود.',
      title: 'عنوان (اختیاری)', body: 'متن کوتاه (اختیاری)', link: 'لینک بیلبورد (اختیاری، مثل https://example.com یا tel:+93700000000)',
      active: 'این بیلبورد برای همه نمایش داده شود', saved: '✅ بیلبورد ذخیره شد', deleted: '🗑️ بیلبورد حذف شد',
      needContent: 'برای روشن کردن، عکس یا عنوان بگذارید.', badLink: 'لینک باید با https:// یا tel: شروع شود.',
      noTable: 'جدول بیلبورد ساخته نشده؛ فایل supabase_billboards.sql را در Supabase اجرا کنید.',
      noPerm: 'دسترسی ادمین تایید نشد؛ دوباره وارد شوید.', confirmDel: 'این بیلبورد حذف شود؟', state: 'وضعیت', slotLbl: 'جای بیلبورد' },
    ps: { ad: 'اعلان', edit: 'سمون', on: 'فعال', off: 'بند', empty: 'تش (عامو ته نه ښکاري)',
      fab: '🪧 بیلبورډ', mgr: '🪧 د اعلاني بیلبورډونو مدیریت', close: 'تړل', save: 'ثبتول', del: 'بیلبورډ ړنګول',
      pick: 'انځور غوره کړئ', rm: 'انځور لرې کړئ', size: 'وړاندیز شوی انځور: ۱۲۰۰×۳۰۰ (افقي). پرته له انځور هم کېدای شي؛ یوازې متن ښکاري.',
      title: 'سرلیک (اختیاري)', body: 'لنډ متن (اختیاري)', link: 'د بیلبورډ لینک (اختیاري، لکه https://example.com یا tel:+93700000000)',
      active: 'دا بیلبورډ ټولو ته وښودل شي', saved: '✅ بیلبورډ ثبت شو', deleted: '🗑️ بیلبورډ ړنګ شو',
      needContent: 'د فعالولو لپاره انځور یا سرلیک ورکړئ.', badLink: 'لینک باید په https:// یا tel: پیل شي.',
      noTable: 'د بیلبورډ جدول نشته؛ supabase_billboards.sql په Supabase کې چلوئ.',
      noPerm: 'د ادمین لاسرسی تایید نشو؛ بیا ننوځئ.', confirmDel: 'دا بیلبورډ ړنګ شي؟', state: 'حالت', slotLbl: 'د بیلبورډ ځای' }
  };
  var DATA = {};
  try { DATA = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; } catch (e) { DATA = {}; }

  function lang() { try { return currentLang === 'ps' ? 'ps' : 'fa'; } catch (e) { return 'fa'; } }
  function tr(k) { return L[lang()][k] || L.fa[k] || k; }
  function isAdmin() { try { return !!adminFlag; } catch (e) { return false; } }
  function slotOf(id) { for (var i = 0; i < SLOTS.length; i++) if (SLOTS[i].id === id) return SLOTS[i]; return null; }
  function label(id) { var s = slotOf(id); return s ? s[lang()] : id; }
  function E(s) { return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function safeImg(u) { try { return (typeof u === 'string' && SAFE_IMG.test(u)) ? u : ''; } catch (e) { return ''; } }
  function safeLink(u) { u = String(u || '').trim(); return /^(https?:\/\/[^\s"'<>]+|tel:\+?[0-9]{6,15})$/i.test(u) ? u : ''; }
  function say(m) { try { toast(m); } catch (e) { alert(m); } }
  function saveCache() { try { localStorage.setItem(CACHE_KEY, JSON.stringify(DATA)); } catch (e) {} }

  /* محتوای یک جا */
  function inner(slot) {
    var d = DATA[slot] || null, admin = isAdmin();
    var img = d ? safeImg(d.img_url) : '', title = d ? String(d.title || '') : '', body = d ? String(d.body || '') : '';
    var link = d ? safeLink(d.link_url) : '';
    var has = !!(img || title), live = !!(d && d.active && has);
    if (!live && !admin) return '';
    var cls = 'bb bb-' + slot + (slot.indexOf('feed') > -1 ? ' bb-feed' : '') + (live ? '' : ' bb-off');
    var html = '';
    if (has) {
      var content = img
        ? '<img src="' + E(img) + '" alt="' + E(title || tr('ad')) + '" loading="lazy" decoding="async">' +
          ((title || body) ? '<div class="bb-cap">' + (title ? '<b>' + E(title) + '</b>' : '') + (body ? '<span>' + E(body) + '</span>' : '') + '</div>' : '')
        : '<div class="bb-text"><b>' + E(title) + '</b>' + (body ? '<span>' + E(body) + '</span>' : '') + '</div>';
      var tag = '<span class="bb-tag">' + E(tr('ad')) + '</span>';
      html = link
        ? '<a class="' + cls + '" href="' + E(link) + '" target="_blank" rel="noopener noreferrer sponsored">' + tag + content + '</a>'
        : '<div class="' + cls + '">' + tag + content + '</div>';
    } else {
      html = '<div class="bb-empty">🪧 ' + E(label(slot)) + ' — ' + E(tr('empty')) + '</div>';
    }
    if (admin) {
      html += '<div class="bb-ctl"><button type="button" class="bb-sw' + (live ? '' : ' off') + '" data-bb-sw="' + slot + '">' + E(live ? tr('on') : tr('off')) + '</button>' +
              '<button type="button" data-bb-edit="' + slot + '">✎ ' + E(tr('edit')) + '</button></div>';
    }
    return html;
  }
  function render() {
    var els = document.querySelectorAll('[data-bb]');
    for (var i = 0; i < els.length; i++) {
      var id = els[i].getAttribute('data-bb');
      els[i].innerHTML = slotOf(id) ? inner(id) : '';
    }
    renderMgr();
  }
  /* برای جای «بین آگهی‌ها» که draw() داخل فهرست می‌گذارد */
  function feed(slot) { return '<div class="bb-wrap" data-bb="' + slot + '">' + inner(slot) + '</div>'; }

  function fetchAll() {
    if (typeof sb !== 'function' || !sb()) return Promise.resolve(false);
    return Promise.resolve(sb().from('billboards').select('slot,active,img_url,link_url,title,body,updated_at')).then(function (r) {
      if (!r || r.error || !r.data) return false;
      var m = {}; r.data.forEach(function (x) { if (slotOf(x.slot)) m[x.slot] = x; });
      DATA = m; saveCache(); render(); return true;
    }).catch(function () { return false; });
  }

  /* ---------- ذخیره در دیتابیس ---------- */
  function dbError(err) {
    var msg = String((err && (err.message || err.code)) || '');
    if (err && (err.code === '42P01' || err.code === 'PGRST205' || /billboards/i.test(msg) && /exist|schema cache/i.test(msg))) return tr('noTable');
    if (err && (err.code === '42501' || /row-level security|permission/i.test(msg))) return tr('noPerm');
    return '⚠️ ' + msg;
  }
  function upsertRow(row) {
    if (!isAdmin() || typeof sb !== 'function' || !sb()) { say(tr('noPerm')); return Promise.resolve(false); }
    row.updated_at = new Date().toISOString();
    try { row.updated_by = myId || null; } catch (e) {}
    return Promise.resolve(sb().from('billboards').upsert(row, { onConflict: 'slot' })).then(function (r) {
      if (r && r.error) { say(dbError(r.error)); return false; }
      DATA[row.slot] = row; saveCache(); render(); return true;
    }).catch(function (e) { say(dbError(e)); return false; });
  }
  function toggle(slot) {
    var d = DATA[slot];
    if (!d || !(safeImg(d.img_url) || d.title)) { openEditor(slot); say(tr('needContent')); return; }
    upsertRow({ slot: slot, active: !d.active, img_url: d.img_url || null, link_url: d.link_url || null, title: d.title || null, body: d.body || null });
  }

  /* ---------- پنجرهٔ ویرایش ---------- */
  var cur = null;
  function ensureEditor() {
    var d = document.getElementById('bb-dlg'); if (d) return d;
    d = document.createElement('dialog'); d.id = 'bb-dlg'; d.setAttribute('aria-label', 'bb');
    d.innerHTML = '<div class="bb-form">' +
      '<h2 id="bb-h"></h2>' +
      '<img class="bb-prev" id="bb-prev" alt="" hidden>' +
      '<div class="bb-row"><label class="capsule-btn" for="bb-file" id="bb-pick"></label><input type="file" id="bb-file" accept="image/*" hidden><button type="button" class="capsule-btn" id="bb-rm"></button></div>' +
      '<div class="bb-hint" id="bb-size"></div>' +
      '<label for="bb-title" id="bb-l-title"></label><input type="text" id="bb-title" maxlength="80">' +
      '<label for="bb-body" id="bb-l-body"></label><textarea id="bb-body" rows="2" maxlength="160"></textarea>' +
      '<label for="bb-link" id="bb-l-link"></label><input type="text" id="bb-link" dir="ltr" maxlength="300" placeholder="https://">' +
      '<label class="chk"><input type="checkbox" id="bb-active"> <span id="bb-l-active"></span></label>' +
      '<div class="bb-row"><button type="button" class="capsule-btn primary" id="bb-save"></button><button type="button" class="capsule-btn" id="bb-cancel"></button><button type="button" class="capsule-btn" id="bb-del" style="color:#d6324a;margin-inline-start:auto"></button></div>' +
      '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.querySelector('#bb-cancel').onclick = function () { d.close(); };
    d.querySelector('#bb-rm').onclick = function () { if (!cur) return; cur.img = ''; cur.newImg = null; showPrev(); };
    d.querySelector('#bb-file').onchange = function () {
      var f = this.files && this.files[0]; this.value = ''; if (!f || !cur) return;
      Promise.resolve(compressImage(f)).then(function (src) { cur.newImg = src; showPrev(); })
        .catch(function () { say('⚠️ ' + (lang() === 'ps' ? 'انځور ونه لوستل شو' : 'این عکس خوانده نشد')); });
    };
    d.querySelector('#bb-save').onclick = saveEditor;
    d.querySelector('#bb-del').onclick = delEditor;
    return d;
  }
  function showPrev() {
    var p = document.getElementById('bb-prev'), src = cur ? (cur.newImg || safeImg(cur.img)) : '';
    if (src) { p.src = src; p.hidden = false; } else { p.removeAttribute('src'); p.hidden = true; }
  }
  function openEditor(slot) {
    if (!isAdmin() || !slotOf(slot)) return;
    var d = ensureEditor(), row = DATA[slot] || {};
    cur = { slot: slot, img: row.img_url || '', newImg: null };
    d.querySelector('#bb-h').textContent = tr('slotLbl') + ': ' + label(slot);
    d.querySelector('#bb-pick').textContent = '📷 ' + tr('pick');
    d.querySelector('#bb-rm').textContent = tr('rm');
    d.querySelector('#bb-size').textContent = tr('size');
    d.querySelector('#bb-l-title').textContent = tr('title');
    d.querySelector('#bb-l-body').textContent = tr('body');
    d.querySelector('#bb-l-link').textContent = tr('link');
    d.querySelector('#bb-l-active').textContent = tr('active');
    d.querySelector('#bb-save').textContent = tr('save');
    d.querySelector('#bb-cancel').textContent = tr('close');
    d.querySelector('#bb-del').textContent = tr('del');
    d.querySelector('#bb-title').value = row.title || '';
    d.querySelector('#bb-body').value = row.body || '';
    d.querySelector('#bb-link').value = row.link_url || '';
    d.querySelector('#bb-active').checked = !!row.active;
    showPrev();
    if (!d.open) d.showModal();
  }
  function saveEditor() {
    if (!cur) return;
    var d = document.getElementById('bb-dlg'), btn = d.querySelector('#bb-save');
    var title = d.querySelector('#bb-title').value.trim(), body = d.querySelector('#bb-body').value.trim();
    var link = d.querySelector('#bb-link').value.trim(), active = d.querySelector('#bb-active').checked;
    if (link && !/^(https?:|tel:)/i.test(link)) link = 'https://' + link;
    if (link && !safeLink(link)) { say(tr('badLink')); return; }
    if (active && !(cur.newImg || cur.img || title)) { say(tr('needContent')); return; }
    btn.disabled = true;
    var slot = cur.slot;
    var up = cur.newImg ? Promise.resolve(uploadImg(cur.newImg, '-bb-' + slot)) : Promise.resolve(cur.img || '');
    up.then(function (url) {
      return upsertRow({ slot: slot, active: active, img_url: url || null, link_url: link || null, title: title || null, body: body || null });
    }).then(function (ok) { if (ok) { say(tr('saved')); d.close(); } })
      .catch(function (e) { say('⚠️ ' + (e && e.message ? e.message : e)); })
      .then(function () { btn.disabled = false; });
  }
  function delEditor() {
    if (!cur || !confirm(tr('confirmDel'))) return;
    var slot = cur.slot, d = document.getElementById('bb-dlg');
    Promise.resolve(sb().from('billboards').delete().eq('slot', slot)).then(function (r) {
      if (r && r.error) { say(dbError(r.error)); return; }
      delete DATA[slot]; saveCache(); render(); say(tr('deleted')); d.close();
    }).catch(function (e) { say(dbError(e)); });
  }

  /* ---------- فهرست همهٔ جاها (مدیریت) ---------- */
  function ensureMgr() {
    var d = document.getElementById('bb-mgr'); if (d) return d;
    d = document.createElement('dialog'); d.id = 'bb-mgr'; d.setAttribute('aria-label', 'bb');
    d.innerHTML = '<div class="bb-form"><h2 id="bb-mgr-h"></h2><div class="bb-hint" id="bb-mgr-s"></div></div><div class="bb-list" id="bb-mgr-list"></div>' +
      '<div class="bb-form" style="padding-top:0"><button type="button" class="capsule-btn" id="bb-mgr-x" style="border:1px solid var(--bd)"></button></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.querySelector('#bb-mgr-x').onclick = function () { d.close(); };
    return d;
  }
  function renderMgr() {
    var d = document.getElementById('bb-mgr'); if (!d || !d.open) return;
    d.querySelector('#bb-mgr-h').textContent = tr('mgr');
    d.querySelector('#bb-mgr-s').textContent = tr('size');
    d.querySelector('#bb-mgr-x').textContent = tr('close');
    d.querySelector('#bb-mgr-list').innerHTML = SLOTS.map(function (s) {
      var r = DATA[s.id], live = !!(r && r.active && (safeImg(r.img_url) || r.title));
      return '<div class="bb-item"><span>' + E(s[lang()]) + '<small>' + E(r && (r.title || r.img_url) ? (r.title || '🖼️') : tr('empty')) + '</small></span>' +
        '<div class="bb-ctl" style="position:static"><button type="button" class="bb-sw' + (live ? '' : ' off') + '" data-bb-sw="' + s.id + '">' + E(live ? tr('on') : tr('off')) + '</button>' +
        '<button type="button" data-bb-edit="' + s.id + '">✎ ' + E(tr('edit')) + '</button></div></div>';
    }).join('');
  }
  function openManager() {
    if (!isAdmin()) return;
    var d = ensureMgr(); if (!d.open) d.showModal(); renderMgr();
  }

  /* ---------- دکمهٔ شناور ادمین ---------- */
  function syncFab() {
    var f = document.getElementById('bb-fab');
    if (isAdmin()) {
      if (!f) { f = document.createElement('button'); f.type = 'button'; f.id = 'bb-fab'; f.onclick = openManager; document.body.appendChild(f); }
      f.textContent = tr('fab');
    } else if (f) f.remove();
  }
  function onAuth() { syncFab(); render(); }

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-bb-edit],[data-bb-sw]'); if (!el) return;
    e.preventDefault(); e.stopPropagation();
    if (!isAdmin()) return;
    if (el.hasAttribute('data-bb-sw')) toggle(el.getAttribute('data-bb-sw')); else openEditor(el.getAttribute('data-bb-edit'));
  }, true);

  window.AB_BB = { render: render, feed: feed, onAuth: onAuth, openManager: openManager, openEditor: openEditor, refresh: fetchAll, slots: SLOTS };

  /* راه‌اندازی: اول از کش، بعد از دیتابیس؛ یک بار draw() تا جاهای «بین آگهی‌ها» ساخته شوند */
  render(); syncFab();
  try { if (typeof draw === 'function') draw(); } catch (e) {}
  var tries = 0;
  (function wait() { if (typeof sb === 'function' && sb()) fetchAll(); else if (tries++ < 40) setTimeout(wait, 500); })();
})();
