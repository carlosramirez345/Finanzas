import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

// Estado inicial (sin Baubap ni Kueski)
const DEFAULT_STATE = {
  personalIncome: 10000,
  fixedPayments: [
    { id: "f1", name: "Tarjeta de Crédito Nu", amount: 1000, due: "28 dic", category: "Crédito", trial: false, paid: false },
    { id: "f2", name: "PayJoy", amount: 135, due: "Semanal / quincenal", category: "Crédito", trial: false, paid: true },
    { id: "f3", name: "Google One / AI Pro (5 TB)", amount: 99, due: "Día 4", category: "Suscripción", trial: false, paid: true },
    { id: "f4", name: "Bait Pospago", amount: 250, due: "Día 16", category: "Servicio", trial: false, paid: false },
    { id: "f5", name: "Megacable", amount: 500, due: "Inicio de mes", category: "Servicio", trial: false, paid: false },
    { id: "f6", name: "Planet Fitness Torrecillas", amount: 450, due: "Mensual", category: "Membresía", trial: false, paid: false },
    { id: "f7", name: "HBO Max", amount: 149, due: "Pago pendiente", category: "Suscripción", trial: false, paid: false },
    { id: "f8", name: "WhatsApp Plus", amount: 29, due: "9 ene 2027", category: "Suscripción", trial: true, paid: false },
    { id: "f9", name: "Apple Music", amount: 139, due: "22 ene 2027", category: "Suscripción", trial: true, paid: false }
  ],
  dailyExpenses: [
    { id: "d1", name: "Desayuno / café", amount: 145, category: "Comida", date: "Hoy" }
  ],
  agencyReservePct: 15,
  agencyProjects: [
    { id: "p1", client: "Sitio web + panel cliente", amount: 6500, paid: true },
    { id: "p2", client: "Identidad visual y redes", amount: 3800, paid: false }
  ],
  agencyExpenses: [
    { id: "e1", name: "Dominio y herramientas", amount: 450 }
  ]
};

const STORAGE_KEY = "mcc_finanzas_v1";
let state = loadLocalState();
let currentUser = null;
let db = null;
let auth = null;
let firestoreApi = null;
let authApi = null;

// Utilidades
const fmt = (n) => "$" + Number(n || 0).toLocaleString("es-MX", { maximumFractionDigits: 0 });
const uid = () => "id_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
}

function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

async function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

  // Si hay sesión en Firebase, sincroniza ambos documentos
  if (db && currentUser && firestoreApi) {
    try {
      const { doc, setDoc } = firestoreApi;
      await setDoc(doc(db, "usuarios", currentUser.uid, "finanzas", "personal"), {
        personalIncome: state.personalIncome,
        fixedPayments: state.fixedPayments,
        dailyExpenses: state.dailyExpenses,
        updatedAt: Date.now()
      }, { merge: true });

      await setDoc(doc(db, "agencia", "mango_con_chile"), {
        agencyReservePct: state.agencyReservePct,
        agencyProjects: state.agencyProjects,
        agencyExpenses: state.agencyExpenses,
        updatedAt: Date.now()
      }, { merge: true });
    } catch (err) {
      console.warn("Error al sincronizar con Firestore:", err.message);
    }
  }
}

