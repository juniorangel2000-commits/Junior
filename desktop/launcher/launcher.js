'use strict';
const launcher = window.afterRainLauncher;
const element = id => document.getElementById(id);
let busy = false;
function render(state) {
  element('version').textContent = `Versão instalada: ${state.version}`;
  element('status').textContent = state.message;
  element('portable').hidden = !state.portable;
  const downloading = state.phase === 'downloading', installing = state.phase === 'installing';
  busy = downloading || installing;
  element('launcher-play').disabled = busy;
  element('launcher-check').disabled = busy || state.phase === 'checking';
  element('launcher-download').hidden = state.phase !== 'available';
  element('launcher-install').hidden = state.phase !== 'ready';
  element('progress').hidden = !downloading;
  element('progress').value = state.progress || 0;
  if (state.notes !== undefined) {
    element('notes').textContent = state.notes;
    element('release-notes').hidden = !state.notes;
  }
}
async function run(action) {
  try { render(await launcher[action]()); }
  catch { element('status').textContent = 'Não foi possível concluir a operação. Você pode jogar ou tentar novamente.'; }
}
element('launcher-play').addEventListener('click', async () => {
  if (busy) return;
  element('launcher-play').disabled = true;
  try { await launcher.play(); }
  catch { element('launcher-play').disabled = false; element('status').textContent = 'Não foi possível abrir o jogo. Tente novamente.'; }
});
for (const action of ['check','download','install']) element('launcher-' + action).addEventListener('click', () => void run(action));
launcher.subscribe(render);
void run('status');
void run('check');
