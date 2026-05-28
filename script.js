/* ============================
   FLUXO — FINANÇAS PESSOAIS
   app.js — Lógica Principal
   ============================ */

// ──────────────────────────────
// CATEGORIAS
// ──────────────────────────────
const CATEGORIES = [
  { id: 'alimentacao',   label: 'Alimentação',     icon: '🍔', color: '#f7c36a' },
  { id: 'transporte',    label: 'Transporte',       icon: '🚗', color: '#7c6af7' },
  { id: 'moradia',       label: 'Moradia',          icon: '🏠', color: '#56cfb2' },
  { id: 'saude',         label: 'Saúde',            icon: '💊', color: '#f06070' },
  { id: 'lazer',         label: 'Lazer',            icon: '🎮', color: '#a78bfa' },
  { id: 'educacao',      label: 'Educação',         icon: '📚', color: '#60a5fa' },
  { id: 'compras',       label: 'Compras',          icon: '🛍️', color: '#fb923c' },
  { id: 'assinaturas',   label: 'Assinaturas',      icon: '📱', color: '#34d399' },
  { id: 'investimentos', label: 'Investimentos',    icon: '📈', color: '#22d3ee' },
  { id: 'salario',       label: 'Salário',          icon: '💰', color: '#4ade80' },
  { id: 'freelance',     label: 'Freelance',        icon: '💼', color: '#fbbf24' },
  { id: 'outros',        label: 'Outros',           icon: '📦', color: '#9ca3af' },
];

function getCat(id) {
  return CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

// ──────────────────────────────
// DB (localStorage)
// ──────────────────────────────
const DB = {
  getUsers: () => JSON.parse(localStorage.getItem('fluxo_users') || '{}'),
  saveUsers: (u) => localStorage.setItem('fluxo_users', JSON.stringify(u)),

  getCurrentUser: () => JSON.parse(localStorage.getItem('fluxo_current') || 'null'),
  setCurrentUser: (u) => localStorage.setItem('fluxo_current', JSON.stringify(u)),
  clearCurrentUser: () => localStorage.removeItem('fluxo_current'),

  getUserData: (email) => JSON.parse(localStorage.getItem(`fluxo_data_${email}`) || '{"transactions":[],"limit":null,"catLimits":{}}'),
  saveUserData: (email, data) => localStorage.setItem(`fluxo_data_${email}`, JSON.stringify(data)),
};

// ──────────────────────────────
// STATE
// ──────────────────────────────
let state = {
  user: null,
  data: null,
  editingId: null,
  activePage: 'dashboard',
  chartCat: null,
  chartMonthly: null,
};

// ──────────────────────────────
// UTILS
// ──────────────────────────────
const fmt = (n) => 'R$ ' + Math.abs(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const today = () => new Date().toISOString().slice(0, 10);
const currentMonth = () => new Date().toISOString().slice(0, 7);

function showToast(msg, duration = 2800) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), duration);
}

