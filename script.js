// Section switching for dashboard
function showSection(sectionId) {
  document.querySelectorAll('.dashboard-section').forEach(sec => {
    sec.classList.remove('active');
    sec.style.display = 'none';
  });
  const activeSection = document.getElementById(sectionId);
  if (activeSection) {
    activeSection.classList.add('active');
    activeSection.style.display = 'block';
  }
  // Highlight active nav
  document.querySelectorAll('.sidebar nav a').forEach(link => {
    link.classList.remove('active-nav');
  });
  const navLink = document.getElementById('nav-' + sectionId);
  if (navLink) navLink.classList.add('active-nav');
}

// Show only the first section on load
document.addEventListener('DOMContentLoaded', () => {
  showSection('reports');
  setTimeout(loadAlerts, 500);
  setupEmergency();
  initHistory();
  initReminders();
});

// Simple chat functionality
function sendMessage() {
  const input = document.getElementById('userInput');
  const chatBox = document.getElementById('chat-box');
  const userMsg = input.value.trim();
  if (!userMsg) return;
  // Add user message
  const userDiv = document.createElement('div');
  userDiv.className = 'user-msg';
  userDiv.textContent = userMsg;
  chatBox.appendChild(userDiv);
  // Call backend AI
  fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: userMsg, userId: 'web_user', language: 'hi' })
  })
    .then(r => r.json())
    .then(data => {
      const botDiv = document.createElement('div');
      botDiv.className = 'bot-msg';
      botDiv.textContent = data.response || 'I will get back with info.';
      chatBox.appendChild(botDiv);
      chatBox.scrollTop = chatBox.scrollHeight;
    })
    .catch(() => {
      const botDiv = document.createElement('div');
      botDiv.className = 'bot-msg';
      botDiv.textContent = 'Service unavailable right now.';
      chatBox.appendChild(botDiv);
      chatBox.scrollTop = chatBox.scrollHeight;
    });
  input.value = '';
  chatBox.scrollTop = chatBox.scrollHeight;
}

// Speak last bot response using backend TTS
async function speakLast() {
  const chatBox = document.getElementById('chat-box');
  const msgs = chatBox.querySelectorAll('.bot-msg');
  if (!msgs.length) return;
  const last = msgs[msgs.length - 1].textContent || '';
  try {
    const langSel = document.getElementById('chatLang');
    const lang = langSel ? langSel.value : 'hi';
    const res = await fetch(`/api/tts?text=${encodeURIComponent(last)}&lang=${lang}`);
    const data = await res.json();
    const audio = new Audio(data.url);
    audio.play();
  } catch (e) {
    console.warn('TTS failed');
  }
}

// Load outbreak alerts from backend
async function loadAlerts() {
  try {
    const state = document.getElementById('alertState')?.value || '';
    const district = document.getElementById('alertDistrict')?.value || '';
    const qs = new URLSearchParams();
    if (state) qs.append('state', state);
    if (district) qs.append('district', district);
    const [outRes, statRes, vaxRes] = await Promise.all([
      fetch(`/api/outbreaks?${qs.toString()}`),
      fetch('/api/outbreaks/stats'),
      fetch('/api/outbreaks/vaccination')
    ]);
    const out = await outRes.json();
    const stats = await statRes.json();
    const vax = await vaxRes.json();

    const list = document.getElementById('alertList');
    list.innerHTML = '';
    (out.items || []).slice(0, 12).forEach(item => {
      const li = document.createElement('li');
      const disease = item.disease || item.Disease || 'Unknown';
      const place = `${item.district || item.District || ''}, ${item.state || item.State || ''}`.trim();
      const date = item.date || item.Date || '';
      li.textContent = `${disease} — ${place} ${date ? '('+date+')' : ''}`;
      list.appendChild(li);
    });
    if (!list.children.length) {
      const li = document.createElement('li');
      li.textContent = 'No alerts found for the selected filters.';
      list.appendChild(li);
    }

    const statsEl = document.getElementById('alert-stats');
    if (statsEl && stats.diseases) {
      const top = Object.entries(stats.diseases).sort((a,b)=>b[1]-a[1]).slice(0,3);
      statsEl.textContent = 'Top diseases: ' + top.map(([k,v])=>`${k} (${v})`).join(', ');
    }

    const vaxEl = document.getElementById('vax-list');
    if (vaxEl) {
      vaxEl.innerHTML = (vax.items || []).slice(0,6).map(x=>`<div class="vax-item">${x.vaccine || x.Vaccine || ''} — ${x.age_group || x.Age || ''}</div>`).join('');
    }
  } catch (e) {
    const list = document.getElementById('alertList');
    if (list) list.innerHTML = '<li>Failed to load alerts.</li>';
  }
}

