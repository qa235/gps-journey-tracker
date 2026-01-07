/*************************************************
 * GPS 軌跡與事件紀錄系統（最終完整版）
 *************************************************/

const THIS_YEAR = new Date().getFullYear();
let selectedYear = THIS_YEAR;

/* ========= Storage ========= */
function storageKey(type) {
  return `gps_${selectedYear}_${type}`;
}
function archiveKey() {
  return `gps_${selectedYear}_archived`;
}
function isArchived() {
  return localStorage.getItem(archiveKey()) === "true";
}

/* ========= DOM ========= */
const yearSelect = document.getElementById("yearSelect");
const startBtn = document.getElementById("startBtn");
const eventBtn = document.getElementById("checkInBtn");
const saveEventBtn = document.getElementById("confirmCheckInBtn");
const archiveYearBtn = document.getElementById("archiveYearBtn");
const replayBtn = document.getElementById("replayBtn");
const stopReplayBtn = document.getElementById("stopReplayBtn");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const noteInput = document.getElementById("noteInput");
const eventPanel = document.getElementById("checkInPanel");
const recordList = document.getElementById("recordList");
const statusText = document.querySelector("#status p");

/* ========= 狀態 ========= */
let isTracking = false;
let watchId = null;
let trackPoints = [];
let eventRecords = [];

/* ========= Replay ========= */
let replayTimer = null;
let replayIndex = 0;

/* ========= 地圖 ========= */
let map;
let eventLayer;
let trackPolyline;

/* ========= 初始化 ========= */
initYearSelect();
loadFromStorage();
initMap();
renderAll();
updateArchiveUI();

statusText.textContent = `系統已初始化（${selectedYear}）`;

/* ========= 年度 ========= */
function initYearSelect() {
  const START = 2021;
  const END = THIS_YEAR + 5;

  for (let y = END; y >= START; y--) {
    const opt = document.createElement("option");
    opt.value = y;
    opt.textContent = y;
    if (y === selectedYear) opt.selected = true;
    yearSelect.appendChild(opt);
  }

  yearSelect.onchange = () => {
    selectedYear = Number(yearSelect.value);
    stopTracking();
    stopReplay();
    loadFromStorage();
    resetMap();
    renderAll();
    updateArchiveUI();
    statusText.textContent = `切換至 ${selectedYear} 年`;
  };
}

/* ========= 事件 ========= */
eventBtn.onclick = () => {
  if (isArchived()) return alert("年度已封存");
  eventPanel.style.display = "block";
};

saveEventBtn.onclick = () => {
  if (isArchived()) return alert("年度已封存");

  navigator.geolocation.getCurrentPosition(pos => {
    eventRecords.push({
      time: new Date().toISOString(),
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      note: noteInput.value.trim()
    });
    saveToStorage();
    renderAll();
    noteInput.value = "";
    eventPanel.style.display = "none";
  });
};

/* ========= 軌跡 ========= */
startBtn.onclick = () => {
  if (isArchived()) return alert("年度已封存");
  isTracking ? stopTracking() : startTracking();
};

function startTracking() {
  isTracking = true;
  startBtn.textContent = "⏹ 停止記錄";

  watchId = navigator.geolocation.watchPosition(pos => {
    const p = {
      time: new Date().toISOString(),
      lat: pos.coords.latitude,
      lng: pos.coords.longitude
    };
    trackPoints.push(p);
    trackPolyline.addLatLng([p.lat, p.lng]);
    map.panTo([p.lat, p.lng]);
    saveToStorage();
  });
}

function stopTracking() {
  if (watchId) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  isTracking = false;
  startBtn.textContent = "▶ 開始記錄軌跡";
}

/* ========= 封存 ========= */
archiveYearBtn.onclick = () => {
  if (!confirm(`確定封存 ${selectedYear} 年？封存後不可再編輯。`)) return;
  localStorage.setItem(archiveKey(), "true");
  stopTracking();
  updateArchiveUI();
};

function updateArchiveUI() {
  const archived = isArchived();
  startBtn.disabled = archived;
  eventBtn.disabled = archived;
  saveEventBtn.disabled = archived;

  if (archived) {
    archiveYearBtn.textContent = "🔒 已封存（唯讀）";
    archiveYearBtn.disabled = true;
    statusText.textContent = `${selectedYear} 年已封存`;
  }
}

/* ========= Replay ========= */
replayBtn.onclick = () => {
  if (trackPoints.length === 0) return alert("沒有軌跡");
  stopTracking();
  resetMap();
  replayIndex = 0;
  replayBtn.disabled = true;
  stopReplayBtn.disabled = false;

  replayTimer = setInterval(() => {
    if (replayIndex >= trackPoints.length) return stopReplay();
    const p = trackPoints[replayIndex++];
    trackPolyline.addLatLng([p.lat, p.lng]);
    map.panTo([p.lat, p.lng]);
  }, 300);
};

stopReplayBtn.onclick = stopReplay;

function stopReplay() {
  if (replayTimer) clearInterval(replayTimer);
  replayTimer = null;
  replayBtn.disabled = false;
  stopReplayBtn.disabled = true;
}

/* ========= 地圖 ========= */
function initMap() {
  map = L.map("map").setView([25.033, 121.5654], 15);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(map);
  eventLayer = L.layerGroup().addTo(map);
  trackPolyline = L.polyline([], { color: "blue", weight: 4 }).addTo(map);
}

function resetMap() {
  eventLayer.clearLayers();
  trackPolyline.setLatLngs([]);
}

/* ========= Render ========= */
function renderAll() {
  renderEvents();
  renderTrack();
  renderList();
}

function renderEvents() {
  eventLayer.clearLayers();
  eventRecords.forEach(e => {
    L.marker([e.lat, e.lng])
      .bindPopup(`${new Date(e.time).toLocaleString()}<br>${e.note || ""}`)
      .addTo(eventLayer);
  });
}

function renderTrack() {
  trackPolyline.setLatLngs(trackPoints.map(p => [p.lat, p.lng]));
}

function renderList() {
  recordList.innerHTML = "";
  eventRecords.forEach(e => {
    const li = document.createElement("li");
    li.textContent = `📝 ${new Date(e.time).toLocaleString()}｜${e.note || ""}`;
    recordList.appendChild(li);
  });
}

/* ========= Storage ========= */
function saveToStorage() {
  localStorage.setItem(storageKey("track"), JSON.stringify(trackPoints));
  localStorage.setItem(storageKey("events"), JSON.stringify(eventRecords));
}
function loadFromStorage() {
  trackPoints = JSON.parse(localStorage.getItem(storageKey("track")) || "[]");
  eventRecords = JSON.parse(localStorage.getItem(storageKey("events")) || "[]");
}

/* ========= 匯出 ========= */
exportJsonBtn.onclick = () =>
  download(
    JSON.stringify({ year: selectedYear, trackPoints, eventRecords }, null, 2),
    `gps_${selectedYear}_data.json`,
    "application/json"
  );

exportCsvBtn.onclick = () => {
  const rows = [
    ["type", "time", "lat", "lng", "note"],
    ...eventRecords.map(e => ["event", e.time, e.lat, e.lng, e.note || ""]),
    ...trackPoints.map(p => ["track", p.time, p.lat, p.lng, ""])
  ];
  download(rows.map(r => r.join(",")).join("\n"),
    `gps_${selectedYear}_data.csv`,
    "text/csv");
};

function download(content, name, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
}
