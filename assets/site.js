(function () {
  var doc = document, root = doc.documentElement;
  var rtl = root.dir === 'rtl';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]static/.test(location.search);
  function $(s, el) { return (el || doc).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); }

  /* header: solid after scrolling */
  var hdr = $('.hdr');
  function onScroll() { hdr.classList.toggle('is-solid', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* mobile menu */
  var burger = $('.burger');
  if (burger) {
    var menuLinks = $$('.menu a');
    var closeMenu = function (focus) { root.classList.remove('menu-open'); burger.setAttribute('aria-expanded', false); if (focus) burger.focus(); };
    burger.addEventListener('click', function () {
      var open = root.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open);
    });
    menuLinks.forEach(function (a) { a.addEventListener('click', function () { closeMenu(false); }); });
    doc.addEventListener('keydown', function (e) {
      if (!root.classList.contains('menu-open')) return;
      if (e.key === 'Escape') closeMenu(true);
      else if (e.key === 'Tab' && !e.shiftKey && doc.activeElement === menuLinks[menuLinks.length - 1]) { e.preventDefault(); burger.focus(); }
    });
    if (window.matchMedia) {
      var wide = window.matchMedia('(min-width: 861px)');
      if (wide.addEventListener) wide.addEventListener('change', function (m) { if (m.matches) closeMenu(false); });
    }
  }

  /* email panel: a mailto link does nothing on a computer with no email app, so show the address and choices instead */
  var mailLinks = $$('a[href^="mailto:"]');
  if (mailLinks.length && window.HTMLDialogElement) {
    var M = root.lang === 'ar' ? {
      hs: 'اطلب بطاقة قطاعك', ps: 'راسلنا وأخبرنا بنشاط شركتك. سنرسل إليك رسم النظراء لقطاعك، عادةً خلال أسبوع.',
      hg: 'راسلنا', pg: 'أرسل إلينا رسالة على العنوان أدناه.',
      copy: 'انسخ العنوان', copied: 'تم النسخ', gmail: 'افتح في Gmail', app: 'افتح تطبيق البريد', close: 'إغلاق'
    } : {
      hs: 'Request your sector scorecard', ps: 'Email us and tell us what your company does. We will send the peer chart for your sector, usually within a week.',
      hg: 'Write to us', pg: 'Send us an email at the address below.',
      copy: 'Copy address', copied: 'Copied', gmail: 'Open in Gmail', app: 'Open my email app', close: 'Close'
    };
    var dlg = doc.createElement('dialog');
    dlg.className = 'mail';
    dlg.setAttribute('aria-labelledby', 'mail-h');
    dlg.innerHTML = '<button type="button" class="mail-x" aria-label="' + M.close + '">&times;</button>' +
      '<h2 id="mail-h"></h2><p class="mail-p"></p>' +
      '<div class="mail-row"><span class="mail-addr" dir="ltr"></span><button type="button" class="mail-copy">' + M.copy + '</button></div>' +
      '<div class="mail-acts"><a class="btn btn-dark mail-gmail" target="_blank" rel="noopener">' + M.gmail + '</a>' +
      '<a class="btn btn-line mail-app">' + M.app + '</a></div>';
    doc.body.appendChild(dlg);
    var addrEl = $('.mail-addr', dlg), copyBtn = $('.mail-copy', dlg), copyTimer = null;
    var openMail = function (href) {
      var parts = href.replace('mailto:', '').split('?');
      var addr = decodeURIComponent(parts[0]), subj = '';
      (parts[1] || '').split('&').forEach(function (kv) { if (kv.indexOf('subject=') === 0) subj = decodeURIComponent(kv.slice(8)); });
      $('#mail-h', dlg).textContent = subj ? M.hs : M.hg;
      $('.mail-p', dlg).textContent = subj ? M.ps : M.pg;
      addrEl.textContent = addr;
      copyBtn.textContent = M.copy;
      $('.mail-gmail', dlg).href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(addr) + (subj ? '&su=' + encodeURIComponent(subj) : '');
      $('.mail-app', dlg).href = href;
      dlg.showModal();
    };
    var selectAddr = function () {
      var r = doc.createRange(); r.selectNodeContents(addrEl);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    };
    copyBtn.addEventListener('click', function () {
      var done = function () { copyBtn.textContent = M.copied; clearTimeout(copyTimer); copyTimer = setTimeout(function () { copyBtn.textContent = M.copy; }, 2500); };
      var fallback = function () { selectAddr(); try { if (doc.execCommand('copy')) done(); } catch (_) {} };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addrEl.textContent).then(done, fallback);
      else fallback();
    });
    $('.mail-x', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    mailLinks.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        openMail(a.getAttribute('href'));
      });
    });
  }

  /* hero slider */
  var hero = $('[data-slider]');
  if (hero) {
    var slides = $$('.hero-slide', hero), imgs = $$('.hero-img', hero), idx = $$('.hero-index li', hero);
    var marker = $('.hero-marker', hero), cur = 0, timer = null, paused = still, hold = false, DUR = 7000;
    function go(n) {
      cur = (n + slides.length) % slides.length;
      [slides, imgs, idx].forEach(function (set) {
        set.forEach(function (el, i) { el.classList.toggle('is-active', i === cur); });
      });
      slides.forEach(function (s, i) { s.setAttribute('aria-hidden', i !== cur); });
      idx.forEach(function (li, i) { $('button', li).setAttribute('aria-current', i === cur ? 'true' : 'false'); });
      if (marker) marker.style.setProperty('--pos', slides[cur].getAttribute('data-pos'));
      clearTimeout(timer);
      if (!paused && !hold) timer = setTimeout(function () { go(cur + 1); }, DUR);
    }
    idx.forEach(function (li, i) { $('button', li).addEventListener('click', function () { go(i); }); });
    $('[data-prev]', hero).addEventListener('click', function () { go(cur - 1); });
    $('[data-next]', hero).addEventListener('click', function () { go(cur + 1); });
    var pp = $('[data-pause]', hero);
    function setPaused(p) {
      paused = p; hero.classList.toggle('is-paused', p);
      pp.setAttribute('aria-pressed', p);
      clearTimeout(timer);
      if (!p && !hold) timer = setTimeout(function () { go(cur + 1); }, DUR);
    }
    pp.addEventListener('click', function () { setPaused(!paused); });
    /* keyboard users: do not change slide while they are on a control or link in the hero */
    hero.addEventListener('focusin', function (e) {
      var kb = false; try { kb = e.target.matches(':focus-visible'); } catch (_) {}
      if (kb) { hold = true; clearTimeout(timer); }
    });
    hero.addEventListener('focusout', function (e) {
      if (hold && !hero.contains(e.relatedTarget)) { hold = false; go(cur); }
    });
    setPaused(paused);
    go(0);
  }

  /* reveal on scroll, and count-up numbers */
  function countUp(el) {
    var end = parseFloat(el.getAttribute('data-count')), t0 = null;
    if (still) { el.textContent = end; return; }
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1300, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e);
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = 0;
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        $$('[data-count]', en.target).forEach(countUp);
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* card rail */
  $$('[data-rail]').forEach(function (wrap) {
    var rail = $('.rail', wrap);
    function by(dir) {
      var card = rail.firstElementChild, w = card.getBoundingClientRect().width + 24;
      rail.scrollBy({ left: dir * w * (rtl ? -1 : 1), behavior: still ? 'auto' : 'smooth' });
    }
    $('[data-prev]', wrap).addEventListener('click', function () { by(-1); });
    $('[data-next]', wrap).addEventListener('click', function () { by(1); });
  });

  /* sample lab: peers on a rule, visitor moves a marker */
  var lab = $('[data-lab]');
  if (lab) {
    var D = JSON.parse($('#lab-data').textContent);
    var chart = $('.chart', lab), range = $('input[type=range]', lab), out = $('output', lab);
    var result = $('.lab-result', lab), sliderLabel = $('.lab-slider-label', lab), tabs = $$('.tab', lab);
    var key = 'margin', mine = {};
    function fmt(v, m) { return v.toFixed(1) + m.unit; }
    function fmtH(v, m) { return '<bdi dir="ltr">' + fmt(v, m) + '</bdi>'; }
    function pos(v, m) { return (v - m.min) / (m.max - m.min) * 100; }
    function ordinal(n) {
      if (D.lang !== 'en') return String(n);
      var s = ['th', 'st', 'nd', 'rd'], v = n % 100;
      return n + (s[(v - 20) % 10] || s[v] || s[0]);
    }
    function draw() {
      var m = D.metrics[key];
      var rows = D.peers.map(function (p) { return { name: p.name, tag: p.tag, v: p[key] }; })
        .sort(function (a, b) { return b.v - a.v; });
      var z = pos(Math.max(0, m.min), m);
      var html = rows.map(function (r) {
        var p = pos(r.v, m), l = Math.min(z, p), w = Math.abs(p - z);
        return '<div class="crow"><div class="cname">' + r.name + '<small>' + r.tag + '</small></div>' +
          '<div class="ctrack"><div class="cbar" style="left:' + l + '%;width:' + w + '%"></div></div>' +
          '<div class="cval">' + fmt(r.v, m) + '</div></div>';
      }).join('');
      html += '<div class="cover">' + (m.min < 0 ? '<div class="czero" style="left:' + z + '%"></div>' : '') +
        '<div class="cmed" style="left:' + pos(m.median, m) + '%"><span dir="' + root.dir + '">' + D.t.median + ' ' + fmtH(m.median, m) + '</span></div>' +
        '<div class="cyou"><span dir="' + root.dir + '">' + D.t.you + '</span></div></div>';
      chart.innerHTML = html;
      var sel = tabs.filter(function (x) { return x.getAttribute('aria-selected') === 'true'; })[0];
      if (chart.getAttribute('data-label')) chart.setAttribute('aria-label', chart.getAttribute('data-label') + (sel ? ': ' + sel.textContent : ''));
      lab.classList.toggle('is-ev', !m.input);
      if (m.input) {
        range.min = m.min; range.max = m.max; range.step = 0.5;
        range.value = mine[key] != null ? mine[key] : m.start;
        sliderLabel.textContent = m.mine;
      }
      move();
    }
    function move() {
      var m = D.metrics[key];
      if (!m.input) { result.textContent = D.t.ev; return; }
      var v = parseFloat(range.value); mine[key] = v;
      out.textContent = fmt(v, m);
      var you = $('.cyou', chart); if (you) you.style.left = pos(v, m) + '%';
      var rank = 1 + D.peers.filter(function (p) { return p[key] > v; }).length;
      var cmp = Math.abs(v - m.median) < 0.05 ? D.t.level : (v > m.median ? D.t.above : D.t.below);
      result.innerHTML = D.t.rank.replace('{v}', '<strong>' + fmtH(v, m) + '</strong>')
        .replace('{r}', '<strong>' + ordinal(rank) + '</strong>').replace('{n}', D.peers.length + 1)
        .replace('{cmp}', cmp).replace('{m}', fmtH(m.median, m));
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        key = t.getAttribute('data-key');
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t); });
        draw();
      });
    });
    range.addEventListener('input', move);
    draw();
  }
})();