// ──────────────────────────────
// AUTH
// ──────────────────────────────
function setupAuth() {
  // Seed demo user
  const users = DB.getUsers();
  if (!users['demo@fluxo.com']) {
    users['demo@fluxo.com'] = { name: 'Demo User', password: '123456' };
    DB.saveUsers(users);
    // Seed demo data
    const demoData = {
      transactions: [
        { id: uid(), type: 'receita', desc: 'Salário', value: 5000, cat: 'salario', date: currentMonth() + '-05' },
        { id: uid(), type: 'despesa', desc: 'iFood', value: 320.50, cat: 'alimentacao', date: currentMonth() + '-08' },
        { id: uid(), type: 'despesa', desc: 'Uber', value: 180, cat: 'transporte', date: currentMonth() + '-10' },
        { id: uid(), type: 'despesa', desc: 'Netflix', value: 55.90, cat: 'assinaturas', date: currentMonth() + '-01' },
        { id: uid(), type: 'despesa', desc: 'Supermercado', value: 650, cat: 'alimentacao', date: currentMonth() + '-12' },
        { id: uid(), type: 'despesa', desc: 'Academia', value: 99, cat: 'saude', date: currentMonth() + '-01' },
        { id: uid(), type: 'despesa', desc: 'Aluguel', value: 1400, cat: 'moradia', date: currentMonth() + '-05' },
        { id: uid(), type: 'receita', desc: 'Freelance Design', value: 1200, cat: 'freelance', date: currentMonth() + '-14' },
        { id: uid(), type: 'despesa', desc: 'Farmácia', value: 85.40, cat: 'saude', date: currentMonth() + '-11' },
        { id: uid(), type: 'despesa', desc: 'Spotify', value: 21.90, cat: 'assinaturas', date: currentMonth() + '-01' },
      ],
      limit: 3500,
      catLimits: { alimentacao: 800, transporte: 300 }
    };
    DB.saveUserData('demo@fluxo.com', demoData);
  }

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  // Login
  document.getElementById('btn-login').addEventListener('click', () => {
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const pass = document.getElementById('login-password').value;
    const err = document.getElementById('login-error');
    const users = DB.getUsers();
    if (!users[email]) { err.textContent = 'E-mail não encontrado.'; return; }
    if (users[email].password !== pass) { err.textContent = 'Senha incorreta.'; return; }
    err.textContent = '';
    DB.setCurrentUser({ email, name: users[email].name });
    launchApp();
  });

  // Register
  document.getElementById('btn-register').addEventListener('click', () => {
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const pass = document.getElementById('reg-password').value;
    const err = document.getElementById('reg-error');
    if (!name) { err.textContent = 'Informe seu nome.'; return; }
    if (!email || !/\S+@\S+\.\S+/.test(email)) { err.textContent = 'E-mail inválido.'; return; }
    if (pass.length < 6) { err.textContent = 'Senha mínimo 6 caracteres.'; return; }
    const users = DB.getUsers();
    if (users[email]) { err.textContent = 'E-mail já cadastrado.'; return; }
    users[email] = { name, password: pass };
    DB.saveUsers(users);
    DB.setCurrentUser({ email, name });
    err.textContent = '';
    DB.saveUserData(email, { transactions: [], limit: null, catLimits: {} });
    launchApp();
  });

  // Enter key
  ['login-email', 'login-password'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('btn-login').click(); });
  });
}

function launchApp() {
  state.user = DB.getCurrentUser();
  state.data = DB.getUserData(state.user.email);
  document.getElementById('auth-screen').classList.remove('active');
  document.getElementById('app-screen').classList.add('active');
  document.getElementById('app-screen').style.display = 'flex';
  document.getElementById('auth-screen').style.display = 'none';

  // Set user info
  document.getElementById('user-name-display').textContent = state.user.name;
  document.getElementById('user-email-display').textContent = state.user.email;
  document.getElementById('user-avatar').textContent = state.user.name[0].toUpperCase();

  setupApp();
  navigateTo('dashboard');
}

// ──────────────────────────────
// APP SETUP
// ──────────────────────────────
function setupApp() {
  // Sidebar
  const sidebar = document.getElementById('sidebar');
  const hamburger = document.getElementById('hamburger');
  const overlay = document.getElementById('overlay');
  const closeBtn = document.getElementById('sidebar-close');

  hamburger.addEventListener('click', () => {
    sidebar.classList.add('open');
    overlay.classList.add('active');
  });
  [overlay, closeBtn].forEach(el => {
    el.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  });

  // Nav
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      navigateTo(item.dataset.page);
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  });

  // Logout
  document.getElementById('btn-logout').addEventListener('click', () => {
    DB.clearCurrentUser();
    location.reload();
  });

  // Add button
  document.getElementById('btn-add-top').addEventListener('click', openModal);

  // Modal
  setupModal();

  // Limits page
  setupLimitsPage();

  // Open Finance
  setupOpenFinance();

  // Filters
  setupFilters();

  // Set default month filter
  document.getElementById('filter-month').value = currentMonth();
}

function navigateTo(page) {
  state.activePage = page;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  document.querySelector(`[data-page="${page}"]`)?.classList.add('active');

  const titles = { dashboard: 'Dashboard', transactions: 'Transações', analytics: 'Análise', limits: 'Limites', openfinance: 'Open Finance' };
  document.getElementById('page-title').textContent = titles[page] || page;

  renderPage(page);
}

function saveData() {
  DB.saveUserData(state.user.email, state.data);
}

// ──────────────────────────────
// RENDER DASHBOARD
// ──────────────────────────────
function renderPage(page) {
  checkAlerts();
  if (page === 'dashboard') renderDashboard();
  else if (page === 'transactions') renderTransactions();
  else if (page === 'analytics') renderAnalytics();
  else if (page === 'limits') renderLimits();
}

function getMonthTransactions(month) {
  month = month || currentMonth();
  return state.data.transactions.filter(t => t.date.startsWith(month));
}

