/* Restaurant template: mobile menu, menu tabs, order cart (localStorage + WhatsApp), reveal on scroll, count-up. Everything respects prefers-reduced-motion. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* mobile menu */
  var burger = document.querySelector('.burger'), nav = document.getElementById('site-nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', burger.getAttribute(open ? 'data-close' : 'data-open'));
      nav.classList.toggle('open', open);
    });
  }

  /* menu tabs: no reload, arrow keys move between tabs */
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      if (list.hasAttribute('data-hash')) {
        var h = '#' + tab.id.replace('tab-', '');
        if (window.history && history.replaceState) history.replaceState(null, '', h);
        document.querySelectorAll('.lang-switch').forEach(function (a) { a.href = a.href.split('#')[0] + h; });
      }
    }
    var want = list.hasAttribute('data-hash') && document.getElementById('tab-' + location.hash.slice(1));
    if (want && tabs.indexOf(want) > -1) {
      select(want, false);
      if (history.replaceState) history.replaceState(null, '', location.hash);
      want.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        var rtl = getComputedStyle(list).direction === 'rtl', n = tabs.length, j = -1;
        if (e.key === 'ArrowRight') j = i + (rtl ? -1 : 1);
        else if (e.key === 'ArrowLeft') j = i + (rtl ? 1 : -1);
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        if (j < 0) return;
        e.preventDefault();
        select(tabs[(j + n) % n], true);
      });
    });
  });

  /* order cart: ids + quantities in localStorage (shared by the AR and EN pages), catalogue and texts from #cart-data */
  var dataEl = document.getElementById('cart-data');
  if (dataEl) (function () {
    var D = JSON.parse(dataEl.textContent), ui = D.ui, ar = D.lang === 'ar', KEY = 'order-cart', by = {};
    D.items.forEach(function (i) { by[i.id] = i; });
    var cart = {};
    function load() {
      cart = {};
      try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.keys(o).forEach(function (k) { var q = parseInt(o[k], 10); if (by[k] && q > 0) cart[k] = Math.min(q, 99); }); } catch (e) { /* private mode */ }
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* ignore */ } }
    var L = function (o) { return o; }; /* strings are already resolved to the page language by build.js */
    function money(n) { n = Math.round(n * 100) / 100; var t = n % 1 === 0 ? String(n) : n.toFixed(2); if (ar) t = String(parseFloat(t)); return ar ? t + '$' : '$' + t; }
    var fab = document.getElementById('cart-open'), count = fab.querySelector('.cart-count'), panel = document.getElementById('cart-panel');
    var list = document.getElementById('cart-list'), totalEl = document.getElementById('cart-total').firstChild, hint = document.getElementById('cart-hint');
    var order = document.getElementById('cart-order'), live = document.getElementById('cart-live'), scrim = document.getElementById('cart-scrim');

    /* every .add gets a stepper next to its button */
    document.querySelectorAll('.add').forEach(function (box) {
      var id = box.getAttribute('data-id'), it = by[id]; if (!it) return;
      box.querySelector('[data-add]').setAttribute('aria-label', L(ui.add) + ': ' + L(it.n));
      var st = document.createElement('div'); st.className = 'step'; st.hidden = true; st.setAttribute('role', 'group'); st.setAttribute('aria-label', L(it.n));
      st.innerHTML = '<button type="button" data-dec aria-label="' + L(ui.dec) + ': ' + L(it.n) + '">−</button><output aria-label="' + L(ui.qty) + '">1</output><button type="button" data-inc aria-label="' + L(ui.inc) + ': ' + L(it.n) + '">+</button>';
      box.appendChild(st);
    });
    function total() { var t = 0; Object.keys(cart).forEach(function (k) { t += cart[k] * by[k].p; }); return Math.round(t * 100) / 100; }
    function message() {
      var lines = [L(ui.msg_head)];
      Object.keys(cart).forEach(function (k) { var i = by[k]; lines.push(cart[k] + ' × ' + L(i.n) + ' (' + L(i.c) + '): ' + money(cart[k] * i.p)); });
      lines.push('', L(ui.msg_total) + ': ' + money(total()) + ' ' + (total() >= ui.free_from ? L(ui.msg_free) : L(ui.msg_note)));
      return lines.join('\n');
    }
    function render() {
      var ids = Object.keys(cart), n = 0; ids.forEach(function (k) { n += cart[k]; });
      count.textContent = n; count.hidden = n === 0;
      fab.setAttribute('aria-label', L(ui.open) + (n ? ' (' + n + ')' : ''));
      document.querySelectorAll('.add').forEach(function (box) {
        var q = cart[box.getAttribute('data-id')] || 0, b = box.querySelector('[data-add]'), st = box.querySelector('.step');
        if (!st) return; b.hidden = q > 0; st.hidden = q === 0; st.querySelector('output').textContent = q;
      });
      panel.classList.toggle('cart-has', ids.length > 0);
      list.textContent = '';
      ids.forEach(function (k) {
        var i = by[k], li = document.createElement('li'); li.className = 'line'; li.setAttribute('data-id', k);
        li.innerHTML = '<span class="line-name"></span><span class="price"><bdi></bdi></span><div class="line-ctl"><div class="step" role="group"><button type="button" data-dec>−</button><output aria-label="' + L(ui.qty) + '"></output><button type="button" data-inc>+</button></div><button class="line-rm" type="button" data-remove></button></div>';
        li.querySelector('.line-name').appendChild(document.createTextNode(L(i.n)));
        var c = document.createElement('span'); c.className = 'line-cat'; c.textContent = L(i.c); li.querySelector('.line-name').appendChild(c);
        li.querySelector('bdi').textContent = money(cart[k] * i.p);
        li.querySelector('output').textContent = cart[k];
        li.querySelector('.step').setAttribute('aria-label', L(i.n));
        li.querySelector('[data-dec]').setAttribute('aria-label', L(ui.dec) + ': ' + L(i.n));
        li.querySelector('[data-inc]').setAttribute('aria-label', L(ui.inc) + ': ' + L(i.n));
        var rm = li.querySelector('[data-remove]'); rm.textContent = L(ui.remove); rm.setAttribute('aria-label', L(ui.remove) + ': ' + L(i.n));
        list.appendChild(li);
      });
      var t = total(); totalEl.textContent = money(t);
      hint.textContent = ids.length ? (t >= ui.free_from ? L(ui.free_now) : t < ui.min_order ? L(ui.min_hint) : L(ui.fee_hint)) : '';
      order.setAttribute('aria-disabled', ids.length ? 'false' : 'true');
      order.href = 'https://wa.me/' + D.wa + '?text=' + encodeURIComponent(message());
    }
    function change(id, delta) {
      var q = (cart[id] || 0) + delta;
      if (q <= 0) delete cart[id]; else cart[id] = Math.min(q, 99);
      save(); render();
    }
    var lastFocus = null;
    function setOpen(open) {
      root.classList.toggle('cart-open', open);
      if (open) { panel.removeAttribute('inert'); lastFocus = document.activeElement; requestAnimationFrame(function () { requestAnimationFrame(function () { panel.querySelector('.cart-x').focus(); }); }); }
      else { panel.setAttribute('inert', ''); if (lastFocus && document.contains(lastFocus) && lastFocus.offsetParent !== null) lastFocus.focus(); else fab.focus(); }
    }
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-add],[data-inc],[data-dec],[data-remove]'); if (!t) return;
      var holder = t.closest('[data-id]'); if (!holder) return; var id = holder.getAttribute('data-id');
      var inPanel = !!t.closest('.cart-list'), act = t.hasAttribute('data-add') ? 'add' : t.hasAttribute('data-inc') ? 'inc' : t.hasAttribute('data-dec') ? 'dec' : 'rm';
      var idx = inPanel ? Array.prototype.indexOf.call(list.children, holder) : -1;
      if (act === 'add') {
        change(id, 1); live.textContent = L(ui.added) + ': ' + L(by[id].n);
        if (!reduce) { fab.classList.remove('pop'); void fab.offsetWidth; fab.classList.add('pop'); }
      } else if (act === 'inc') change(id, 1);
      else if (act === 'dec') change(id, -1);
      else { delete cart[id]; save(); render(); }
      /* keyboard focus survives the re-render */
      var target = null;
      if (inPanel) {
        var line = list.querySelector('.line[data-id="' + id + '"]');
        if (line && act !== 'rm') target = line.querySelector(act === 'inc' ? '[data-inc]' : '[data-dec]');
        else { var rest = list.children; target = rest.length ? rest[Math.min(idx, rest.length - 1)].querySelector('[data-inc]') : document.getElementById('cart-close'); }
      } else {
        var box = holder.closest('.add') || holder;
        target = box.querySelector(cart[id] ? (act === 'add' ? '[data-inc]' : '[data-' + act + ']') : '[data-add]');
      }
      if (target) target.focus();
    });
    fab.addEventListener('click', function () { setOpen(true); });
    fab.addEventListener('animationend', function () { fab.classList.remove('pop'); });
    document.getElementById('cart-close').addEventListener('click', function () { setOpen(false); });
    scrim.addEventListener('click', function () { setOpen(false); });
    document.getElementById('cart-clear').addEventListener('click', function () { if (!window.confirm(L(ui.clear_confirm))) return; cart = {}; save(); render(); document.getElementById('cart-close').focus(); });
    order.addEventListener('click', function (e) { if (order.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('cart-open')) return;
      if (e.key === 'Escape') { setOpen(false); return; }
      if (e.key !== 'Tab') return;
      var f = Array.prototype.filter.call(panel.querySelectorAll('button,a[href]'), function (x) { return x.offsetParent !== null && !x.hidden; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    window.addEventListener('storage', function (e) { if (e.key === KEY) { load(); render(); } });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { load(); render(); } });
    load(); render();
  })();

  /* reveal on scroll + count-up */
  var items = document.querySelectorAll('.reveal');
  var counters = document.querySelectorAll('[data-count]');
  if (!('IntersectionObserver' in window) || reduce) {
    items.forEach(function (el) { el.classList.add('in'); });
    return; /* counters already hold their final value */
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  var step = getComputedStyle(root).getPropertyValue('--reveal-stagger').trim() || '0ms';
  items.forEach(function (el, i) { el.style.transitionDelay = 'calc(' + (i % 3) + ' * ' + step + ')'; io.observe(el); });

  var dur = parseFloat(getComputedStyle(root).getPropertyValue('--dur-count')) || 1400;
  var co = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      co.unobserve(e.target);
      var el = e.target, end = parseInt(el.getAttribute('data-count'), 10), t0 = null;
      function tick(t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / dur, 1), k = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(end * k).toLocaleString('en-US');
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.4 });
  counters.forEach(function (el) {
    el.textContent = '0';
    el.textContent = (0).toLocaleString('en-US');
    co.observe(el);
  });
})();
