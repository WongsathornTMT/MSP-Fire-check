const STORAGE_KEY = "msp-fire-check-dashboard-v1";

const checklist = [
  "ถังอยู่ในจุดติดตั้งที่ระบุและหยิบใช้งานได้สะดวก",
  "ตัวถังและฐานไม่มีรอยรั่ว สนิม หรือความเสียหาย",
  "มาตรวัดแรงดันแสดงค่าอยู่ในช่วงพร้อมใช้งาน",
  "สลักและซีลนิรภัยยังอยู่ครบ",
  "สายฉีดและหัวฉีดไม่แตกร้าวหรืออุดตัน",
  "ป้ายวิธีใช้และป้ายระบุตำแหน่งอ่านได้ชัดเจน",
  "อุปกรณ์ยึดแขวนและพื้นที่โดยรอบมั่นคงไม่กีดขวาง",
  "ไม่พบความผิดปกติอื่นที่อาจทำให้ใช้งานไม่ได้",
];

const today = () => new Date().toISOString().slice(0, 10);
const offsetDate = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

function starterData() {
  return {
    equipment: [
      { id: "FX-001", code: "FX-001", type: "ผงเคมีแห้ง", size: "10 ปอนด์", zone: "อาคาร A", location: "ชั้น 1 · โถงลิฟต์", expiry: offsetDate(240), lastResult: "PASS", lastChecked: today() },
      { id: "FX-002", code: "FX-002", type: "CO₂", size: "10 ปอนด์", zone: "อาคาร A", location: "ชั้น 2 · ห้องเซิร์ฟเวอร์", expiry: offsetDate(28), lastResult: "PENDING", lastChecked: "" },
      { id: "FX-003", code: "FX-003", type: "ผงเคมีแห้ง", size: "15 ปอนด์", zone: "อาคาร B", location: "ชั้น 1 · ทางหนีไฟ", expiry: offsetDate(-14), lastResult: "NG", lastChecked: today() },
      { id: "FX-004", code: "FX-004", type: "โฟม", size: "10 ปอนด์", zone: "อาคาร B", location: "ชั้น 3 · หน้าห้องประชุม", expiry: offsetDate(190), lastResult: "PENDING", lastChecked: "" },
      { id: "FX-005", code: "FX-005", type: "ผงเคมีแห้ง", size: "10 ปอนด์", zone: "คลังสินค้า", location: "ประตูรับสินค้า", expiry: offsetDate(72), lastResult: "PASS", lastChecked: today() },
      { id: "FX-006", code: "FX-006", type: "CO₂", size: "15 ปอนด์", zone: "คลังสินค้า", location: "ห้องควบคุม", expiry: offsetDate(330), lastResult: "PENDING", lastChecked: "" },
    ],
    logs: [
      { id: "log-1", code: "FX-005", location: "คลังสินค้า · ประตูรับสินค้า", inspector: "คุณกมล", result: "PASS", date: today(), note: "" },
      { id: "log-2", code: "FX-003", location: "อาคาร B · ชั้น 1 · ทางหนีไฟ", inspector: "คุณกมล", result: "NG", date: today(), note: "พบเข็มมาตรวัดอยู่นอกช่วงสีเขียว" },
      { id: "log-3", code: "FX-001", location: "อาคาร A · ชั้น 1 · โถงลิฟต์", inspector: "คุณอร", result: "PASS", date: offsetDate(-1), note: "" },
    ],
  };
}

function readData() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    const initial = starterData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  const value = JSON.parse(stored);
  if (!Array.isArray(value.equipment) || !Array.isArray(value.logs)) {
    throw new Error("รูปแบบข้อมูลที่บันทึกไว้ไม่ถูกต้อง");
  }
  return value;
}

