// State
let albums = [];
let tracks = [];
let filteredAlbums = [];
let filteredTracks = [];
let currentView = 'albums'; // 'albums' or 'tracks'
let currentAudio = null;
let currentPlayingBtn = null;

// DOM Elements
const searchInput = document.getElementById('searchInput');
const artistFilter = document.getElementById('artistFilter');
const sortSelect = document.getElementById('sortSelect');
const albumsContainer = document.getElementById('albumsContainer');
const tracksContainer = document.getElementById('tracksContainer');
const albumsGrid = document.getElementById('albumsGrid');
const tracksTableBody = document.getElementById('tracksTableBody');
const viewAlbumsBtn = document.getElementById('viewAlbumsBtn');
const viewTracksBtn = document.getElementById('viewTracksBtn');

const statTracks = document.getElementById('statTracks');
const statAlbums = document.getElementById('statAlbums');
const statArtists = document.getElementById('statArtists');

// Lightbox
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxTitle = document.getElementById('lightboxTitle');
const lightboxArtist = document.getElementById('lightboxArtist');
const lightboxDownload = document.getElementById('lightboxDownload');
const lightboxClose = document.getElementById('lightboxClose');
const toast = document.getElementById('toast');

async function init() {
  try {
    const [albRes, trkRes] = await Promise.all([
      fetch('albums.json'),
      fetch('tracks.json')
    ]);
    
    albums = await albRes.json();
    tracks = await trkRes.json();

    populateStats();
    populateArtistDropdown();
    applyFilters();
  } catch (err) {
    console.error("Failed to load data:", err);
    albumsGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: #999;">
        <h2>Loading data or scraper still running...</h2>
        <p style="margin-top: 10px;">Please refresh in a moment if the scraper is currently active.</p>
      </div>
    `;
  }
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

function populateStats() {
  statTracks.textContent = tracks.length;
  statAlbums.textContent = albums.length;
  const artistsSet = new Set(albums.map(a => a.artist));
  statArtists.textContent = artistsSet.size;
}

function populateArtistDropdown() {
  const artists = Array.from(new Set(albums.map(a => a.artist))).sort((a,b) => a.localeCompare(b));
  artistFilter.innerHTML = '<option value="">All Artists</option>';
  artists.forEach(art => {
    const opt = document.createElement('option');
    opt.value = art;
    opt.textContent = art;
    artistFilter.appendChild(opt);
  });
}

function applyFilters() {
  const query = searchInput.value.toLowerCase().trim();
  const selectedArtist = artistFilter.value;
  const sortBy = sortSelect.value;

  // Filter Albums
  filteredAlbums = albums.filter(alb => {
    const matchArtist = !selectedArtist || alb.artist === selectedArtist;
    const matchQuery = !query || 
      alb.album_name.toLowerCase().includes(query) ||
      alb.artist.toLowerCase().includes(query) ||
      alb.tracks.some(t => t.track_name.toLowerCase().includes(query));
    return matchArtist && matchQuery;
  });

  // Sort Albums
  filteredAlbums.sort((a, b) => {
    if (sortBy === 'name') return a.album_name.localeCompare(b.album_name);
    if (sortBy === 'artist') return a.artist.localeCompare(b.artist);
    if (sortBy === 'year_desc') return (b.year || 0) - (a.year || 0);
    if (sortBy === 'year_asc') return (a.year || 9999) - (b.year || 9999);
    if (sortBy === 'tracks') return b.tracks.length - a.tracks.length;
    return 0;
  });

  // Filter Tracks
  filteredTracks = tracks.filter(t => {
    const matchArtist = !selectedArtist || (t.artist && t.artist.includes(selectedArtist));
    const matchQuery = !query ||
      t.track_name.toLowerCase().includes(query) ||
      (t.artist && t.artist.toLowerCase().includes(query)) ||
      (t.album_name && t.album_name.toLowerCase().includes(query));
    return matchArtist && matchQuery;
  });

  render();
}

function render() {
  if (currentView === 'albums') {
    albumsContainer.style.display = 'block';
    tracksContainer.style.display = 'none';
    viewAlbumsBtn.classList.add('active');
    viewTracksBtn.classList.remove('active');
    renderAlbums();
  } else {
    albumsContainer.style.display = 'none';
    tracksContainer.style.display = 'block';
    viewTracksBtn.classList.add('active');
    viewAlbumsBtn.classList.remove('active');
    renderTracks();
  }
}

function renderAlbums() {
  if (filteredAlbums.length === 0) {
    albumsGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: var(--text-muted);">
        <h3>No matching albums found</h3>
      </div>
    `;
    return;
  }

  albumsGrid.innerHTML = filteredAlbums.map((alb, index) => {
    const coverSrc = alb.local_cover || alb.cover_url || '';
    const safeKey = encodeURIComponent(`${alb.artist} - ${alb.album_name}`);
    return `
      <div class="album-card">
        <div class="cover-wrapper" onclick="openLightbox(${index})">
          <img src="${coverSrc}" alt="${escapeHtml(alb.album_name)}" loading="lazy" />
          <div class="cover-overlay">
            <button class="overlay-btn" title="View Full Cover" onclick="event.stopPropagation(); openLightbox(${index})">
              🔍
            </button>
            <a class="overlay-btn" title="Download Cover" href="${coverSrc}" download="${escapeHtml(alb.artist)} - ${escapeHtml(alb.album_name)}.jpg" onclick="event.stopPropagation();">
              ⬇️
            </a>
          </div>
        </div>
        <div class="album-info">
          <div class="album-title" title="${escapeHtml(alb.album_name)}">${escapeHtml(alb.album_name)}</div>
          <div class="album-artist" title="${escapeHtml(alb.artist)}">${escapeHtml(alb.artist)}</div>
          <div class="album-meta">
            <span>${alb.year || 'Unknown Year'}</span>
            <span class="badge-tracks" style="cursor: pointer;" onclick="toggleTrackList('tracks-${index}')" title="Click to view songs">
              ${alb.tracks.length} ${alb.tracks.length === 1 ? 'song' : 'songs'} ▾
            </span>
          </div>
          <div id="tracks-${index}" class="album-tracks-preview">
            ${alb.tracks.map(tr => `
              <div class="preview-track-item">
                <span>• ${escapeHtml(tr.track_name)}</span>
                ${tr.preview_url ? `<button class="play-btn" style="font-size: 11px; width: 20px; height: 20px;" onclick="playAudio('${tr.preview_url}', this)" title="Preview">▶</button>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderTracks() {
  if (filteredTracks.length === 0) {
    tracksTableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 40px;">No tracks found</td></tr>`;
    return;
  }

  tracksTableBody.innerHTML = filteredTracks.map((t, idx) => {
    const coverSrc = t.local_cover || t.cover_url || '';
    const duration = t.duration_ms ? formatDuration(t.duration_ms) : '--:--';
    return `
      <tr>
        <td style="width: 30px; color: var(--text-subtle);">${idx + 1}</td>
        <td style="width: 50px;">
          <img src="${coverSrc}" class="table-cover" alt="cover" loading="lazy" />
        </td>
        <td>
          <div style="font-weight: 600; color: #fff;">${escapeHtml(t.track_name)}</div>
        </td>
        <td style="color: var(--text-muted);">${escapeHtml(t.artist)}</td>
        <td style="color: var(--text-muted);">${escapeHtml(t.album_name)}</td>
        <td style="color: var(--text-subtle); width: 70px;">${duration}</td>
        <td style="width: 100px; text-align: right;">
          <div style="display: flex; gap: 6px; justify-content: flex-end; align-items: center;">
            ${t.preview_url ? `
              <button class="play-btn" onclick="playAudio('${t.preview_url}', this)" title="Listen Preview">
                ▶
              </button>
            ` : ''}
            <a href="${t.url}" target="_blank" rel="noopener" class="play-btn" title="Open in Spotify">
              ↗
            </a>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function toggleTrackList(id) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('open');
}

function formatDuration(ms) {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec < 10 ? '0' : ''}${sec}`;
}

function openLightbox(index) {
  const alb = filteredAlbums[index];
  if (!alb) return;
  const coverSrc = alb.local_cover || alb.cover_url || '';
  lightboxImg.src = coverSrc;
  lightboxTitle.textContent = alb.album_name;
  lightboxArtist.textContent = `${alb.artist} (${alb.year || 'Unknown Year'}) • ${alb.tracks.length} song(s)`;
  lightboxDownload.href = coverSrc;
  lightboxDownload.download = `${alb.artist} - ${alb.album_name}.jpg`;
  lightbox.classList.add('active');
}

function closeLightbox() {
  lightbox.classList.remove('active');
}

function playAudio(url, btn) {
  if (currentAudio && !currentAudio.paused) {
    currentAudio.pause();
    if (currentPlayingBtn) {
      currentPlayingBtn.textContent = '▶';
      currentPlayingBtn.classList.remove('playing');
    }
    if (currentPlayingBtn === btn) {
      currentAudio = null;
      currentPlayingBtn = null;
      return;
    }
  }

  currentAudio = new Audio(url);
  currentPlayingBtn = btn;
  btn.textContent = '⏸';
  btn.classList.add('playing');

  currentAudio.play();
  currentAudio.onended = () => {
    btn.textContent = '▶';
    btn.classList.remove('playing');
    currentAudio = null;
    currentPlayingBtn = null;
  };
}

function copyAlbumList() {
  const text = filteredAlbums.map(a => `${a.artist} - ${a.album_name} (${a.year || 'N/A'})\n` + a.tracks.map(t => `   • ${t.track_name}`).join('\n')).join('\n\n');
  navigator.clipboard.writeText(text).then(() => {
    showToast('Album list copied to clipboard!');
  });
}

function exportCSV() {
  let csv = "Artist,Album,Year,Songs Count,Songs\n";
  filteredAlbums.forEach(a => {
    const art = `"${a.artist.replace(/"/g, '""')}"`;
    const alb = `"${a.album_name.replace(/"/g, '""')}"`;
    const trks = `"${a.tracks.map(t => t.track_name).join('; ').replace(/"/g, '""')}"`;
    csv += `${art},${alb},${a.year || ''},${a.tracks.length},${trks}\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'spotify_albums.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Downloaded CSV');
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(filteredAlbums, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'spotify_albums.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Downloaded JSON');
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, function(m) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[m];
  });
}

// Events
searchInput.addEventListener('input', applyFilters);
artistFilter.addEventListener('change', applyFilters);
sortSelect.addEventListener('change', applyFilters);

viewAlbumsBtn.addEventListener('click', () => {
  currentView = 'albums';
  render();
});

viewTracksBtn.addEventListener('click', () => {
  currentView = 'tracks';
  render();
});

lightboxClose.addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLightbox();
});

document.getElementById('copyListBtn').addEventListener('click', copyAlbumList);
document.getElementById('exportCsvBtn').addEventListener('click', exportCSV);
document.getElementById('exportJsonBtn').addEventListener('click', exportJSON);

init();
