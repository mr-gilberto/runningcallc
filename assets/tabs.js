// Small accessible native tab controller, shared by pace, plan and week navigation.
export function tabButton(group, value, label, selected, className = '') {
  return `<button type="button" role="tab" id="${group}-tab-${value}" data-tab-group="${group}" data-tab-value="${value}" aria-controls="${group}-panel" aria-selected="${selected}" tabindex="${selected ? 0 : -1}" data-state="${selected ? 'active' : 'inactive'}" class="${className}">${label}</button>`;
}

export function connectTabs(container, select) {
  container.addEventListener('click', event => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) activate(tab);
  });
  container.addEventListener('keydown', event => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = [...tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]')];
    const index = tabs.indexOf(tab);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault();
    activate(tabs[next]);
  });
  function activate(tab) {
    const { tabGroup, tabValue } = tab.dataset;
    select(tabGroup, tabValue);
    const selected = document.getElementById(`${tabGroup}-tab-${tabValue}`);
    selected?.focus({ preventScroll: true });
    if (tabGroup === 'week') selected?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