function renderDashboard() {
  const month = currentMonth();
  const txs = getMonthTransactions(month);
  const receitas = txs.filter(t => t.type === 'receita').reduce((s, t) => s + t.value, 0);
  const despesas = txs.filter(t => t.type === 'despesa').reduce((s, t) => s + t.value, 0);
  const saldo = receitas - despesas;

  document.getElementById('saldo-total').textContent = fmt(saldo);
  document.getElementById('saldo-total').style.color = saldo >= 0 ? 'var(--green)' : 'var(--red)';
  document.getElementById('total-receitas').textContent = fmt(receitas);
  document.getElementById('total-despesas').textContent = fmt(despesas);

  // Progress bar / limit
  const limit = state.data.limit;
  if (limit) {
    const pct = Math.min((despesas / limit) * 100, 100);
    document.getElementById('limite-usado-pct').textContent = Math.round(pct) + '%';
    document.getElementById('limite-sub').textContent = `${fmt(despesas)} de ${fmt(limit)}`;
    const bar = document.getElementById('progress-bar');
    bar.style.width = pct + '%';
    bar.className = 'progress-bar' + (pct >= 100 ? ' danger' : pct >= 80 ? ' warning' : '');
  } else {
    document.getElementById('limite-usado-pct').textContent = '—';
    document.getElementById('limite-sub').textContent = 'Não configurado';
    document.getElementById('progress-bar').style.width = '0%';
  }

  // Top gastos
  renderTopGastos(txs);

  // Recent transactions
  const recent = [...state.data.transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);
  renderTransList('recent-list', recent, false);
}

function renderTopGastos(txs) {
  const container = document.getElementById('top-gastos');
  const despesas = txs.filter(t => t.type === 'despesa');
  const grouped = {};
  despesas.forEach(t => {
    const key = t.desc.toLowerCase();
    if (!grouped[key]) grouped[key] = { desc: t.desc, cat: t.cat, value: 0 };
    grouped[key].value += t.value;
  });
  const sorted = Object.values(grouped).sort((a, b) => b.value - a.value).slice(0, 5);
  const max = sorted[0]?.value || 1;

  if (sorted.length === 0) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">📊</div><p>Nenhum gasto este mês</p></div>';
    return;
  }

  container.innerHTML = sorted.map((g, i) => {
    const cat = getCat(g.cat);
    const pct = (g.value / max) * 100;
    return `<div class="gasto-item">
      <span class="gasto-rank">#${i+1}</span>
      <div class="trans-cat-icon" style="background:${cat.color}22">${cat.icon}</div>
      <div class="gasto-info">
        <div class="gasto-name">${g.desc}</div>
        <div class="gasto-cat">${cat.label}</div>
      </div>
      <div class="gasto-bar-wrap"><div class="gasto-bar" style="width:${pct}%;background:${cat.color}"></div></div>
      <div class="gasto-value">${fmt(g.value)}</div>
    </div>`;
  }).join('');
}

// ──────────────────────────────
// RENDER TRANSACTIONS
// ──────────────────────────────
function renderTransactions() {
  applyFilters();
}

