export const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
export const renderNotes = alerts => alerts.length ? `<div class="plan-notes"><div>${alerts.map(alert => `<p>${escapeHtml(alert)}</p>`).join('')}</div></div>` : '';
export const renderError = (title, error) => `<section class="input-error" role="alert"><div><h2>${title}</h2><p>${escapeHtml(error)}</p></div></section>`;