// Renderizado Personal
function renderPersonal() {
  const incomeInput = document.getElementById("personal-income-input");
  incomeInput.value = state.personalIncome;

  const fixedTotal = state.fixedPayments.reduce((acc, i) => acc + Number(i.amount), 0);
  const fixedPending = state.fixedPayments.filter((i) => !i.paid).length;
  const dailyTotal = state.dailyExpenses.reduce((acc, i) => acc + Number(i.amount), 0);
  const balance = state.personalIncome - fixedTotal - dailyTotal;
  const pct = state.personalIncome > 0 ? Math.round((balance / state.personalIncome) * 100) : 0;

  document.getElementById("kpi-fixed").textContent = fmt(fixedTotal);
  document.getElementById("kpi-fixed-pending").textContent = `${fixedPending} pendientes`;
  document.getElementById("kpi-daily").textContent = fmt(dailyTotal);
  document.getElementById("kpi-daily-count").textContent = `${state.dailyExpenses.length} registros`;
  document.getElementById("kpi-balance").textContent = fmt(balance);
  document.getElementById("kpi-savings-rate").textContent = `${pct}% disponible`;
  document.getElementById("fixed-badge").textContent = `${state.fixedPayments.length} pagos`;

  // Lista de pagos fijos
  const fixedList = document.getElementById("fixed-list");
  if (!state.fixedPayments.length) {
    fixedList.innerHTML = `<div class="empty-state">No hay pagos fijos registrados todavía.</div>`;
  } else {
    fixedList.innerHTML = state.fixedPayments.map((item) => `
      <div class="item-row ${item.paid ? "paid" : ""}">
        <div class="item-left">
          <button type="button" class="check-btn ${item.paid ? "checked" : ""}" data-toggle-fixed="${item.id}" aria-label="Marcar pagado">
            ${item.paid ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>` : ""}
          </button>
          <div class="item-info">
            <div class="item-name">
              <span>${escapeHtml(item.name)}</span>
              ${item.trial ? `<span class="pill pill-trial">Prueba gratis</span>` : ""}
              ${item.paid ? `<span class="pill pill-paid">Pagado</span>` : ""}
            </div>
            <div class="item-meta">${escapeHtml(item.category)} · Vence: ${escapeHtml(item.due)}</div>
          </div>
        </div>
        <div class="item-right">
          <span class="amount">${fmt(item.amount)}</span>
          <button type="button" class="icon-btn" data-del-fixed="${item.id}" aria-label="Eliminar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
          </button>
        </div>
      </div>
    `).join("");
  }

  // Lista de gastos diarios
  const dailyList = document.getElementById("daily-list");
  if (!state.dailyExpenses.length) {
    dailyList.innerHTML = `<div class="empty-state">Aún no registras gastos diarios.</div>`;
  } else {
    dailyList.innerHTML = state.dailyExpenses.map((item) => `
      <div class="item-row">
        <div class="item-info">
          <div class="item-name">${escapeHtml(item.name)}</div>
          <div class="item-meta">${escapeHtml(item.category)} · ${escapeHtml(item.date)}</div>
        </div>
        <div class="item-right">
          <span class="amount">${fmt(item.amount)}</span>
          <button type="button" class="icon-btn" data-del-daily="${item.id}" aria-label="Eliminar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      </div>
    `).join("");
  }
}

// Renderizado Agencia (Mango con Chile)
function renderAgency() {
  const paidIncome = state.agencyProjects.filter((p) => p.paid).reduce((a, p) => a + Number(p.amount), 0);
  const pendingIncome = state.agencyProjects.filter((p) => !p.paid).reduce((a, p) => a + Number(p.amount), 0);
  const expenses = state.agencyExpenses.reduce((a, e) => a + Number(e.amount), 0);
  const net = Math.max(0, paidIncome - expenses);
  const reserve = Math.round(net * (state.agencyReservePct / 100));
  const distributable = Math.max(0, net - reserve);
  const eachPartner = distributable / 2;

  document.getElementById("ag-income").textContent = fmt(paidIncome);
  document.getElementById("ag-pending-income").textContent = `${fmt(pendingIncome)} por cobrar`;
  document.getElementById("ag-expenses").textContent = fmt(expenses);
  document.getElementById("ag-reserve").textContent = fmt(reserve);
  document.getElementById("ag-reserve-pct-label").textContent = `${state.agencyReservePct}% de utilidad`;
  document.getElementById("ag-distributable").textContent = fmt(distributable);
  document.getElementById("ag-projects-badge").textContent = `${state.agencyProjects.length} proyectos`;

  document.getElementById("reserve-slider").value = state.agencyReservePct;
  document.getElementById("reserve-val").textContent = `${state.agencyReservePct}%`;
  document.getElementById("split-carlos").textContent = fmt(eachPartner);
  document.getElementById("split-miguel").textContent = fmt(eachPartner);

  const projList = document.getElementById("projects-list");
  if (!state.agencyProjects.length) {
    projList.innerHTML = `<div class="empty-state">Sin proyectos registrados.</div>`;
  } else {
    projList.innerHTML = state.agencyProjects.map((p) => `
      <div class="item-row">
        <div class="item-left">
          <button type="button" class="check-btn ${p.paid ? "checked" : ""}" data-toggle-proj="${p.id}" aria-label="Cambiar estatus de cobro">
            ${p.paid ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>` : ""}
          </button>
          <div class="item-info">
            <div class="item-name">
              <span>${escapeHtml(p.client)}</span>
              <span class="pill ${p.paid ? "pill-paid" : "pill-trial"}">${p.paid ? "Cobrado" : "Por cobrar"}</span>
            </div>
          </div>
        </div>
        <div class="item-right">
          <span class="amount">${fmt(p.amount)}</span>
          <button type="button" class="icon-btn" data-del-proj="${p.id}" aria-label="Eliminar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      </div>
    `).join("");
  }

  const expList = document.getElementById("ag-expenses-list");
  if (!state.agencyExpenses.length) {
    expList.innerHTML = `<div class="empty-state">Sin gastos operativos este mes.</div>`;
  } else {
    expList.innerHTML = state.agencyExpenses.map((e) => `
      <div class="item-row">
        <div class="item-info">
          <div class="item-name">${escapeHtml(e.name)}</div>
        </div>
        <div class="item-right">
          <span class="amount">${fmt(e.amount)}</span>
          <button type="button" class="icon-btn" data-del-agexp="${e.id}" aria-label="Eliminar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      </div>
    `).join("");
  }
}

