const $ = (id) => document.getElementById(id);

const STEPS = [
  ['in', 'Clock in'],
  ['lunchStart', 'Start lunch'],
  ['lunchEnd', 'End lunch'],
  ['out', 'Clock out'],
];

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = (key) => new Date(`${key}T12:00`);
const now = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const toMinutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const duration = (m) => `${Math.floor(m / 60)}h ${pad(m % 60)}m`;

const load = (name, fallback) => {
  try { return JSON.parse(localStorage.getItem(name)) ?? fallback; } catch { return fallback; }
};
const store = (name, value) => localStorage.setItem(name, JSON.stringify(value));

const days = load('stage-log-days', {});
const settings = load('stage-log-settings', { apiKey: '', role: '', length: 'short' });
let today = keyOf(new Date());
let current = today;

const day = () => days[current] ?? {};

function update(fields) {
  days[current] = { ...day(), ...fields };
  store('stage-log-days', days);
  render();
}

function worked(d, live) {
  if (!d.in) return 0;
  const end = d.out || (live ? now() : null);
  if (!end) return 0;
  let total = toMinutes(end) - toMinutes(d.in);
  if (d.lunchStart) total -= toMinutes(d.lunchEnd || end) - toMinutes(d.lunchStart);
  return Math.max(0, total);
}

function render() {
  const d = day();
  const isToday = current === today;

  $('date').textContent = dateOf(current).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  $('worked').textContent = duration(worked(d, isToday));
  $('picker').value = current;
  $('picker').max = today;
  $('next').disabled = isToday;
  $('today').hidden = isToday;

  const step = STEPS.find(([field]) => !d[field]);
  $('punch').hidden = !isToday || !step;
  if (step) $('punch').textContent = `${step[1]} · ${now()}`;

  document.querySelectorAll('[data-field]').forEach((input) => {
    if (document.activeElement !== input) input.value = d[input.dataset.field] || '';
    input.parentElement.classList.toggle('set', Boolean(input.value));
  });

  if (document.activeElement !== $('notes')) $('notes').value = d.notes || '';
  if (document.activeElement !== $('description')) $('description').value = d.description || '';
  $('language').value = d.language || 'Italian';
  $('status').textContent = d.logged ? 'Logged' : 'Not logged';
  $('status').classList.toggle('done', Boolean(d.logged));
  $('logged').textContent = d.logged ? 'Logged ✓' : 'Mark as logged';
  $('logged').classList.toggle('done', Boolean(d.logged));

  renderHistory();
}

function renderHistory() {
  const keys = Object.keys(days).filter((k) => k !== today).sort().reverse();
  $('history').replaceChildren(...keys.map((key) => {
    const d = days[key];
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.className = key === current ? 'open' : '';
    button.innerHTML = '<span></span><span class="tag"></span><small></small>';
    const [date, tag, info] = button.children;
    date.textContent = dateOf(key).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    tag.textContent = d.logged ? 'Logged' : 'Not logged';
    tag.classList.toggle('done', Boolean(d.logged));
    info.textContent = `${d.in || '--:--'} → ${d.out || '--:--'} · ${duration(worked(d, false))}`;
    button.onclick = () => open(key);
    item.append(button);
    return item;
  }));
}

function open(key) {
  current = key > today ? today : key;
  $('message').textContent = '';
  render();
  scrollTo({ top: 0, behavior: 'smooth' });
}

function shift(offset) {
  const d = dateOf(current);
  d.setDate(d.getDate() + offset);
  open(keyOf(d));
}

function prompt(notes, language) {
  const length = settings.length === 'long'
    ? 'One paragraph of about 120-200 words, grouping related work by topic.'
    : 'Two or three short sentences, at most 50 words. Keep only the essentials.';

  return [
    'Rewrite these notes as the daily activity description for my internship timesheet.',
    settings.role && `About me: ${settings.role}.`,
    `Write in ${language}, in the first person and past tense, with natural sentences, not a list.`,
    length,
    'Use neutral, professional wording. Leave out anything that is not work and do not name colleagues.',
    'Do not add tasks or details that are not in the notes.',
    'Reply with only the description.',
    `Notes: ${notes}`,
  ].filter(Boolean).join('\n');
}

async function generate() {
  const d = day();
  const notes = (d.notes || '').trim();
  if (!notes) {
    $('message').textContent = 'Write some notes first.';
    return;
  }

  const text = prompt(notes, d.language || 'Italian');

  if (!settings.apiKey) {
    location.href = `https://claude.ai/new?q=${encodeURIComponent(text)}`;
    return;
  }

  const key = current;
  $('generate').disabled = true;
  $('message').textContent = 'Writing…';

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': settings.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-haiku-5-5',
        max_tokens: 600,
        messages: [{ role: 'user', content: text }],
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || response.status);

    days[key] = { ...days[key], description: data.content.map((c) => c.text).join('').trim() };
    store('stage-log-days', days);
    $('message').textContent = '';
    render();
  } catch (error) {
    $('message').textContent = `Could not write the description: ${error.message}`;
  } finally {
    $('generate').disabled = false;
  }
}

async function copy() {
  const text = day().description;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    $('message').textContent = 'Copied.';
  } catch {
    $('description').select();
  }
}

$('punch').onclick = () => {
  const step = STEPS.find(([field]) => !day()[field]);
  if (step) update({ [step[0]]: now() });
};

document.querySelectorAll('[data-field]').forEach((input) => {
  input.onchange = () => update({ [input.dataset.field]: input.value });
});

$('notes').oninput = (e) => { days[current] = { ...day(), notes: e.target.value }; store('stage-log-days', days); };
$('description').oninput = (e) => { days[current] = { ...day(), description: e.target.value }; store('stage-log-days', days); };
$('language').onchange = (e) => update({ language: e.target.value });
$('logged').onclick = () => update({ logged: !day().logged });
$('generate').onclick = generate;
$('copy').onclick = copy;
$('prev').onclick = () => shift(-1);
$('next').onclick = () => shift(1);
$('today').onclick = () => open(today);
$('picker').onchange = (e) => e.target.value && open(e.target.value);

['apiKey', 'role', 'length'].forEach((name) => {
  $(name).value = settings[name];
  $(name).onchange = (e) => {
    settings[name] = e.target.value.trim();
    store('stage-log-settings', settings);
  };
});

document.onvisibilitychange = () => {
  if (document.hidden) return;
  const wasToday = current === today;
  today = keyOf(new Date());
  if (wasToday) current = today;
  render();
};

setInterval(render, 30000);
render();
