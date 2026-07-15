/* ==========================================================================
   LEDGER — Business Tracker Dashboard
   Vanilla JS. No frameworks. Local Storage persistence. GSAP animations.
   ========================================================================== */

(() => {
"use strict";

/* ----------------------------------------------------------------------
   STORAGE KEYS & STATE
   ---------------------------------------------------------------------- */
const KEYS = {
  tasks: "business_tasks",
  employees: "business_hr_employees",
  candidates: "business_hr_candidates",
  income: "business_accounts_income",
  expenses: "business_accounts_expenses",
  notes: "business_notes",
  settings: "business_settings",
  activity: "business_activity"
};
function welcomeUser() {

    let userName = localStorage.getItem("userName");

    if (!userName) {

        userName = prompt("Welcome! Please enter your name:");

        if (userName) {
            localStorage.setItem("userName", userName);
        }

    }

    document.getElementById("welcomeMessage").innerHTML =
        `Hi, ${userName} 👋`;

}

welcomeUser();
gsap.from("#welcomeMessage", {
    y: -30,
    opacity: 0,
    duration: 1,
    ease: "power3.out"
});

function load(key, fallback){
  try{
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  }catch(e){ console.error("Load failed for", key, e); return fallback; }
}
function save(key, value){
  try{ localStorage.setItem(key, JSON.stringify(value)); }
  catch(e){ console.error("Save failed for", key, e); toast("Storage error — data may not be saved", "error"); }
}

const state = {
  tasks: load(KEYS.tasks, []),
  employees: load(KEYS.employees, []),
  candidates: load(KEYS.candidates, []),
  income: load(KEYS.income, []),
  expenses: load(KEYS.expenses, []),
  notes: load(KEYS.notes, []),
  settings: load(KEYS.settings, { theme: "dark", sidebarCollapsed: false }),
  activity: load(KEYS.activity, [])
};

function persist(which){
  const map = {
    tasks: KEYS.tasks, employees: KEYS.employees, candidates: KEYS.candidates,
    income: KEYS.income, expenses: KEYS.expenses, notes: KEYS.notes,
    settings: KEYS.settings, activity: KEYS.activity
  };
  save(map[which], state[which]);
}

function logActivity(text){
  state.activity.unshift({ id: uid(), text, time: Date.now() });
  state.activity = state.activity.slice(0, 30);
  persist("activity");
}

/* ----------------------------------------------------------------------
   UTILITIES
   ---------------------------------------------------------------------- */
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }

function todayStr(){ return new Date().toISOString().slice(0,10); }

function formatDate(d){
  if(!d) return "—";
  const dt = new Date(d + "T00:00:00");
  if(isNaN(dt)) return d;
  return dt.toLocaleDateString(undefined, { month:"short", day:"numeric", year:"numeric" });
}

function formatDateTime(ts){
  const dt = new Date(ts);
  return dt.toLocaleDateString(undefined,{month:"short",day:"numeric"}) + " · " + dt.toLocaleTimeString(undefined,{hour:"2-digit",minute:"2-digit"});
}

function timeAgo(ts){
  const s = Math.floor((Date.now() - ts) / 1000);
  if(s < 60) return "just now";
  if(s < 3600) return Math.floor(s/60) + "m ago";
  if(s < 86400) return Math.floor(s/3600) + "h ago";
  return Math.floor(s/86400) + "d ago";
}

function formatCurrency(n){
  const num = Number(n) || 0;
  return "₹" + num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function daysUntil(dateStr){
  if(!dateStr) return null;
  const due = new Date(dateStr + "T00:00:00");
  const now = new Date(); now.setHours(0,0,0,0);
  return Math.round((due - now) / 86400000);
}

function isOverdue(task){
  return task.status !== "Completed" && daysUntil(task.dueDate) < 0;
}

function escapeHtml(str){
  return String(str ?? "").replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function isCurrentMonth(dateStr){
  if(!dateStr) return false;
  const d = new Date(dateStr + "T00:00:00"), n = new Date();
  return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
}

/* ----------------------------------------------------------------------
   TOASTS
   ---------------------------------------------------------------------- */
const toastStack = document.getElementById("toastStack");
const ICONS = {
  success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M8 12.5l2.5 2.5L16 9.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 11v5M12 8h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};
function toast(message, type = "info"){
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-icon">${ICONS[type] || ICONS.info}</span><span>${escapeHtml(message)}</span>`;
  toastStack.appendChild(el);
  gsap.fromTo(el, { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: .4, ease: "back.out(1.7)" });
  setTimeout(() => {
    gsap.to(el, { x: 60, opacity: 0, duration: .3, ease: "power2.in", onComplete: () => el.remove() });
  }, 3200);
}

/* ----------------------------------------------------------------------
   RIPPLE EFFECT
   ---------------------------------------------------------------------- */
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn, .icon-btn, .nav-item, .subtab");
  if(!btn) return;
  const rect = btn.getBoundingClientRect();
  const ripple = document.createElement("span");
  const size = Math.max(rect.width, rect.height) * 1.6;
  ripple.className = "ripple";
  ripple.style.width = ripple.style.height = size + "px";
  ripple.style.left = (e.clientX - rect.left - size/2) + "px";
  ripple.style.top = (e.clientY - rect.top - size/2) + "px";
  btn.style.position = btn.style.position || "relative";
  btn.appendChild(ripple);
  gsap.fromTo(ripple, { scale: 0, opacity: .5 }, { scale: 1, opacity: 0, duration: .5, ease: "power1.out", onComplete: () => ripple.remove() });
});

/* ----------------------------------------------------------------------
   CONFIRM DIALOG
   ---------------------------------------------------------------------- */
const confirmOverlay = document.getElementById("confirmOverlay");
const confirmModalEl = document.getElementById("confirmModal");
let confirmCallback = null;

function askConfirm(title, message, onOk, okLabel = "Delete"){
  document.getElementById("confirmTitle").textContent = title;
  document.getElementById("confirmMessage").textContent = message;
  document.getElementById("confirmOk").textContent = okLabel;
  confirmCallback = onOk;
  confirmOverlay.classList.add("show");
  gsap.fromTo(confirmModalEl, { scale:.9, y:10, opacity:0 }, { scale:1, y:0, opacity:1, duration:.35, ease:"back.out(1.6)" });
}
function closeConfirm(){
  gsap.to(confirmModalEl, { scale:.92, y:10, opacity:0, duration:.2, ease:"power2.in", onComplete: () => confirmOverlay.classList.remove("show") });
}
document.getElementById("confirmCancel").addEventListener("click", closeConfirm);
document.getElementById("confirmOk").addEventListener("click", () => {
  if(confirmCallback) confirmCallback();
  closeConfirm();
});
confirmOverlay.addEventListener("click", (e) => { if(e.target === confirmOverlay) closeConfirm(); });

/* ----------------------------------------------------------------------
   GENERIC MODAL
   ---------------------------------------------------------------------- */
const modalOverlay = document.getElementById("modalOverlay");
const modalEl = document.getElementById("modal");
const modalTitle = document.getElementById("modalTitle");
const modalBody = document.getElementById("modalBody");

function openModal(title, bodyHtml, onMount){
  modalTitle.textContent = title;
  modalBody.innerHTML = bodyHtml;
  modalOverlay.classList.add("show");
  gsap.fromTo(modalEl, { scale:.92, y:16, opacity:0 }, { scale:1, y:0, opacity:1, duration:.4, ease:"back.out(1.5)" });
  if(onMount) onMount(modalBody);
  const firstInput = modalBody.querySelector("input, select, textarea");
  if(firstInput) setTimeout(() => firstInput.focus(), 150);
}
function closeModal(){
  gsap.to(modalEl, { scale:.94, y:12, opacity:0, duration:.22, ease:"power2.in", onComplete: () => { modalOverlay.classList.remove("show"); modalBody.innerHTML=""; } });
}
document.getElementById("modalClose").addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => { if(e.target === modalOverlay) closeModal(); });
document.addEventListener("keydown", (e) => {
  if(e.key === "Escape"){
    if(modalOverlay.classList.contains("show")) closeModal();
    if(confirmOverlay.classList.contains("show")) closeConfirm();
  }
});

