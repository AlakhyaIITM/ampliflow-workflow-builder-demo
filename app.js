const iconFor = { visit: '◉', connect: '↗', wait: '◷', condition: '◇', message: '✉' };
const titleFor = { visit: 'Visit profile', connect: 'Connection request', wait: 'Wait', condition: 'If / else condition', message: 'Send a message' };
const kindFor = { visit: 'Visit', connect: 'Connect', wait: 'Delay', condition: 'Condition', message: 'Message' };
const helpFor = {
  visit: 'Open a lead’s profile before reaching out.',
  connect: 'Start a conversation with a new lead.',
  wait: 'Give the lead a little time between actions.',
  condition: 'Choose what happens based on a lead’s activity.',
  message: 'Follow up with a personal message.'
};

let steps = [
  { id: 's1', type: 'visit', name: 'Visit profile', detail: 'Take a moment to learn about this lead.' },
  { id: 's2', type: 'connect', name: 'Connection request', detail: 'Hi {{first_name}}, I came across your work at {{company_name}} and thought we might have a few things in common. Open to connecting?' },
  { id: 's3', type: 'wait', name: 'Wait before following up', delay: 2, unit: 'days', detail: 'Give the lead time to respond.' },
  { id: 's4', type: 'condition', name: 'Invitation accepted?', detail: 'Check whether the lead accepted the connection request.' },
  { id: 's5', type: 'message', name: 'Send a follow-up', branch: 'yes', detail: 'Thanks for connecting, {{first_name}}. I would love to hear what you are focused on at {{company_name}}.' },
  { id: 's6', type: 'wait', name: 'Wait before trying again', branch: 'no', delay: 2, unit: 'days', detail: 'Give the lead more time, then check whether the invitation was accepted.' }
];
let selectedId = 's2';
let lastAddedId = null;
let animateStepId = null;
let nextId = 7;
let zoom = 100;
let toastTimer;
let spaceHeld = false;
let panPoint = null;

const stepsList = document.getElementById('stepsList');
const stepMenu = document.getElementById('stepMenu');
const menuBackdrop = document.getElementById('menuBackdrop');
const modalBackdrop = document.getElementById('modalBackdrop');
const nameInput = document.getElementById('stepName');
const messageInput = document.getElementById('messageText');
const delayInput = document.getElementById('delayInput');
const delayUnit = document.getElementById('delayUnit');

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function selectedStep() { return steps.find((step) => step.id === selectedId); }

function summaryFor(step) {
  if (step.type === 'wait') return `For ${step.delay || 2} ${step.unit || 'days'}`;
  if (step.type === 'condition') return 'If invitation is accepted';
  if (step.type === 'visit') return 'View profile';
  if (step.type === 'connect') return 'Personalized connection note';
  return 'After connection is accepted';
}

function actionNodeHtml(step, index) {
  const entering = step.id === animateStepId ? ' node-arrive' : '';
  return `<div class="step-wrap" data-flow-step="${step.id}">
    <button class="step-card ${step.id === selectedId ? 'selected' : ''}${entering}" data-step-id="${step.id}" aria-label="Edit ${escapeHtml(step.name)}">
      <span class="step-icon ${step.type}">${iconFor[step.type]}</span>
      <span class="step-copy"><span class="node-kind">${kindFor[step.type]} action</span><strong>${escapeHtml(step.name)}</strong><small>${escapeHtml(summaryFor(step))}</small></span>
      <span class="step-index">${String(index + 1).padStart(2, '0')}</span><span class="step-more">···</span>
    </button>
  </div>`;
}

function decisionNodeHtml(step, index) {
  const entering = step.id === animateStepId ? ' node-arrive' : '';
  return `<div class="step-wrap decision-wrap" data-flow-step="${step.id}">
    <button class="decision-card ${step.id === selectedId ? 'selected' : ''}${entering}" data-step-id="${step.id}" aria-label="Edit decision: ${escapeHtml(step.name)}">
      <span class="decision-mark"><span>${iconFor.condition}</span></span>
      <span class="step-copy"><span class="node-kind">Decision · ${String(index + 1).padStart(2, '0')}</span><strong>${escapeHtml(step.name)}</strong><small>Check the lead’s connection status</small></span>
      <span class="outcome-count"><strong>2</strong><small>paths</small></span>
    </button>
  </div>`;
}

function connectorHtml(step, branch = '') {
  const branchAttribute = branch ? ` data-branch="${branch}"` : '';
  const nextStep = steps[steps.indexOf(step) + 1];
  const reveal = step.id === lastAddedId || nextStep?.id === animateStepId ? ' line-reveal' : '';
  return `<div class="flow-connector${reveal}"><span></span><button class="connector-add" data-add-after="${step.id}"${branchAttribute} aria-label="Add a step after ${escapeHtml(step.name)}">＋</button></div>`;
}

