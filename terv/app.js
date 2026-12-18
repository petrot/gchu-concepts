// Látványterv-interakciók: bemutató belépés, mobil menü, képnagyító, banner-váltó, GYIK-kereső.
(() => {
  const root = document.documentElement;
  const KEY = 'gchu-terv-belepve';
  const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
  const write = (v) => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* file:// */ } };
  const set = (v) => {
    write(v);
    root.classList.toggle('in', v);
    document.querySelectorAll('.demo button').forEach((b) => b.classList.toggle('on', (b.dataset.state === '1') === v));
  };
  root.classList.toggle('in', read());

  // Ha egy kép nem jön meg, a data-fb listából a következőt próbáljuk.
  addEventListener('error', (e) => {
    const img = e.target;
    if (img.tagName !== 'IMG' || !img.dataset.fb) return;
    const list = img.dataset.fb.split('|');
    const next = list.shift();
    img.dataset.fb = list.join('|');
    img.src = next;
  }, true);

  document.addEventListener('DOMContentLoaded', () => {
    set(read());
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.innerHTML = '<div><img alt=""><p></p></div>';
    document.body.append(box);

    document.addEventListener('click', (e) => {
      const state = e.target.closest('[data-state]');
      if (state) { set(state.dataset.state === '1'); return; }
      if (e.target.closest('[data-login]')) {
        e.preventDefault();
        set(true);
        if (document.body.dataset.page === 'belepes') location.href = 'fooldal.html';
        return;
      }
      if (e.target.closest('[data-logout]')) { e.preventDefault(); set(false); return; }
      if (e.target.closest('.burger')) { document.querySelector('.top').classList.toggle('open'); return; }
      const zoom = e.target.closest('[data-zoom]');
      if (zoom) {
        const img = box.querySelector('img');
        img.dataset.fb = zoom.currentSrc || zoom.src;
        img.src = zoom.dataset.zoom || zoom.src;
        box.querySelector('p').textContent = zoom.alt;
        box.classList.add('on');
        return;
      }
      if (e.target.closest('.lightbox')) box.classList.remove('on');
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') box.classList.remove('on'); });
    document.addEventListener('submit', (e) => {
      const to = e.target.dataset.to;
      e.preventDefault();
      if (to) location.href = to;
    });

    const car = document.querySelector('.carousel');
    if (car) {
      const slides = car.querySelector('.slides');
      const dots = [...car.querySelectorAll('.dots-nav button')];
      let i = 0;
      const go = (n) => {
        i = (n + dots.length) % dots.length;
        slides.style.transform = `translateX(-${i * 100}%)`;
        dots.forEach((d, k) => d.classList.toggle('on', k === i));
      };
      dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
      go(0);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => go(i + 1), 6000);
    }

    // ---- Kezdősegítő elemek (változatok) ----
    const store = {
      get: () => { try { return JSON.parse(localStorage.getItem('gchu-elso-lada') || '[]'); } catch { return []; } },
      set: (v) => { try { localStorage.setItem('gchu-elso-lada', JSON.stringify(v)); } catch { /* file:// */ } },
    };
    const checks = [...document.querySelectorAll('[data-check]')];
    const paint = () => {
      const done = store.get();
      checks.forEach((c) => { c.checked = done.includes(c.dataset.check); });
      document.querySelectorAll('[data-progress]').forEach((el) => {
        const total = Number(el.dataset.progress);
        el.querySelector('b').textContent = `${done.length} / ${total}`;
        el.querySelector('i').style.width = `${(done.length / total) * 100}%`;
      });
    };
    checks.forEach((c) => c.addEventListener('change', () => {
      const done = store.get().filter((k) => k !== c.dataset.check);
      if (c.checked) done.push(c.dataset.check);
      store.set(done);
      paint();
    }));
    paint();

    const doors = [...document.querySelectorAll('[data-door]')];
    doors.forEach((d) => d.addEventListener('click', () => {
      doors.forEach((x) => x.setAttribute('aria-selected', String(x === d)));
      document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== d.dataset.door; });
    }));

    const easy = document.querySelector('[data-easy]');
    if (easy) easy.addEventListener('change', () => document.body.classList.toggle('easy', easy.checked));

    const wiz = document.querySelector('[data-wizard]');
    if (wiz) {
      const update = () => {
        const tags = [...wiz.querySelectorAll('input:checked')].map((i) => i.value).filter(Boolean);
        wiz.querySelector('output').textContent = ['Hagyományos láda', 'nehézség legfeljebb 2', 'terep legfeljebb 2', ...tags].join(' · ');
        wiz.querySelector('[data-wizard-go]').href = `ladak.html?konnyu=1&t=${encodeURIComponent(tags.join('|'))}`;
      };
      wiz.addEventListener('change', update);
      update();
    }

    // Könnyű ládák: a meglévő szűrők előre beállítva.
    const query = new URLSearchParams(location.search);
    const filters = document.querySelector('form.filters');
    if (filters && query.get('konnyu')) {
      const [, type, diff, terr] = filters.querySelectorAll('select');
      type.value = 'Hagyományos'; diff.value = '1 – 2'; terr.value = '1 – 2';
      const tags = (query.get('t') || '').split('|').filter(Boolean);
      filters.querySelectorAll('.checks label').forEach((l) => { if (tags.includes(l.textContent.trim())) l.querySelector('input').checked = true; });
      if (tags.length) filters.querySelector('details').open = true;
      document.querySelectorAll('.results .row').forEach((r) => {
        const [n, t] = [...r.querySelectorAll('.m b')].map((b) => Number(b.textContent));
        r.hidden = !(n <= 2 && t <= 2 && r.querySelector('.n span').textContent.startsWith('Hagyományos'));
      });
      const note = document.createElement('div');
      note.className = 'hint';
      note.innerHTML = '<span><b>Kezdőknek való ládák</b></span><a class="link" href="ladak.html">Minden láda →</a>';
      note.querySelector('span').append(['Hagyományos', 'nehézség és terep legfeljebb 2', ...tags].join(' · '));
      filters.before(note);
    }

    const q = document.querySelector('[data-faq-search]');
    if (q) {
      const items = [...document.querySelectorAll('.qa details')];
      const count = document.querySelector('[data-faq-count]');
      const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const texts = items.map((d) => norm(d.textContent));
      q.addEventListener('input', () => {
        const term = norm(q.value.trim());
        let n = 0;
        items.forEach((d, k) => { d.hidden = !!term && !texts[k].includes(term); n += !d.hidden; });
        count.textContent = `${n} kérdés`;
      });
    }
  });
})();
