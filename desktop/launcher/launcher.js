'use strict';
const launcher = window.afterRainLauncher;
const element = id => document.getElementById(id);
let busy = false, applying = false, lastState;
function render(state) {
  lastState=state;
  element('version').textContent = `Versão instalada: ${state.version}`;
  element('status').textContent = state.message;
  element('portable').hidden = !state.portable;
  const downloading = state.phase === 'downloading', installing = state.phase === 'installing';
  busy = applying || downloading || installing;
  element('launcher-play').disabled = busy;
  element('launcher-check').disabled = busy || state.phase === 'checking';
  element('launcher-download').hidden = state.phase !== 'available';
  element('launcher-download').textContent = state.portable ? 'Baixar e instalar uma vez' : 'Atualizar e reabrir';
  element('launcher-download').disabled = busy;
  element('launcher-install').hidden = state.phase !== 'ready';
  element('launcher-install').textContent = state.portable ? 'Instalar edição atualizável' : 'Aplicar e reabrir';
  element('launcher-install').disabled = busy;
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
// O clique autoriza download e aplicação. O serviço ainda exige SHA256 válido
// e só aceita a operação antes de entrar no jogo.
async function updateNow(download) {
  if (busy || applying) return;
  applying = true;
  if (lastState) render(lastState);
  let failure;
  try {
    const state = download ? await launcher.download() : await launcher.status();
    render(state);
    if (state.phase === 'ready') render(await launcher.install());
  } catch {
    failure = 'Não foi possível concluir a atualização. Tente novamente.';
  } finally {
    applying = false;
    if (lastState) render(lastState);
    if (failure) element('status').textContent = failure;
  }
}
element('launcher-check').addEventListener('click', () => void run('check'));
element('launcher-download').addEventListener('click', () => void updateNow(true));
element('launcher-install').addEventListener('click', () => void updateNow(false));
launcher.subscribe(render);
void run('status');
void run('check');