let data;
try {
  data = readData();
} catch (error) {
  document.querySelector("#app").innerHTML =
    `<main class="fatal" role="alert"><h1>เปิดข้อมูลไม่ได้</h1><p>${escapeHTML(error.message)}</p><p>ลองล้างข้อมูลเว็บไซต์นี้แล้วเปิดใหม่อีกครั้ง</p></main>`;
  throw error;
}

const state = {
  page: "overview",
  search: "",
  resultFilter: "ALL",
  modal: null,
  activeEquipment: null,
};

const qrCode = new URLSearchParams(window.location.search).get("code")?.trim().toLowerCase();
let startupMessage = "";
if (qrCode) {
  const item = data.equipment.find((entry) => entry.code.toLowerCase() === qrCode);
  if (item) {
    state.page = "equipment";
    state.modal = "inspect";
    state.activeEquipment = item;
  } else {
    startupMessage = "ไม่พบรหัสอุปกรณ์จาก QR นี้";
  }
}

const app = document.querySelector("#app");
const saveData = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function formatDate(value) {
  if (!value) return "ยังไม่เคยตรวจ";
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function expiryFor(item) {
  if (!item.expiry) return { label: "ไม่ระบุวันหมดอายุ", tone: "neutral" };
  const remaining = Math.ceil((new Date(`${item.expiry}T00:00:00`) - new Date(`${today()}T00:00:00`)) / 86400000);
  if (remaining < 0) return { label: `หมดอายุ ${Math.abs(remaining)} วัน`, tone: "danger" };
  if (remaining <= 60) return { label: `เหลือ ${remaining} วัน`, tone: "warning" };
  return { label: `หมดอายุ ${formatDate(item.expiry)}`, tone: "neutral" };
}

function resultLabel(result) {
  return result === "PASS" ? "ผ่าน" : result === "NG" ? "ต้องแก้ไข" : "รอตรวจ";
}

function badge(result) {
  const tone = result === "PASS" ? "success" : result === "NG" ? "danger" : "pending";
  return `<span class="badge badge-${tone}"><span class="badge-dot"></span>${resultLabel(result)}</span>`;
}

function stats() {
  const total = data.equipment.length;
  const checked = data.equipment.filter((item) => item.lastResult !== "PENDING").length;
  const failed = data.equipment.filter((item) => item.lastResult === "NG").length;
  const pending = total - checked;
  const expiring = data.equipment.filter((item) => {
    const expiry = expiryFor(item);
    return expiry.tone === "warning" || expiry.tone === "danger";
  }).length;
  const attention = data.equipment.filter((item) =>
    item.lastResult === "NG" || expiryFor(item).tone !== "neutral"
  ).length;
  return { total, checked, failed, pending, expiring, attention, progress: total ? Math.round((checked / total) * 100) : 0 };
}

function equipmentCard(item) {
  const expiry = expiryFor(item);
  return `
    <article class="equipment-card">
      <div class="equipment-card-top">
        <div class="equipment-icon" aria-hidden="true">▤</div>
        <div class="equipment-title">
          <strong>${escapeHTML(item.code)}</strong>
          <span>${escapeHTML(item.type)} · ${escapeHTML(item.size)}</span>
        </div>
        ${badge(item.lastResult)}
      </div>
      <div class="equipment-location"><span aria-hidden="true">⌖</span>${escapeHTML(item.zone)} <span class="location-separator">/</span> ${escapeHTML(item.location)}</div>
      <div class="equipment-card-bottom">
        <span class="expiry-label tone-${expiry.tone}">${escapeHTML(expiry.label)}</span>
        <span class="last-checked">ตรวจล่าสุด ${formatDate(item.lastChecked)}</span>
      </div>
      <button class="button button-outline button-inspect" data-action="inspect" data-id="${escapeHTML(item.id)}">บันทึกการตรวจ <span aria-hidden="true">→</span></button>
    </article>`;
}

function logRow(log) {
  return `
    <div class="log-row">
      <span class="log-mark ${log.result === "NG" ? "mark-danger" : "mark-success"}" aria-hidden="true">${log.result === "NG" ? "!" : "✓"}</span>
      <div class="log-main"><strong>${escapeHTML(log.code)}</strong><span>${escapeHTML(log.location)}</span></div>
      <div class="log-inspector">${escapeHTML(log.inspector || "ไม่ระบุ")}</div>
      <div class="log-date">${formatDate(log.date)}</div>
      ${badge(log.result)}
    </div>`;
}

function header() {
  return `
    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" href="#" data-action="page" data-page="overview" aria-label="Fire Check หน้าภาพรวม">
          <span class="brand-mark" aria-hidden="true"><span>F</span></span>
          <span class="brand-copy"><strong>FIRE<span>CHECK</span></strong><small>SAFETY MANAGEMENT</small></span>
        </a>
        <nav class="main-nav" aria-label="เมนูหลัก">
          <button class="nav-link ${state.page === "overview" ? "active" : ""}" data-action="page" data-page="overview">ภาพรวม</button>
          <button class="nav-link ${state.page === "equipment" ? "active" : ""}" data-action="page" data-page="equipment">อุปกรณ์</button>
          <button class="nav-link ${state.page === "inspections" ? "active" : ""}" data-action="page" data-page="inspections">ประวัติการตรวจ</button>
        </nav>
        <button class="button button-primary header-add" data-action="add"><span aria-hidden="true">＋</span> เพิ่มอุปกรณ์</button>
      </div>
    </header>`;
}

function overviewPage() {
  const summary = stats();
  const priority = data.equipment.filter((item) => item.lastResult !== "PASS" || expiryFor(item).tone !== "neutral").slice(0, 3);
  return `
    <main class="page-shell">
      <section class="welcome-row">
        <div><p class="eyebrow">SAFETY OVERVIEW <span class="live-dot"></span> LIVE</p><h1>สวัสดี, ทีมความปลอดภัย <span aria-hidden="true">👋</span></h1><p class="subheading">ติดตามสถานะและจัดการการตรวจสอบถังดับเพลิงของคุณ</p></div>
        <div class="date-chip"><span class="calendar-icon" aria-hidden="true">▦</span><span>${formatDate(today())}</span></div>
      </section>
      <section class="hero-panel">
        <div class="hero-content">
          <div class="hero-kicker"><span class="hero-icon" aria-hidden="true">✦</span> รอบการตรวจสอบประจำเดือน</div>
          <h2>ความปลอดภัย<br />เริ่มต้นจากการตรวจเช็ก</h2>
          <p>ตรวจสอบอุปกรณ์ให้พร้อมใช้งาน เพื่อความมั่นใจของทุกคนในพื้นที่</p>
          <button class="button button-light" data-action="page" data-page="equipment">เริ่มตรวจสอบ <span aria-hidden="true">→</span></button>
        </div>
        <div class="hero-progress">
          <div class="progress-ring" style="--progress:${summary.progress * 3.6}deg"><div><strong>${summary.progress}<small>%</small></strong><span>ตรวจแล้ว</span></div></div>
          <div class="hero-progress-meta"><span><i class="legend-dot done"></i>ตรวจแล้ว <strong>${summary.checked}</strong></span><span><i class="legend-dot todo"></i>รอตรวจ <strong>${summary.pending}</strong></span></div>
          <small class="hero-total">จากอุปกรณ์ทั้งหมด ${summary.total} รายการ</small>
        </div>
        <span class="hero-watermark" aria-hidden="true">✳</span>
      </section>
      <section class="stats-grid" aria-label="สรุปสถานะอุปกรณ์">
        <article class="stat-card"><span class="stat-icon icon-dark" aria-hidden="true">▤</span><div><span class="stat-label">อุปกรณ์ทั้งหมด</span><strong>${summary.total}<small> รายการ</small></strong><span class="stat-foot">ในทะเบียนอุปกรณ์</span></div></article>
        <article class="stat-card"><span class="stat-icon icon-green" aria-hidden="true">✓</span><div><span class="stat-label">ตรวจสอบแล้ว</span><strong>${summary.checked}<small> รายการ</small></strong><span class="stat-foot">อัปเดตจากผลตรวจล่าสุด</span></div></article>
        <article class="stat-card"><span class="stat-icon icon-amber" aria-hidden="true">◷</span><div><span class="stat-label">รอตรวจสอบ</span><strong>${summary.pending}<small> รายการ</small></strong><span class="stat-foot">ควรตรวจในรอบนี้</span></div></article>
        <article class="stat-card"><span class="stat-icon icon-red" aria-hidden="true">!</span><div><span class="stat-label">ต้องติดตาม</span><strong>${summary.attention}<small> รายการ</small></strong><span class="stat-foot">พบปัญหาหรือใกล้หมดอายุ</span></div></article>
      </section>
      <div class="content-grid">
        <section class="panel">
          <div class="section-heading"><div><p class="eyebrow">ACTION REQUIRED</p><h2>รายการที่ควรติดตาม</h2></div><button class="text-button" data-action="page" data-page="equipment">ดูอุปกรณ์ทั้งหมด <span aria-hidden="true">→</span></button></div>
          <div class="priority-list">${priority.length ? priority.map((item) => `
            <div class="priority-row"><span class="priority-icon ${item.lastResult === "NG" || expiryFor(item).tone === "danger" ? "priority-danger" : "priority-warning"}" aria-hidden="true">${item.lastResult === "NG" ? "!" : "◷"}</span><div class="priority-info"><strong>${escapeHTML(item.code)} <span>${escapeHTML(item.zone)}</span></strong><small>${escapeHTML(item.location)}</small></div><div class="priority-status">${item.lastResult === "NG" ? badge("NG") : `<span class="expiry-label tone-${expiryFor(item).tone}">${escapeHTML(expiryFor(item).label)}</span>`}</div><button class="icon-button" title="ตรวจสอบอุปกรณ์" data-action="inspect" data-id="${escapeHTML(item.id)}">→</button></div>`).join("") : `<div class="empty-state">ไม่มีรายการที่ต้องติดตามในขณะนี้</div>`}</div>
        </section>
        <section class="panel recent-panel">
          <div class="section-heading"><div><p class="eyebrow">LATEST ACTIVITY</p><h2>การตรวจล่าสุด</h2></div><button class="text-button" data-action="page" data-page="inspections">ดูทั้งหมด <span aria-hidden="true">→</span></button></div>
          <div class="recent-list">${data.logs.slice(0, 4).map((log) => `<div class="recent-row"><span class="log-mark ${log.result === "NG" ? "mark-danger" : "mark-success"}" aria-hidden="true">${log.result === "NG" ? "!" : "✓"}</span><div class="recent-info"><strong>${escapeHTML(log.code)}</strong><span>${escapeHTML(log.inspector || "ไม่ระบุผู้ตรวจ")} · ${formatDate(log.date)}</span></div>${badge(log.result)}</div>`).join("") || `<div class="empty-state">ยังไม่มีประวัติการตรวจ</div>`}</div>
        </section>
      </div>
      <section class="panel equipment-section">
        <div class="section-heading"><div><p class="eyebrow">EQUIPMENT REGISTER</p><h2>อุปกรณ์ทั้งหมด</h2></div><button class="text-button" data-action="page" data-page="equipment">เปิดทะเบียน <span aria-hidden="true">→</span></button></div>
        <div class="equipment-grid">${data.equipment.slice(0, 3).map(equipmentCard).join("")}</div>
      </section>
      <p class="storage-note"><span aria-hidden="true">ⓘ</span> ข้อมูลตัวอย่างสำหรับสาธิต บันทึกอยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น</p>
    </main>`;
}

function equipmentPage() {
  const query = state.search.trim().toLowerCase();
  const items = data.equipment.filter((item) => {
    const matchesText = [item.code, item.type, item.zone, item.location].some((value) => value.toLowerCase().includes(query));
    const matchesResult = state.resultFilter === "ALL" || item.lastResult === state.resultFilter;
    return matchesText && matchesResult;
  });
  return `
    <main class="page-shell">
      <section class="page-title-row"><div><p class="eyebrow">EQUIPMENT REGISTER</p><h1>ทะเบียนอุปกรณ์</h1><p class="subheading">จัดการและตรวจสอบถังดับเพลิงทั้งหมดในพื้นที่</p></div><button class="button button-primary" data-action="add">＋ เพิ่มอุปกรณ์</button></section>
      <section class="panel register-panel">
        <div class="filters"><label class="search-box"><span aria-hidden="true">⌕</span><input id="equipment-search" type="search" placeholder="ค้นหารหัส, ประเภท หรือสถานที่…" value="${escapeHTML(state.search)}" /></label><label class="select-label"><span class="sr-only">กรองผลตรวจ</span><select id="result-filter"><option value="ALL" ${state.resultFilter === "ALL" ? "selected" : ""}>ทุกสถานะ</option><option value="PENDING" ${state.resultFilter === "PENDING" ? "selected" : ""}>รอตรวจ</option><option value="PASS" ${state.resultFilter === "PASS" ? "selected" : ""}>ผ่าน</option><option value="NG" ${state.resultFilter === "NG" ? "selected" : ""}>ต้องแก้ไข</option></select></label></div>
        <div class="equipment-grid">${items.map(equipmentCard).join("") || `<div class="empty-state empty-full">ไม่พบอุปกรณ์ที่ตรงกับการค้นหา</div>`}</div>
      </section>
      <p class="storage-note"><span aria-hidden="true">ⓘ</span> ข้อมูลตัวอย่างสำหรับสาธิต บันทึกอยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น</p>
    </main>`;
}

function inspectionsPage() {
  const logs = [...data.logs].sort((a, b) => b.date.localeCompare(a.date));
  return `
    <main class="page-shell">
      <section class="page-title-row"><div><p class="eyebrow">INSPECTION HISTORY</p><h1>ประวัติการตรวจสอบ</h1><p class="subheading">บันทึกผลการตรวจและรายการที่ต้องดำเนินการ</p></div><button class="button button-outline" data-action="export">↓ ส่งออก CSV</button></section>
      <section class="panel history-panel">
        <div class="history-summary"><div><span class="summary-label">บันทึกทั้งหมด</span><strong>${logs.length}</strong><span>รายการ</span></div><div><span class="summary-label">ผ่าน</span><strong class="text-green">${logs.filter((log) => log.result === "PASS").length}</strong><span>รายการ</span></div><div><span class="summary-label">ต้องแก้ไข</span><strong class="text-red">${logs.filter((log) => log.result === "NG").length}</strong><span>รายการ</span></div></div>
        <div class="history-table-wrap"><div class="history-table-head"><span>อุปกรณ์ / สถานที่</span><span>ผู้ตรวจ</span><span>วันที่</span><span>ผลตรวจ</span></div>${logs.map(logRow).join("") || `<div class="empty-state">ยังไม่มีประวัติการตรวจ</div>`}</div>
      </section>
      <p class="storage-note"><span aria-hidden="true">ⓘ</span> ข้อมูลตัวอย่างสำหรับสาธิต บันทึกอยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น</p>
    </main>`;
}

function addModal() {
  return `
    <div class="modal-backdrop" data-action="backdrop">
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-heading"><div><p class="eyebrow">NEW EQUIPMENT</p><h2 id="modal-title">เพิ่มถังดับเพลิง</h2></div><button class="icon-button close-modal" aria-label="ปิด" data-action="close">×</button></div>
        <form id="add-form" class="modal-form">
          <label>รหัสอุปกรณ์ <input name="code" required maxlength="30" placeholder="เช่น FX-007" /></label>
          <div class="form-row"><label>ชนิดถัง<select name="type"><option>ผงเคมีแห้ง</option><option>CO₂</option><option>โฟม</option><option>สารสะอาด</option></select></label><label>ขนาด<input name="size" required maxlength="30" placeholder="เช่น 10 ปอนด์" /></label></div>
          <div class="form-row"><label>อาคาร / พื้นที่<input name="zone" required maxlength="50" placeholder="เช่น อาคาร A" /></label><label>วันหมดอายุ<input name="expiry" type="date" /></label></div>
          <label>ตำแหน่งติดตั้ง<input name="location" required maxlength="100" placeholder="เช่น ชั้น 1 · โถงลิฟต์" /></label>
          <div class="modal-actions"><button type="button" class="button button-quiet" data-action="close">ยกเลิก</button><button type="submit" class="button button-primary">บันทึกอุปกรณ์</button></div>
        </form>
      </section>
    </div>`;
}

function inspectModal(item) {
  return `
    <div class="modal-backdrop" data-action="backdrop">
      <section class="modal inspect-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-heading"><div><p class="eyebrow">INSPECTION CHECKLIST</p><h2 id="modal-title">ตรวจสอบ ${escapeHTML(item.code)}</h2><p class="modal-subtitle">${escapeHTML(item.type)} · ${escapeHTML(item.zone)} / ${escapeHTML(item.location)}</p></div><button class="icon-button close-modal" aria-label="ปิด" data-action="close">×</button></div>
        <form id="inspection-form" data-id="${escapeHTML(item.id)}">
          <div class="checklist">${checklist.map((text, index) => `<div class="check-row"><span class="check-text">${escapeHTML(text)}</span><div class="choice-group" role="group" aria-label="ผลตรวจข้อ ${index + 1}"><label><input type="radio" name="check-${index}" value="PASS" required /><span>ผ่าน</span></label><label><input type="radio" name="check-${index}" value="NG" required /><span>ไม่ผ่าน</span></label></div></div>`).join("")}</div>
          <label class="note-label">บันทึกเพิ่มเติม <textarea name="note" rows="2" maxlength="300" placeholder="ระบุปัญหาหรือข้อมูลที่พบ (ถ้ามี)"></textarea></label>
          <label class="inspector-label">ชื่อผู้ตรวจ <input name="inspector" required maxlength="60" placeholder="ชื่อผู้ตรวจสอบ" /></label>
          <div class="modal-actions"><button type="button" class="button button-quiet" data-action="close">ยกเลิก</button><button type="submit" class="button button-primary">บันทึกผลตรวจ</button></div>
        </form>
      </section>
    </div>`;
}

function render() {
  const page = state.page === "equipment" ? equipmentPage() : state.page === "inspections" ? inspectionsPage() : overviewPage();
  const modal = state.modal === "add" ? addModal() : state.modal === "inspect" ? inspectModal(state.activeEquipment) : "";
  app.innerHTML = `${header()}${page}${modal}<div id="toast" class="toast" role="status" aria-live="polite"></div><footer class="footer">FIRECHECK <span>·</span> ระบบจัดการความปลอดภัย</footer>`;
  if (state.modal === "add") app.querySelector('[name="code"]')?.focus();
  if (state.modal === "inspect") app.querySelector('[name="inspector"]')?.focus();
}

function toast(message) {
  const element = document.querySelector("#toast");
  if (!element) return;
  element.textContent = message;
  element.classList.add("toast-visible");
  window.setTimeout(() => element.classList.remove("toast-visible"), 2600);
}

function openInspection(id) {
  state.activeEquipment = data.equipment.find((item) => item.id === id);
  if (!state.activeEquipment) return;
  state.modal = "inspect";
  render();
  if (startupMessage) toast(startupMessage);
}

function addEquipment(form) {
  const values = new FormData(form);
  const code = String(values.get("code")).trim();
  if (data.equipment.some((item) => item.code.toLowerCase() === code.toLowerCase())) {
    toast("รหัสอุปกรณ์นี้มีอยู่แล้ว");
    form.elements.code.focus();
    return;
  }
  data.equipment.unshift({
    id: `FX-${crypto.randomUUID()}`,
    code,
    type: String(values.get("type")),
    size: String(values.get("size")).trim(),
    zone: String(values.get("zone")).trim(),
    location: String(values.get("location")).trim(),
    expiry: String(values.get("expiry")),
    lastResult: "PENDING",
    lastChecked: "",
  });
  saveData();
  state.modal = null;
  state.page = "equipment";
  render();
  toast("เพิ่มอุปกรณ์แล้ว");
}

function saveInspection(form) {
  const item = data.equipment.find((entry) => entry.id === form.dataset.id);
  if (!item) {
    toast("ไม่พบอุปกรณ์นี้ในทะเบียน");
    return;
  }
  const values = new FormData(form);
  const passed = checklist.every((_, index) => values.get(`check-${index}`) === "PASS");
  const note = String(values.get("note")).trim();
  if (!passed && !note) {
    toast("กรุณาระบุหมายเหตุเมื่อพบรายการไม่ผ่าน");
    form.elements.note.focus();
    return;
  }
  const result = passed ? "PASS" : "NG";
  const log = {
    id: crypto.randomUUID(),
    code: item.code,
    location: `${item.zone} · ${item.location}`,
    inspector: String(values.get("inspector")).trim(),
    result,
    date: today(),
    note,
  };
  item.lastResult = result;
  item.lastChecked = log.date;
  data.logs.unshift(log);
  saveData();
  state.modal = null;
  state.page = "inspections";
  render();
  toast(result === "PASS" ? "บันทึกผลตรวจ: ผ่าน" : "บันทึกผลตรวจ: ต้องแก้ไข");
}

function exportCSV() {
  const fields = ["รหัสอุปกรณ์", "สถานที่", "ผู้ตรวจ", "ผลตรวจ", "วันที่", "หมายเหตุ"];
  const rows = data.logs.map((log) => [log.code, log.location, log.inspector, resultLabel(log.result), log.date, log.note]);
  const quote = (value) => {
    const text = String(value ?? "");
    const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safeText.replaceAll('"', '""')}"`;
  };
  const csv = `\uFEFF${[fields, ...rows].map((row) => row.map(quote).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `fire-check-${today()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

app.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "backdrop" && event.target !== button) return;
  if (action === "page") {
    state.page = button.dataset.page;
    state.search = "";
    render();
  } else if (action === "add") {
    state.modal = "add";
    render();
  } else if (action === "inspect") {
    openInspection(button.dataset.id);
  } else if (action === "close" || action === "backdrop") {
    state.modal = null;
    render();
  } else if (action === "export") {
    exportCSV();
  }
});

app.addEventListener("input", (event) => {
  if (event.target.id !== "equipment-search") return;
  state.search = event.target.value;
  const cursor = event.target.selectionStart;
  render();
  const input = app.querySelector("#equipment-search");
  input.focus();
  input.setSelectionRange(cursor, cursor);
});

app.addEventListener("change", (event) => {
  if (event.target.id === "result-filter") {
    state.resultFilter = event.target.value;
    render();
  }
  if (event.target.matches('.choice-group input[type="radio"]')) {
    const row = event.target.closest(".check-row");
    row.classList.toggle("check-failed", event.target.value === "NG");
  }
});

app.addEventListener("submit", (event) => {
  if (event.target.id === "add-form") {
    event.preventDefault();
    addEquipment(event.target);
  } else if (event.target.id === "inspection-form") {
    event.preventDefault();
    saveInspection(event.target);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.modal) {
    state.modal = null;
    render();
  }
});

render();
