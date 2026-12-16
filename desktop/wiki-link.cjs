// Keep Electron navigation denied; only the official wiki may open externally.
const WIKI_URL = 'https://juniorangel2000-commits.github.io/Junior/wiki/almanaque.html';
function handleWikiWindowOpen(url, openExternal) {
  if (url === WIKI_URL) {
    Promise.resolve().then(() => openExternal(WIKI_URL)).catch(error => console.warn('Não foi possível abrir a Wiki:', error));
  }
  return {action: 'deny'};
}
module.exports = {WIKI_URL, handleWikiWindowOpen};