function setupFilters() {
  // Populate category filter
  const sel = document.getElementById('filter-cat');
  CATEGORIES.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.icon} ${c.label}`;
    sel.appendChild(opt);
  });

  ['filter-type', 'filter-cat', 'filter-month'].forEach(id => {
    document.getElementById(id).addEventListener('change', applyFilters);
  });
}

function applyFilters() {
  const type = document.getElementById('filter-type').value;
  const cat = document.getElementById('filter-cat').value;
  const month = document.getElementById('filter-month').value;

  let txs = [...state.data.transactions];
  if (type !== 'all') txs = txs.filter(t => t.type === type);
  if (cat !== 'all') txs = txs.filter(t => t.cat === cat);
  if (month) txs = txs.filter(t => t.date.startsWith(month));

  txs.sort((a, b) => new Date(b.date) - new Date(a.date));
  renderTransList('trans-full-list', txs, true);
}

function renderTransList(containerId, txs, editable) {
  const el = document.getElementById(containerId);
  if (txs.length === 0) {
    el.innerHTML = '<div class="empty-state"><div class="empty-icon">💸</div><p>Nenhuma transação encontrada</p></div>';
    return;
  }

  el.innerHTML = txs.map(t => {
    const cat = getCat(t.cat);
    const dateStr = new Date(t.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    const actions = editable ? `<div class="trans-actions">
      <button class="btn-action edit" onclick="editTransaction('${t.id}')" title="Editar">✏️</button>
      <button class="btn-action delete" onclick="deleteTransaction('${t.id}')" title="Excluir">🗑️</button>
    </div>` : `<div class="trans-actions">
      <button class="btn-action edit" onclick="editTransaction('${t.id}')" title="Editar">✏️</button>
      <button class="btn-action delete" onclick="deleteTransaction('${t.id}')" title="Excluir">🗑️</button>
    </div>`;

    return `<div class="trans-item">
      <div class="trans-cat-icon" style="background:${cat.color}22">${cat.icon}</div>
      <div class="trans-info">
        <div class="trans-desc">${t.desc}</div>
        <div class="trans-meta">${cat.label} · ${dateStr}</div>
      </div>
      <div class="trans-value ${t.type}">${t.type === 'receita' ? '+' : '-'}${fmt(t.value)}</div>
      ${actions}
    </div>`;
  }).join('');
}

// ──────────────────────────────
// RENDER ANALYTICS
// ──────────────────────────────
function renderAnalytics() {
  renderCategoryChart();
  renderMonthlyChart();
}

function destroyChart(key) {
  if (state[key]) { state[key].destroy(); state[key] = null; }
}

function renderCategoryChart() {
  destroyChart('chartCat');
  const month = currentMonth();
  const txs = getMonthTransactions(month).filter(t => t.type === 'despesa');
  const grouped = {};
  txs.forEach(t => {
    grouped[t.cat] = (grouped[t.cat] || 0) + t.value;
  });
  const cats = Object.keys(grouped);
  const vals = cats.map(c => grouped[c]);
  const colors = cats.map(c => getCat(c).color);
  const labels = cats.map(c => getCat(c).label);

  const legend = document.getElementById('legend-category');
  legend.innerHTML = cats.map((c, i) =>
    `<div class="legend-item"><div class="legend-dot" style="background:${colors[i]}"></div>${labels[i]}: ${fmt(vals[i])}</div>`
  ).join('');

  if (cats.length === 0) {
    const canvas = document.getElementById('chart-category');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  if (typeof Chart === 'undefined') { loadChartJS(() => renderCategoryChart()); return; }

  const ctx = document.getElementById('chart-category').getContext('2d');
  state.chartCat = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data: vals, backgroundColor: colors, borderWidth: 2, borderColor: '#16181f' }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + fmt(c.raw) } } },
      cutout: '65%',
    }
  });
}

function renderMonthlyChart() {
  destroyChart('chartMonthly');
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push(d.toISOString().slice(0, 7));
  }

  const receitas = months.map(m => state.data.transactions.filter(t => t.type === 'receita' && t.date.startsWith(m)).reduce((s, t) => s + t.value, 0));
  const despesas = months.map(m => state.data.transactions.filter(t => t.type === 'despesa' && t.date.startsWith(m)).reduce((s, t) => s + t.value, 0));
  const labels = months.map(m => { const [y, mo] = m.split('-'); return new Date(y, mo - 1).toLocaleString('pt-BR', { month: 'short' }); });

  if (typeof Chart === 'undefined') { loadChartJS(() => renderMonthlyChart()); return; }

  const ctx = document.getElementById('chart-monthly').getContext('2d');
  state.chartMonthly = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Receitas', data: receitas, backgroundColor: 'rgba(86,207,178,0.7)', borderRadius: 6 },
        { label: 'Despesas', data: despesas, backgroundColor: 'rgba(240,96,112,0.7)', borderRadius: 6 },
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#9095a8', font: { family: 'DM Sans' } } }, tooltip: { callbacks: { label: (c) => ' ' + fmt(c.raw) } } },
      scales: {
        x: { grid: { color: '#2a2d3a' }, ticks: { color: '#9095a8' } },
        y: { grid: { color: '#2a2d3a' }, ticks: { color: '#9095a8', callback: v => 'R$' + (v/1000).toFixed(1) + 'k' } }
      }
    }
  });
}

function loadChartJS(cb) {
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
  s.onload = cb;
  document.head.appendChild(s);
}

// ──────────────────────────────
// LIMITS
// ──────────────────────────────
function setupLimitsPage() {
  document.getElementById('btn-save-limit').addEventListener('click', () => {
    const val = parseFloat(document.getElementById('limit-input').value);
    if (isNaN(val) || val < 0) { showToast('Informe um valor válido'); return; }
    state.data.limit = val;

    // Cat limits
    CATEGORIES.filter(c => !['salario','freelance','investimentos'].includes(c.id)).forEach(c => {
      const inp = document.getElementById(`cat-limit-${c.id}`);
      if (inp) {
        const v = parseFloat(inp.value);
        if (!isNaN(v) && v > 0) state.data.catLimits[c.id] = v;
        else delete state.data.catLimits[c.id];
      }
    });

    saveData();
    document.getElementById('limit-success').style.display = 'block';
    setTimeout(() => document.getElementById('limit-success').style.display = 'none', 2000);
    showToast('✓ Limites salvos!');
    checkAlerts();
  });
}

function renderLimits() {
  if (state.data.limit) document.getElementById('limit-input').value = state.data.limit;

  const list = document.getElementById('cat-limits-list');
  const spendCats = CATEGORIES.filter(c => !['salario','freelance','investimentos'].includes(c.id));
  list.innerHTML = spendCats.map(c => {
    const current = state.data.catLimits[c.id] || '';
    return `<div class="cat-limit-row">
      <div class="cat-limit-label"><span>${c.icon}</span> ${c.label}</div>
      <input type="number" class="cat-limit-input" id="cat-limit-${c.id}" placeholder="Sem limite" value="${current}" min="0">
    </div>`;
  }).join('');
}

// ──────────────────────────────
// ALERTS
// ──────────────────────────────
function checkAlerts() {
  const month = currentMonth();
  const despesas = getMonthTransactions(month).filter(t => t.type === 'despesa').reduce((s, t) => s + t.value, 0);
  const limit = state.data.limit;
  const banner = document.getElementById('alert-banner');
  const badge = document.getElementById('alert-badge');
  const alerts = [];

  if (limit) {
    const pct = (despesas / limit) * 100;
    if (pct >= 100) alerts.push(`🚨 Você ultrapassou seu limite mensal de ${fmt(limit)}! Gastos: ${fmt(despesas)}`);
    else if (pct >= 80) alerts.push(`⚠️ Atenção: você já usou ${Math.round(pct)}% do seu limite mensal (${fmt(despesas)} de ${fmt(limit)})`);
  }

  // Cat limits
  const catLimits = state.data.catLimits || {};
  Object.keys(catLimits).forEach(catId => {
    const catLimit = catLimits[catId];
    const spent = getMonthTransactions(month).filter(t => t.type === 'despesa' && t.cat === catId).reduce((s, t) => s + t.value, 0);
    const cat = getCat(catId);
    if (spent > catLimit) alerts.push(`⚠️ Limite de ${cat.label} ultrapassado: ${fmt(spent)} de ${fmt(catLimit)}`);
  });

  if (alerts.length > 0) {
    banner.innerHTML = alerts.join('<br>');
    banner.style.display = 'block';
    badge.style.display = 'flex';
  } else {
    banner.style.display = 'none';
    badge.style.display = 'none';
  }
}

// ──────────────────────────────
// MODAL TRANSACTION
// ──────────────────────────────
function setupModal() {
  // Populate category select
  const sel = document.getElementById('trans-cat');
  CATEGORIES.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.icon} ${c.label}`;
    sel.appendChild(opt);
  });

  // Type toggle
  document.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      // Auto-switch category defaults
      if (btn.dataset.type === 'receita') document.getElementById('trans-cat').value = 'salario';
      else document.getElementById('trans-cat').value = 'alimentacao';
    });
  });

  // Save
  document.getElementById('modal-save').addEventListener('click', saveTransaction);

  // Close
  ['modal-close', 'modal-cancel'].forEach(id => {
    document.getElementById(id).addEventListener('click', closeModal);
  });

  document.getElementById('modal-transaction').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-transaction')) closeModal();
  });
}