function renderAll() {
  renderPersonal();
  renderAgency();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

// Eventos UI
document.querySelectorAll(".segmented button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".segmented button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const target = btn.dataset.view;
    document.querySelectorAll(".view-section").forEach((sec) => sec.classList.remove("active"));
    document.getElementById(`view-${target}`).classList.add("active");
  });
});

document.getElementById("personal-income-input").addEventListener("input", (e) => {
  state.personalIncome = Math.max(0, Number(e.target.value) || 0);
  renderPersonal();
  persistState();
});

document.getElementById("fixed-form").addEventListener("submit", (e) => {
  e.preventDefault();
  state.fixedPayments.unshift({
    id: uid(),
    name: document.getElementById("fixed-name").value.trim(),
    amount: Number(document.getElementById("fixed-amount").value) || 0,
    due: document.getElementById("fixed-due").value.trim(),
    category: document.getElementById("fixed-cat").value,
    trial: document.getElementById("fixed-trial").checked,
    paid: false
  });
  e.target.reset();
  renderPersonal();
  persistState();
  showToast("Pago fijo agregado");
});

document.getElementById("daily-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const today = new Date().toLocaleDateString("es-MX", { day: "numeric", month: "short" });
  state.dailyExpenses.unshift({
    id: uid(),
    name: document.getElementById("daily-name").value.trim(),
    amount: Number(document.getElementById("daily-amount").value) || 0,
    category: document.getElementById("daily-cat").value,
    date: today
  });
  e.target.reset();
  renderPersonal();
  persistState();
  showToast("Gasto registrado");
});

document.getElementById("project-form").addEventListener("submit", (e) => {
  e.preventDefault();
  state.agencyProjects.unshift({
    id: uid(),
    client: document.getElementById("proj-client").value.trim(),
    amount: Number(document.getElementById("proj-amount").value) || 0,
    paid: document.getElementById("proj-paid").checked
  });
  e.target.reset();
  document.getElementById("proj-paid").checked = true;
  renderAgency();
  persistState();
  showToast("Proyecto agregado a Mango con Chile");
});

document.getElementById("ag-expense-form").addEventListener("submit", (e) => {
  e.preventDefault();
  state.agencyExpenses.unshift({
    id: uid(),
    name: document.getElementById("ag-exp-name").value.trim(),
    amount: Number(document.getElementById("ag-exp-amount").value) || 0
  });
  e.target.reset();
  renderAgency();
  persistState();
  showToast("Gasto operativo registrado");
});

document.getElementById("reserve-slider").addEventListener("input", (e) => {
  state.agencyReservePct = Number(e.target.value);
  renderAgency();
  persistState();
});

