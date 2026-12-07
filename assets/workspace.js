import { connectTabs } from './tabs.js';

export function connectWorkspace(root) {
  let active = 'training';
  try { if (['predictor', 'progress'].includes(localStorage.getItem('ritmo.tool.v1'))) active = localStorage.getItem('ritmo.tool.v1'); }
  catch { /* Tab persistence is optional. */ }
  const select = value => {
    active = value;
    for (const tab of root.querySelectorAll('[data-tab-group=tool]')) {
      const selected = tab.dataset.tabValue === active;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    for (const panel of root.querySelectorAll('[data-tool-panel]')) panel.hidden = panel.dataset.toolPanel !== active;
    try { localStorage.setItem('ritmo.tool.v1', active); }
    catch { /* Tab navigation remains usable. */ }
  };
  connectTabs(root.querySelector('.tool-tabs'), (_, value) => select(value));
  root.addEventListener('click', event => {
    if (event.target.closest('[data-open-predictor]')) {
      select('predictor');
      root.querySelector('#tool-tab-predictor').focus();
      root.querySelector('#tool-tab-predictor').scrollIntoView({ block: 'nearest' });
    }
  });
  select(active);
}
