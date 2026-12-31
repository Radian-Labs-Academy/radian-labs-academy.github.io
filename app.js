// Small behaviours for the server-rendered pages. No framework.
(function () {
  const api = async (url, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-requested-with': 'radian' }, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.');
    return j;
  };
  const go = (to) => { if (to) window.location.href = to; else window.location.reload(); };

  // forms: <form data-api="/api/...">
  document.querySelectorAll('form[data-api]').forEach((form) => {
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const err = form.querySelector('.form-error');
      const btn = form.querySelector('button[type=submit]');
      const data = {};
      new FormData(form).forEach((v, k) => { data[k] = v; });
      form.querySelectorAll('input[type=checkbox]').forEach((c) => { data[c.name] = c.checked; });
      if (err) err.textContent = '';
      btn.disabled = true;
      try {
        const out = await api(form.dataset.api, data);
        if (form.dataset.then === 'code') {             // email step -> code step
          const next = form.nextElementSibling;
          form.hidden = true; next.hidden = false;
          next.querySelector('[name=email]').value = out.email;
          next.querySelector('[data-email]').textContent = out.email;
          next.querySelector('[name=code]').focus();
        } else if (form.dataset.done && !out.go) {
          const label = btn.textContent; btn.textContent = form.dataset.done;
          setTimeout(() => { btn.textContent = label; }, 1800);
        } else go(out.go || form.dataset.go);
      } catch (e) { if (err) err.textContent = e.message; }
      btn.disabled = false;
    });
  });
  document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => {
    const f = b.closest('form'); f.hidden = true; f.previousElementSibling.hidden = false; f.previousElementSibling.querySelector('input').focus();
  }));

  // buttons: <button data-post="/api/..." [data-confirm] [data-go] [data-done] [data-body]>
  document.querySelectorAll('button[data-post]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (b.dataset.confirm && !b.dataset.armed) {       // ask once more, in place
        b.dataset.armed = '1'; b.dataset.label = b.textContent; b.textContent = `${b.dataset.confirm} Press again to confirm`;
        setTimeout(() => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; } }, 5000);
        return;
      }
      b.disabled = true;
      try {
        const out = await api(b.dataset.post, b.dataset.body ? JSON.parse(b.dataset.body) : {});
        if (b.dataset.done) { b.textContent = b.dataset.done; return; }
        go(b.dataset.go || out.go);
      } catch (e) { b.disabled = false; b.textContent = e.message; }
    });
  });

  // likes
  document.querySelectorAll('button[data-like]').forEach((b) => {
    b.addEventListener('click', async () => {
      const [kind, id] = b.dataset.like.split(':');
      try {
        const out = await api('/api/like', { kind, id: Number(id) });
        b.classList.toggle('on', out.liked); b.setAttribute('aria-pressed', String(out.liked)); b.querySelector('b').textContent = out.count;
      } catch (e) { /* leave as is */ }
    });
  });

  // The navigation remains visible on small screens if scripts are unavailable.
  const menu = document.querySelector('.menu-btn');
  if (menu) {
    menu.hidden = false;
    const setMenu = (open) => menu.setAttribute('aria-expanded', String(open));
    menu.addEventListener('click', (ev) => {
      const open = menu.getAttribute('aria-expanded') !== 'true';
      setMenu(open);
      if (open && ev.detail === 0) document.querySelector('#navigation a').focus();
    });
    document.addEventListener('click', (e) => { if (!menu.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menu.focus();
      }
    });
    document.addEventListener('focusin', (e) => { if (!e.target.closest('.top')) setMenu(false); });
  }

  const film = document.querySelector('[data-film]');
  if (film) {
    const v = film.closest('.hero').querySelector('video');
    const track = film.parentElement.querySelector('.film-track span');
    const sync = () => {
      film.setAttribute('aria-pressed', String(!v.paused));
      film.setAttribute('aria-label', v.paused ? 'Play school film' : 'Pause school film');
    };
    v.addEventListener('play', sync);
    v.addEventListener('pause', sync);
    v.addEventListener('timeupdate', () => {
      if (v.duration) track.style.transform = `scaleX(${v.currentTime / v.duration})`;
    });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      v.autoplay = false;
      v.pause();
    } else {
      // Open on the arm demonstration. The next loop plays the full film.
      v.currentTime = 4.7;
    }
    sync();
    film.addEventListener('click', () => { if (v.paused) v.play().catch(sync); else v.pause(); });
  }

  // Preview links also work as direct lesson links without JS.
  const demo = document.querySelector('[data-demo]');
  if (demo?.querySelector('video')) {
    const video = demo.querySelector('video');
    const play = demo.querySelector('.demo-play');
    const start = () => {
      play.hidden = true;
      video.hidden = false;
      video.play().catch(() => { /* Keep native controls available if playback is interrupted. */ });
    };
    video.hidden = true;
    play.hidden = false;
    play.addEventListener('click', () => {
      start();
      video.focus({ preventScroll: true });
    });
    const links = demo.querySelectorAll('[data-preview]');
    links.forEach((link) => link.addEventListener('click', (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      if (!link.hasAttribute('aria-current')) {
        links.forEach((a) => a.removeAttribute('aria-current'));
        link.setAttribute('aria-current', 'true');
        demo.querySelector('[data-open-lesson]').href = link.href;
        demo.querySelector('.demo-summary').textContent = link.dataset.summary;
        video.setAttribute('aria-label', link.querySelector('span').textContent);
        video.poster = link.dataset.poster;
        video.src = link.dataset.preview;
      }
      start();
    }));
  }

  const catalogue = document.querySelector('[data-catalogue]');
  if (catalogue) {
    const path = catalogue.querySelector('[data-path-filter]');
    const level = catalogue.querySelector('[data-level-filter]');
    const search = catalogue.querySelector('[data-search]');
    const groups = [...catalogue.querySelectorAll('[data-path]')];
    const filter = () => {
      const term = search.value.trim().toLowerCase();
      groups.forEach((group) => {
        const parts = [...group.querySelectorAll('[data-course-part]')];
        parts.forEach((part) => {
          const cards = [...part.querySelectorAll('[data-level]')];
          cards.forEach((card) => {
            card.hidden = (level.value && level.value !== card.dataset.level) || !card.textContent.toLowerCase().includes(term);
          });
          part.hidden = cards.every((card) => card.hidden);
        });
        // An empty path has its own explanatory message when selected.
        group.hidden = parts.length
          ? (path.value && path.value !== group.dataset.path) || parts.every((part) => part.hidden)
          : path.value !== group.dataset.path;
      });
      const empty = catalogue.querySelector('[data-empty-library]');
      if (empty) empty.hidden = Boolean(path.value);
      const noMatch = !empty && groups.every((group) => group.hidden);
      catalogue.querySelector('[data-no-match]').hidden = !noMatch;
      catalogue.querySelector('[data-results]').textContent = noMatch ? 'No matching courses' :
        `${path.selectedOptions[0].textContent}, ${level.selectedOptions[0].textContent}. ${term ? `Search results for ${term}.` : ''}`;
    };
    catalogue.querySelector('.course-filters').hidden = false;
    catalogue.addEventListener('input', filter);
    catalogue.querySelector('[data-reset]').addEventListener('click', () => {
      path.value = level.value = search.value = '';
      filter();
      search.focus();
    });
    filter();
  }

  // Both the lesson tabs and the curriculum use a single keyboard focus stop.
  document.querySelectorAll('[data-tabs]').forEach((box) => {
    const tabs = [...box.querySelectorAll('[role=tab]')];
    const show = (t) => tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => {
        show(t);
        if (box.classList.contains('parts')) box.querySelector('[role=tabpanel]:not([hidden])').scrollIntoView({ block: 'nearest' });
      });
      t.addEventListener('keydown', (ev) => {
        const target = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[ev.key];
        if (typeof target !== 'number') return;
        ev.preventDefault();
        const next = tabs[(target + tabs.length) % tabs.length];
        show(next);
        next.focus();
      });
    });
    const selectFromHash = () => {
      const hash = window.location.hash === '#discussion' ? '#questions' : window.location.hash;
      const want = tabs.find((t) => hash === `#${t.id}` || hash === `#${t.id.replace('tab-', '')}`);
      if (want) show(want);
    };
    selectFromHash();
    window.addEventListener('hashchange', selectFromHash);
  });

  // membership payment
  const coupon = document.querySelector('[data-coupon]');
  if (coupon) {
    const note = document.querySelector('[data-coupon-note]'), show = document.querySelector('[data-pay-price]'), nowEl = document.querySelector('[data-pay-now]');
    const set = (code, price) => {
      coupon.dataset.applied = code;
      show.textContent = ''; if (code) { const s = document.createElement('s'); s.textContent = coupon.dataset.list; show.append(s, ' '); }
      show.append(price); nowEl.textContent = price;
    };
    document.querySelector('[data-coupon-apply]').addEventListener('click', async () => {
      const code = coupon.value.trim();
      if (!code) { set('', coupon.dataset.list); note.textContent = ''; return; }
      try { const o = await api('/api/coupon', { code }); set(o.code, o.price); note.textContent = `Code ${o.code} applied.`; }
      catch (e) { set('', coupon.dataset.list); note.textContent = e.message; }
    });
  }
  const pay = document.querySelector('[data-pay]');
  if (pay) pay.addEventListener('click', async () => {
    const err = document.querySelector('[data-pay-error]');
    err.textContent = ''; pay.disabled = true;
    const finish = async (body) => { const out = await api('/api/checkout/verify', body); go(out.go); };
    try {
      const o = await api('/api/checkout', { coupon: coupon ? coupon.dataset.applied : '' });
      if (o.simulated) return await finish({ order_id: o.order_id });
      if (!window.Razorpay) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => no(new Error('The payment window could not load. Check your connection and try again.')); document.head.appendChild(s); });
      new window.Razorpay({
        key: o.key, order_id: o.order_id, amount: o.amount, currency: o.currency, name: o.name, description: o.description,
        prefill: { name: pay.dataset.name, email: pay.dataset.email }, theme: { color: '#e85d2a' },
        handler: (r) => finish({ order_id: r.razorpay_order_id, payment_id: r.razorpay_payment_id, signature: r.razorpay_signature }).catch((e) => { err.textContent = e.message; pay.disabled = false; }),
        modal: { ondismiss: () => { pay.disabled = false; } },
      }).open();
    } catch (e) { err.textContent = e.message; pay.disabled = false; }
  });

  // film clips: play while on screen (or on hover inside a tile), never when motion is reduced
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clips = [...document.querySelectorAll('[data-clip]')];
  if (clips.length && !calm && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver((list) => list.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { v.preload = 'auto'; v.play().then(() => v.classList.add('on')).catch(() => {}); }
      else v.pause();
    }), { rootMargin: '120px' });
    clips.forEach((v) => seen.observe(v));
  }
  // sections rise into view once
  if (!calm && 'IntersectionObserver' in window) {
    const rise = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); rise.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('main > section:not(.hero), main > .in > section, .closing').forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight * .85) { el.classList.add('rv'); rise.observe(el); }
    });
  }
})();