/* ----------------------------------------------------------------------
   NAVIGATION
   ---------------------------------------------------------------------- */
const sidebar = document.getElementById("sidebar");
const navItems = [...document.querySelectorAll(".nav-item")];
const navIndicator = document.getElementById("navIndicator");
const pageTitle = document.getElementById("pageTitle");
const pageSubtitle = document.getElementById("pageSubtitle");

const PAGE_META = {
  dashboard: { title: "Dashboard", sub: "Your business, at a glance" },
  tasks: { title: "Tasks", sub: "Plan, prioritize and track your work" },
  hr: { title: "HR", sub: "Employees and recruitment pipeline" },
  accounts: { title: "Accounts", sub: "Income, expenses and balance" },
  notes: { title: "Notes", sub: "Ideas, records and reminders" },
  settings: { title: "Settings", sub: "Preferences and data controls" }
};

function moveIndicator(target){
  const idx = navItems.indexOf(target);
  navIndicator.style.transform = `translateY(${idx * 44}px)`;
}

function goToPage(page, opts = {}){
  const item = navItems.find(n => n.dataset.page === page);
  if(item){
    navItems.forEach(n => n.classList.remove("active"));
    item.classList.add("active");
    moveIndicator(item);
  }
  pageTitle.textContent = PAGE_META[page].title;
  pageSubtitle.textContent = PAGE_META[page].sub;

  const current = document.querySelector(".page.active");
  const next = document.getElementById("page-" + page);
  if(current === next) return;

  if(current && !opts.instant){
    gsap.to(current, { opacity: 0, y: -8, duration: .18, ease:"power1.in", onComplete: () => {
      current.classList.remove("active");
      next.classList.add("active");
      gsap.fromTo(next, { opacity:0, y:10 }, { opacity:1, y:0, duration:.35, ease:"power2.out" });
      renderPage(page);
    }});
  } else {
    if(current) current.classList.remove("active");
    next.classList.add("active");
    renderPage(page);
  }
  closeMobileSidebar();
}

function renderPage(page){
  if(page === "dashboard") renderDashboard();
  else if(page === "tasks") renderTasks();
  else if(page === "hr"){ renderEmployees(); renderCandidates(); }
  else if(page === "accounts"){ renderAccounts(); }
  else if(page === "notes") renderNotes();
  else if(page === "settings") renderSettings();
}

navItems.forEach(item => {
  item.addEventListener("click", () => goToPage(item.dataset.page));
});

/* Sidebar collapse */
document.getElementById("sidebarToggle").addEventListener("click", () => {
  sidebar.classList.toggle("collapsed");
  state.settings.sidebarCollapsed = sidebar.classList.contains("collapsed");
  persist("settings");
});

/* Mobile sidebar */
const sidebarScrim = document.getElementById("sidebarScrim");
function openMobileSidebar(){ sidebar.classList.add("mobile-open"); sidebarScrim.classList.add("show"); }
function closeMobileSidebar(){ sidebar.classList.remove("mobile-open"); sidebarScrim.classList.remove("show"); }
document.getElementById("mobileMenuBtn").addEventListener("click", openMobileSidebar);
sidebarScrim.addEventListener("click", closeMobileSidebar);

/* Subtabs (HR / Accounts) */
document.querySelectorAll(".subtabs").forEach(group => {
  const buttons = [...group.querySelectorAll(".subtab")];
  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      buttons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const page = group.closest(".page");
      const target = page.querySelector("#" + (page.id === "page-hr" ? "hr-" : "acc-") + btn.dataset.subtab);
      page.querySelectorAll(".subpage").forEach(sp => sp.classList.remove("active"));
      target.classList.add("active");
      gsap.fromTo(target, { opacity:0, y:8 }, { opacity:1, y:0, duration:.3, ease:"power2.out" });
    });
  });
});

/* ----------------------------------------------------------------------
   THEME
   ---------------------------------------------------------------------- */
function applyTheme(theme){
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.querySelectorAll(".theme-toggle-label").forEach(l => l.textContent = theme === "dark" ? "Dark mode" : "Light mode");
}
function toggleTheme(){
  state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
  persist("settings");
  applyTheme(state.settings.theme);
}
document.getElementById("themeToggle").addEventListener("click", toggleTheme);
document.getElementById("settingsThemeToggle").addEventListener("click", toggleTheme);

/* ----------------------------------------------------------------------
   COUNTER ANIMATION
   ---------------------------------------------------------------------- */
function animateCounter(el, to, isCurrency){
  const obj = { val: 0 };
  gsap.to(obj, {
    val: to, duration: 1.1, ease: "power2.out",
    onUpdate: () => { el.textContent = isCurrency ? formatCurrency(obj.val) : Math.round(obj.val).toLocaleString(); }
  });
}

/* ----------------------------------------------------------------------
   DASHBOARD
   ---------------------------------------------------------------------- */