function branchLaneHtml(branch, items, condition, startIndex) {
  const isYes = branch === 'yes';
  const branchLabel = isYes ? 'Yes' : 'Not yet';
  const branchDescription = isYes ? 'Invitation accepted' : 'Invitation still pending';
  const addAfterId = items.length ? items[items.length - 1].id : condition.id;
  const nodes = items.map((step, index) => `${actionNodeHtml(step, startIndex + index)}${index < items.length - 1 ? connectorHtml(step, branch) : ''}`).join('');
  const terminal = isYes ? 'Workflow complete' : 'Re-check invitation after the wait';
  return `<section class="branch-lane ${branch}" aria-label="${branchLabel} path">
    <header class="branch-heading"><span class="branch-badge">${branchLabel}</span><span><strong>${branchDescription}</strong><small>${items.length} ${items.length === 1 ? 'step' : 'steps'}</small></span></header>
    <div class="branch-steps">${nodes}</div>
    <button class="branch-add" data-add-after="${addAfterId}" data-branch="${branch}"><span>＋</span> Add to this path</button>
    <div class="branch-terminal"><span class="terminal-dot">${isYes ? '✓' : '↶'}</span>${terminal}</div>
  </section>`;
}

function branchFlowHtml(condition, yesSteps, noSteps, conditionIndex) {
  const yesIndex = steps.indexOf(yesSteps[0]);
  const noIndex = steps.indexOf(noSteps[0]);
  const safeYesIndex = yesSteps.length ? yesIndex : conditionIndex + 1;
  const safeNoIndex = noSteps.length ? noIndex : conditionIndex + 1 + yesSteps.length;
  const reveal = animateStepId ? ' line-reveal' : '';
  return `<div class="decision-flow">
    <svg class="branch-lines${reveal}" viewBox="0 0 1000 72" preserveAspectRatio="none" aria-hidden="true"><path d="M500 0 V24 H250 V72 M500 24 H750 V72" /></svg>
    <div class="branch-lanes">${branchLaneHtml('yes', yesSteps, condition, safeYesIndex)}${branchLaneHtml('no', noSteps, condition, safeNoIndex)}</div>
  </div>`;
}

function renderSteps() {
  const conditionIndex = steps.findIndex((step) => step.type === 'condition');
  const trunk = conditionIndex >= 0 ? steps.slice(0, conditionIndex + 1) : steps;
  let markup = '';
  trunk.forEach((step, index) => {
    markup += step.type === 'condition' ? decisionNodeHtml(step, index) : actionNodeHtml(step, index);
    if (step.type !== 'condition' && index < trunk.length - 1) markup += connectorHtml(step);
  });

  if (conditionIndex >= 0) {
    const condition = steps[conditionIndex];
    const branchSteps = steps.slice(conditionIndex + 1);
    const yesSteps = branchSteps.filter((step) => step.branch !== 'no');
    const noSteps = branchSteps.filter((step) => step.branch === 'no');
    markup += branchFlowHtml(condition, yesSteps, noSteps, conditionIndex);
  } else {
    markup += '<button class="canvas-add" data-add-after="' + escapeHtml(steps[steps.length - 1]?.id || '') + '"><span>＋</span> Add the next step</button>';
  }
  stepsList.innerHTML = markup;

  stepsList.querySelectorAll('[data-step-id]').forEach((card) => card.addEventListener('click', () => selectStep(card.dataset.stepId)));
  stepsList.querySelectorAll('[data-add-after]').forEach((button) => button.addEventListener('click', () => {
    const anchorRect = button.getBoundingClientRect();
    const branch = button.dataset.branch || null;
    selectStep(button.dataset.addAfter);
    openStepMenu(anchorRect, branch);
  }));
  document.getElementById('stepCount').textContent = `${steps.length} steps · ${conditionIndex >= 0 ? '2 paths' : '1 path'}`;
  if (animateStepId) {
    const enteringNode = stepsList.querySelector(`[data-flow-step="${animateStepId}"] .node-arrive`);
    enteringNode?.addEventListener('animationend', () => enteringNode.classList.remove('node-arrive'), { once: true });
    animateStepId = null;
  }
  updateInspector();
}

function selectStep(id) {
  selectedId = id;
  renderSteps();
}