/* ============================================================
   RADIAN LABS CONFIG — paste the Razorpay Payment Link here.
   Example: const RAZORPAY_PAYMENT_LINK = "https://rzp.io/rzp/xxxx";
   While empty, Join buttons lead to /join with an email waitlist.
   ============================================================ */
const RAZORPAY_PAYMENT_LINK = "";
(function () {
  document.querySelectorAll("[data-year]").forEach((e) => { e.textContent = new Date().getFullYear(); });
  if (RAZORPAY_PAYMENT_LINK) {
    document.querySelectorAll("[data-join]").forEach((a) => { a.href = RAZORPAY_PAYMENT_LINK; a.rel = "noopener"; });
    document.querySelectorAll("[data-enrol-note],[data-waitlist]").forEach((e) => { e.hidden = true; });
    document.querySelectorAll("[data-enrol-live]").forEach((e) => { e.hidden = false; });
  }
  const form = document.querySelector("[data-waitlist]");
  if (form) form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const email = form.querySelector("input[type=email]").value.trim();
    const msg = form.querySelector("[data-wait-msg]");
    if (!email) return;
    const subject = encodeURIComponent("Radian Labs — notify me when enrolment opens");
    const body = encodeURIComponent("Please notify me when Radian Labs enrolment opens.\n\nMy email: " + email);
    msg.textContent = "Opening your email app to confirm — just press send. We will email you once, when enrolment opens.";
    window.location.href = "mailto:contact@radianstudio.in?subject=" + subject + "&body=" + body;
  });
})();
