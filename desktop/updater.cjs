'use strict';
const path = require('node:path');
const fs = require('node:fs/promises');
const { createReadStream } = require('node:fs');
const { createHash } = require('node:crypto');
const REPOSITORY = 'juniorangel2000-commits/Junior';
const API = `https://api.github.com/repos/${REPOSITORY}/releases?per_page=100`;
const MAX_INSTALLER = 1024 * 1024 * 1024;

function versionParts(value) {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-preview\.(\d+))?$/.exec(value);
  return match ? match.slice(1).map((part, i) => part === undefined && i === 3 ? Infinity : Number(part)) : null;
}
function compareVersions(a, b) {
  const left = versionParts(a), right = versionParts(b);
  if (!left || !right) throw new Error('Versão não reconhecida.');
  for (let i = 0; i < left.length; i++) if (left[i] !== right[i]) return left[i] > right[i] ? 1 : -1;
  return 0;
}
function selectRelease(releases, currentVersion) {
  if (!versionParts(currentVersion)) throw new Error('Versão instalada não reconhecida.');
  const previews = currentVersion.includes('-preview.');
  return releases.filter(release => {
    const version = String(release.tag_name || '').replace(/^v/, '');
    if (release.draft || !versionParts(version) || (!previews && (release.prerelease || version.includes('-')))) return false;
    return compareVersions(version, currentVersion) > 0;
  }).map(release => {
    const version = release.tag_name.replace(/^v/, '');
    const name = `After-Rain-${version}-Setup-Windows-x64.exe`;
    const expected = `https://github.com/${REPOSITORY}/releases/download/${release.tag_name}/`;
    const asset = release.assets?.find(item => item.name === name && item.browser_download_url === expected + name);
    const sums = release.assets?.find(item => item.name === 'SHA256SUMS.txt' && item.browser_download_url === expected + 'SHA256SUMS.txt');
    if (!asset || !sums || !Number.isSafeInteger(asset.size) || asset.size <= 0 || asset.size > MAX_INSTALLER) return null;
    return { version, name, url: asset.browser_download_url, size: asset.size, sums: sums.browser_download_url,
      notes: String(release.body || '').slice(0, 12000) };
  }).filter(Boolean).sort((a, b) => compareVersions(b.version, a.version))[0] || null;
}
async function fileHash(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}
function createUpdater({version, directory, fetch: request = globalThis.fetch, platform = process.platform,
  portable = false, enabled = true, emit = () => {}, openInstaller = async () => '', quit = () => {}}) {
  let selected, verified, busy = false;
  let state = {version, portable, phase: 'idle', message: 'Procure uma atualização ou entre no jogo.'};
  const status = () => ({...state});
  function update(phase, message, extra = {}) { state = {version, portable, phase, message, ...extra}; emit(status()); return status(); }
  async function response(url, signal) {
    const result = await request(url, {signal, headers: {'User-Agent': 'After-Rain-Launcher', Accept: 'application/vnd.github+json'}});
    if (!result.ok) throw new Error('Não foi possível consultar o GitHub. Tente novamente mais tarde.');
    return result;
  }
  async function textResponse(url, signal) {
    const result = await response(url, signal);
    let text = '', size = 0;
    const decoder = new TextDecoder();
    for await (const chunk of result.body) {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) throw new Error('Resposta de atualização inválida.');
      text += decoder.decode(chunk, {stream:true});
    }
    return text + decoder.decode();
  }
  async function check() {
    if (busy) return status();
    if (!enabled || platform !== 'win32') return update('unavailable', enabled ? 'A atualização pelo launcher está disponível no Windows.' : 'Atualizações desativadas no modo de desenvolvimento.');
    busy = true; selected = undefined; verified = undefined;
    update('checking', 'Procurando versões publicadas…');
    try {
      const releases = JSON.parse(await textResponse(API, AbortSignal.timeout(20000)));
      if (!Array.isArray(releases)) throw new Error('Lista de versões inválida.');
      selected = selectRelease(releases, version);
      return selected ? update('available', `Versão ${selected.version} disponível.`, {availableVersion:selected.version, notes:selected.notes})
        : update('current', 'Você já está usando a versão mais recente disponível.');
    } catch { return update('error', 'Não foi possível procurar atualizações. Você pode jogar e tentar novamente depois.'); }
    finally { busy = false; }
  }
  async function download() {
    if (busy || !selected || state.phase !== 'available') return status();
    busy = true; const release = selected, signal = AbortSignal.timeout(15 * 60 * 1000);
    const temporary = path.join(directory, release.name + '.part'), destination = path.join(directory, release.name);
    update('downloading', 'Baixando o instalador…', {progress:0});
    try {
      const manifest = await textResponse(release.sums, signal);
      const line = manifest.split(/\r?\n/).find(line => line.trim().endsWith('  ' + release.name));
      const expected = line && /^([a-f\d]{64})  /i.exec(line)?.[1].toLowerCase();
      if (!expected) throw new Error('O arquivo de verificação do instalador está ausente ou inválido.');
      await fs.mkdir(directory, {recursive:true});
      await fs.rm(temporary, {force:true});
      const result = await response(release.url, signal), hash = createHash('sha256');
      const file = await fs.open(temporary, 'wx', 0o600);
      let received = 0, percent = -1;
      try {
        for await (const chunk of result.body) {
          received += chunk.length;
          if (received > release.size) throw new Error('O tamanho do instalador não corresponde à publicação.');
          hash.update(chunk); await file.writeFile(chunk);
          const next = Math.floor(received * 100 / release.size);
          if (next !== percent) { percent = next; update('downloading', `Baixando a versão ${release.version}…`, {progress:percent}); }
        }
        await file.sync();
      } finally { await file.close(); }
      if (received !== release.size || hash.digest('hex') !== expected) throw new Error('A verificação do instalador falhou. Tente baixar novamente.');
      await fs.rm(destination, {force:true});
      await fs.rename(temporary, destination);
      // Mantém somente o instalador atual, sem tocar em saves ou arquivos externos.
      for (const name of await fs.readdir(directory)) {
        if (name !== release.name && /^After-Rain-\d+\.\d+\.\d+(?:-preview\.\d+)?-Setup-Windows-x64\.exe(?:\.part)?$/.test(name)) {
          await fs.rm(path.join(directory, name), {force:true}).catch(() => {});
        }
      }
      verified = {file:destination, hash:expected};
      return update('ready', portable?'Download verificado. Instale a edição atualizável uma única vez.':'Download verificado. Pronto para aplicar e reabrir.');
    } catch (error) {
      await fs.rm(temporary, {force:true}).catch(() => {});
      return update('error', error.name === 'TimeoutError' ? 'O download demorou demais. Tente novamente.' : error.message);
    } finally { busy = false; }
  }
  async function install() {
    if (busy || !verified || state.phase !== 'ready') return status();
    busy = true; update('installing', portable?'Abrindo a instalação inicial…':'Aplicando atualização. O launcher será reaberto…');
    try {
      if (await fileHash(verified.file) !== verified.hash) throw new Error('O instalador foi alterado. Procure a atualização e baixe novamente.');
      const error = await openInstaller(verified.file);
      if (error) throw new Error('Não foi possível abrir o instalador. Procure a atualização e tente novamente.');
      quit(); return status();
    } catch (error) { verified = undefined; return update('error', error.message); }
    finally { busy = false; }
  }
  return {status, check, download, install};
}
module.exports = {createUpdater, selectRelease, compareVersions};
