// frontend/events.js
const API_BASE = 'http://localhost:5000'; // backend URL
const eventsList = document.getElementById('eventsList');
const form = document.getElementById('eventForm');

async function fetchEvents(){
  try {
    const res = await fetch(`${API_BASE}/api/events`);
    if (!res.ok) throw new Error('Network response not ok');
    const data = await res.json();
    renderEvents(data);
  } catch (err) {
    console.error('Error fetching events', err);
    eventsList.innerHTML = '<p>Could not load events. Is the backend running?</p>';
  }
}

function renderEvents(events){
  if (!events || events.length === 0) {
    eventsList.innerHTML = '<p>No events yet — create one!</p>';
    return;
  }

  // sort by date (earliest first)
  events.sort((a,b)=> new Date(a.date) - new Date(b.date));

  eventsList.innerHTML = events.map(e => {
    const category = escapeHtml(e.category || 'event');
    return `
      <div class="card" data-category="${category}">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:12px;">
            <h3 style="margin:0">${escapeHtml(e.title)}</h3>
            <span class="tag tag-${category}">${category}</span>
          </div>
          <!-- Delete button calls global deleteEvent(id) -->
          <button class="btn-delete" onclick="deleteEvent(${e.id})">Delete</button>
        </div>
        <div class="meta">${formatDate(e.date)} • ${escapeHtml(e.organiser || '')}</div>
        <p>${escapeHtml(e.description || '')}</p>
      </div>
    `;
  }).join('');
}

function formatDate(d){
  if (!d) return '';
  const dt = new Date(d);
  return dt.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

function escapeHtml(s=''){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c])); }

// handle create event
form.addEventListener('submit', async (ev)=>{
  ev.preventDefault();
  const payload = {
    title: document.getElementById('title').value.trim(),
    date: document.getElementById('date').value,
    organiser: document.getElementById('organiser').value.trim(),
    category: document.getElementById('category').value,
    description: document.getElementById('desc').value.trim()
  };

  if (!payload.title || !payload.date) {
    alert('Title and date are required.');
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/events`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to create event');
    await res.json();
    fetchEvents();
    form.reset();
  } catch (err) {
    console.error(err);
    alert('Could not create event. Check backend.');
  }
});

// delete function exposed globally (onclick in markup calls this)
async function deleteEvent(id) {
  if (!confirm('Delete this event?')) return;
  try {
    const res = await fetch(`${API_BASE}/api/events/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const err = await res.json().catch(()=>({ error: 'delete failed' }));
      throw new Error(err.error || 'Delete failed');
    }
    await res.json();
    // refresh list
    fetchEvents();
  } catch (err) {
    console.error('Delete error', err);
    alert('Could not delete event. Check backend.');
  }
}

async function fetchEvents(categoryFilter = null){
  try {
    const res = await fetch(`${API_BASE}/api/events`);
    if (!res.ok) throw new Error('Network response not ok');
    let data = await res.json();

    // if a filter is provided (e.g. 'competition')
    if (categoryFilter) {
      data = data.filter(e => (e.category || '').toLowerCase() === categoryFilter.toLowerCase());
    }

    renderEvents(data);
  } catch (err) {
    console.error('Error fetching events', err);
    eventsList.innerHTML = '<p>Could not load events. Is the backend running?</p>';
  }
}