function openModal(editData) {
  state.editingId = null;
  document.getElementById('modal-title').textContent = 'Nova Transação';
  document.getElementById('trans-desc').value = '';
  document.getElementById('trans-value').value = '';
  document.getElementById('trans-date').value = today();
  document.getElementById('trans-cat').value = 'alimentacao';
  document.getElementById('trans-id').value = '';
  document.querySelectorAll('.type-btn').forEach((b, i) => b.classList.toggle('active', i === 0));

  if (editData && typeof editData === 'object' && editData.id) {
    state.editingId = editData.id;
    document.getElementById('modal-title').textContent = 'Editar Transação';
    document.getElementById('trans-desc').value = editData.desc;
    document.getElementById('trans-value').value = editData.value;
    document.getElementById('trans-date').value = editData.date;
    document.getElementById('trans-cat').value = editData.cat;
    document.getElementById('trans-id').value = editData.id;
    document.querySelectorAll('.type-btn').forEach(b => b.classList.toggle('active', b.dataset.type === editData.type));
  }

  document.getElementById('modal-transaction').style.display = 'flex';
}

function closeModal() {
  document.getElementById('modal-transaction').style.display = 'none';
  state.editingId = null;
}

function saveTransaction() {
  const desc = document.getElementById('trans-desc').value.trim();
  const value = parseFloat(document.getElementById('trans-value').value);
  const date = document.getElementById('trans-date').value;
  const cat = document.getElementById('trans-cat').value;
  const type = document.querySelector('.type-btn.active').dataset.type;

  if (!desc) { showToast('Informe a descrição'); return; }
  if (isNaN(value) || value <= 0) { showToast('Informe um valor válido'); return; }
  if (!date) { showToast('Informe a data'); return; }

  if (state.editingId) {
    const idx = state.data.transactions.findIndex(t => t.id === state.editingId);
    if (idx !== -1) state.data.transactions[idx] = { ...state.data.transactions[idx], desc, value, date, cat, type };
    showToast('✓ Transação atualizada');
  } else {
    state.data.transactions.push({ id: uid(), type, desc, value, date, cat });
    showToast('✓ Transação adicionada');
  }

  saveData();
  closeModal();
  renderPage(state.activePage);
}

