const API = (window.cgConfig && window.cgConfig.apiBase) || "http://localhost:4321";

const NAV = [
  { key: "dashboard", label: "Dashboard" },
  { key: "attendance", label: "Attendance" },
  { key: "finance", label: "Income & expense" },
  { key: "invoices", label: "Invoices" },
  { key: "settings", label: "Common settings" },
];

let state = {
  page: "dashboard",
  staff: [],
  attendance: {},
  transactions: [],
  invoices: [],
  settings: { companyName: "Color Graphic", currency: "$", accent: "#00AEEF" },
};

async function api(path, opts) {
  const res = await fetch(`${API}${path}`, opts);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Request failed");
  return res.status === 204 ? null : res.json();
}

async function loadAll() {
  const [staff, attendance, transactions, invoices, settings] = await Promise.all([
    api("/api/staff"),
    api("/api/attendance"),
    api("/api/transactions"),
    api("/api/invoices"),
    api("/api/settings"),
  ]);
  state = { ...state, staff, attendance, transactions, invoices, settings };
  render();
}

function fmtMoney(n) {
  const v = Number(n) || 0;
  return `${state.settings.currency}${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
const todayStr = () => new Date().toISOString().slice(0, 10);

function setPage(page) {
  state.page = page;
  render();
}

function renderNav() {
  const nav = document.getElementById("nav");
  nav.innerHTML = "";
  NAV.forEach((item) => {
    const el = document.createElement("div");
    el.className = "nav-item" + (state.page === item.key ? " active" : "");
    el.textContent = item.label;
    el.onclick = () => setPage(item.key);
    nav.appendChild(el);
  });
  document.getElementById("brand-name").textContent = state.settings.companyName || "Color Graphic";
}

function pageHeader(title, subtitle, accent) {
  return `<div class="page-header">
    <div class="accent" style="background:${accent || "#00AEEF"}"></div>
    <h1>${title}</h1>
    ${subtitle ? `<p>${subtitle}</p>` : ""}
  </div>`;
}

function renderDashboard() {
  const today = todayStr();
  const todayRecs = state.attendance[today] || {};
  const presentCount = Object.values(todayRecs).filter((s) => s === "present").length;
  const income = state.transactions.filter((t) => t.type === "income").reduce((a, t) => a + Number(t.amount), 0);
  const expense = state.transactions.filter((t) => t.type === "expense").reduce((a, t) => a + Number(t.amount), 0);
  const invoiceTotal = state.invoices.reduce((a, i) => a + Number(i.amount || 0), 0);

  const features = [
    { key: "attendance", title: "Attendance", desc: "Mark daily presence for every staff member.", color: "#00AEEF" },
    { key: "finance", title: "Income & expense", desc: "Log studio income and expenses, see net balance.", color: "#E8127C" },
    { key: "invoices", title: "Invoices", desc: "Create invoices, attach a PDF or image copy, track totals.", color: "#F5C400" },
    { key: "settings", title: "Common settings", desc: "Company details, currency, staff roster and theme.", color: "#1C1B18" },
  ];

  return `
    <div class="hero-row">
      <div class="cube-wrap"><div class="cube"><div class="f1"></div><div class="f2"></div><div class="f3"></div><div class="f4"></div></div></div>
      <div>
        ${pageHeader("Studio overview", "Everything about the shop, at a glance.")}
      </div>
    </div>
    <div class="stat-row">
      <div class="stat-card"><div class="stat-label">Present today</div><div class="stat-value">${presentCount}/${state.staff.length}</div></div>
      <div class="stat-card"><div class="stat-label">Net balance</div><div class="stat-value" style="color:${income - expense >= 0 ? "#1C7A4B" : "#E8127C"}">${fmtMoney(income - expense)}</div></div>
      <div class="stat-card"><div class="stat-label">Invoiced total</div><div class="stat-value">${fmtMoney(invoiceTotal)}</div></div>
    </div>
    <div class="section-label">Features</div>
    <div class="feature-grid">
      ${features.map((f) => `
        <button class="feature-card" data-nav="${f.key}">
          <div class="feature-icon" style="background:${f.color}">&#9679;</div>
          <div class="feature-title">${f.title}</div>
          <div class="feature-desc">${f.desc}</div>
        </button>`).join("")}
    </div>
  `;
}

function yearsInAttendance() {
  const years = new Set(Object.keys(state.attendance).map((d) => d.slice(0, 4)));
  years.add(String(new Date().getFullYear()));
  return Array.from(years).sort().reverse();
}

function renderYearlyAttendance() {
  const year = state._attYear || String(new Date().getFullYear());
  state._attYear = year;
  const years = yearsInAttendance();

  // Count PRESENT days per staff member for the selected year.
  const counts = {};
  state.staff.forEach((m) => (counts[m.id] = 0));
  let workingDaysInYear = 0;
  Object.entries(state.attendance).forEach(([date, recs]) => {
    if (!date.startsWith(year)) return;
    workingDaysInYear += 1;
    Object.entries(recs).forEach(([staffId, status]) => {
      if (status === "present" && counts[staffId] !== undefined) counts[staffId] += 1;
    });
  });
  const maxCount = Math.max(1, ...Object.values(counts));

  return `
    <div class="card">
      <div class="section-label">Yearly attendance count</div>
      <div class="year-row">
        <label style="font-size:13px;color:var(--muted);font-weight:600;">Year</label>
        <select id="att-year" style="width:auto;">
          ${years.map((y) => `<option value="${y}" ${y === year ? "selected" : ""}>${y}</option>`).join("")}
        </select>
        <span class="sub">${workingDaysInYear} day${workingDaysInYear === 1 ? "" : "s"} recorded</span>
      </div>
      ${state.staff.length === 0 ? `<div class="empty">No staff yet.</div>` : `
      <div class="year-list">
        ${state.staff.map((m) => {
          const c = counts[m.id] || 0;
          const pct = Math.round((c / maxCount) * 100);
          return `
          <div class="year-item">
            <div class="year-name">${m.name}</div>
            <div class="year-bar-track"><div class="year-bar-fill" style="width:${pct}%"></div></div>
            <div class="year-count">${c} day${c === 1 ? "" : "s"}</div>
          </div>`;
        }).join("")}
      </div>`}
    </div>
  `;
}

function renderAttendance() {
  const date = state._attDate || todayStr();
  state._attDate = date;
  const dayRecs = state.attendance[date] || {};
  return `
    ${pageHeader("Attendance", "Mark who's in the studio today.", "#00AEEF")}
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:18px;">
      <label style="font-size:13px;color:var(--muted);font-weight:600;">Date</label>
      <input type="date" id="att-date" value="${date}" style="width:auto;" />
    </div>
    <div class="card">
      <div style="display:flex;gap:8px;margin-bottom:14px;">
        <input id="new-staff" placeholder="Add staff member name" />
        <button class="btn-primary" id="add-staff-btn">+ Add</button>
      </div>
      ${state.staff.length === 0 ? `<div class="empty">No staff yet — add your team above.</div>` : ""}
      <div class="list">
        ${state.staff.map((m) => {
          const status = dayRecs[m.id];
          const dotColor = status === "present" ? "#1C7A4B" : status === "absent" ? "#E8127C" : status === "leave" ? "#F5C400" : "#D8D4C6";
          return `
          <div class="row">
            <div class="row-left">
              <span class="dot" style="background:${dotColor}"></span>
              <span class="name">${m.name}</span>
            </div>
            <div class="row-left">
              <button class="pill ${status === "present" ? "active-present" : "present"}" data-mark="${m.id}:present">Present</button>
              <button class="pill ${status === "leave" ? "active-leave" : "leave"}" data-mark="${m.id}:leave">Leave</button>
              <button class="pill ${status === "absent" ? "active-absent" : "absent"}" data-mark="${m.id}:absent">Absent</button>
              <button class="btn-ghost" data-remove-staff="${m.id}">&times;</button>
            </div>
          </div>`;
        }).join("")}
      </div>
    </div>
    ${renderYearlyAttendance()}
  `;
}

function renderFinance() {
  const income = state.transactions.filter((t) => t.type === "income").reduce((a, t) => a + Number(t.amount), 0);
  const expense = state.transactions.filter((t) => t.type === "expense").reduce((a, t) => a + Number(t.amount), 0);
  return `
    ${pageHeader("Income & expense", "Track what comes in and what goes out.", "#E8127C")}
    <div class="stat-row">
      <div class="stat-card"><div class="stat-label">Total income</div><div class="stat-value" style="color:#1C7A4B">${fmtMoney(income)}</div></div>
      <div class="stat-card"><div class="stat-label">Total expense</div><div class="stat-value" style="color:#E8127C">${fmtMoney(expense)}</div></div>
      <div class="stat-card"><div class="stat-label">Net</div><div class="stat-value">${fmtMoney(income - expense)}</div></div>
    </div>
    <div class="card">
      <div class="form-grid">
        <select id="tx-type"><option value="income">Income</option><option value="expense">Expense</option></select>
        <input type="date" id="tx-date" value="${todayStr()}" />
        <input id="tx-category" placeholder="Category (e.g. printing supplies)" />
        <input id="tx-amount" type="number" placeholder="Amount" />
      </div>
      <div class="form-grid single">
        <input id="tx-note" placeholder="Note (optional)" />
      </div>
      <button class="btn-primary" id="add-tx-btn">+ Add entry</button>
    </div>
    <div class="list">
      ${state.transactions.length === 0 ? `<div class="empty">No entries yet.</div>` : ""}
      ${state.transactions.map((t) => `
        <div class="row">
          <div class="row-left">
            <span style="color:${t.type === "income" ? "#1C7A4B" : "#E8127C"};font-weight:800;">${t.type === "income" ? "+" : "-"}</span>
            <div>
              <div class="name">${t.category}</div>
              <div class="sub">${t.date}${t.note ? ` · ${t.note}` : ""}</div>
            </div>
          </div>
          <div class="row-left">
            <span class="amount" style="color:${t.type === "income" ? "#1C7A4B" : "#E8127C"}">${t.type === "income" ? "+" : "-"}${fmtMoney(t.amount)}</span>
            <button class="btn-ghost" data-remove-tx="${t.id}">&times;</button>
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderInvoices() {
  const total = state.invoices.reduce((a, i) => a + Number(i.amount || 0), 0);
  const nextId = `INV-${1000 + state.invoices.length + 1}`;
  return `
    ${pageHeader("Invoices", "Bill clients and keep a copy of the paperwork.", "#F5C400")}
    <div class="card">
      <div class="form-grid">
        <input id="inv-id" placeholder="Invoice ID" value="${nextId}" />
        <input type="date" id="inv-date" value="${todayStr()}" />
        <input id="inv-client" placeholder="Client name" />
        <input id="inv-amount" type="number" placeholder="Amount" />
      </div>
      <div style="margin-bottom:12px;">
        <label class="file-drop">
          &#128206; Attach PDF or image (optional)
          <input type="file" id="inv-file" accept="application/pdf,image/*" style="display:none;" />
        </label>
        <span id="inv-file-name" class="file-chip"></span>
      </div>
      <button class="btn-primary" id="add-inv-btn">+ Add invoice</button>
    </div>
    <div class="list" style="margin-bottom:16px;">
      ${state.invoices.length === 0 ? `<div class="empty">No invoices yet.</div>` : ""}
      ${state.invoices.map((inv) => `
        <div class="row">
          <div class="row-left">
            ${inv.file
              ? (inv.file.mimetype && inv.file.mimetype.startsWith("image")
                  ? `<img class="thumb" src="${API}${inv.file.url}" />`
                  : `<div class="thumb-icon">&#128206;</div>`)
              : `<div class="thumb-icon">&#128441;</div>`}
            <div>
              <div class="name">${inv.invoiceId} · ${inv.client}</div>
              <div class="sub">${inv.date}${inv.file ? ` · ${inv.file.name}` : ""}</div>
            </div>
          </div>
          <div class="row-left">
            <span class="amount">${fmtMoney(inv.amount)}</span>
            <button class="btn-ghost" data-remove-inv="${inv.id}">&times;</button>
          </div>
        </div>
      `).join("")}
    </div>
    <div class="total-bar">
      <span>Full total, all invoices</span>
      <span>${fmtMoney(total)}</span>
    </div>
    ${renderIncomeExpenseChart()}
  `;
}

function renderIncomeExpenseChart() {
  const income = state.transactions.filter((t) => t.type === "income").reduce((a, t) => a + Number(t.amount), 0);
  const expense = state.transactions.filter((t) => t.type === "expense").reduce((a, t) => a + Number(t.amount), 0);
  const max = Math.max(income, expense, 1);
  const incomeH = Math.round((income / max) * 130) + 4;
  const expenseH = Math.round((expense / max) * 130) + 4;
  return `
    <div class="card chart-card" style="margin-top:18px;">
      <div class="section-label">Income vs. expense</div>
      <div class="bars">
        <div class="bar-col">
          <div class="bar-value">${fmtMoney(income)}</div>
          <div class="bar-shape" style="height:${incomeH}px;background:#1C7A4B;"></div>
          <div class="bar-caption">Income</div>
        </div>
        <div class="bar-col">
          <div class="bar-value">${fmtMoney(expense)}</div>
          <div class="bar-shape" style="height:${expenseH}px;background:#E8127C;"></div>
          <div class="bar-caption">Expense</div>
        </div>
      </div>
    </div>
  `;
}

function renderSettings() {
  const s = state.settings;
  const themes = [
    { key: "#00AEEF", label: "Cyan" },
    { key: "#E8127C", label: "Magenta" },
    { key: "#F5C400", label: "Yellow" },
    { key: "#1C7A4B", label: "Green" },
  ];
  return `
    ${pageHeader("Common settings", "Studio details used across every page.", s.accent)}
    <div class="card">
      <div class="section-label">Company</div>
      <div class="form-grid">
        <div>
          <label style="font-size:12px;color:var(--muted);">Company name</label>
          <input id="set-name" value="${s.companyName}" style="margin-top:4px;" />
        </div>
        <div>
          <label style="font-size:12px;color:var(--muted);">Currency symbol</label>
          <input id="set-currency" value="${s.currency}" style="margin-top:4px;" />
        </div>
      </div>
    </div>
    <div class="card">
      <div class="section-label">Accent color</div>
      <div class="theme-row">
        ${themes.map((t) => `
          <button class="theme-swatch ${s.accent === t.key ? "active" : ""}" data-theme="${t.key}" style="${s.accent === t.key ? `border-color:${t.key}` : ""}">
            <span class="swatch-dot" style="background:${t.key}"></span>${t.label}
          </button>
        `).join("")}
      </div>
    </div>
    <button class="btn-primary" id="save-settings-btn">Save settings</button>
    <span class="toast" id="save-toast" style="display:none;">Saved</span>
  `;
}

function render() {
  renderNav();
  const content = document.getElementById("page-content");
  const renderers = {
    dashboard: renderDashboard,
    attendance: renderAttendance,
    finance: renderFinance,
    invoices: renderInvoices,
    settings: renderSettings,
  };
  content.innerHTML = renderers[state.page]();
  attachHandlers();
}

function attachHandlers() {
  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.onclick = () => setPage(el.getAttribute("data-nav"));
  });

  // Attendance
  const dateInput = document.getElementById("att-date");
  if (dateInput) dateInput.onchange = (e) => { state._attDate = e.target.value; render(); };

  const yearSelect = document.getElementById("att-year");
  if (yearSelect) yearSelect.onchange = (e) => { state._attYear = e.target.value; render(); };

  const addStaffBtn = document.getElementById("add-staff-btn");
  if (addStaffBtn) addStaffBtn.onclick = async () => {
    const input = document.getElementById("new-staff");
    if (!input.value.trim()) return;
    await api("/api/staff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: input.value.trim() }) });
    await loadAll();
  };

  document.querySelectorAll("[data-remove-staff]").forEach((el) => {
    el.onclick = async () => { await api(`/api/staff/${el.getAttribute("data-remove-staff")}`, { method: "DELETE" }); await loadAll(); };
  });

  document.querySelectorAll("[data-mark]").forEach((el) => {
    el.onclick = async () => {
      const [staffId, status] = el.getAttribute("data-mark").split(":");
      await api("/api/attendance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: state._attDate || todayStr(), staffId, status }) });
      await loadAll();
    };
  });

  // Finance
  const addTxBtn = document.getElementById("add-tx-btn");
  if (addTxBtn) addTxBtn.onclick = async () => {
    const type = document.getElementById("tx-type").value;
    const date = document.getElementById("tx-date").value;
    const category = document.getElementById("tx-category").value.trim();
    const amount = document.getElementById("tx-amount").value;
    const note = document.getElementById("tx-note").value.trim();
    if (!category || !amount) return;
    await api("/api/transactions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, date, category, amount, note }) });
    await loadAll();
  };

  document.querySelectorAll("[data-remove-tx]").forEach((el) => {
    el.onclick = async () => { await api(`/api/transactions/${el.getAttribute("data-remove-tx")}`, { method: "DELETE" }); await loadAll(); };
  });

  // Invoices
  const fileInput = document.getElementById("inv-file");
  if (fileInput) fileInput.onchange = () => {
    document.getElementById("inv-file-name").textContent = fileInput.files[0] ? fileInput.files[0].name : "";
  };

  const addInvBtn = document.getElementById("add-inv-btn");
  if (addInvBtn) addInvBtn.onclick = async () => {
    const invoiceId = document.getElementById("inv-id").value.trim();
    const date = document.getElementById("inv-date").value;
    const client = document.getElementById("inv-client").value.trim();
    const amount = document.getElementById("inv-amount").value;
    if (!invoiceId || !amount) return;
    const fd = new FormData();
    fd.append("invoiceId", invoiceId);
    fd.append("date", date);
    fd.append("client", client);
    fd.append("amount", amount);
    const file = document.getElementById("inv-file").files[0];
    if (file) fd.append("attachment", file);
    await fetch(`${API}/api/invoices`, { method: "POST", body: fd });
    await loadAll();
  };

  document.querySelectorAll("[data-remove-inv]").forEach((el) => {
    el.onclick = async () => { await api(`/api/invoices/${el.getAttribute("data-remove-inv")}`, { method: "DELETE" }); await loadAll(); };
  });

  // Settings
  document.querySelectorAll("[data-theme]").forEach((el) => {
    el.onclick = () => { state.settings.accent = el.getAttribute("data-theme"); render(); };
  });

  const saveBtn = document.getElementById("save-settings-btn");
  if (saveBtn) saveBtn.onclick = async () => {
    const companyName = document.getElementById("set-name").value.trim();
    const currency = document.getElementById("set-currency").value.trim() || "$";
    await api("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyName, currency, accent: state.settings.accent }) });
    await loadAll();
    const toast = document.getElementById("save-toast");
    if (toast) { toast.style.display = "inline"; setTimeout(() => (toast.style.display = "none"), 1500); }
  };
}

loadAll().catch((err) => {
  document.getElementById("page-content").innerHTML = `<div class="empty">Couldn't reach the backend at ${API}. Make sure the server is running.</div>`;
  console.error(err);
});
