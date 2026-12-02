/* ============================================================
   晨星·路西法 · 首页 v6 交互脚本 —— 零依赖,只给 index.html 用
   约定(与 css/home.css 顶部一致,原因见 README「首页 v6」):
   - 不钉住、不回放;只有一个滚动监听(rAF 合并),只更新阅读进度条
   - 短片封面点一下就在原地播放;同一时间只播一部;没有 JS 时封面就是指向短片页的链接
   - 当前区块高亮用 IntersectionObserver,不在滚动里读布局
   - 天数从 2026-07-18 起每天自动算;其余数字为 2026-11-28 在 AllyOS 仓库实测
   ============================================================ */
(() => {
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const fmt = (n) => n.toLocaleString('en-US');
  const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

  // ---- 天数:从 2026-07-18 起每天自动算 ----
  const start = new Date(2026, 6, 18);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.max(0, Math.round((today - start) / 86400000));
  $$('[data-days]').forEach((el) => { el.textContent = fmt(days); });

  // ---- 开场:标题拆字入场、数字累加、终端回放(各一次;减少动态时全部跳过) ----
  if (!reduce) {
    const h1 = $('#heroTitle');
    let ci = 0;
    h1.innerHTML = h1.innerHTML.split('<br>').map((line) =>
      Array.from(line).map((c) => (c === ' ' ? ' ' : `<span class="ch" style="--i:${ci++}">${c}</span>`)).join('')).join('<br>');
    root.classList.add('is-anim');

    const nums = $$('.stat [data-to]'); const t0 = performance.now() + 500;
    const run = (t) => { const k = ease(clamp((t - t0) / 1400)); nums.forEach((el) => { el.textContent = fmt(Math.round(+el.dataset.to * k)); }); if (k < 1) requestAnimationFrame(run); };
    requestAnimationFrame(run);

    const pr = $('#tPrompt'), full = pr.textContent, lines = $$('.t-line');
    pr.textContent = ''; lines.forEach((l) => l.setAttribute('data-wait', ''));
    let i = 0;
    const type = () => {
      if (i <= full.length) { pr.textContent = full.slice(0, i++); setTimeout(type, 55); return; }
      lines.forEach((l, j) => setTimeout(() => {
        const ok = $('.ok', l); ok.textContent = '◌'; l.removeAttribute('data-wait');
        setTimeout(() => { ok.textContent = '✓'; }, 320);
      }, 380 + j * 520));
    };
    setTimeout(type, 900);
  }

  // ---- 短片:点封面在原地播放 ----
  const stopOthers = (keep) => $$('.film-cover video').forEach((v) => { if (v !== keep) v.pause(); });
  $$('.film-cover[data-video]').forEach((a) => {
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // 想在新标签打开短片页就放行
      e.preventDefault();
      let v = $('video', a);
      if (!v) {
        const img = $('img', a);
        v = document.createElement('video');
        v.src = a.dataset.video; v.poster = img ? img.currentSrc || img.src : '';
        v.controls = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('aria-label', a.getAttribute('aria-label') || '短片');
        v.addEventListener('play', () => stopOthers(v));
        v.addEventListener('click', (ev) => ev.stopPropagation());
        a.appendChild(v);
        $$('.play, .dur', a).forEach((el) => el.remove());
        a.removeAttribute('href'); // 播放器接管后,封面不再是链接(下面的「详情与下载」还在)
      }
      const p = v.play(); if (p && p.catch) p.catch(() => {});
    });
  });

  // ---- 阅读进度条(唯一的滚动监听) ----
  const bar = $('.progress i'); let raf = 0;
  const onScroll = () => {
    raf = 0;
    const max = Math.max(1, root.scrollHeight - window.innerHeight);
    bar.style.transform = `scaleX(${clamp((window.pageYOffset || root.scrollTop) / max).toFixed(4)})`;
  };
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
  onScroll();

  // ---- 导航:当前区块高亮 ----
  const navLinks = $$('.nav-links a[href^="#"]');
  if ('IntersectionObserver' in window) {
    const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((es) => es.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.removeAttribute('aria-current'));
      const a = byId.get(en.target.id); if (a) a.setAttribute('aria-current', 'true');
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section[id]').forEach((s) => io.observe(s));
  }

  // ---- 复制邮箱 ----
  const cb = $('#copyMail'), addr = $('#mailAddr');
  cb.addEventListener('click', () => {
    const done = () => { cb.textContent = '已复制'; setTimeout(() => { cb.textContent = '复制邮箱'; }, 1800); };
    const fallback = () => { const sel = window.getSelection(), rg = document.createRange(); rg.selectNodeContents(addr); sel.removeAllRanges(); sel.addRange(rg); cb.textContent = '已选中，按 Ctrl/⌘ + C'; };
    try { navigator.clipboard.writeText(addr.textContent.trim()).then(done, fallback); } catch (e) { fallback(); }
  });

  // ---- 站点外壳:深浅色、手机菜单、年份 ----
  $('#themeToggle').addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });
  const burger = $('#burger'), menu = $('#navMenu');
  const setMenu = (open) => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单'); };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  $('#year').textContent = String(new Date().getFullYear());
})();
