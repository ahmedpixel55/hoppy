/* ==========================================================
   ذكرياتنا سوا — script.js  (Vanilla JS، بدون مكتبات)
   ========================================================== */
(() => {
  'use strict';

  /* ← إعدادات بسيطة */
  const PASSWORD = '25112005'; // ← كلمة السر: غيّريها من هنا في أي وقت
  const AUTOPLAY = true;       // تشغيل الأغنية أول ما الباسورد يتكتب صح
  const VOLUME = 0.8;          // مستوى الصوت من 0 إلى 1

  const $ = (s) => document.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------
     1. قلوب عايمة في الخلفية (عدد قليل للسرعة)
     ---------------------------------------------------------- */
  (function hearts() {
    if (reduceMotion) return;
    const box = $('#hearts');
    const glyphs = ['♥︎', '♥︎', '♡︎', '✦'];
    const colors = ['#E88BAE', '#ffffff', '#9E1B32', '#d9628d', '#ffffff'];
    const n = window.innerWidth < 600 ? 10 : 16;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const el = document.createElement('span');
      el.className = 'fl';
      el.textContent = glyphs[(Math.random() * glyphs.length) | 0];
      el.style.setProperty('--x', rand(2, 96).toFixed(1) + '%');
      el.style.setProperty('--s', rand(12, 26).toFixed(0) + 'px');
      el.style.setProperty('--c', colors[(Math.random() * colors.length) | 0]);
      el.style.setProperty('--d', rand(14, 26).toFixed(1) + 's');
      el.style.setProperty('--dl', (-rand(0, 26)).toFixed(1) + 's');
      el.style.setProperty('--sw', rand(-40, 40).toFixed(0) + 'px');
      frag.appendChild(el);
    }
    box.appendChild(frag);
  })();

  /* ----------------------------------------------------------
     2. الصور: نفس تأثير الهوفر يشتغل باللمس على التليفون
        - الماوس: يدخل/يخرج  → يفعّل/يلغي التأثير
        - اللمس/الكيبورد: ضغطة → يفعّل التأثير + قلب صغير، ويرجع لوحده
     ---------------------------------------------------------- */
  (function photos() {
    const cards = document.querySelectorAll('.mem');
    let current = null, timer = 0;

    const on = (c) => { if (current && current !== c) current.classList.remove('is-on'); c.classList.add('is-on'); current = c; };
    const off = (c) => { c.classList.remove('is-on'); if (current === c) current = null; };

    function pop(card, x, y) {
      const r = card.getBoundingClientRect();
      const h = document.createElement('span');
      h.className = 'pop';
      h.textContent = ['💗', '💖', '🤍', '🌸'][(Math.random() * 4) | 0];
      h.style.left = (x - r.left) + 'px';
      h.style.top = (y - r.top) + 'px';
      card.appendChild(h);
      h.addEventListener('animationend', () => h.remove(), { once: true });
    }

    cards.forEach((card) => {
      card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') on(card); });
      card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') off(card); });

      card.addEventListener('click', (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX || r.left + r.width / 2;
        const y = e.clientY || r.top + r.height / 2;
        pop(card, x, y);
        if (!card.classList.contains('is-on') || e.pointerType !== 'mouse') {
          on(card);
          clearTimeout(timer);
          if (e.pointerType !== 'mouse') timer = setTimeout(() => off(card), 2600);
        }
      });

      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); }
      });
      card.addEventListener('blur', () => off(card));
    });

    // لمس أي مكان تاني يلغي التأثير
    document.addEventListener('pointerdown', (e) => {
      if (current && !current.contains(e.target)) off(current);
    }, { passive: true });
  })();

  /* ----------------------------------------------------------
     3. ظهور الأقسام تدريجيًا عند النزول
     ---------------------------------------------------------- */
  (function reveal() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  })();

  /* ----------------------------------------------------------
     4. الأغنية: تشغيل تلقائي + بديل عند أول لمسة
        المتصفحات (خصوصًا آيفون وكروم) بتمنع الصوت التلقائي قبل أي لمسة،
        فلو اتمنع: أول لمسة/ضغطة في أي مكان بتشغّل الأغنية.
     ---------------------------------------------------------- */
  const audio = $('#song');
  const fab = $('#fab');
  const playBtn = $('#playBtn');
  const bubble = $('#bubble');
  const bar = $('#bar');
  const fill = $('#fill');
  const cur = $('#cur');
  const dur = $('#dur');

  audio.volume = VOLUME;

  let userPaused = false;     // هي اللي وقفتها بإيدها
  let wasPlaying = false;     // كانت شغالة قبل ما التبويب يتخفي

  const fmt = (s) => {
    if (!isFinite(s)) return '0:00';
    const m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ':' + String(r).padStart(2, '0');
  };

  function setUI(playing) {
    document.body.classList.toggle('is-playing', playing);
    fab.setAttribute('aria-pressed', String(playing));
    const label = playing ? 'إيقاف الأغنية' : 'تشغيل الأغنية';
    fab.setAttribute('aria-label', label);
    playBtn.setAttribute('aria-label', label);
    if (playing) bubble.hidden = true;
  }

  audio.addEventListener('play', () => setUI(true));
  audio.addEventListener('pause', () => setUI(false));
  audio.addEventListener('loadedmetadata', () => { dur.textContent = fmt(audio.duration); });
  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    const p = audio.currentTime / audio.duration;
    fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    cur.textContent = fmt(audio.currentTime);
    bar.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  });

  async function tryPlay() {
    try { await audio.play(); return true; } catch (_) { return false; }
  }

  // بديل التشغيل التلقائي: أول تفاعل حقيقي
  const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'];
  function onGesture(e) {
    if (userPaused) return;
    if (e.target && e.target.closest && e.target.closest('.music-ctl, .bar')) return; // الأزرار ليها منطقها
    tryPlay().then((ok) => { if (ok) disarm(); });
  }
  function arm() { GESTURES.forEach((t) => document.addEventListener(t, onGesture, { passive: true })); }
  function disarm() { GESTURES.forEach((t) => document.removeEventListener(t, onGesture)); }

  function toggle() {
    if (audio.paused) { userPaused = false; disarm(); tryPlay(); }
    else { userPaused = true; audio.pause(); }
  }
  fab.addEventListener('click', toggle);
  playBtn.addEventListener('click', toggle);

  // شريط التقدّم: لمس/سحب للتنقل
  function seek(clientX) {
    const r = bar.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    if (audio.duration) audio.currentTime = p * audio.duration;
  }
  let dragging = false;
  bar.addEventListener('pointerdown', (e) => { dragging = true; bar.setPointerCapture(e.pointerId); seek(e.clientX); });
  bar.addEventListener('pointermove', (e) => { if (dragging) seek(e.clientX); });
  bar.addEventListener('pointerup', () => { dragging = false; });
  bar.addEventListener('pointercancel', () => { dragging = false; });
  bar.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 5);
    if (e.key === 'ArrowRight') audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5);
  });

  // لما تفتح تبويب تاني أو تقفل الشاشة: وقّف وكمّل بعدين
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { wasPlaying = !audio.paused; if (wasPlaying) audio.pause(); }
    else if (wasPlaying && !userPaused) { tryPlay(); wasPlaying = false; }
  });

  // مفيش ملف أغنية؟ نخفي زر الموسيقى والمشغّل بدل ما يبان مكسور
  audio.addEventListener('error', () => {
    fab.hidden = true; bubble.hidden = true;
    const s = $('#songSection'); if (s) s.hidden = true;
  });

  /* ----------------------------------------------------------
     5. شاشة الباسورد
        ضغطة زرار "افتحي مفاجأتك" لمسة حقيقية، فالمتصفح بيسمح
        بتشغيل الأغنية في اللحظة دي (حل مشكلة التشغيل التلقائي).
        ملحوظة: ده حماية بسيطة لمفاجأة شخصية، مش أمان حقيقي،
        لأن أي حد يفتح الكود يقدر يشوف كلمة السر.
     ---------------------------------------------------------- */
  const gate = $('#gate');
  const gateForm = $('#gateForm');
  const passIn = $('#pass');
  const passMsg = $('#passMsg');
  const app = $('#app');

  const WRONG = [
    'مش دي كلمة السر يا قمر.. جربي تاني 🤍',
    'لسه مش هي يا قلبي، فكّري كده تاني 💗',
    'حاولي تاني يا حبيبتي، أنا واثق إنك تعرفيها 🌸'
  ];
  let wrongCount = 0, opened = false;

  // الأرقام العربية/الفارسية → إنجليزية (لو كُتبت بكيبورد عربي)
  const normalizeDigits = (s) => s
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

  function unlock() {
    if (opened) return;
    opened = true;
    // التشغيل لازم يتطلب هنا مباشرة (جوه حدث الضغط)
    if (AUTOPLAY) {
      tryPlay().then((ok) => {
        if (ok) return;
        arm();
        setTimeout(() => { if (audio.paused && !userPaused) bubble.hidden = false; }, 600);
      });
    }
    document.body.classList.remove('locked');
    app.removeAttribute('inert');
    gate.classList.add('leaving');
    setTimeout(() => { gate.hidden = true; }, reduceMotion ? 0 : 900);
    window.scrollTo(0, 0);
  }

  function wrong() {
    passMsg.textContent = WRONG[wrongCount++ % WRONG.length];
    passMsg.classList.add('show');
    gateForm.classList.remove('shake');
    void gateForm.offsetWidth;              // إعادة تشغيل الأنيميشن
    gateForm.classList.add('shake');
    passIn.select();
  }

  passIn.addEventListener('input', () => passMsg.classList.remove('show'));
  gateForm.addEventListener('animationend', (e) => {
    if (e.animationName === 'shake') gateForm.classList.remove('shake');
  });
  gateForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (normalizeDigits(passIn.value.trim()) === PASSWORD) unlock();
    else wrong();
  });
})();
