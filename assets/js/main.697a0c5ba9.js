/* Netsite ana betiği. Harici bağımlılık yok; tüm metinler HTML'deki data-* özniteliklerinden okunur.
   DOM'a yalnızca textContent / setAttribute ile yazılır (innerHTML kullanılmaz). */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  /* ---------- Tema ---------- */
  const themeBtn = $('.theme-toggle');
  const syncThemeBtn = () => {
    if (!themeBtn) return;
    const dark = root.getAttribute('data-theme') === 'dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
    themeBtn.setAttribute('aria-label', dark ? themeBtn.dataset.labelLight : themeBtn.dataset.labelDark);
  };
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('netsite-theme', next); } catch (e) { /* yok say */ }
      syncThemeBtn();
    });
    // Kullanıcı seçim yapmadıysa sistem değişikliğini izle
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      let saved = null;
      try { saved = localStorage.getItem('netsite-theme'); } catch (err) { /* yok say */ }
      if (!saved) { root.setAttribute('data-theme', e.matches ? 'dark' : 'light'); syncThemeBtn(); }
    });
    syncThemeBtn();
  }

  /* ---------- Başlık: gölge ve fiber ilerleme çizgisi ---------- */
  const header = $('.site-header');
  const fiber = $('.scroll-fiber');
  if (header && fiber) {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        header.classList.toggle('is-scrolled', y > 8);
        fiber.style.setProperty('--progress', max > 0 ? Math.min(y / max, 1).toFixed(4) : '0');
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Mobil menü ---------- */
  const toggle = $('.nav-toggle');
  const nav = $('#site-nav');
  if (toggle && nav) {
    const label = $('.visually-hidden', toggle);
    const setMenu = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      label.textContent = open ? toggle.dataset.labelClose : toggle.dataset.labelOpen;
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    });
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
    window.matchMedia('(min-width: 1001px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  /* ---------- Menüde etkin bölüm ---------- */
  const navLinks = $$('.site-nav ul a');
  const sections = navLinks.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  const setActive = (id) => navLinks.forEach((a) => {
    if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
  if ('IntersectionObserver' in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => so.observe(s));
  }

  /* ---------- Kaydırmayla açılan öğeler ---------- */
  const reveal = $$('[data-reveal], .about-figure');
  if ('IntersectionObserver' in window) {
    const ro = new IntersectionObserver((entries, obs) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); obs.unobserve(en.target); } });
    }, { threshold: 0.15 });
    reveal.forEach((el) => ro.observe(el));
  } else {
    reveal.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Hero görsel geçişi ---------- */
  const slider = $('[data-slider]');
  if (slider) {
    const slides = $$('.slide', slider);
    const dots = $$('.dot', slider);
    const pauseBtn = $('.slider-pause', slider);
    const pauseText = $('.pause-text', pauseBtn);
    let index = 0;
    let timer = null;
    let paused = reduceMotion.matches;

    // Yalnızca ilk görsel sayfayla yüklenir; diğerleri sırası gelmeden hemen önce (data-src → src)
    const hydrate = (img) => {
      if (!img || !img.dataset.src) return;
      img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      delete img.dataset.src;
      delete img.dataset.srcset;
    };
    const show = (i) => {
      index = (i + slides.length) % slides.length;
      hydrate(slides[index]);
      slides.forEach((s, n) => s.classList.toggle('is-active', n === index));
      if (!paused) hydrate(slides[(index + 1) % slides.length]);
      dots.forEach((d, n) => {
        d.classList.toggle('is-active', n === index);
        d.setAttribute('aria-pressed', String(n === index));
      });
    };
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => { stop(); if (!paused) timer = setInterval(() => show(index + 1), 6000); };
    const syncPause = () => {
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseText.textContent = paused ? pauseBtn.dataset.play : pauseBtn.dataset.pause;
      pauseBtn.setAttribute('aria-label', paused ? pauseBtn.dataset.playLabel : pauseBtn.dataset.pauseLabel);
    };

    dots.forEach((d, n) => d.addEventListener('click', () => { show(n); start(); }));
    pauseBtn.addEventListener('click', () => { paused = !paused; syncPause(); start(); });
    slider.addEventListener('focusin', stop);
    slider.addEventListener('focusout', (e) => { if (!slider.contains(e.relatedTarget)) start(); });
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    reduceMotion.addEventListener('change', (e) => { paused = e.matches; syncPause(); start(); });
    syncPause();
    start();
    // ikinci görseli ilk geçişten önce, sayfa yüklendikten sonra hazırla
    window.addEventListener('load', () => setTimeout(() => { if (!paused) hydrate(slides[1]); }, 4000), { once: true });
  }

  /* ---------- Hizmetler: patch panel sekmeleri ---------- */
  const tabs = $$('.ports [role="tab"]');
  if (tabs.length) {
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const cable = $('.patch-cable');
    const placeCable = () => {
      const active = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
      if (!active || !cable) return;
      const jack = $('.jack', active);
      const cr = cable.getBoundingClientRect();
      const jr = jack.getBoundingClientRect();
      cable.style.setProperty('--cable-x', `${jr.left + jr.width / 2 - cr.left}px`);
    };
    const select = (tab, focus) => {
      tabs.forEach((t, i) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
        if (on) {
          panels[i].classList.remove('is-entering');
          void panels[i].offsetWidth; // animasyonu yeniden başlat
          panels[i].classList.add('is-entering');
        }
      });
      if (focus) tab.focus();
      placeCable();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab, false));
      tab.addEventListener('keydown', (e) => {
        const map = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 };
        if (!(e.key in map)) return;
        e.preventDefault();
        select(tabs[(map[e.key] + tabs.length) % tabs.length], true);
      });
    });
    window.addEventListener('resize', placeCable, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeCable);
    placeCable();
  }

  /* ---------- Form sayfaları: istemci tarafı doğrulama ----------
     ARKA UÇ henüz bağlı değil: geçerli form gönderilmez, kullanıcıya alternatif iletişim yolu gösterilir.
     Bağlanınca submit içinde fetch(form.action, { method: 'POST', body: new FormData(form) }) kullanılır
     (CSP form-action / connect-src ve nginx yöntem kuralı da güncellenmeli: docs/FORMLAR.md). */
  $$('form[data-form]').forEach((form) => {
    const m = form.dataset;
    const fields = $$('input, select, textarea', form).filter((el) => el.name);
    const summary = $('.form-summary', form);
    const status = $('.form-status', form);
    const MAX_FILE = 5 * 1024 * 1024;

    const check = (el) => {
      const val = el.type === 'checkbox' ? el.checked : el.value.trim();
      let msg = '';
      if (el.required && !val) {
        msg = el.type === 'checkbox' ? m.msgConsent : el.type === 'file' ? m.msgFile : m.msgRequired;
      } else if (val && el.type === 'email' && !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(val)) {
        msg = m.msgEmail;
      } else if (val && el.type === 'tel' && (/[^\d\s()+-]/.test(val) || val.replace(/\D/g, '').length < 10)) {
        msg = m.msgPhone;
      } else if (el.type === 'file' && el.files && el.files.length) {
        const f = el.files[0];
        if (!/\.(pdf|docx?)$/i.test(f.name)) msg = m.msgFileType;
        else if (f.size > MAX_FILE) msg = m.msgFileSize;
      }
      const err = document.getElementById(`${el.id}-err`);
      if (err) { err.textContent = msg; err.hidden = !msg; }
      if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      return !msg;
    };

    fields.forEach((el) => {
      const evt = (el.type === 'checkbox' || el.type === 'file' || el.tagName === 'SELECT') ? 'change' : 'blur';
      el.addEventListener(evt, () => { if (el.value || el.checked || el.hasAttribute('aria-invalid')) check(el); });
      el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) check(el); });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = fields.filter((el) => !check(el));
      status.hidden = true;
      if (bad.length) {
        summary.textContent = m.msgSummary.replace('{n}', String(bad.length));
        summary.hidden = false;
        bad[0].focus();
        return;
      }
      summary.hidden = true;
      status.textContent = m.msgPending;
      status.hidden = false;
      status.focus();
    });
  });

  /* ---------- Sertifika sayfası: belge görselini büyütme ----------
     JS yoksa bağlantı görseli doğrudan açar; varsa <dialog> içinde gösterir (Esc ile kapanır). */
  const lightbox = $('dialog.lightbox');
  if (lightbox && typeof lightbox.showModal === 'function') {
    const lbImg = $('.lightbox-img', lightbox);
    let opener = null;
    $$('[data-lightbox]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      opener = a;
      const thumb = $('img', a);
      lbImg.src = a.getAttribute('href');
      lbImg.alt = thumb ? thumb.alt : '';
      lightbox.showModal();
      $('.lightbox-close', lightbox).focus();
    }));
    $('.lightbox-close', lightbox).addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
    lightbox.addEventListener('close', () => { lbImg.removeAttribute('src'); if (opener) opener.focus(); });
  }

  /* ---------- Referans araması ---------- */
  const refBox = $('[data-ref-search]');
  if (refBox) {
    const input = $('input[type="search"]', refBox);
    const status = $('.ref-status', refBox);
    const items = $$('.ref-list li', refBox);
    const norm = (s) => s.toLocaleLowerCase(root.lang || 'tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
    const index = items.map((li) => norm(li.textContent));
    const update = () => {
      const q = norm(input.value.trim().slice(0, 60));
      let shown = 0;
      items.forEach((li, i) => {
        const hit = !q || index[i].includes(q);
        li.hidden = !hit;
        if (hit) shown += 1;
      });
      status.textContent = shown ? status.dataset.count.replace('{n}', String(shown)) : status.dataset.none;
    };
    input.addEventListener('input', update);
    update();
  }
})();