window.editTransaction = function(id) {
  const t = state.data.transactions.find(t => t.id === id);
  if (t) openModal(t);
};

window.deleteTransaction = function(id) {
  if (!confirm('Excluir esta transação?')) return;
  state.data.transactions = state.data.transactions.filter(t => t.id !== id);
  saveData();
  showToast('Transação excluída');
  renderPage(state.activePage);
};

// ──────────────────────────────
// OPEN FINANCE (Demo)
// ──────────────────────────────
function setupOpenFinance() {
  document.getElementById('btn-connect-bank').addEventListener('click', () => {
    const btn = document.getElementById('btn-connect-bank');
    btn.textContent = 'Conectando...';
    btn.disabled = true;
    setTimeout(() => {
      btn.textContent = '✓ Conectado!';
      btn.style.opacity = '0.7';
      showImportPreview();
      showToast('✓ Banco conectado (simulação)');
    }, 1500);
  });

  document.getElementById('btn-confirm-import').addEventListener('click', () => {
    const preview = getDemoImports();
    preview.forEach(t => state.data.transactions.push({ ...t, id: uid() }));
    saveData();
    document.getElementById('of-import-preview').style.display = 'none';
    showToast(`✓ ${preview.length} transações importadas!`);
    navigateTo('dashboard');
  });
}

function getDemoImports() {
  return [
    { type: 'despesa', desc: 'Débito Auto — Posto Shell', value: 220, cat: 'transporte', date: today() },
    { type: 'despesa', desc: 'PIX Recebido — Cliente', value: 800, cat: 'freelance', date: today() },
    { type: 'despesa', desc: 'Compra Débito — Padaria Bom Dia', value: 32.50, cat: 'alimentacao', date: today() },
    { type: 'despesa', desc: 'TED — Aluguel', value: 1400, cat: 'moradia', date: today() },
  ];
}

function showImportPreview() {
  const preview = getDemoImports();
  const container = document.getElementById('of-trans-list');
  container.innerHTML = preview.map(t => {
    const cat = getCat(t.cat);
    return `<div class="trans-item">
      <div class="trans-cat-icon" style="background:${cat.color}22">${cat.icon}</div>
      <div class="trans-info">
        <div class="trans-desc">${t.desc}</div>
        <div class="trans-meta">${cat.label}</div>
      </div>
      <div class="trans-value ${t.type}">${t.type === 'receita' ? '+' : '-'}${fmt(t.value)}</div>
    </div>`;
  }).join('');
  document.getElementById('of-import-preview').style.display = 'block';
}

// ──────────────────────────────
// INIT
// ──────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadChartJS(() => {}); // Pre-load

  const existing = DB.getCurrentUser();
  if (existing) {
    launchApp();
  } else {
    document.getElementById('auth-screen').classList.add('active');
    setupAuth();
  }
});