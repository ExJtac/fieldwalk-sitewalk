// Activation never reloads other tabs. The worker keeps their original assets.
export async function startUpdates({blocker = () => '', beforeReload = () => {}, reload = () => location.reload(), bootstrap = false} = {}) {
 if (!('serviceWorker' in navigator)) return {check: () => {}};
 const panel = document.createElement('section');
 panel.className = 'app-update'; panel.hidden = !bootstrap; panel.setAttribute('aria-label', 'Application update');
 panel.innerHTML = '<div><strong>SiteWalk updates</strong><p role="status" aria-live="polite"></p></div><div class="update-actions"><button type="button" data-update>Update this tab</button><button type="button" data-check>Check again</button><button type="button" data-later>Later</button></div>';
 document.body.append(panel);
 const message = panel.querySelector('p'), applyButton = panel.querySelector('[data-update]'), checkButton = panel.querySelector('[data-check]');
 if (bootstrap) { applyButton.textContent = 'Load latest SiteWalk here'; panel.querySelector('[data-later]').hidden = true; }
 let registration, available = false, busy = false;
 applyButton.disabled = true;
 const show = text => { message.textContent = text; panel.hidden = false; };
 const workerStatus = worker => new Promise((resolve, reject) => {
  if (!worker) return resolve(null);
  const channel = new MessageChannel();
  const timer = setTimeout(() => { channel.port1.close(); reject(Error('The app update did not respond. Try again online.')); }, 8000);
  channel.port1.onmessage = event => { clearTimeout(timer); channel.port1.close(); resolve(event.data); };
  worker.postMessage({type: 'GET_STATUS'}, [channel.port2]);
 });
 async function inspect(explicit = false) {
  if (!registration || busy) return;
  if (registration.waiting && (navigator.serviceWorker.controller || bootstrap)) available = true;
  else {
   const status = bootstrap ? null : await workerStatus(navigator.serviceWorker.controller);
   available = !!status && status.page !== status.current;
  }
  applyButton.hidden = !available && !bootstrap;
  applyButton.disabled = !!registration.installing || (!available && !registration.active);
  if (available) show('A new version is ready. Update this tab when your work is saved. Other tabs stay open.');
  else if (explicit || bootstrap) show('This tab has the latest available version. Your saved work stays on this device.');
  else panel.hidden = true;
 }
 function observe(worker) {
  if (!worker) return;
  worker.addEventListener('statechange', () => {
   if (worker.state === 'installed' || worker.state === 'activated') inspect().catch(() => {});
   if (worker.state === 'redundant' && !registration.waiting) { applyButton.disabled = true; show('The update could not finish downloading. Your current version and saved work remain available. Check again online to retry.'); }
  });
 }
 async function check() {
  if (busy) return;
  show('Checking for updates…'); checkButton.disabled = true;
  try { await registration.update(); await inspect(true); }
  catch { show('Could not check for updates. Connect to the internet and try again. Your saved work is still here.'); }
  finally { checkButton.disabled = false; }
 }
 async function apply() {
  if (busy || !registration || registration.installing) return;
  const reason = blocker();
  if (reason) { show(reason); return; }
  busy = true; applyButton.disabled = checkButton.disabled = true;
  const app = document.querySelector('#app'), wasInert = app?.inert;
  if (app) app.inert = true;
  try {
   show('Loading the update for this tab…');
   const waiting = registration.waiting;
   if (waiting) {
    await new Promise((resolve, reject) => {
     const finish = error => { clearTimeout(timer); waiting.removeEventListener('statechange', changed); error ? reject(error) : resolve(); };
     const changed = () => { if (waiting.state === 'activated') finish(); else if (waiting.state === 'redundant') finish(Error('Update installation failed. Check again to retry.')); };
     const timer = setTimeout(() => finish(Error('The update is taking longer than expected. Try again.')), 20000);
     waiting.addEventListener('statechange', changed);
     waiting.postMessage({type: 'ACTIVATE'}); changed();
    });
   }
   // Recheck after async activation: recording/save completions can change state.
   const reason = blocker(); if (reason) throw Error(reason);
   await beforeReload(); reload();
  } catch (error) { show(error.message || 'Could not load the update. Try again.'); }
  finally { busy = false; applyButton.disabled = checkButton.disabled = false; if (app) app.inert = wasInert; }
 }
 applyButton.onclick = apply; checkButton.onclick = check;
 panel.querySelector('[data-later]').onclick = () => { panel.hidden = true; };
 try {
  registration = await navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'});
  observe(registration.installing);
  registration.addEventListener('updatefound', () => observe(registration.installing));
  navigator.serviceWorker.addEventListener('controllerchange', () => inspect().catch(() => {}));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') inspect().catch(() => {}); });
  await inspect(bootstrap);
 } catch { show('Offline setup could not finish. Connect to the internet, then reload this page.'); applyButton.hidden = true; checkButton.hidden = true; }
 return {check, apply};
}
