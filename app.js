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
  { id: 's5', type: 'message', name: 'Send a follow-up', detail: 'Thanks for connecting, {{first_name}}. I would love to hear what you are focused on at {{company_name}}.' }
];
let selectedId = 's2';
let lastAddedId = null;
let nextId = 6;
let zoom = 100;
let toastTimer;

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

function renderSteps() {
  stepsList.innerHTML = steps.map((step, index) => {
    if (step.type === 'condition') {
      return `<div class="step-wrap">
        <button class="condition-card ${step.id === selectedId ? 'selected' : ''}" data-step-id="${step.id}" aria-label="Edit ${escapeHtml(step.name)}">
          <span class="condition-head"><span class="step-icon condition">${iconFor.condition}</span><span><strong>${escapeHtml(step.name)}</strong><small>Branch based on the lead’s response</small></span><span class="step-index">${String(index + 1).padStart(2, '0')}</span></span>
          <span class="condition-branches"><span class="branch yes"><strong>YES · Accepted</strong><small>Send a personal follow-up</small></span><span class="branch no"><strong>NOT YET</strong><small>Wait before trying again</small></span></span>
        </button>
        ${index < steps.length - 1 ? connectorHtml(index) : ''}
      </div>`;
    }
    return `<div class="step-wrap">
      <button class="step-card ${step.id === selectedId ? 'selected' : ''}" data-step-id="${step.id}" aria-label="Edit ${escapeHtml(step.name)}">
        <span class="step-icon ${step.type}">${iconFor[step.type]}</span><span class="step-copy"><strong>${escapeHtml(step.name)}</strong><small>${escapeHtml(summaryFor(step))}</small></span><span class="step-index">${String(index + 1).padStart(2, '0')}</span><span class="step-more">···</span>
      </button>
      ${index < steps.length - 1 ? connectorHtml(index) : ''}
    </div>`;
  }).join('');

  stepsList.querySelectorAll('[data-step-id]').forEach((card) => card.addEventListener('click', () => selectStep(card.dataset.stepId)));
  stepsList.querySelectorAll('[data-add-after]').forEach((button) => button.addEventListener('click', () => {
    selectStep(button.dataset.addAfter);
    openStepMenu(button);
  }));
  document.getElementById('stepCount').textContent = `${steps.length} ${steps.length === 1 ? 'step' : 'steps'}`;
  updateInspector();
}

function connectorHtml(index) {
  const step = steps[index];
  const branchLabel = step.type === 'condition' ? '<small class="path-label">YES PATH · invitation accepted</small>' : '';
  return `<div class="step-connector">${branchLabel}<button class="connector-add" data-add-after="${step.id}" aria-label="Add a step after ${escapeHtml(step.name)}">＋</button></div>`;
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

function openStepMenu(anchor) {
  const rect = anchor.getBoundingClientRect();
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
  const step = { id: `s${nextId++}`, type, name: titleFor[type], ...templates[type] };
  const index = steps.findIndex((item) => item.id === selectedId);
  steps.splice(index >= 0 ? index + 1 : steps.length, 0, step);
  lastAddedId = step.id;
  selectedId = step.id;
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
  list.innerHTML = steps.map((step, index) => `<div class="preview-step"><span class="step-icon ${step.type}">${iconFor[step.type]}</span><span><strong>${escapeHtml(step.name)}</strong><small>${escapeHtml(summaryFor(step))}</small></span><span class="preview-time">${step.type === 'wait' ? `${step.delay || 2} ${step.unit || 'days'}` : index === 0 ? 'When a lead joins' : `Step ${index + 1}`}</span></div>${index < steps.length - 1 ? '<div class="preview-connector"></div>' : ''}`).join('');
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
document.getElementById('canvasAdd').addEventListener('click', (event) => openStepMenu(event.currentTarget));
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
document.getElementById('fitButton').addEventListener('click', () => setZoom(100));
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