// Geolocation for hospitals
function useMyLocation() {
  const link = document.getElementById('openMapsLink');
  const frame = document.getElementById('mapFrame');
  if (!navigator.geolocation) {
    if (link) link.href = 'https://www.google.com/maps/search/?api=1&query=hospital';
    return;
  }
  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude, longitude } = pos.coords;
    if (frame) frame.src = `https://www.google.com/maps?q=${latitude},${longitude}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
    if (link) link.href = `https://www.google.com/maps/search/?api=1&query=hospital&query_place_id=&center=${latitude},${longitude}`;
  }, () => {
    if (link) link.href = 'https://www.google.com/maps/search/?api=1&query=hospital';
  });
}

// Emergency quick panel
async function setupEmergency() {
  try {
    const res = await fetch('/api/emergency');
    const data = await res.json();
    const nums = data.numbers || {};
    const amb = document.getElementById('btnAmbulance');
    const h104 = document.getElementById('btnHealthHelpline');
    const w1091 = document.getElementById('btnWomenHelpline');
    if (amb) amb.onclick = () => window.open('tel:' + (nums.ambulance || '108'));
    if (h104) h104.onclick = () => window.open('tel:' + (nums.healthHelpline || '104'));
    if (w1091) w1091.onclick = () => window.open('tel:' + (nums.womenHelpline || '1091'));
    // also wire secondary maps link
    const link2 = document.getElementById('openMapsLink2');
    if (link2) link2.href = data.hospitalsMap || 'https://www.google.com/maps/search/?api=1&query=hospital';
  } catch {}
}

// Simple in-memory fallback for history when backend disabled
const _historyLocal = [];

async function initHistory() {
  try {
    const res = await fetch('/api/history/web_user');
    if (res.ok) {
      const items = await res.json();
      renderHistory(items || []);
      return;
    }
  } catch {}
  renderHistory(_historyLocal);
}

function renderHistory(items) {
  const list = document.getElementById('historyList');
  if (!list) return;
  list.innerHTML = '';
  if (!items.length) {
    list.innerHTML = '<p class="small">No history yet.</p>';
    return;
  }
  items.forEach(it => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.textContent = `${it.date || ''} — ${it.title || it.type || ''} ${it.notes ? '('+it.notes+')' : ''}`;
    list.appendChild(div);
  });
}

async function addHistory(ev) {
  ev.preventDefault();
  const title = document.getElementById('histTitle').value.trim();
  const date = document.getElementById('histDate').value;
  const notes = document.getElementById('histNotes').value.trim();
  const payload = { title, date, notes };
  try {
    const res = await fetch('/api/history/web_user', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (res.ok) {
      const items = await res.json();
      renderHistory(items || []);
      ev.target.reset();
      return false;
    }
  } catch {}
  // fallback local store
  _historyLocal.push(payload);
  renderHistory(_historyLocal);
  ev.target.reset();
  return false;
}

// Reminders panel
async function initReminders() {
  const status = document.getElementById('remindersStatus');
  const list = document.getElementById('reminderList');
  if (!status || !list) return;
  try {
    const res = await fetch('/api/reminders');
    if (!res.ok) {
      status.textContent = 'Reminders API unavailable (backend Firebase not configured).';
      list.innerHTML = '';
      return;
    }
    const data = await res.json();
    renderReminders(Array.isArray(data) ? data : (data.items || []));
    status.textContent = '';
  } catch (e) {
    status.textContent = 'Reminders API unavailable (backend Firebase not configured).';
    list.innerHTML = '';
  }
}

function renderReminders(items) {
  const list = document.getElementById('reminderList');
  if (!list) return;
  list.innerHTML = '';
  if (!items || !items.length) {
    list.innerHTML = '<li>No reminders yet.</li>';
    return;
  }
  items.forEach(it => {
    const li = document.createElement('li');
    const time = it.when ? new Date(it.when).toLocaleString() : '-';
    li.textContent = `${time} — ${it.channel || 'sms'} to ${it.to || ''}: ${it.message || ''} [${it.status || 'scheduled'}]`;
    list.appendChild(li);
  });
}

async function createReminder(ev) {
  ev.preventDefault();
  const status = document.getElementById('remindersStatus');
  const to = document.getElementById('remTo').value.trim();
  const channel = document.getElementById('remChannel').value;
  const message = document.getElementById('remMessage').value.trim();
  const when = document.getElementById('remWhen').value;
  try {
    const res = await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, channel, message, when })
    });
    if (!res.ok) {
      status.textContent = 'Failed to create reminder (API unavailable).';
      return false;
    }
    status.textContent = 'Reminder created.';
    document.getElementById('reminderForm').reset();
    // refresh list
    initReminders();
  } catch (e) {
    status.textContent = 'Failed to create reminder (API unavailable).';
  }
  return false;
}