function updateInspector() {
  const step = selectedStep();
  if (!step) return;
  document.getElementById('inspectorTitle').textContent = step.name;
  document.getElementById('inspectorType').textContent = kindFor[step.type];
  document.getElementById('inspectorDescription').textContent = helpFor[step.type];
  document.getElementById('inspectorSymbol').textContent = iconFor[step.type];
  nameInput.value = step.name;
  document.getElementById('messageField').classList.toggle('hidden', !['connect', 'message'].includes(step.type));
  document.getElementById('delayField').classList.toggle('hidden', step.type !== 'wait');
  const note = document.getElementById('basicFieldNote');
  const noteText = {
    visit: 'This action gives the lead a familiar first touch before an invitation is sent.',
    condition: 'The accepted path continues with a message. The other path can wait and follow up later.'
  }[step.type];
  note.textContent = noteText || '';
  note.classList.toggle('hidden', !noteText);
  if (['connect', 'message'].includes(step.type)) messageInput.value = step.detail || '';
  if (step.type === 'wait') {
    delayInput.value = step.delay || 2;
    delayUnit.value = step.unit || 'days';
  }
  updateCharCount();
}

function updateCharCount() {
  const count = messageInput.value.length;
  document.getElementById('charCount').textContent = `${count} / 300`;
}

function markUnsaved() {
  const status = document.getElementById('saveStatus');
  status.innerHTML = '<i style="background:#e5a63f"></i> Unsaved changes';
}

let pendingBranch = null;
function openStepMenu(anchor, branch = null) {
  pendingBranch = branch;
  const rect = typeof anchor.getBoundingClientRect === 'function' ? anchor.getBoundingClientRect() : anchor;
  const menuWidth = 246;
  let left = Math.min(rect.left, window.innerWidth - menuWidth - 12);
  left = Math.max(12, left);
  stepMenu.style.left = `${left}px`;
  stepMenu.style.top = `${Math.min(rect.bottom + 7, window.innerHeight - 285)}px`;
  stepMenu.classList.remove('hidden');
  menuBackdrop.classList.remove('hidden');
}

function closeStepMenu() {
  stepMenu.classList.add('hidden');
  menuBackdrop.classList.add('hidden');
}

function addStep(type) {
  const templates = {
    visit: { detail: 'Take a moment to learn about this lead.' },
    connect: { detail: 'Hi {{first_name}}, I would love to connect and learn more about your work.' },
    wait: { delay: 2, unit: 'days', detail: 'Give the lead time to respond.' },
    condition: { detail: 'Check whether the lead accepted the connection request.' },
    message: { detail: 'Hi {{first_name}}, just following up on my note.' }
  };
  const selected = selectedStep();
  const step = { id: `s${nextId++}`, type, name: titleFor[type], ...templates[type] };
  const inheritedBranch = pendingBranch || selected?.branch || (selected?.type === 'condition' ? 'yes' : null);
  if (inheritedBranch) step.branch = inheritedBranch;
  const index = steps.findIndex((item) => item.id === selectedId);
  steps.splice(index >= 0 ? index + 1 : steps.length, 0, step);
  lastAddedId = step.id;
  animateStepId = step.id;
  selectedId = step.id;
  pendingBranch = null;
  closeStepMenu();
  renderSteps();
  markUnsaved();
  showToast(`${titleFor[type]} added to your workflow`);
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600);
}

function openPreview() {
  const list = document.getElementById('previewList');
  list.innerHTML = steps.map((step, index) => `<div class="preview-step"><span class="step-icon ${step.type}">${iconFor[step.type]}</span><span><strong>${escapeHtml(step.name)}</strong><small>${escapeHtml(step.branch ? `${step.branch === 'yes' ? 'If accepted' : 'If not yet'} · ` : '')}${escapeHtml(summaryFor(step))}</small></span><span class="preview-time">${step.type === 'wait' ? `${step.delay || 2} ${step.unit || 'days'}` : index === 0 ? 'When a lead joins' : `Step ${index + 1}`}</span></div>${index < steps.length - 1 ? '<div class="preview-connector"></div>' : ''}`).join('');
  modalBackdrop.classList.remove('hidden');
  document.getElementById('closeModal').focus();
}

function closePreview() { modalBackdrop.classList.add('hidden'); }

nameInput.addEventListener('input', () => {
  const step = selectedStep();
  if (!step) return;
  step.name = nameInput.value || titleFor[step.type];
  document.getElementById('inspectorTitle').textContent = step.name;
  renderSteps();
  nameInput.focus();
  markUnsaved();
});
messageInput.addEventListener('input', () => {
  const step = selectedStep();
  if (!step) return;
  step.detail = messageInput.value.slice(0, 300);
  if (messageInput.value.length > 300) messageInput.value = step.detail;
  updateCharCount();
  markUnsaved();
});
delayInput.addEventListener('input', () => {
  const step = selectedStep();
  if (!step) return;
  step.delay = Math.max(1, Math.min(30, Number(delayInput.value) || 1));
  renderSteps();
  markUnsaved();
});
delayUnit.addEventListener('change', () => {
  const step = selectedStep();
  if (!step) return;
  step.unit = delayUnit.value;
  renderSteps();
  markUnsaved();
});