// Delegación de clics para listas
document.addEventListener("click", (e) => {
  const tFixed = e.target.closest("[data-toggle-fixed]");
  if (tFixed) {
    const item = state.fixedPayments.find((i) => i.id === tFixed.dataset.toggleFixed);
    if (item) { item.paid = !item.paid; renderPersonal(); persistState(); }
    return;
  }

  const dFixed = e.target.closest("[data-del-fixed]");
  if (dFixed) {
    state.fixedPayments = state.fixedPayments.filter((i) => i.id !== dFixed.dataset.delFixed);
    renderPersonal(); persistState(); showToast("Pago eliminado");
    return;
  }

  const dDaily = e.target.closest("[data-del-daily]");
  if (dDaily) {
    state.dailyExpenses = state.dailyExpenses.filter((i) => i.id !== dDaily.dataset.delDaily);
    renderPersonal(); persistState();
    return;
  }

  const tProj = e.target.closest("[data-toggle-proj]");
  if (tProj) {
    const p = state.agencyProjects.find((i) => i.id === tProj.dataset.toggleProj);
    if (p) { p.paid = !p.paid; renderAgency(); persistState(); }
    return;
  }

  const dProj = e.target.closest("[data-del-proj]");
  if (dProj) {
    state.agencyProjects = state.agencyProjects.filter((i) => i.id !== dProj.dataset.delProj);
    renderAgency(); persistState();
    return;
  }

  const dAgExp = e.target.closest("[data-del-agexp]");
  if (dAgExp) {
    state.agencyExpenses = state.agencyExpenses.filter((i) => i.id !== dAgExp.dataset.delAgexp);
    renderAgency(); persistState();
  }
});

// Exportar respaldo JSON
document.getElementById("export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mango-con-chile-finanzas-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Respaldo JSON descargado");
});

// Integración opcional con Firebase (carga dinámica solo si ya pegaste tu config)
async function initFirebase() {
  const authBtn = document.getElementById("auth-btn");
  const authLabel = document.getElementById("auth-label");
  const syncDot = document.getElementById("sync-dot");

  if (!isFirebaseConfigured()) {
    authBtn.addEventListener("click", () => {
      showToast("Pega tu firebaseConfig en firebase-config.js para activar la nube");
    });
    return;
  }

  try {
    const [{ initializeApp }, authMod, fsMod] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js")
    ]);

    authApi = authMod;
    firestoreApi = fsMod;
    const app = initializeApp(firebaseConfig);
    auth = authMod.getAuth(app);
    db = fsMod.getFirestore(app);
    const provider = new authMod.GoogleAuthProvider();

    authLabel.textContent = "Conectar Google";

    authBtn.addEventListener("click", async () => {
      if (currentUser) {
        await authMod.signOut(auth);
        showToast("Sesión cerrada");
      } else {
        await authMod.signInWithPopup(auth, provider);
      }
    });

    authMod.onAuthStateChanged(auth, (user) => {
      currentUser = user;
      if (!user) {
        syncDot.classList.remove("online");
        authLabel.textContent = "Conectar Google";
        return;
      }

      syncDot.classList.add("online");
      authLabel.textContent = user.displayName ? user.displayName.split(" ")[0] : "Conectado";
      showToast("Sincronizado con Firebase");

      // Escuchar cambios en tiempo real (Personal)
      fsMod.onSnapshot(fsMod.doc(db, "usuarios", user.uid, "finanzas", "personal"), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          state.personalIncome = data.personalIncome ?? state.personalIncome;
          state.fixedPayments = data.fixedPayments ?? state.fixedPayments;
          state.dailyExpenses = data.dailyExpenses ?? state.dailyExpenses;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          renderPersonal();
        }
      });

      // Escuchar cambios en tiempo real (Agencia)
      fsMod.onSnapshot(fsMod.doc(db, "agencia", "mango_con_chile"), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          state.agencyReservePct = data.agencyReservePct ?? state.agencyReservePct;
          state.agencyProjects = data.agencyProjects ?? state.agencyProjects;
          state.agencyExpenses = data.agencyExpenses ?? state.agencyExpenses;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          renderAgency();
        }
      });
    });
  } catch (err) {
    console.error("Error inicializando Firebase:", err);
    showToast("No se pudo conectar Firebase; usando modo local");
  }
}

// Fecha en encabezado
document.getElementById("subtitle-date").textContent =
  new Date().toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

renderAll();
initFirebase();
