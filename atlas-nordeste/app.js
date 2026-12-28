(() => {
  'use strict';

  const STATES = [
    { name: 'Bahia', uf: 'BA', pop: 14141626, share: '25,9%', unesco: 'Salvador (1985), Costa do Descobrimento (1999)', hasUnesco: true },
    { name: 'Pernambuco', uf: 'PE', pop: 9058931, share: '16,6%', unesco: 'Olinda (1982), Fernando de Noronha (2001)', hasUnesco: true },
    { name: 'Ceará', uf: 'CE', pop: 8794957, share: '16,1%', unesco: 'Registro imaterial (Cordel, 2018)', hasUnesco: false },
    { name: 'Maranhão', uf: 'MA', pop: 6776699, share: '12,4%', unesco: 'São Luís (1997), Lençóis Maranhenses (2024)', hasUnesco: true },
    { name: 'Paraíba', uf: 'PB', pop: 3974687, share: '7,3%', unesco: 'Registro imaterial (Cocos, 2026)', hasUnesco: false },
    { name: 'Rio Grande do Norte', uf: 'RN', pop: 3302729, share: '6,0%', unesco: 'Atol das Rocas (2001)', hasUnesco: false },
    { name: 'Piauí', uf: 'PI', pop: 3271199, share: '6,0%', unesco: 'Serra da Capivara (1991)', hasUnesco: true },
    { name: 'Alagoas', uf: 'AL', pop: 3127683, share: '5,7%', unesco: 'Registro imaterial (Forró, 2021)', hasUnesco: false },
    { name: 'Sergipe', uf: 'SE', pop: 2210004, share: '4,0%', unesco: 'São Cristóvão (2010)', hasUnesco: true }
  ];

  const nf = new Intl.NumberFormat('pt-BR');
  const tbody = document.getElementById('states-tbody');
  const tabs = document.querySelectorAll('.seg-tab');

  function renderStates(filter) {
    if (!tbody) return;
    const rows = STATES.filter((s) => {
      if (filter === 'unesco') return s.hasUnesco;
      if (filter === 'maiores') return s.pop >= 6000000;
      return true;
    });
    tbody.innerHTML = rows.map((s) => `
      <tr>
        <td>${s.name} (${s.uf})</td>
        <td class="num">${nf.format(s.pop)}</td>
        <td class="num">${s.share}</td>
        <td class="${s.hasUnesco ? 'has-unesco' : ''}">${s.unesco}</td>
      </tr>
    `).join('');
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      renderStates(tab.dataset.filter || 'todos');
    });
  });
  renderStates('todos');

  // Modais nativos <dialog>
  document.querySelectorAll('[data-open-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = document.getElementById(btn.dataset.openDialog);
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
  });
  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = btn.closest('dialog');
      if (dlg) dlg.close();
    });
  });
  document.querySelectorAll('dialog.atlas-dialog').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      const rect = dlg.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
        dlg.close();
      }
    });
  });

  // Parallax 2.5D reversível como função pura do progresso p
  const track = document.getElementById('story-track');
  const scenes = Array.from(document.querySelectorAll('.scene'));
  const header = document.getElementById('site-header');
  const progressFill = document.getElementById('progress-fill');
  const params = new URLSearchParams(window.location.search);
  const reducedMotion = params.get('reducedMotion') === '1' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches && !reducedMotion;

  let pointerX = 0;
  let pointerY = 0;
  let targetX = 0;
  let targetY = 0;

  if (finePointer) {
    window.addEventListener('pointermove', (e) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const smooth = (t) => t * t * (3 - 2 * t);

  // Janelas [enterStart, enterEnd, exitStart, exitEnd]
  const WINDOWS = [
    [0.00, 0.00, 0.16, 0.24],
    [0.16, 0.24, 0.37, 0.45],
    [0.37, 0.45, 0.58, 0.66],
    [0.58, 0.66, 0.79, 0.87],
    [0.79, 0.87, 1.00, 1.00]
  ];

  function computeProgress() {
    if (params.has('p')) {
      const forced = parseFloat(params.get('p'));
      if (Number.isFinite(forced)) return clamp01(forced);
    }
    if (!track) return 0;
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    return clamp01(window.scrollY / maxScroll);
  }

  function applyStage(p) {
    if (reducedMotion) return;

    const pastStory = track ? window.scrollY > track.offsetHeight - window.innerHeight * 0.45 : false;
    const showHeader = p > 0.045 || pastStory;
    header.classList.toggle('is-visible', showHeader);
    header.toggleAttribute('inert', !showHeader);

    const onDarkScene = !pastStory && p >= 0.59 && p <= 0.84;
    header.classList.toggle('is-dark', onDarkScene && showHeader);
    header.classList.toggle('is-stage-light', !onDarkScene && !pastStory && showHeader);
    header.classList.toggle('is-solid', pastStory && showHeader);

    if (progressFill) {
      progressFill.style.transform = `scaleX(${p.toFixed(4)})`;
    }

    scenes.forEach((el, idx) => {
      const [en0, en1, ex0, ex1] = WINDOWS[idx];
      let alpha = 1;
      if (idx > 0 && p < en1) alpha = smooth(clamp01((p - en0) / Math.max(0.001, en1 - en0)));
      if (idx < scenes.length - 1 && p > ex0) alpha = Math.min(alpha, 1 - smooth(clamp01((p - ex0) / Math.max(0.001, ex1 - ex0))));
      if (p < en0 - 0.002 || (idx < scenes.length - 1 && p > ex1 + 0.002)) alpha = 0;

      const active = alpha > 0.005;
      el.classList.toggle('is-active', active);
      el.style.opacity = alpha.toFixed(3);
      if (!active) return;

      const span = Math.max(0.001, ex1 - en0);
      const local = clamp01((p - en0) / span);
      const bg = el.querySelector('.z-scene');
      const fg = el.querySelector('.z-near');
      const titleWrap = el.querySelector('.z-title');
      const copy = el.querySelector('.scene-copy');

      const px = pointerX;
      const py = pointerY;

      if (bg) {
        const scale = 1.03 + local * 0.09;
        const tx = -px * 8;
        const ty = -py * 5 - local * 18;
        bg.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }
      if (fg) {
        const scale = 1.02 + local * 0.14;
        const tx = px * 22;
        const ty = py * 12 + local * -34;
        fg.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }
      if (titleWrap) {
        const drift = local * 56;
        const tAlpha = clamp01(1 - (local - 0.35) / 0.45);
        titleWrap.style.transform = `translate3d(${(-px * 12).toFixed(2)}px, ${(-drift).toFixed(2)}px, 0)`;
        titleWrap.style.opacity = tAlpha.toFixed(3);
      }
      if (copy) {
        const driftY = (0.5 - local) * 20;
        const baseX = copy.classList.contains('copy-top-center') ? '-50%' : '0px';
        copy.style.transform = `translate3d(${baseX}, ${driftY.toFixed(2)}px, 0)`;
      }
    });
  }

  let rafId = 0;
  function tick() {
    pointerX += (targetX - pointerX) * 0.08;
    pointerY += (targetY - pointerY) * 0.08;
    applyStage(computeProgress());
    rafId = finePointer ? requestAnimationFrame(tick) : 0;
  }

  window.addEventListener('scroll', () => {
    if (!rafId) applyStage(computeProgress());
  }, { passive: true });
  window.addEventListener('resize', () => applyStage(computeProgress()), { passive: true });

  // Hook determinístico para QA visual
  if (params.get('screenshot') === '1') {
    const jumpId = params.get('jump');
    if (jumpId) {
      const target = document.getElementById(jumpId);
      if (target) {
        document.documentElement.style.scrollBehavior = 'auto';
        target.scrollIntoView({ behavior: 'instant', block: 'start' });
      }
    }
    applyStage(computeProgress());
    const finishReady = () => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        document.body.id = 'screenshot-ready';
      }));
    };
    Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      ...Array.from(document.querySelectorAll('img')).map((img) =>
        img.complete ? Promise.resolve() : new Promise((res) => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); })
      )
    ]).then(finishReady);
  } else {
    applyStage(computeProgress());
    if (finePointer) rafId = requestAnimationFrame(tick);
  }
})();