document.getElementById('addStepButton').addEventListener('click', (event) => openStepMenu(event.currentTarget));
menuBackdrop.addEventListener('click', closeStepMenu);
stepMenu.querySelectorAll('[data-type]').forEach((button) => button.addEventListener('click', () => addStep(button.dataset.type)));
document.getElementById('previewButton').addEventListener('click', openPreview);
document.getElementById('closeModal').addEventListener('click', closePreview);
document.getElementById('previewDone').addEventListener('click', closePreview);
modalBackdrop.addEventListener('click', (event) => { if (event.target === modalBackdrop) closePreview(); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') { closeStepMenu(); closePreview(); }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    showToast('Search is a visual placeholder in this prototype.');
  }
});
document.getElementById('saveStepButton').addEventListener('click', () => {
  const status = document.getElementById('saveStatus');
  status.innerHTML = '<i></i> All changes saved';
  showToast('Saved in this browser session only');
});
document.getElementById('launchButton').addEventListener('click', () => showToast('Demo only. No LinkedIn activity was started.'));
document.getElementById('deleteStepButton').addEventListener('click', () => {
  if (steps.length <= 1) { showToast('Keep at least one step in your workflow.'); return; }
  const deleted = selectedStep();
  steps = steps.filter((step) => step.id !== selectedId);
  selectedId = steps[Math.max(0, steps.findIndex((step) => step.id === deleted.id) - 1)]?.id || steps[0].id;
  renderSteps();
  markUnsaved();
  showToast('Step removed from this demo');
});
document.getElementById('undoButton').addEventListener('click', () => {
  if (!lastAddedId) { showToast('Nothing to undo yet.'); return; }
  steps = steps.filter((step) => step.id !== lastAddedId);
  lastAddedId = null;
  selectedId = steps[Math.min(steps.length - 1, 1)].id;
  renderSteps();
  markUnsaved();
  showToast('Last added step removed');
});
function setZoom(next) {
  zoom = Math.max(75, Math.min(125, next));
  document.getElementById('zoomValue').textContent = `${zoom}%`;
  document.getElementById('flowColumn').style.transform = `scale(${zoom / 100})`;
}
document.getElementById('zoomIn').addEventListener('click', () => setZoom(zoom + 10));
document.getElementById('zoomOut').addEventListener('click', () => setZoom(zoom - 10));
document.getElementById('fitButton').addEventListener('click', () => {
  setZoom(100);
  document.getElementById('canvasScroll').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
});
const canvasScroll = document.getElementById('canvasScroll');
document.addEventListener('keydown', (event) => {
  const target = event.target;
  if (event.code === 'Space' && !target.matches('input, textarea, select, button, [contenteditable="true"]')) {
    spaceHeld = true;
    canvasScroll.classList.add('pan-ready');
    event.preventDefault();
  }
});
document.addEventListener('keyup', (event) => {
  if (event.code === 'Space') {
    spaceHeld = false;
    panPoint = null;
    canvasScroll.classList.remove('pan-ready', 'is-panning');
  }
});
window.addEventListener('blur', () => {
  spaceHeld = false;
  panPoint = null;
  canvasScroll.classList.remove('pan-ready', 'is-panning');
});
canvasScroll.addEventListener('pointerdown', (event) => {
  if (!spaceHeld || event.button !== 0) return;
  panPoint = { x: event.clientX, y: event.clientY, left: canvasScroll.scrollLeft, top: canvasScroll.scrollTop };
  canvasScroll.setPointerCapture(event.pointerId);
  canvasScroll.classList.add('is-panning');
});
canvasScroll.addEventListener('pointermove', (event) => {
  if (!panPoint) return;
  if (Math.abs(event.clientX - panPoint.x) + Math.abs(event.clientY - panPoint.y) > 5) suppressCanvasClick = true;
  canvasScroll.scrollLeft = panPoint.left - (event.clientX - panPoint.x);
  canvasScroll.scrollTop = panPoint.top - (event.clientY - panPoint.y);
});
canvasScroll.addEventListener('pointerup', () => {
  panPoint = null;
  canvasScroll.classList.remove('is-panning');
});
let suppressCanvasClick = false;
canvasScroll.addEventListener('click', (event) => {
  if (!suppressCanvasClick) return;
  event.preventDefault();
  event.stopPropagation();
  suppressCanvasClick = false;
}, true);
canvasScroll.addEventListener('wheel', (event) => {
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault();
  setZoom(zoom + (event.deltaY < 0 ? 10 : -10));
}, { passive: false });
document.getElementById('personalizeButton').addEventListener('click', () => {
  const step = selectedStep();
  if (!step) return;
  const marker = '{{first_name}}';
  if (!messageInput.value.includes(marker)) {
    messageInput.value = `${messageInput.value.trim()} ${marker}`.trim();
    step.detail = messageInput.value;
    updateCharCount();
    markUnsaved();
  }
  messageInput.focus();
});

renderSteps();

