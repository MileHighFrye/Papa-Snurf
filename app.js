/* Papa Snurf's Arcane Portal — fail-closed release gate. No approved binaries ship here. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const action = $('install-action');
  const checkbox = $('backup-check');
  const state = {release: null, verified: false, error: '', checking: true};
  const manifestHref = new URL('manifest.json', window.location.href).href;

  function safeSet(id, content) { $(id).textContent = content; }
  function setState(chipText, title, message, mood = 'pending') {
    safeSet('release-chip', chipText);
    $('release-chip').className = 'release-chip' + (mood === 'pending' ? '' : ` release-chip--${mood}`);
    safeSet('release-title', title);
    safeSet('release-notes', message);
    $('release-orb').className = 'status-orb status-orb--' + mood;
  }
  function setLocked(label, explanation) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button button--disabled';
    button.disabled = true;
    button.textContent = '✦  ' + label;
    action.replaceChildren(button);
    safeSet('install-message', explanation);
  }
  function supportStatus() {
    if (!window.isSecureContext) return {ok: false, label:'Requires HTTPS or localhost'};
    if (!('serial' in navigator)) return {ok: false, label:'Use Chrome or Edge with Web Serial'};
    return {ok: true, label:'Web Serial is available'};
  }
  function refresh() {
    const support = supportStatus();
    safeSet('browser-status', support.label);
    if (state.checking) return setLocked('Checking Arcane Seals…', 'Checking release integrity and compatible browser support.');
    if (state.error) return setLocked('Installer Sealed', state.error);
    if (!state.verified || !state.release) return setLocked('Awaiting Approved Firmware', 'The page is ready; an approved native-built release is required before flashing can begin.');
    if (!support.ok) return setLocked('Unsupported Browser', 'Switch to desktop Chrome or Edge on an HTTPS site.');
    if (!checkbox.checked) return setLocked('Confirm Your Backup Above', 'Review the warning and tick the backup acknowledgement to unlock the installer.');
    const element = document.createElement('esp-web-install-button');
    element.setAttribute('manifest', manifestHref);
    const activate = document.createElement('button');
    activate.type = 'button';
    activate.slot = 'activate';
    activate.className = 'button button--primary';
    activate.textContent = '✦  CONNECT & FLASH THE CYD  ✦';
    const unsupported = document.createElement('span');
    unsupported.slot = 'unsupported';
    unsupported.textContent = 'Web Serial unavailable. Please use desktop Chrome or Edge.';
    const notAllowed = document.createElement('span');
    notAllowed.slot = 'not-allowed';
    notAllowed.textContent = 'The installer requires HTTPS.';
    element.append(activate, unsupported, notAllowed);
    action.replaceChildren(element);
    safeSet('install-message', 'Use the browser port picker to select the one CYD connected by USB. Follow all erase/install prompts carefully.');
  }
  async function downloadJson(relative) {
    const response = await fetch(new URL(relative, window.location.href), {cache: 'no-store'});
    if (!response.ok) throw new Error(`Missing ${relative} (HTTP ${response.status}).`);
    return response.json();
  }
  function assert(condition, message) { if (!condition) throw new Error(message); }
  function validFilePath(path) {
    return typeof path === 'string' && /^firmware\/[a-zA-Z0-9._-]+\.bin$/.test(path) && !path.includes('..');
  }
  async function verifyFirmware(release) {
    assert(validFilePath(release.file), 'Invalid firmware file path.');
    assert(typeof release.version === 'string' && release.version.length > 0, 'Missing firmware version.');
    assert(typeof release.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(release.sha256), 'Missing expected SHA-256 digest.');
    assert(Number.isInteger(release.bytes) && release.bytes > 65536 && release.bytes <= 4194304, 'Invalid expected firmware size.');
    const manifest = await downloadJson('manifest.json');
    assert(manifest.version === release.version && manifest.name === release.name, 'Release and manifest disagree on firmware name or version.');
    assert(Array.isArray(manifest.builds) && manifest.builds.length === 1, 'Manifest must contain one approved ESP32 build.');
    const build = manifest.builds[0];
    assert(build.chipFamily === 'ESP32' && Array.isArray(build.parts) && build.parts.length === 1, 'Only a merged ESP32 firmware image is accepted.');
    assert(build.parts[0].path === release.file && build.parts[0].offset === 0, 'Manifest firmware path or offset does not match the release.');
    assert(manifest.new_install_prompt_erase === true, 'Install manifest must offer an erase-data choice.');
    const response = await fetch(new URL(release.file, window.location.href), {cache: 'no-store'});
    assert(response.ok, 'Approved binary file was not found on the server.');
    const data = await response.arrayBuffer();
    assert(data.byteLength === release.bytes, 'Firmware size differs from the release record.');
    const bytes = new Uint8Array(data);
    assert(bytes.length > 0x10000 && bytes[0x1000] === 0xe9 && bytes[0x10000] === 0xe9, 'Merged ESP32 image does not have expected bootloader/application headers.');
    assert(!!crypto?.subtle, 'Browser cannot verify firmware integrity.');
    const hash = await crypto.subtle.digest('SHA-256', data);
    const got = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
    assert(got.toLowerCase() === release.sha256.toLowerCase(), 'Firmware SHA-256 mismatch. Installation blocked.');
  }
  async function startup() {
    const support = supportStatus();
    safeSet('browser-status', support.label);
    if (window.location.protocol === 'file:') {
      state.checking = false;
      setState('PREVIEW ONLY', 'Arcane Portal Design Preview', 'Open the site on an HTTPS host to load signed-off release metadata and enable browser flashing.');
      refresh(); return;
    }
    try {
      const release = await downloadJson('release.json');
      safeSet('release-version', release.version || 'Not published');
      if (!release.enabled) {
        setState('COMING SOON', 'Release Awaiting Approval', release.releaseNotes || 'A tested firmware release is required.');
      } else {
        setState('VERIFYING', `Edition ${release.version}`, 'Checking firmware image bytes and SHA-256 checksum.');
        safeSet('release-integrity', 'Checking…');
        await verifyFirmware(release);
        state.verified = true;
        state.release = release;
        safeSet('release-integrity', 'SHA-256 verified');
        setState('RELEASE READY', `Edition ${release.version}`, release.releaseNotes || 'Approved firmware image is ready.', 'ready');
      }
    } catch (err) {
      state.error = `The release check failed: ${err.message || 'unknown error'}. No flashing is available.`;
      safeSet('release-integrity', 'Blocked');
      setState('SEALED', 'Release Verification Failed', state.error, 'error');
    } finally {
      state.checking = false;
      refresh();
    }
  }
  checkbox.addEventListener('change', refresh);
  document.querySelectorAll('.nav a').forEach(anchor => anchor.addEventListener('click', () => {}));
  startup();
})();
