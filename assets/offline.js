export function connectOffline(root) {
  const status = root.querySelector('#offline-status');
  const button = root.querySelector('#install-app');
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; button.hidden = false; });
  button.addEventListener('click', async () => {
    if (!installPrompt) return;
    const pending = installPrompt;
    installPrompt = null;
    button.hidden = true;
    try { await pending.prompt(); await pending.userChoice; }
    catch { status.textContent = 'Puedes instalar Ritmo desde el menú de tu navegador.'; }
  });
  window.addEventListener('appinstalled', () => { button.hidden = true; status.textContent = 'Ritmo instalado. Los datos siguen guardados en este navegador.'; });
  const updateNetwork = () => {
    if (!navigator.onLine) status.textContent = 'Sin conexión. Los cálculos y registros locales siguen disponibles si el contenido ya se descargó.';
  };
  window.addEventListener('offline', updateNetwork);
  window.addEventListener('online', () => { status.textContent = 'Con conexión. El contenido guardado permite volver a abrir Ritmo sin red.'; });
  if (!('serviceWorker' in navigator)) { status.textContent = 'Tu navegador no permite preparar acceso sin conexión. Puedes añadir esta página a inicio desde su menú.'; return; }
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url), { scope: new URL('../', import.meta.url).pathname }).then(() => navigator.serviceWorker.ready).then(() => {
    status.textContent = 'Contenido preparado para abrir sin conexión. Los enlaces a estudios necesitan Internet. En Safari, puedes añadir Ritmo a inicio desde Compartir.';
    updateNetwork();
  }).catch(() => { status.textContent = 'No se pudo preparar acceso sin conexión. Puedes seguir utilizando Ritmo con red.'; });
}
