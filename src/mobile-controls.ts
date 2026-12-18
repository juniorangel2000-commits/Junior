import {toolbarIcon} from './toolbar-icons';
import {installMobileDisplay} from './mobile-display';
/** Touch controls reuse the game's keyboard bindings, including the dungeon. */
export function touchDirections(x: number, y: number): string[] {
  if (Math.hypot(x, y) < 0.22) return [];
  const octant = Math.round(Math.atan2(y, x) / (Math.PI / 4));
  return [
    ['d'], ['d', 's'], ['s'], ['a', 's'], ['a'],
    ['a', 'w'], ['w'], ['d', 'w'],
  ][(octant + 8) % 8];
}

export function hasTouchControls(): boolean {
  const forced = new URLSearchParams(location.search).get('touch') === '1';
  return forced || matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
}

/** Browser-only adjustments; the native launcher keeps its existing loader. */
export function isTouchWeb(): boolean { return !window.afterRainLan && hasTouchControls(); }

export function installMobileControls(isBlocked: () => boolean, resize: () => void): void {
  if (!hasTouchControls()) return;
  document.documentElement.classList.add('touch-game');
  installMobileDisplay();
  const root = document.createElement('div');
  root.id = 'touch-controls';
  root.hidden = true;
  root.setAttribute('aria-label', 'Controles por toque');
  root.innerHTML = `<div class="touch-stick" aria-label="Direcional" role="group"><span class="touch-up">↑</span><span class="touch-left">←</span><span class="touch-right">→</span><span class="touch-down">↓</span><span class="touch-knob"></span></div>
    <div class="touch-actions"><button data-key="i" aria-label="Mochila">${toolbarIcon('inventory')}<span>Mochila</span></button><button data-key="m" aria-label="Mapa">${toolbarIcon('map')}<span>Mapa</span></button><button data-key="Shift" aria-label="Correr" aria-pressed="false"><span class="touch-symbol" aria-hidden="true">»</span><span>Correr</span></button><button class="touch-more" aria-label="Mais ações" aria-expanded="false"><span class="touch-symbol" aria-hidden="true">•••</span><span>Mais</span></button><button class="touch-interact" data-key="e" aria-label="Ação"><span class="touch-symbol" aria-hidden="true">✦</span><span>Ação</span></button></div>
    <div class="touch-extra" hidden><button data-key="q">Espada</button><button data-key="v">Montar</button><button data-key="r">Girar</button><button data-key="g">Soltar</button><button data-key="k">${toolbarIcon('pets')}Pets</button><button data-key="Escape" aria-label="Pausar">Pausa</button></div>`;
  document.body.append(root);
  const more=root.querySelector<HTMLButtonElement>('.touch-more')!,extra=root.querySelector<HTMLElement>('.touch-extra')!;
  more.onclick=()=>{extra.hidden=!extra.hidden;more.setAttribute('aria-expanded',String(!extra.hidden));};
  const pad = root.querySelector<HTMLElement>('.touch-stick')!;
  const knob = root.querySelector<HTMLElement>('.touch-knob')!;
  const run = root.querySelector<HTMLButtonElement>('[data-key=Shift]')!;
  const down = new Set<string>();
  let pointer: number | null = null;
  function emit(key: string, pressed: boolean, alternate = false): void {
    const keyCode = key === 'Escape' ? 27 : key === 'Shift' ? 16 : key.toUpperCase().charCodeAt(0);
    const code = key === 'Escape' ? 'Escape' : key === 'Shift' ? 'ShiftLeft' : 'Key' + key.toUpperCase();
    const event = new KeyboardEvent(pressed ? 'keydown' : 'keyup', {key, code, bubbles: true, cancelable: true, shiftKey: alternate || key === 'Shift' && pressed});
    // Phaser still reads the legacy keyCode in its keyboard manager.
    Object.defineProperties(event, {keyCode:{value:keyCode}, which:{value:keyCode}});
    document.dispatchEvent(event);
  }
  function move(event: PointerEvent): void {
    const rect = pad.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) / (rect.width / 2);
    const y = (event.clientY - rect.top - rect.height / 2) / (rect.height / 2);
    const scale = Math.max(1, Math.hypot(x, y));
    knob.style.transform = `translate(${x / scale * 34}px,${y / scale * 34}px)`;
    const next = touchDirections(x, y);
    for (const key of down) if (!next.includes(key)) { emit(key, false); down.delete(key); }
    for (const key of next) if (!down.has(key)) { emit(key, true); down.add(key); }
  }
  function stop(): void {
    for (const key of down) emit(key, false);
    down.clear(); pointer = null; knob.style.transform = '';
  }
  function reset(): void {
    stop();extra.hidden=true;more.setAttribute('aria-expanded','false');
    if (run.getAttribute('aria-pressed') === 'true') { emit('Shift', false); run.setAttribute('aria-pressed', 'false'); }
  }
  pad.addEventListener('pointerdown', event => {
    if (pointer !== null || root.hidden) return;
    event.preventDefault(); pointer = event.pointerId; pad.setPointerCapture(pointer); move(event);
  });
  pad.addEventListener('pointermove', event => { if (event.pointerId === pointer) move(event); });
  for (const type of ['pointerup','pointercancel','lostpointercapture'] as const)
    pad.addEventListener(type,event => { if (event.pointerId === pointer) stop(); });
  root.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(button => {
    button.addEventListener('click', () => {
      if (root.hidden) return;
      const key = button.dataset.key!;
      if (key === 'Shift') {
        const active = run.getAttribute('aria-pressed') !== 'true';
        run.setAttribute('aria-pressed', String(active)); emit(key, active); return;
      }
      if (['i','m','k','Escape'].includes(key)) reset();
      emit(key, true);
      // Let Phaser process down and up on different frames.
      setTimeout(() => emit(key, false), 80);
    });
  });
  let lastHud: HTMLElement | null = null;
  function sync(): void {
    const hud = document.querySelector<HTMLElement>('#ui .hud');
    if (hud && hud !== lastHud) {
      lastHud = hud;
      const journal = document.querySelector<HTMLElement>('#ui .journal');
      if (journal && !journal.hidden) journal.querySelector<HTMLButtonElement>('.journal-close')?.click();
    }
    const dungeon = document.querySelector<HTMLElement>('#dungeon-ui:not([hidden]) .dungeon-hud:not([hidden])');
    const blocked = (!dungeon && (!hud || hud.inert || isBlocked())) || !!document.querySelector('#ui .modal-root.active, #ui .top-toolbar.is-open') ||
      [...document.querySelectorAll<HTMLElement>('[aria-modal=true]')].some(el => el.getClientRects().length > 0);
    if (blocked !== root.hidden) { root.hidden = blocked; if (blocked) reset(); }
  }
  // Periodic check avoids observing every HUD clock/animation mutation.
  window.setInterval(sync, 100);
  window.addEventListener('blur', reset);
  const fit = () => { reset(); requestAnimationFrame(() => requestAnimationFrame(resize)); };
  window.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('resize', fit);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  sync();
}
