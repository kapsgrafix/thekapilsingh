(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) root.classList.add('rm');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const boot = () => {

  /* Optional data: set window.YP_DATA before this script to reveal the market-comparison card on the Ludo section.
     Example: window.YP_DATA = { marketCompare: { value: "X min", label: "avg. session time vs market leaders in under a year" } } */
  const data = window.YP_DATA || {};
  if (data.marketCompare) {
    const el = $('#marketCompare');
    $('b', el).textContent = data.marketCompare.value;
    $('span', el).textContent = data.marketCompare.label;
    el.hidden = false;
  }

  /* Stagger delays for siblings */
  $$('.reveal').forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
    el.style.setProperty('--d', Math.min(sibs.indexOf(el), 5) * 0.1 + 's');
  });

  /* Reveal on scroll, once */
  const revealIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
  $$('.reveal').forEach(el => revealIO.observe(el));

  /* Count-up numbers */
  const fmt = (el, v) => {
    const d = +el.dataset.decimals || 0;
    return (el.dataset.prefix || '') + v.toFixed(d) + (el.dataset.suffix || '');
  };
  const nums = $$('.num[data-count]');
  if (!reduce) nums.forEach(el => { el.textContent = fmt(el, 0); });
  const countIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; countIO.unobserve(el);
    const end = +el.dataset.count;
    if (reduce) { el.textContent = fmt(el, end); return; }
    const t0 = performance.now(), dur = 900;
    const tick = now => {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = fmt(el, end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick); else el.textContent = fmt(el, end);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  nums.forEach(el => countIO.observe(el));

  /* Cover: deal cards, pointer parallax */
  const fan = $('#fan');
  setTimeout(() => fan.classList.add('dealt'), reduce ? 0 : 250);
  if (!reduce) {
    setTimeout(() => fan.classList.add('live'), 1800);
    if (window.matchMedia('(hover: hover)').matches) {
      $('#cover').addEventListener('pointermove', e => {
        const r = e.currentTarget.getBoundingClientRect();
        fan.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5) * 2);
        fan.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5) * 2);
      });
    }
  }

  /* Level cards light up in sequence */
  const levels = $$('.level');
  const levelIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    levelIO.disconnect();
    levels.forEach((l, i) => setTimeout(() => l.classList.add('on'), reduce ? 0 : i * 250));
  }), { threshold: 0.3 });
  levelIO.observe($('#levels'));

  /* XP + achievements */
  const TOTAL = 8;
  let xp = 0;
  const fill = $('#xpFill'), count = $('#xpCount'), bar = $('.xp');
  const setXp = n => {
    xp = n;
    fill.style.width = (n / TOTAL * 100) + '%';
    count.textContent = n + ' / ' + TOTAL;
    bar.setAttribute('aria-valuenow', n);
  };
  setXp(0);

  const toast = $('#toast'), kick = $('#toastKicker'), title = $('#toastTitle');
  const queue = []; let showing = false;
  const next = () => {
    if (showing || !queue.length) return;
    showing = true;
    const [k, t] = queue.shift();
    kick.textContent = k; title.textContent = t;
    toast.classList.add('show');
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => { showing = false; next(); }, 450); }, reduce ? 2500 : 3000);
  };
  const award = (k, t) => { queue.push([k, t]); next(); };

  const achievements = {
    why: ['Achievement unlocked', '100M+ players'],
    meta: ['Achievement unlocked', 'Meta master'],
    loop: ['Achievement unlocked', 'Level 4 cleared']
  };
  const seen = new Set();
  const xpIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const id = e.target.id;
    if (seen.has(id)) return;
    seen.add(id);
    xpIO.unobserve(e.target);
    if (e.target.dataset.xp) setXp(seen.size - (seen.has('contact') ? 1 : 0) - (seen.has('cover') ? 1 : 0));
    if (achievements[id]) award(...achievements[id]);
    if (id === 'contact') { award('Final level cleared', "Let's play together"); confetti(); }
  }), { threshold: 0.4 });
  $$('.sec[data-xp], #contact').forEach(s => xpIO.observe(s));

  /* Card-suit confetti, once */
  function confetti() {
    if (reduce) return;
    const box = $('#confetti'), suits = ['♠', '♥', '♦', '♣'];
    for (let i = 0; i < 28; i++) {
      const s = document.createElement('span');
      s.textContent = suits[i % 4];
      s.style.left = Math.random() * 100 + '%';
      s.style.animationDelay = Math.random() * 0.6 + 's';
      s.style.color = i % 4 === 1 || i % 4 === 2 ? 'var(--danger)' : 'var(--violet-soft)';
      s.style.fontSize = 18 + Math.random() * 22 + 'px';
      box.appendChild(s);
    }
    setTimeout(() => (box.textContent = ''), 2600);
  }

  /* App showcase: screens cycle on their own, tap a chip to jump, phone tilts toward the pointer */
  $$('.app').forEach(app => {
    const imgs = $$('.s', app), chips = $$('.steps button', app), bar = $('.app__bar', app), stage = $('.app__stage', app);
    const DUR = 1500; let i = 0, t, visible = false, hover = false;
    app.style.setProperty('--dur', DUR + 'ms');
    const show = n => {
      i = (n + imgs.length) % imgs.length;
      imgs.forEach((im, k) => im.classList.toggle('on', k === i));
      chips.forEach((c, k) => { c.classList.toggle('on', k === i); c.setAttribute('aria-selected', k === i); });
      bar.classList.remove('run'); void bar.offsetWidth;
      if (visible && !reduce) { bar.classList.add('run'); }
      clearTimeout(t);
      if (visible && !reduce && !hover) t = setTimeout(() => show(i + 1), DUR);
    };
    chips.forEach((c, k) => c.addEventListener('click', () => show(k)));
    $('.iph', app).addEventListener('click', () => show(i + 1));
    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; show(i); }), { threshold: 0.4 }).observe(app);
    if (!reduce) {
      stage.addEventListener('pointerenter', () => { hover = true; clearTimeout(t); bar.classList.remove('run'); });
      stage.addEventListener('pointerleave', () => { hover = false; stage.style.setProperty('--rx', '0deg'); stage.style.setProperty('--ry', '0deg'); show(i); });
      stage.addEventListener('pointermove', e => {
        const r = stage.getBoundingClientRect();
        stage.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 16 + 'deg');
        stage.style.setProperty('--rx', ((e.clientY - r.top) / r.height - 0.5) * -10 + 'deg');
      });
    }
  });
  };

  /* Gamified loader: wait for every image, the font and a minimum beat, then land on the page */
  const loader = $('#loader'), fill = $('#loadFill'), pct = $('#loadPct'), msg = $('#loadMsg');
  const msgs = ['Dealing cards…', 'Loading levels…', 'Polishing the table…', 'Ready to play!'];
  const imgs = $$('img');
  let done = 0, shown = 0;
  const total = imgs.length + 1;
  const step = () => { done++; };
  const load = img => new Promise(res => {
    const fin = () => { step(); res(); };
    if (img.complete && img.naturalWidth) { img.decode ? img.decode().then(fin, fin) : fin(); return; }
    img.addEventListener('load', () => (img.decode ? img.decode().then(fin, fin) : fin()), { once: true });
    img.addEventListener('error', fin, { once: true });
  });
  const fonts = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 5000))]).then(step);
  const minWait = new Promise(r => setTimeout(r, reduce ? 300 : 1800));
  const t0 = performance.now();
  const tick = () => {
    const target = (done / total) * 100;
    const time = Math.min(1, (performance.now() - t0) / (reduce ? 300 : 1800)) * 100;
    shown += (Math.min(target, time) - shown) * 0.18;
    const p = Math.round(shown);
    fill.style.width = p + '%'; pct.textContent = p + '%';
    msg.textContent = msgs[Math.min(3, Math.floor(p / 34))];
    if (!finished) requestAnimationFrame(tick);
  };
  let finished = false;
  requestAnimationFrame(tick);
  Promise.all([...imgs.map(load), fonts, minWait]).catch(() => {}).then(() => {
    finished = true;
    fill.style.width = '100%'; pct.textContent = '100%'; msg.textContent = msgs[3];
    setTimeout(() => {
      loader.classList.add('done');
      root.classList.remove('loading');
      window.scrollTo(0, 0);
      boot();
      setTimeout(() => loader.remove(), 800);
    }, reduce ? 0 : 450);
  });
})();