const STAT_ICON = {
  today: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="17" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M3 9h18M8 2v4M16 2v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  pending: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  done: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M8 12.5l2.5 2.5L16 9.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  overdue: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 9v4M12 16.5h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/></svg>',
  money: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2v20M17 6.5c0-1.9-2.2-3-5-3s-5 1.1-5 3 2.2 3 5 3 5 1.1 5 3-2.2 3-5 3-5-1.1-5-3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  people: '<svg viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 20c0-3.3 2.5-6 5.5-6s5.5 2.7 5.5 6M16 8a3 3 0 010 6M17.5 14.3c2 .7 3.5 2.8 3.5 5.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  interview: '<svg viewBox="0 0 24 24" fill="none"><path d="M8 10h.01M12 10h.01M16 10h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="3" y="4" width="18" height="14" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M8 22l4-4 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

function statCard(tone, iconKey, label, value, isCurrency){
  return `<div class="stat-card tone-${tone}">
    <div class="stat-icon">${STAT_ICON[iconKey]}</div>
    <div class="stat-value" data-target="${value}" data-currency="${!!isCurrency}">0</div>
    <div class="stat-label">${label}</div>
  </div>`;
}

function renderDashboard(){
  const t = state.tasks;
  const today = todayStr();
  const todaysTasks = t.filter(x => x.dueDate === today);
  const pending = t.filter(x => x.status !== "Completed");
  const completed = t.filter(x => x.status === "Completed");
  const overdue = t.filter(isOverdue);
  const todaysExpenses = state.expenses.filter(x => x.date === today).reduce((s,x) => s + Number(x.amount||0), 0);
  const monthlyExpenses = state.expenses.filter(x => isCurrentMonth(x.date)).reduce((s,x) => s + Number(x.amount||0), 0);
  const pendingInterviews = state.candidates.filter(c => c.stage === "Interview Scheduled").length;

  const grid = document.getElementById("statGrid");
  grid.innerHTML = [
    statCard("brass","today","Today's Tasks", todaysTasks.length),
    statCard("blue","pending","Pending Tasks", pending.length),
    statCard("teal","done","Completed Tasks", completed.length),
    statCard("red","overdue","Overdue Tasks", overdue.length),
    statCard("red","money","Today's Expenses", todaysExpenses, true),
    statCard("brass","money","Monthly Expenses", monthlyExpenses, true),
    statCard("blue","people","Total Employees", state.employees.length),
    statCard("teal","interview","Pending Interviews", pendingInterviews)
  ].join("");
  grid.querySelectorAll(".stat-value").forEach(el => animateCounter(el, Number(el.dataset.target), el.dataset.currency === "true"));
  gsap.fromTo(grid.children, { opacity:0, y:16 }, { opacity:1, y:0, duration:.45, stagger:.05, ease:"power2.out" });

  renderUpcomingDeadlines();
  renderRecentNotes();
  renderRecentActivity();
  renderTaskChart();
  renderMoneyChart();
}

function renderUpcomingDeadlines(){
  const el = document.getElementById("upcomingDeadlines");
  const upcoming = state.tasks
    .filter(t => t.status !== "Completed" && t.dueDate)
    .sort((a,b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0,6);
  if(!upcoming.length){ el.innerHTML = `<div class="empty-inline">No upcoming deadlines. Nice and clear.</div>`; return; }
  el.innerHTML = upcoming.map(t => {
    const d = daysUntil(t.dueDate);
    const color = d < 0 ? "var(--red)" : d <= 2 ? "var(--brass)" : "var(--teal)";
    const label = d < 0 ? `${Math.abs(d)}d overdue` : d === 0 ? "Today" : `in ${d}d`;
    return `<div class="list-item"><span class="dot" style="background:${color}"></span><span class="li-title">${escapeHtml(t.title)}</span><span class="li-meta">${label}</span></div>`;
  }).join("");
}

function renderRecentNotes(){
  const el = document.getElementById("recentNotes");
  const recent = [...state.notes].sort((a,b) => b.updated - a.updated).slice(0,5);
  if(!recent.length){ el.innerHTML = `<div class="empty-inline">No notes yet. Capture your first idea.</div>`; return; }
  el.innerHTML = recent.map(n => `<div class="list-item"><span class="dot" style="background:var(--brass)"></span><span class="li-title">${escapeHtml(n.title || "Untitled")}</span><span class="li-meta">${timeAgo(n.updated)}</span></div>`).join("");
}

function renderRecentActivity(){
  const el = document.getElementById("recentActivity");
  if(!state.activity.length){ el.innerHTML = `<div class="empty-inline">Your activity will show up here.</div>`; return; }
  el.innerHTML = state.activity.slice(0,8).map(a => `<div class="list-item"><span class="dot" style="background:var(--blue)"></span><span class="li-title">${escapeHtml(a.text)}</span><span class="li-meta">${timeAgo(a.time)}</span></div>`).join("");
}

/* ----------------------------------------------------------------------
   CHARTS (SVG, no external libs)
   ---------------------------------------------------------------------- */
function svgEl(tag, attrs){
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for(const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
}

function renderTaskChart(){
  const svg = document.getElementById("taskChart");
  svg.innerHTML = "";
  const days = [];
  for(let i = 6; i >= 0; i--){
    const d = new Date(); d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0,10));
  }
  const counts = days.map(d => state.tasks.filter(t => t.status === "Completed" && t.dueDate === d).length);
  const max = Math.max(1, ...counts);
  const w = 560, h = 200, pad = 30, bw = (w - pad*2) / days.length;

  days.forEach((d, i) => {
    const barH = (counts[i] / max) * (h - 60);
    const x = pad + i * bw + bw*0.2;
    const y = h - 40 - barH;
    const rect = svgEl("rect", { x, y: h - 40, width: bw*0.6, height: 0, rx: 6, fill: "var(--brass)", opacity: 0.85 });
    svg.appendChild(rect);
    gsap.to(rect, { attr: { y, height: barH }, duration: .8, delay: i*0.06, ease: "power2.out" });

    const label = svgEl("text", { x: x + bw*0.3, y: h - 18, "text-anchor":"middle", fill:"var(--text-3)", "font-size":"10" });
    label.textContent = new Date(d + "T00:00:00").toLocaleDateString(undefined,{weekday:"short"});
    svg.appendChild(label);

    if(counts[i] > 0){
      const valLabel = svgEl("text", { x: x + bw*0.3, y: y - 6, "text-anchor":"middle", fill:"var(--text-2)", "font-size":"11", "font-weight":"600" });
      valLabel.textContent = counts[i];
      svg.appendChild(valLabel);
    }
  });
  const baseline = svgEl("line", { x1: pad, y1: h-40, x2: w-pad, y2: h-40, stroke: "var(--border)", "stroke-width": 1 });
  svg.appendChild(baseline);
}

function renderMoneyChart(){
  const svg = document.getElementById("moneyChart");
  svg.innerHTML = "";
  const months = [];
  for(let i = 5; i >= 0; i--){
    const d = new Date(); d.setMonth(d.getMonth() - i);
    months.push({ y: d.getFullYear(), m: d.getMonth(), label: d.toLocaleDateString(undefined,{month:"short"}) });
  }
  const incomeData = months.map(mo => state.income.filter(x => { const d = new Date(x.date+"T00:00:00"); return d.getFullYear()===mo.y && d.getMonth()===mo.m; }).reduce((s,x)=>s+Number(x.amount||0),0));
  const expenseData = months.map(mo => state.expenses.filter(x => { const d = new Date(x.date+"T00:00:00"); return d.getFullYear()===mo.y && d.getMonth()===mo.m; }).reduce((s,x)=>s+Number(x.amount||0),0));
  const max = Math.max(1, ...incomeData, ...expenseData);
  const w = 560, h = 200, pad = 30, groupW = (w - pad*2) / months.length;

  months.forEach((mo, i) => {
    const bw = groupW * 0.32;
    const x0 = pad + i * groupW + groupW*0.15;
    const incH = (incomeData[i]/max) * (h - 60);
    const expH = (expenseData[i]/max) * (h - 60);

    const rIn = svgEl("rect", { x: x0, y: h-40, width: bw, height:0, rx:5, fill:"var(--teal)" });
    const rEx = svgEl("rect", { x: x0 + bw + 6, y: h-40, width: bw, height:0, rx:5, fill:"var(--red)" });
    svg.appendChild(rIn); svg.appendChild(rEx);
    gsap.to(rIn, { attr:{ y: h-40-incH, height: incH }, duration:.8, delay: i*0.07, ease:"power2.out" });
    gsap.to(rEx, { attr:{ y: h-40-expH, height: expH }, duration:.8, delay: i*0.07+0.05, ease:"power2.out" });

    const label = svgEl("text", { x: x0 + bw + 3, y: h-18, "text-anchor":"middle", fill:"var(--text-3)", "font-size":"10" });
    label.textContent = mo.label;
    svg.appendChild(label);
  });
  const baseline = svgEl("line", { x1: pad, y1: h-40, x2: w-pad, y2: h-40, stroke:"var(--border)", "stroke-width":1 });
  svg.appendChild(baseline);

  const legend = svgEl("g", {});
  legend.innerHTML = `
    <rect x="${w-140}" y="6" width="9" height="9" rx="2" fill="var(--teal)"></rect>
    <text x="${w-126}" y="14" font-size="10" fill="var(--text-2)">Income</text>
    <rect x="${w-70}" y="6" width="9" height="9" rx="2" fill="var(--red)"></rect>
    <text x="${w-56}" y="14" font-size="10" fill="var(--text-2)">Expenses</text>`;
  svg.appendChild(legend);
}

/* ----------------------------------------------------------------------
   TASKS
   ---------------------------------------------------------------------- */
const CATS = ["Sales","HR","Accounts","Personal","Office"];
const PRIOS = ["High","Medium","Low"];
const STATUSES = ["Pending","In Progress","Completed"];

function taskFormHtml(t){
  t = t || { title:"", description:"", category:"Sales", priority:"Medium", dueDate:"", status:"Pending" };
  return `<form id="taskForm" class="form-grid">
    <div class="form-group full"><label>Title</label><input type="text" id="f_title" value="${escapeHtml(t.title)}" required placeholder="e.g. Follow up with supplier"></div>
    <div class="form-group full"><label>Description</label><textarea id="f_desc" rows="3" placeholder="Optional details…">${escapeHtml(t.description)}</textarea></div>
    <div class="form-group"><label>Category</label><select id="f_cat">${CATS.map(c=>`<option ${c===t.category?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="form-group"><label>Priority</label><select id="f_prio">${PRIOS.map(c=>`<option ${c===t.priority?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="form-group"><label>Due Date</label><input type="date" id="f_due" value="${t.dueDate||""}"></div>
    <div class="form-group"><label>Status</label><select id="f_status">${STATUSES.map(c=>`<option ${c===t.status?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="form-actions"><button type="button" class="btn btn-secondary" id="taskCancel">Cancel</button><button type="submit" class="btn btn-primary">${t.id?"Save Changes":"Create Task"}</button></div>
  </form>`;
}

function openTaskModal(id){
  const existing = id ? state.tasks.find(x=>x.id===id) : null;
  openModal(existing ? "Edit Task" : "New Task", taskFormHtml(existing), (body) => {
    body.querySelector("#taskCancel").addEventListener("click", closeModal);
    body.querySelector("#taskForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {
        title: body.querySelector("#f_title").value.trim(),
        description: body.querySelector("#f_desc").value.trim(),
        category: body.querySelector("#f_cat").value,
        priority: body.querySelector("#f_prio").value,
        dueDate: body.querySelector("#f_due").value,
        status: body.querySelector("#f_status").value
      };
      if(!data.title) return;
      if(existing){
        Object.assign(existing, data);
        logActivity(`Updated task "${data.title}"`);
        toast("Task updated", "success");
      } else {
        data.id = uid(); data.created = todayStr();
        state.tasks.unshift(data);
        logActivity(`Created task "${data.title}"`);
        toast("Task created", "success");
      }
      persist("tasks");
      closeModal();
      renderTasks();
      if(document.getElementById("page-dashboard").classList.contains("active")) renderDashboard();
    });
  });
}

function deleteTask(id){
  const t = state.tasks.find(x=>x.id===id);
  askConfirm("Delete task?", `"${t.title}" will be permanently removed.`, () => {
    state.tasks = state.tasks.filter(x=>x.id!==id);
    persist("tasks");
    logActivity(`Deleted task "${t.title}"`);
    toast("Task deleted", "success");
    renderTasks();
  });
}

function cycleTaskStatus(id){
  const t = state.tasks.find(x=>x.id===id);
  const i = STATUSES.indexOf(t.status);
  t.status = STATUSES[(i+1) % STATUSES.length];
  persist("tasks");
  renderTasks();
}

function taskCard(t){
  const overdue = isOverdue(t);
  const d = daysUntil(t.dueDate);
  const dueLabel = !t.dueDate ? "No due date" : overdue ? `${Math.abs(d)}d overdue` : d===0 ? "Due today" : `Due ${formatDate(t.dueDate)}`;
  const progress = t.status === "Completed" ? 100 : t.status === "In Progress" ? 50 : 8;
  return `<div class="item-card prio-${t.priority}" data-id="${t.id}">
    <div class="item-card-head">
      <h4>${escapeHtml(t.title)}</h4>
      <div class="card-actions">
        <button class="icon-btn act-edit" title="Edit"><svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="icon-btn act-delete" title="Delete"><svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
    </div>
    ${t.description ? `<p class="desc">${escapeHtml(t.description)}</p>` : ""}
    <div class="item-card-meta">
      <span class="badge badge-${t.priority}">${t.priority}</span>
      <span class="badge badge-cat">${t.category}</span>
      ${overdue ? `<span class="badge badge-overdue">Overdue</span>` : ""}
    </div>
    <div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>
    <div class="item-card-foot">
      <span class="due">${dueLabel}</span>
      <button class="badge badge-${t.status.replace(" ","")} act-cycle" style="border:none;cursor:pointer">${t.status}</button>
    </div>
  </div>`;
}

function emptyState(msg, sub){
  return `<div class="empty-state">
    <svg width="52" height="52" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" stroke-width="1.3"/><path d="M8 12h8M12 8v8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>
    <h4>${msg}</h4><p>${sub}</p>
  </div>`;
}

function renderTasks(){
  const grid = document.getElementById("taskGrid");
  const q = document.getElementById("taskSearch").value.toLowerCase();
  const fc = document.getElementById("taskFilterCategory").value;
  const fp = document.getElementById("taskFilterPriority").value;
  const fs = document.getElementById("taskFilterStatus").value;
  const sort = document.getElementById("taskSort").value;

  let list = state.tasks.filter(t =>
    (!q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)) &&
    (!fc || t.category === fc) && (!fp || t.priority === fp) && (!fs || t.status === fs)
  );

  const prioRank = { High:0, Medium:1, Low:2 };
  if(sort === "dueDate") list.sort((a,b)=> (a.dueDate||"9999").localeCompare(b.dueDate||"9999"));
  else if(sort === "priority") list.sort((a,b)=> prioRank[a.priority]-prioRank[b.priority]);
  else if(sort === "created") list.sort((a,b)=> (b.created||"").localeCompare(a.created||""));
  else if(sort === "title") list.sort((a,b)=> a.title.localeCompare(b.title));

  if(!list.length){
    grid.innerHTML = emptyState("No tasks found", state.tasks.length ? "Try adjusting your filters." : "Create your first task to get started.");
    return;
  }
  grid.innerHTML = list.map(taskCard).join("");
  gsap.fromTo(grid.children, { opacity:0, y:14 }, { opacity:1, y:0, duration:.35, stagger:.03, ease:"power2.out" });
}

document.getElementById("taskGrid").addEventListener("click", (e) => {
  const card = e.target.closest(".item-card"); if(!card) return;
  const id = card.dataset.id;
  if(e.target.closest(".act-edit")) openTaskModal(id);
  else if(e.target.closest(".act-delete")) deleteTask(id);
  else if(e.target.closest(".act-cycle")) cycleTaskStatus(id);
});

["taskSearch","taskFilterCategory","taskFilterPriority","taskFilterStatus","taskSort"].forEach(id => {
  document.getElementById(id).addEventListener("input", renderTasks);
  document.getElementById(id).addEventListener("change", renderTasks);
});
document.getElementById("addTaskBtn").addEventListener("click", () => openTaskModal());
document.getElementById("quickAddBtn").addEventListener("click", () => openTaskModal());

document.getElementById("quickTaskForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const titleEl = document.getElementById("quickTaskTitle");
  const title = titleEl.value.trim();
  if(!title) return;
  const priority = document.getElementById("quickTaskPriority").value;
  state.tasks.unshift({ id: uid(), title, description:"", category:"Office", priority, dueDate: todayStr(), status:"Pending", created: todayStr() });
  persist("tasks");
  logActivity(`Created task "${title}"`);
  toast("Task added", "success");
  titleEl.value = "";
  renderDashboard();
});

/* ----------------------------------------------------------------------
   HR — EMPLOYEES
   ---------------------------------------------------------------------- */
const DEPTS = ["Sales","HR","Accounts","Operations","Marketing","Tech","Support"];
const EMP_STATUSES = ["Active","On Leave","Terminated"];

function employeeFormHtml(e){
  e = e || { name:"", position:"", department:"Sales", phone:"", email:"", joiningDate:"", salary:"", status:"Active", notes:"" };
  return `<form id="empForm" class="form-grid">
    <div class="form-group"><label>Name</label><input type="text" id="f_name" value="${escapeHtml(e.name)}" required></div>
    <div class="form-group"><label>Position</label><input type="text" id="f_position" value="${escapeHtml(e.position)}" required></div>
    <div class="form-group"><label>Department</label><select id="f_dept">${DEPTS.map(d=>`<option ${d===e.department?"selected":""}>${d}</option>`).join("")}</select></div>
    <div class="form-group"><label>Status</label><select id="f_estatus">${EMP_STATUSES.map(d=>`<option ${d===e.status?"selected":""}>${d}</option>`).join("")}</select></div>
    <div class="form-group"><label>Phone</label><input type="text" id="f_phone" value="${escapeHtml(e.phone)}"></div>
    <div class="form-group"><label>Email</label><input type="email" id="f_email" value="${escapeHtml(e.email)}"></div>
    <div class="form-group"><label>Joining Date</label><input type="date" id="f_join" value="${e.joiningDate||""}"></div>
    <div class="form-group"><label>Salary</label><input type="number" step="0.01" id="f_salary" value="${e.salary||""}"></div>
    <div class="form-group full"><label>Notes</label><textarea id="f_enotes" rows="2">${escapeHtml(e.notes)}</textarea></div>
    <div class="form-actions"><button type="button" class="btn btn-secondary" id="empCancel">Cancel</button><button type="submit" class="btn btn-primary">${e.id?"Save Changes":"Add Employee"}</button></div>
  </form>`;
}

function openEmployeeModal(id){
  const existing = id ? state.employees.find(x=>x.id===id) : null;
  openModal(existing ? "Edit Employee" : "Add Employee", employeeFormHtml(existing), (body) => {
    body.querySelector("#empCancel").addEventListener("click", closeModal);
    body.querySelector("#empForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {
        name: body.querySelector("#f_name").value.trim(),
        position: body.querySelector("#f_position").value.trim(),
        department: body.querySelector("#f_dept").value,
        status: body.querySelector("#f_estatus").value,
        phone: body.querySelector("#f_phone").value.trim(),
        email: body.querySelector("#f_email").value.trim(),
        joiningDate: body.querySelector("#f_join").value,
        salary: body.querySelector("#f_salary").value,
        notes: body.querySelector("#f_enotes").value.trim()
      };
      if(!data.name) return;
      if(existing){ Object.assign(existing, data); logActivity(`Updated employee ${data.name}`); toast("Employee updated","success"); }
      else { data.id = uid(); state.employees.unshift(data); logActivity(`Added employee ${data.name}`); toast("Employee added","success"); }
      persist("employees"); closeModal(); renderEmployees();
      if(document.getElementById("page-dashboard").classList.contains("active")) renderDashboard();
    });
  });
}

function deleteEmployee(id){
  const e = state.employees.find(x=>x.id===id);
  askConfirm("Remove employee?", `${e.name} will be permanently removed.`, () => {
    state.employees = state.employees.filter(x=>x.id!==id);
    persist("employees"); logActivity(`Removed employee ${e.name}`); toast("Employee removed","success"); renderEmployees();
  });
}

function employeeCard(e){
  const initials = e.name.split(" ").map(w=>w[0]).slice(0,2).join("").toUpperCase();
  return `<div class="item-card" data-id="${e.id}" style="border-left-color: var(--blue)">
    <div class="item-card-head">
      <h4>${escapeHtml(e.name)}</h4>
      <div class="card-actions">
        <button class="icon-btn act-edit" title="Edit"><svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="icon-btn act-delete" title="Remove"><svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
    </div>
    <p class="desc">${escapeHtml(e.position)} · ${escapeHtml(e.department)}</p>
    <div class="item-card-meta">
      <span class="badge badge-cat">${e.email || "no email"}</span>
      <span class="badge badge-cat">${e.phone || "no phone"}</span>
    </div>
    <div class="item-card-foot">
      <span class="due">Joined ${e.joiningDate ? formatDate(e.joiningDate) : "—"}</span>
      <span class="badge ${e.status==='Active'?'badge-Completed':e.status==='On Leave'?'badge-Medium':'badge-overdue'}">${e.status}</span>
    </div>
  </div>`;
}

function renderEmployees(){
  const grid = document.getElementById("employeeGrid");
  const q = document.getElementById("employeeSearch").value.toLowerCase();
  const list = state.employees.filter(e => !q || e.name.toLowerCase().includes(q) || e.position.toLowerCase().includes(q) || e.department.toLowerCase().includes(q));
  if(!list.length){ grid.innerHTML = emptyState("No employees yet", state.employees.length ? "No matches for your search." : "Add your first team member."); return; }
  grid.innerHTML = list.map(employeeCard).join("");
  gsap.fromTo(grid.children, { opacity:0, y:14 }, { opacity:1, y:0, duration:.35, stagger:.03, ease:"power2.out" });
}
document.getElementById("employeeGrid").addEventListener("click", (e) => {
  const card = e.target.closest(".item-card"); if(!card) return;
  const id = card.dataset.id;
  if(e.target.closest(".act-edit")) openEmployeeModal(id);
  else if(e.target.closest(".act-delete")) deleteEmployee(id);
});
document.getElementById("addEmployeeBtn").addEventListener("click", () => openEmployeeModal());
document.getElementById("employeeSearch").addEventListener("input", renderEmployees);

/* ----------------------------------------------------------------------
   HR — RECRUITMENT (Kanban)
   ---------------------------------------------------------------------- */
const STAGES = ["Applied","Interview Scheduled","Selected","Rejected","Joined"];

function candidateFormHtml(c){
  c = c || { name:"", position:"", phone:"", email:"", stage:"Applied", notes:"" };
  return `<form id="candForm" class="form-grid">
    <div class="form-group"><label>Name</label><input type="text" id="f_cname" value="${escapeHtml(c.name)}" required></div>
    <div class="form-group"><label>Position Applied</label><input type="text" id="f_cposition" value="${escapeHtml(c.position)}" required></div>
    <div class="form-group"><label>Phone</label><input type="text" id="f_cphone" value="${escapeHtml(c.phone)}"></div>
    <div class="form-group"><label>Email</label><input type="email" id="f_cemail" value="${escapeHtml(c.email)}"></div>
    <div class="form-group full"><label>Stage</label><select id="f_cstage">${STAGES.map(s=>`<option ${s===c.stage?"selected":""}>${s}</option>`).join("")}</select></div>
    <div class="form-group full"><label>Notes</label><textarea id="f_cnotes" rows="2">${escapeHtml(c.notes)}</textarea></div>
    <div class="form-actions">
      ${c.id ? `<button type="button" class="btn btn-danger" id="candDelete" style="margin-right:auto">Delete</button>` : ""}
      <button type="button" class="btn btn-secondary" id="candCancel">Cancel</button><button type="submit" class="btn btn-primary">${c.id?"Save Changes":"Add Candidate"}</button></div>
  </form>`;
}

function openCandidateModal(id){
  const existing = id ? state.candidates.find(x=>x.id===id) : null;
  openModal(existing ? "Edit Candidate" : "Add Candidate", candidateFormHtml(existing), (body) => {
    body.querySelector("#candCancel").addEventListener("click", closeModal);
    if(existing){ body.querySelector("#candDelete").addEventListener("click", () => { closeModal(); deleteCandidate(existing.id); }); }
    body.querySelector("#candForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {
        name: body.querySelector("#f_cname").value.trim(),
        position: body.querySelector("#f_cposition").value.trim(),
        phone: body.querySelector("#f_cphone").value.trim(),
        email: body.querySelector("#f_cemail").value.trim(),
        stage: body.querySelector("#f_cstage").value,
        notes: body.querySelector("#f_cnotes").value.trim()
      };
      if(!data.name) return;
      if(existing){ Object.assign(existing, data); logActivity(`Updated candidate ${data.name}`); toast("Candidate updated","success"); }
      else { data.id = uid(); state.candidates.unshift(data); logActivity(`Added candidate ${data.name}`); toast("Candidate added","success"); }
      persist("candidates"); closeModal(); renderCandidates();
      if(document.getElementById("page-dashboard").classList.contains("active")) renderDashboard();
    });
  });
}

function deleteCandidate(id){
  const c = state.candidates.find(x=>x.id===id);
  askConfirm("Remove candidate?", `${c.name} will be permanently removed.`, () => {
    state.candidates = state.candidates.filter(x=>x.id!==id);
    persist("candidates"); toast("Candidate removed","success"); renderCandidates();
  });
}

function renderCandidates(){
  const board = document.getElementById("recruitmentKanban");
  const q = document.getElementById("candidateSearch").value.toLowerCase();
  const filtered = state.candidates.filter(c => !q || c.name.toLowerCase().includes(q) || c.position.toLowerCase().includes(q));
  board.innerHTML = STAGES.map(stage => {
    const items = filtered.filter(c => c.stage === stage);
    return `<div class="kanban-col">
      <div class="kanban-col-head"><span>${stage}</span><span class="kanban-count">${items.length}</span></div>
      ${items.map(c => `<div class="kanban-card" data-id="${c.id}">
        <strong>${escapeHtml(c.name)}</strong>
        <span>${escapeHtml(c.position)}</span>
        <div class="kc-meta">${c.email || c.phone || "no contact info"}</div>
      </div>`).join("") || `<div class="kc-meta" style="padding:8px 4px">No candidates</div>`}
    </div>`;
  }).join("");
  gsap.fromTo(board.querySelectorAll(".kanban-card"), { opacity:0, y:10 }, { opacity:1, y:0, duration:.3, stagger:.02, ease:"power2.out" });
}
document.getElementById("recruitmentKanban").addEventListener("click", (e) => {
  const card = e.target.closest(".kanban-card"); if(!card) return;
  openCandidateModal(card.dataset.id);
});
document.getElementById("addCandidateBtn").addEventListener("click", () => openCandidateModal());
document.getElementById("candidateSearch").addEventListener("input", renderCandidates);

/* ----------------------------------------------------------------------
   ACCOUNTS — INCOME & EXPENSE
   ---------------------------------------------------------------------- */
const INCOME_CATS = ["Sales Revenue","Services","Investments","Loans","Other"];
const EXPENSE_CATS = ["Salaries","Rent","Utilities","Marketing","Supplies","Travel","Other"];

function txnFormHtml(type, txn){
  const cats = type === "income" ? INCOME_CATS : EXPENSE_CATS;
  txn = txn || { date: todayStr(), category: cats[0], source:"", amount:"", description:"" };
  return `<form id="txnForm" class="form-grid">
    <div class="form-group"><label>Date</label><input type="date" id="f_date" value="${txn.date}" required></div>
    <div class="form-group"><label>Category</label><select id="f_tcat">${cats.map(c=>`<option ${c===txn.category?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="form-group"><label>${type==="income"?"Source":"Paid To"}</label><input type="text" id="f_source" value="${escapeHtml(txn.source)}" required></div>
    <div class="form-group"><label>Amount ($)</label><input type="number" step="0.01" min="0" id="f_amount" value="${txn.amount}" required></div>
    <div class="form-group full"><label>Description</label><textarea id="f_tdesc" rows="2">${escapeHtml(txn.description)}</textarea></div>
    <div class="form-actions">
      ${txn.id ? `<button type="button" class="btn btn-danger" id="txnDelete" style="margin-right:auto">Delete</button>` : ""}
      <button type="button" class="btn btn-secondary" id="txnCancel">Cancel</button>
      <button type="submit" class="btn btn-primary">${txn.id?"Save Changes":"Add "+(type==="income"?"Income":"Expense")}</button>
    </div>
  </form>`;
}

function openTxnModal(type, id){
  const list = type === "income" ? state.income : state.expenses;
  const existing = id ? list.find(x=>x.id===id) : null;
  openModal((existing?"Edit ":"Add ") + (type==="income"?"Income":"Expense"), txnFormHtml(type, existing), (body) => {
    body.querySelector("#txnCancel").addEventListener("click", closeModal);
    if(existing) body.querySelector("#txnDelete").addEventListener("click", () => { closeModal(); deleteTxn(type, existing.id); });
    body.querySelector("#txnForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {
        date: body.querySelector("#f_date").value,
        category: body.querySelector("#f_tcat").value,
        source: body.querySelector("#f_source").value.trim(),
        amount: parseFloat(body.querySelector("#f_amount").value) || 0,
        description: body.querySelector("#f_tdesc").value.trim()
      };
      if(!data.source || !data.date) return;
      if(existing){ Object.assign(existing, data); toast((type==="income"?"Income":"Expense")+" updated","success"); }
      else { data.id = uid(); list.unshift(data); toast((type==="income"?"Income":"Expense")+" added","success"); }
      persist(type === "income" ? "income" : "expenses");
      logActivity(`${existing?"Updated":"Added"} ${type} — ${data.source} (${formatCurrency(data.amount)})`);
      closeModal(); renderAccounts();
      if(document.getElementById("page-dashboard").classList.contains("active")) renderDashboard();
    });
  });
}

function deleteTxn(type, id){
  const list = type === "income" ? state.income : state.expenses;
  const txn = list.find(x=>x.id===id);
  askConfirm("Delete entry?", `This ${type} record will be permanently removed.`, () => {
    if(type === "income") state.income = state.income.filter(x=>x.id!==id);
    else state.expenses = state.expenses.filter(x=>x.id!==id);
    persist(type === "income" ? "income" : "expenses");
    toast("Entry deleted","success");
    renderAccounts();
  });
}

function renderTxnTable(type){
  const list = type === "income" ? state.income : state.expenses;
  const searchId = type === "income" ? "incomeSearch" : "expenseSearch";
  const q = document.getElementById(searchId).value.toLowerCase();
  const tbody = document.querySelector("#" + type + "Table tbody");
  const filtered = list.filter(x => !q || x.source.toLowerCase().includes(q) || x.category.toLowerCase().includes(q) || (x.description||"").toLowerCase().includes(q))
    .sort((a,b) => b.date.localeCompare(a.date));
  if(!filtered.length){
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state">${emptyState("No records yet","Add your first entry to see it here.")}</div></td></tr>`;
    return;
  }
  tbody.innerHTML = filtered.map(x => `<tr data-id="${x.id}">
    <td>${formatDate(x.date)}</td>
    <td>${escapeHtml(x.category)}</td>
    <td>${escapeHtml(x.source)}</td>
    <td class="muted">${escapeHtml(x.description || "—")}</td>
    <td class="${type==='income'?'amount-in':'amount-out'}">${type==='income'?'+':'-'}${formatCurrency(x.amount)}</td>
    <td><div class="row-actions">
      <button class="icon-btn act-edit" title="Edit"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button class="icon-btn act-delete" title="Delete"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div></td>
  </tr>`).join("");
}

function renderAccounts(){
  const totalIncome = state.income.reduce((s,x)=>s+Number(x.amount||0),0);
  const totalExpenses = state.expenses.reduce((s,x)=>s+Number(x.amount||0),0);
  const monthlyIncome = state.income.filter(x=>isCurrentMonth(x.date)).reduce((s,x)=>s+Number(x.amount||0),0);
  const monthlyExpenses = state.expenses.filter(x=>isCurrentMonth(x.date)).reduce((s,x)=>s+Number(x.amount||0),0);
  const balance = totalIncome - totalExpenses;

  const grid = document.getElementById("accountStatGrid");
  grid.innerHTML = [
    statCard("teal","money","Total Income", totalIncome, true),
    statCard("red","money","Total Expenses", totalExpenses, true),
    statCard(balance>=0?"blue":"red","money","Current Balance", balance, true),
    statCard("brass","money","This Month (Net)", monthlyIncome - monthlyExpenses, true)
  ].join("");
  grid.querySelectorAll(".stat-value").forEach(el => animateCounter(el, Number(el.dataset.target), true));
  gsap.fromTo(grid.children, { opacity:0, y:14 }, { opacity:1, y:0, duration:.4, stagger:.05, ease:"power2.out" });

  renderTxnTable("income");
  renderTxnTable("expense");
}

document.querySelector("#incomeTable tbody").addEventListener("click", (e) => {
  const row = e.target.closest("tr[data-id]"); if(!row) return;
  if(e.target.closest(".act-edit")) openTxnModal("income", row.dataset.id);
  else if(e.target.closest(".act-delete")) deleteTxn("income", row.dataset.id);
});
document.querySelector("#expenseTable tbody").addEventListener("click", (e) => {
  const row = e.target.closest("tr[data-id]"); if(!row) return;
  if(e.target.closest(".act-edit")) openTxnModal("expense", row.dataset.id);
  else if(e.target.closest(".act-delete")) deleteTxn("expense", row.dataset.id);
});
document.getElementById("addIncomeBtn").addEventListener("click", () => openTxnModal("income"));
document.getElementById("addExpenseBtn").addEventListener("click", () => openTxnModal("expense"));
document.getElementById("incomeSearch").addEventListener("input", () => renderTxnTable("income"));
document.getElementById("expenseSearch").addEventListener("input", () => renderTxnTable("expense"));

/* ----------------------------------------------------------------------
   NOTES
   ---------------------------------------------------------------------- */
function noteFormHtml(n){
  n = n || { title:"", content:"" };
  return `<form id="noteForm" class="form-grid">
    <div class="form-group full"><label>Title</label><input type="text" id="f_ntitle" value="${escapeHtml(n.title)}" required placeholder="Note title"></div>
    <div class="form-group full"><label>Content</label><textarea id="f_ncontent" rows="7" placeholder="Write your note…">${escapeHtml(n.content)}</textarea></div>
    <div class="form-actions">
      ${n.id ? `<button type="button" class="btn btn-danger" id="noteDelete" style="margin-right:auto">Delete</button>` : ""}
      <button type="button" class="btn btn-secondary" id="noteCancel">Cancel</button>
      <button type="submit" class="btn btn-primary">${n.id?"Save Changes":"Create Note"}</button>
    </div>
  </form>`;
}

function openNoteModal(id){
  const existing = id ? state.notes.find(x=>x.id===id) : null;
  openModal(existing ? "Edit Note" : "New Note", noteFormHtml(existing), (body) => {
    body.querySelector("#noteCancel").addEventListener("click", closeModal);
    if(existing) body.querySelector("#noteDelete").addEventListener("click", () => { closeModal(); deleteNote(existing.id); });
    body.querySelector("#noteForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = body.querySelector("#f_ntitle").value.trim();
      const content = body.querySelector("#f_ncontent").value.trim();
      if(!title) return;
      if(existing){ existing.title = title; existing.content = content; existing.updated = Date.now(); toast("Note updated","success"); }
      else { state.notes.unshift({ id: uid(), title, content, pinned:false, created: Date.now(), updated: Date.now() }); toast("Note created","success"); }
      persist("notes"); logActivity(`${existing?"Updated":"Created"} note "${title}"`);
      closeModal(); renderNotes();
      if(document.getElementById("page-dashboard").classList.contains("active")) renderDashboard();
    });
  });
}

function deleteNote(id){
  const n = state.notes.find(x=>x.id===id);
  askConfirm("Delete note?", `"${n.title || 'Untitled'}" will be permanently removed.`, () => {
    state.notes = state.notes.filter(x=>x.id!==id);
    persist("notes"); toast("Note deleted","success"); renderNotes();
  });
}

function togglePin(id){
  const n = state.notes.find(x=>x.id===id);
  n.pinned = !n.pinned;
  persist("notes"); renderNotes();
}

function noteCard(n){
  return `<div class="note-card ${n.pinned?'pinned':''}" data-id="${n.id}">
    <div class="note-card-head">
      <h4>${escapeHtml(n.title || "Untitled")}</h4>
      <button class="icon-btn pin-btn ${n.pinned?'active':''}" title="Pin"><svg width="14" height="14" viewBox="0 0 24 24" fill="${n.pinned?'currentColor':'none'}"><path d="M12 2l1.5 5.5L19 9l-5 3 1 6-3-3.5L9 18l1-6-5-3 5.5-1.5L12 2z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button>
    </div>
    <p>${escapeHtml(n.content) || '<span class="muted">No content</span>'}</p>
    <div class="note-card-foot">
      <span>Updated ${timeAgo(n.updated)}</span>
      <div class="card-actions">
        <button class="icon-btn act-edit" title="Edit"><svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="icon-btn act-delete" title="Delete"><svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
    </div>
  </div>`;
}

function renderNotes(){
  const grid = document.getElementById("notesGrid");
  const q = document.getElementById("noteSearch").value.toLowerCase();
  let list = state.notes.filter(n => !q || (n.title||"").toLowerCase().includes(q) || (n.content||"").toLowerCase().includes(q));
  list = [...list].sort((a,b) => (b.pinned - a.pinned) || (b.updated - a.updated));
  if(!list.length){ grid.innerHTML = emptyState("No notes found", state.notes.length ? "Try a different search." : "Create your first note."); return; }
  grid.innerHTML = list.map(noteCard).join("");
  gsap.fromTo(grid.children, { opacity:0, y:14 }, { opacity:1, y:0, duration:.35, stagger:.03, ease:"power2.out" });
}
document.getElementById("notesGrid").addEventListener("click", (e) => {
  const card = e.target.closest(".note-card"); if(!card) return;
  const id = card.dataset.id;
  if(e.target.closest(".act-edit")) openNoteModal(id);
  else if(e.target.closest(".act-delete")) deleteNote(id);
  else if(e.target.closest(".pin-btn")) togglePin(id);
});
document.getElementById("addNoteBtn").addEventListener("click", () => openNoteModal());
document.getElementById("noteSearch").addEventListener("input", renderNotes);

/* ----------------------------------------------------------------------
   SETTINGS
   ---------------------------------------------------------------------- */
function renderSettings(){
  let bytes = 0;
  Object.values(KEYS).forEach(k => { const v = localStorage.getItem(k); if(v) bytes += v.length; });
  const kb = (bytes/1024).toFixed(1);
  const pct = Math.min(100, (bytes / (5*1024*1024)) * 100);
  document.getElementById("storageBarFill").style.width = pct + "%";
  document.getElementById("storageText").textContent = `${kb} KB used across ${state.tasks.length + state.employees.length + state.candidates.length + state.income.length + state.expenses.length + state.notes.length} records.`;
}

function exportData(){
  const payload = {
    exportedAt: new Date().toISOString(),
    tasks: state.tasks, employees: state.employees, candidates: state.candidates,
    income: state.income, expenses: state.expenses, notes: state.notes
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `ledger-backup-${todayStr()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  toast("Backup downloaded", "success");
}

function importData(file){
  const reader = new FileReader();
  reader.onload = (e) => {
    try{
      const data = JSON.parse(e.target.result);
      if(data.tasks) state.tasks = data.tasks;
      if(data.employees) state.employees = data.employees;
      if(data.candidates) state.candidates = data.candidates;
      if(data.income) state.income = data.income;
      if(data.expenses) state.expenses = data.expenses;
      if(data.notes) state.notes = data.notes;
      ["tasks","employees","candidates","income","expenses","notes"].forEach(persist);
      toast("Data imported successfully", "success");
      logActivity("Imported data backup");
      renderPage(document.querySelector(".page.active").id.replace("page-",""));
    }catch(err){
      toast("Invalid backup file", "error");
    }
  };
  reader.readAsText(file);
}

function clearAllData(){
  askConfirm("Clear all data?", "This permanently erases every task, employee, transaction and note stored in this browser. This cannot be undone.", () => {
    state.tasks = []; state.employees = []; state.candidates = []; state.income = []; state.expenses = []; state.notes = []; state.activity = [];
    ["tasks","employees","candidates","income","expenses","notes","activity"].forEach(persist);
    toast("All data cleared", "success");
    renderPage(document.querySelector(".page.active").id.replace("page-",""));
  }, "Clear Everything");
}

document.getElementById("exportDataBtn").addEventListener("click", exportData);
document.getElementById("importDataInput").addEventListener("change", (e) => {
  if(e.target.files[0]) importData(e.target.files[0]);
  e.target.value = "";
});
document.getElementById("clearDataBtn").addEventListener("click", clearAllData);

/* ----------------------------------------------------------------------
   GLOBAL SEARCH
   ---------------------------------------------------------------------- */
const searchInput = document.getElementById("globalSearch");
const searchResults = document.getElementById("searchResults");

function runGlobalSearch(q){
  q = q.trim().toLowerCase();
  if(!q){ searchResults.classList.remove("show"); return; }

  const groups = [];
  const tasks = state.tasks.filter(t => t.title.toLowerCase().includes(q)).slice(0,4);
  if(tasks.length) groups.push({ label:"Tasks", items: tasks.map(t => ({ title:t.title, tag:t.status, action:() => { goToPage("tasks"); setTimeout(()=>openTaskModal(t.id),350); } })) });

  const emps = state.employees.filter(e => e.name.toLowerCase().includes(q) || e.position.toLowerCase().includes(q)).slice(0,4);
  if(emps.length) groups.push({ label:"Employees", items: emps.map(e => ({ title:e.name, tag:e.position, action:() => { goToPage("hr"); setTimeout(()=>openEmployeeModal(e.id),350); } })) });

  const cands = state.candidates.filter(c => c.name.toLowerCase().includes(q)).slice(0,4);
  if(cands.length) groups.push({ label:"Candidates", items: cands.map(c => ({ title:c.name, tag:c.stage, action:() => { goToPage("hr"); setTimeout(()=>{ document.querySelector('[data-subtab="recruitment"]').click(); openCandidateModal(c.id); },350); } })) });

  const inc = state.income.filter(x => x.source.toLowerCase().includes(q) || x.category.toLowerCase().includes(q)).slice(0,3);
  const exp = state.expenses.filter(x => x.source.toLowerCase().includes(q) || x.category.toLowerCase().includes(q)).slice(0,3);
  const accItems = [...inc.map(x=>({title:x.source, tag:formatCurrency(x.amount), action:()=>{goToPage("accounts"); setTimeout(()=>openTxnModal("income",x.id),350);}})),
                     ...exp.map(x=>({title:x.source, tag:formatCurrency(x.amount), action:()=>{goToPage("accounts"); setTimeout(()=>{document.querySelector('[data-subtab="expense"]').click(); openTxnModal("expense",x.id);},350);}}))];
  if(accItems.length) groups.push({ label:"Accounts", items: accItems });

  const notes = state.notes.filter(n => (n.title||"").toLowerCase().includes(q) || (n.content||"").toLowerCase().includes(q)).slice(0,4);
  if(notes.length) groups.push({ label:"Notes", items: notes.map(n => ({ title:n.title||"Untitled", tag:"note", action:() => { goToPage("notes"); setTimeout(()=>openNoteModal(n.id),350); } })) });

  if(!groups.length){
    searchResults.innerHTML = `<div class="search-empty">No results for "${escapeHtml(q)}"</div>`;
  } else {
    searchResults.innerHTML = groups.map(g => `
      <div class="search-group-label">${g.label}</div>
      ${g.items.map((it,i) => `<div class="search-result-item" data-group="${g.label}" data-idx="${i}"><span>${escapeHtml(it.title)}</span><span class="srtag">${escapeHtml(it.tag)}</span></div>`).join("")}
    `).join("");
    searchResults.__groups = groups;
  }
  searchResults.classList.add("show");
}

searchInput.addEventListener("input", () => runGlobalSearch(searchInput.value));
searchInput.addEventListener("focus", () => { if(searchInput.value) runGlobalSearch(searchInput.value); });
searchResults.addEventListener("click", (e) => {
  const item = e.target.closest(".search-result-item"); if(!item) return;
  const groups = searchResults.__groups || [];
  const g = groups.find(x => x.label === item.dataset.group);
  if(g && g.items[item.dataset.idx]){
    g.items[item.dataset.idx].action();
    searchInput.value = ""; searchResults.classList.remove("show");
  }
});
document.addEventListener("click", (e) => {
  if(!e.target.closest(".topbar-search")) searchResults.classList.remove("show");
});

/* Keyboard shortcuts */
document.addEventListener("keydown", (e) => {
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"){
    e.preventDefault(); searchInput.focus();
  }
});

/* ----------------------------------------------------------------------
   SPLASH SEQUENCE & INIT
   ---------------------------------------------------------------------- */
function runSplashAndInit(){
  const tl = gsap.timeline({ onComplete: () => {
    const splash = document.getElementById("splash");
    gsap.to(splash, { opacity: 0, duration: .5, ease:"power2.inOut", onComplete: () => splash.remove() });
    initApp();
  }});
  tl.to(".splash-mark", { opacity:1, scale:1, duration:.5, ease:"back.out(2)" })
    .to(".splash-word", { opacity:1, duration:.4 }, "-=.2")
    .to(".splash-bar", { opacity:1, duration:.2 }, "-=.2")
    .to(".splash-bar-fill", { width:"100%", duration:.7, ease:"power1.inOut" });
}

function initApp(){
  applyTheme(state.settings.theme);
  if(state.settings.sidebarCollapsed) sidebar.classList.add("collapsed");

  // Sidebar stagger entrance
  gsap.fromTo(".nav-item", { opacity:0, x:-14 }, { opacity:1, x:0, duration:.4, stagger:.06, ease:"power2.out", delay:.1 });
  gsap.fromTo(".brand", { opacity:0, y:-6 }, { opacity:1, y:0, duration:.4, ease:"power2.out" });

  moveIndicator(navItems[0]);
  goToPage("dashboard", { instant:true });
  renderSettings();
}

runSplashAndInit();

})();
