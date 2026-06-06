import { RemoteRepository } from "./lib/api.mjs";
import { DemoRepository } from "./lib/demo.mjs";
import {
  deadlineLabel,
  daysUntil,
  escapeHtml,
  formatDate,
  parseKeywords,
  uniquePrefectures
} from "./lib/domain.mjs";

const config = window.SUBSIDY_APP_CONFIG ?? {};
const isRemoteConfigured = config.mode === "remote"
  && config.apiBaseUrl
  && config.anonKey
  && !config.apiBaseUrl.includes("YOUR_PROJECT");
const repository = isRemoteConfigured ? new RemoteRepository(config) : new DemoRepository();

const state = {
  user: null,
  conditions: [],
  subsidies: [],
  notifications: [],
  page: location.hash.replace("#", "") || "home",
  subsidySearch: "",
  subsidyPrefecture: "",
  subsidySort: "new",
  notificationFilter: "all",
  authMode: "login",
  confirmAction: null
};

const pageMeta = {
  home: ["OVERVIEW", "ホーム"],
  subsidies: ["SUBSIDY DATABASE", "補助金を探す"],
  conditions: ["MATCHING", "条件設定"],
  notifications: ["NOTIFICATION HISTORY", "通知履歴"],
  settings: ["ACCOUNT", "設定"]
};

const navigation = [
  ["home", "ホーム", "home"],
  ["subsidies", "補助金", "list"],
  ["conditions", "条件", "filter"],
  ["notifications", "通知", "bell"],
  ["settings", "設定", "settings"]
];

const authView = document.querySelector("#auth-view");
const appView = document.querySelector("#app-view");
const pageContent = document.querySelector("#page-content");
const detailDialog = document.querySelector("#detail-dialog");
const conditionDialog = document.querySelector("#condition-dialog");
const confirmDialog = document.querySelector("#confirm-dialog");
let installPrompt = null;

function icon(name) {
  const paths = {
    home: '<path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21H9.6v-.09A1.7 1.7 0 0 0 8.5 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3V9.6h.09A1.7 1.7 0 0 0 4.6 8.5a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.09A1.7 1.7 0 0 0 15.5 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.14.38.36.72.66 1 .3.28.68.42 1.1.4H21v4h-.09A1.7 1.7 0 0 0 19.4 15z"/>',
    map: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    arrow: '<path d="m9 18 6-6-6-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    external: '<path d="M14 3h7v7M10 14 21 3"/><path d="M21 14v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  return `<svg class="svg-icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] ?? ""}</svg>`;
}

function showLoading(visible) {
  document.querySelector("#loading-overlay").classList.toggle("hidden", !visible);
}

function showToast(message, type = "info") {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.dataset.type = type;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2800);
}

async function run(operation, { loading = true, success = "" } = {}) {
  if (loading) showLoading(true);
  try {
    const result = await operation();
    if (success) showToast(success, "success");
    return result;
  } catch (error) {
    showToast(error.message || "処理に失敗しました。", "error");
    throw error;
  } finally {
    if (loading) showLoading(false);
  }
}

async function loadData() {
  const [conditions, subsidies, notifications] = await Promise.all([
    repository.fetchConditions(),
    repository.fetchSubsidies(),
    repository.fetchNotifications()
  ]);
  state.conditions = conditions;
  state.subsidies = subsidies;
  state.notifications = notifications;
}

async function enterApp(user) {
  state.user = user;
  authView.classList.add("hidden");
  appView.classList.remove("hidden");
  await run(loadData);
  renderShell();
  renderPage();
}

function leaveApp() {
  state.user = null;
  appView.classList.add("hidden");
  authView.classList.remove("hidden");
}

function renderShell() {
  const unread = state.notifications.filter((item) => !item.is_read).length;
  const navHtml = navigation.map(([page, label, iconName]) => `
    <button class="nav-link ${state.page === page ? "active" : ""}" data-page="${page}">
      ${icon(iconName)}
      <span>${label}</span>
      ${page === "notifications" && unread ? `<b>${unread}</b>` : ""}
    </button>
  `).join("");
  document.querySelector("#desktop-nav").innerHTML = navHtml;
  document.querySelector("#mobile-nav").innerHTML = navHtml;
  document.querySelector("#sidebar-user").innerHTML = `
    <span class="avatar">${escapeHtml((state.user.name || state.user.email || "U").slice(0, 1))}</span>
    <span><strong>${escapeHtml(state.user.name || "ユーザー")}</strong><small>${escapeHtml(state.user.email)}</small></span>
  `;
  const chip = document.querySelector("#connection-chip");
  chip.textContent = repository.mode === "remote" ? "Supabase接続" : "デモデータ";
  chip.dataset.mode = repository.mode;
}

function setPage(page) {
  if (!pageMeta[page]) page = "home";
  state.page = page;
  location.hash = page;
  renderShell();
  renderPage();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderPage() {
  const [overline, title] = pageMeta[state.page];
  document.querySelector("#page-overline").textContent = overline;
  document.querySelector("#page-title").textContent = title;
  if (state.page === "home") renderHome();
  if (state.page === "subsidies") renderSubsidies();
  if (state.page === "conditions") renderConditions();
  if (state.page === "notifications") renderNotifications();
  if (state.page === "settings") renderSettings();
}

function renderHome() {
  const matchedIds = new Set(state.notifications.map((item) => item.subsidy_id));
  const matched = state.subsidies.filter((item) => matchedIds.has(item.id));
  const approaching = state.subsidies
    .filter((item) => {
      const days = daysUntil(item.deadline);
      return days !== null && days >= 0 && days <= 60;
    })
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  const unread = state.notifications.filter((item) => !item.is_read).length;

  pageContent.innerHTML = `
    <section class="welcome-panel">
      <div>
        <p class="overline">GOOD DAY</p>
        <h2>${escapeHtml(state.user.name || "ユーザー")}さんに合う支援情報をまとめました。</h2>
        <p>登録条件はいつでも変更できます。気になる制度は公式ページで最新情報をご確認ください。</p>
      </div>
      <button class="button light" data-page="conditions">${icon("filter")} 条件を見直す</button>
    </section>

    <section class="stat-grid">
      ${statCard("掲載中の補助金", state.subsidies.length, "件", "データベース")}
      ${statCard("条件に一致", matched.length, "件", "あなた向け")}
      ${statCard("未読通知", unread, "件", "通知履歴")}
    </section>

    <section class="content-section">
      ${sectionHeader("条件に一致した補助金", `${matched.length}件`, "notifications")}
      <div class="card-grid">${matched.length ? matched.slice(0, 3).map(subsidyCard).join("") : emptyState("一致する補助金はまだありません", "条件を追加すると、対象の制度がここに表示されます。")}</div>
    </section>

    <section class="content-section">
      ${sectionHeader("締切が近い補助金", `${approaching.length}件`, "subsidies")}
      <div class="card-grid">${approaching.length ? approaching.slice(0, 3).map(subsidyCard).join("") : emptyState("締切が近い情報はありません", "新着情報は定期的に更新されます。")}</div>
    </section>

    <section class="content-section">
      ${sectionHeader("新着補助金", "最新情報", "subsidies")}
      <div class="card-grid">${state.subsidies.slice(0, 3).map(subsidyCard).join("")}</div>
    </section>
  `;
}

function statCard(label, value, unit, caption) {
  return `<article class="stat-card"><span>${label}</span><strong>${value}<small>${unit}</small></strong><p>${caption}</p></article>`;
}

function sectionHeader(title, meta, page) {
  return `<div class="section-heading"><div><h2>${title}</h2><span>${meta}</span></div><button class="text-link" data-page="${page}">すべて見る ${icon("arrow")}</button></div>`;
}

function subsidyCard(subsidy) {
  const notification = state.notifications.find((item) => item.subsidy_id === subsidy.id);
  return `
    <button class="subsidy-card" data-subsidy-id="${subsidy.id}">
      <div class="card-topline">
        <span class="region-chip">${icon("map")}${escapeHtml(subsidy.region)}</span>
        <span class="deadline-chip">${deadlineLabel(subsidy.deadline)}</span>
      </div>
      <h3>${escapeHtml(subsidy.title)}</h3>
      <p class="target-text">${escapeHtml(subsidy.target)}</p>
      <p class="card-summary">${escapeHtml(subsidy.summary)}</p>
      ${notification ? `<div class="match-row">${notification.matched_conditions.map((value) => `<span>${icon("check")}${escapeHtml(value)}</span>`).join("")}</div>` : ""}
      <div class="card-footer"><span>${icon("calendar")} ${formatDate(subsidy.deadline)}</span><span>詳細を見る ${icon("arrow")}</span></div>
    </button>
  `;
}

function renderSubsidies() {
  const prefectures = uniquePrefectures(state.subsidies);
  const filtered = state.subsidies
    .filter((item) => {
      const haystack = `${item.title} ${item.region} ${item.target} ${item.summary}`.toLowerCase();
      return haystack.includes(state.subsidySearch.toLowerCase())
        && (!state.subsidyPrefecture || item.prefecture === state.subsidyPrefecture);
    })
    .sort((a, b) => {
      if (state.subsidySort === "deadline") return a.deadline.localeCompare(b.deadline);
      if (state.subsidySort === "title") return a.title.localeCompare(b.title, "ja");
      return b.detected_at.localeCompare(a.detected_at);
    });

  pageContent.innerHTML = `
    <section class="filter-panel">
      <label class="search-box">${icon("search")}<input id="subsidy-search" value="${escapeHtml(state.subsidySearch)}" placeholder="名称、対象、キーワードで検索"></label>
      <select id="prefecture-filter" aria-label="都道府県">
        <option value="">すべての地域</option>
        ${prefectures.map((value) => `<option value="${escapeHtml(value)}" ${state.subsidyPrefecture === value ? "selected" : ""}>${escapeHtml(value)}</option>`).join("")}
      </select>
      <select id="subsidy-sort" aria-label="並び順">
        <option value="new" ${state.subsidySort === "new" ? "selected" : ""}>新着順</option>
        <option value="deadline" ${state.subsidySort === "deadline" ? "selected" : ""}>締切が近い順</option>
        <option value="title" ${state.subsidySort === "title" ? "selected" : ""}>名称順</option>
      </select>
    </section>
    <div class="result-summary"><strong>${filtered.length}</strong>件の補助金が見つかりました</div>
    <section class="card-grid three-columns">
      ${filtered.length ? filtered.map(subsidyCard).join("") : emptyState("条件に合う補助金がありません", "検索条件や地域を変更してお試しください。")}
    </section>
  `;

  document.querySelector("#subsidy-search").addEventListener("input", (event) => {
    state.subsidySearch = event.target.value;
    renderSubsidies();
    document.querySelector("#subsidy-search").focus();
  });
  document.querySelector("#prefecture-filter").addEventListener("change", (event) => {
    state.subsidyPrefecture = event.target.value;
    renderSubsidies();
  });
  document.querySelector("#subsidy-sort").addEventListener("change", (event) => {
    state.subsidySort = event.target.value;
    renderSubsidies();
  });
}

function renderConditions() {
  pageContent.innerHTML = `
    <section class="page-intro">
      <div><h2>あなたの事業に合う条件を登録</h2><p>地域、業種、キーワードを組み合わせて複数の検索条件を作成できます。</p></div>
      <button id="add-condition-button" class="button primary">${icon("plus")} 条件を追加</button>
    </section>
    <section class="condition-grid">
      ${state.conditions.length ? state.conditions.map(conditionCard).join("") : emptyState("条件が未登録です", "最初の条件を追加して、補助金のマッチングを始めましょう。")}
    </section>
  `;
}

function conditionCard(condition) {
  const values = [condition.prefecture, condition.city, condition.industry, ...condition.keywords].filter(Boolean);
  const count = state.subsidies.filter((subsidy) =>
    state.notifications.some((notification) => notification.subsidy_id === subsidy.id
      && notification.matched_conditions.some((value) => values.includes(value)))
  ).length;
  return `
    <button class="condition-card" data-condition-id="${condition.id}">
      <div class="condition-header">
        <span class="condition-status ${condition.is_active ? "active" : ""}">${condition.is_active ? "有効" : "停止中"}</span>
        <span class="match-count">${count}件に一致</span>
      </div>
      <h3>${escapeHtml(condition.prefecture || "全国")} ${condition.city ? `・${escapeHtml(condition.city)}` : ""}</h3>
      <div class="tag-list">${values.length ? values.map((value) => `<span>${escapeHtml(value)}</span>`).join("") : "<span>すべての補助金</span>"}</div>
      <div class="condition-footer"><span>更新 ${formatDate(condition.updated_at.slice(0, 10))}</span><span>編集 ${icon("arrow")}</span></div>
    </button>
  `;
}

function renderNotifications() {
  const filtered = state.notifications.filter((item) =>
    state.notificationFilter === "unread" ? !item.is_read : true
  );
  const unread = state.notifications.filter((item) => !item.is_read).length;
  pageContent.innerHTML = `
    <section class="notification-toolbar">
      <div class="segment-control compact">
        <button class="segment ${state.notificationFilter === "all" ? "active" : ""}" data-notification-filter="all">すべて</button>
        <button class="segment ${state.notificationFilter === "unread" ? "active" : ""}" data-notification-filter="unread">未読 ${unread}</button>
      </div>
      <span>${state.notifications.length}件の通知</span>
    </section>
    <section class="notification-list">
      ${filtered.length ? filtered.map(notificationCard).join("") : emptyState("表示する通知はありません", "条件に一致した補助金が見つかると、ここに保存されます。")}
    </section>
  `;
}

function notificationCard(item) {
  return `
    <button class="notification-card ${item.is_read ? "read" : ""}" data-notification-id="${item.id}">
      <span class="notification-dot"></span>
      <span class="notification-main">
        <span class="notification-meta">${item.is_read ? "既読" : "新着"}・${formatDate(item.created_at.slice(0, 10))}</span>
        <strong>${escapeHtml(item.title)}</strong>
        <span class="tag-list">${item.matched_conditions.map((value) => `<span>${escapeHtml(value)}</span>`).join("")}</span>
        <span class="notification-summary">${escapeHtml(item.subsidy?.summary ?? item.message)}</span>
      </span>
      ${icon("arrow")}
    </button>
  `;
}

function renderSettings() {
  pageContent.innerHTML = `
    <div class="settings-layout">
      <section class="settings-section">
        <div class="settings-heading"><h2>プロフィール</h2><p>WebとiOSアプリで共通のアカウント情報です。</p></div>
        <form id="profile-form" class="settings-card">
          <label class="form-field"><span>お名前</span><input id="profile-name" value="${escapeHtml(state.user.name || "")}" maxlength="100"></label>
          <label class="form-field"><span>メールアドレス</span><input value="${escapeHtml(state.user.email)}" disabled></label>
          <div class="settings-value"><span>プラン</span><strong>${escapeHtml((state.user.plan || "free").toUpperCase())}</strong></div>
          <button class="button primary" type="submit">プロフィールを保存</button>
        </form>
      </section>
      <section class="settings-section">
        <div class="settings-heading"><h2>通知</h2><p>条件一致の履歴と未読表示を管理します。</p></div>
        <div class="settings-card">
          <label class="switch-row">
            <span><strong>アプリ内通知</strong><small>WebとiOSの未読バッジに反映されます。</small></span>
            <input id="notification-enabled" type="checkbox" ${state.user.notification_enabled !== false ? "checked" : ""}>
          </label>
        </div>
      </section>
      <section class="settings-section">
        <div class="settings-heading"><h2>システム</h2><p>現在の接続状態です。</p></div>
        <div class="settings-card">
          <div class="settings-value"><span>データ接続</span><strong>${repository.mode === "remote" ? "Supabase" : "デモ"}</strong></div>
          <div class="settings-value"><span>利用環境</span><strong>Web / PWA / iOS</strong></div>
          ${repository.mode === "demo" ? '<button id="reset-demo-button" class="button secondary">デモデータを初期化</button>' : ""}
          <button id="settings-logout" class="button danger">ログアウト</button>
        </div>
      </section>
    </div>
  `;
}

function emptyState(title, description) {
  return `<div class="empty-state"><span class="empty-icon">${icon("search")}</span><strong>${title}</strong><p>${description}</p></div>`;
}

function showSubsidyDetail(id) {
  const subsidy = state.subsidies.find((item) => item.id === id);
  if (!subsidy) return;
  const notification = state.notifications.find((item) => item.subsidy_id === id);
  document.querySelector("#detail-content").innerHTML = `
    <article class="detail-card">
      <div class="modal-header detail-header">
        <div><p class="overline">SUBSIDY DETAIL</p><h2>${escapeHtml(subsidy.title)}</h2></div>
        <button class="close-button" data-close="detail-dialog" aria-label="閉じる">×</button>
      </div>
      <div class="detail-summary-grid">
        <div><span>地域</span><strong>${escapeHtml(subsidy.region)}</strong></div>
        <div><span>締切</span><strong>${formatDate(subsidy.deadline)}</strong></div>
        <div><span>対象</span><strong>${escapeHtml(subsidy.target)}</strong></div>
      </div>
      <section class="detail-section"><h3>一致条件</h3><div class="tag-list highlighted">${notification ? notification.matched_conditions.map((value) => `<span>${icon("check")}${escapeHtml(value)}</span>`).join("") : "<span>登録条件との一致なし</span>"}</div></section>
      <section class="detail-section"><h3>制度の要約</h3><p>${escapeHtml(subsidy.summary)}</p></section>
      <section class="detail-section"><h3>公式URL</h3><a href="${escapeHtml(subsidy.official_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(subsidy.official_url)}</a></section>
      <a class="button primary wide" href="${escapeHtml(subsidy.official_url)}" target="_blank" rel="noopener noreferrer">公式ページを開く ${icon("external")}</a>
    </article>
  `;
  detailDialog.showModal();
}

async function showNotificationDetail(id) {
  const item = state.notifications.find((notification) => notification.id === id);
  if (!item) return;
  if (!item.is_read) {
    await run(() => repository.markNotificationRead(id), { loading: false });
    item.is_read = true;
    renderShell();
    if (state.page === "notifications") renderNotifications();
  }
  document.querySelector("#detail-content").innerHTML = `
    <article class="detail-card">
      <div class="modal-header detail-header">
        <div><p class="overline">NOTIFICATION</p><h2>${escapeHtml(item.title)}</h2></div>
        <button class="close-button" data-close="detail-dialog" aria-label="閉じる">×</button>
      </div>
      <pre class="notification-message">${escapeHtml(item.message)}</pre>
      ${item.subsidy?.official_url ? `<a class="button primary wide" href="${escapeHtml(item.subsidy.official_url)}" target="_blank" rel="noopener noreferrer">公式ページを開く ${icon("external")}</a>` : ""}
    </article>
  `;
  detailDialog.showModal();
}

function openConditionModal(id = null) {
  const condition = state.conditions.find((item) => item.id === id);
  document.querySelector("#condition-modal-title").textContent = condition ? "条件を編集" : "条件を追加";
  document.querySelector("#condition-id").value = condition?.id ?? "";
  document.querySelector("#condition-prefecture").value = condition?.prefecture ?? "";
  document.querySelector("#condition-city").value = condition?.city ?? "";
  document.querySelector("#condition-industry").value = condition?.industry ?? "";
  document.querySelector("#condition-keywords").value = condition?.keywords.join("、") ?? "";
  document.querySelector("#condition-active").checked = condition?.is_active ?? true;
  document.querySelector("#delete-condition").classList.toggle("hidden", !condition);
  conditionDialog.showModal();
}

function askConfirmation(title, message, action) {
  document.querySelector("#confirm-title").textContent = title;
  document.querySelector("#confirm-message").textContent = message;
  state.confirmAction = action;
  confirmDialog.showModal();
}

async function saveCondition(event) {
  event.preventDefault();
  const id = document.querySelector("#condition-id").value;
  const input = {
    prefecture: document.querySelector("#condition-prefecture").value.trim(),
    city: document.querySelector("#condition-city").value.trim(),
    industry: document.querySelector("#condition-industry").value.trim(),
    keywords: parseKeywords(document.querySelector("#condition-keywords").value),
    is_active: document.querySelector("#condition-active").checked
  };
  await run(async () => {
    if (id) await repository.updateCondition(id, input);
    else await repository.createCondition(input);
    await repository.matchConditions();
    await loadData();
  }, { success: "条件を保存し、通知を更新しました。" });
  conditionDialog.close();
  renderShell();
  renderConditions();
}

async function deleteCondition() {
  const id = document.querySelector("#condition-id").value;
  if (!id) return;
  conditionDialog.close();
  askConfirmation("条件を削除しますか？", "この条件は元に戻せません。作成済みの通知履歴は保持されます。", async () => {
    await run(async () => {
      await repository.deleteCondition(id);
      await loadData();
    }, { success: "条件を削除しました。" });
    renderShell();
    renderConditions();
  });
}

async function refreshData() {
  await run(async () => {
    await repository.matchConditions();
    await loadData();
  }, { success: "最新情報に更新しました。" });
  renderShell();
  renderPage();
}

function configureAuthMode(mode) {
  state.authMode = mode;
  document.querySelectorAll("[data-auth-mode]").forEach((button) => button.classList.toggle("active", button.dataset.authMode === mode));
  document.querySelector("#auth-name-field").classList.toggle("hidden", mode !== "signup");
  document.querySelector("#auth-title").textContent = mode === "signup" ? "アカウント作成" : "ログイン";
  document.querySelector("#auth-description").textContent = mode === "signup"
    ? "無料アカウントを作成して、条件マッチングを始めましょう。"
    : "登録済みのメールアドレスでログインしてください。";
  document.querySelector("#auth-submit").textContent = mode === "signup" ? "アカウントを作成" : "ログイン";
  document.querySelector("#auth-password").autocomplete = mode === "signup" ? "new-password" : "current-password";
}

document.querySelector("#auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = document.querySelector("#auth-email").value.trim();
  const password = document.querySelector("#auth-password").value;
  const name = document.querySelector("#auth-name").value.trim();
  try {
    const result = await run(() => state.authMode === "signup"
      ? repository.signup(email, password, name)
      : repository.login(email, password));
    if (result.signedIn) {
      await enterApp(result.user);
    } else {
      configureAuthMode("login");
      showToast("確認メールを送信しました。確認後にログインしてください。", "success");
    }
  } catch {
    // Error is already shown by run().
  }
});

document.addEventListener("click", async (event) => {
  const authModeButton = event.target.closest("[data-auth-mode]");
  const pageButton = event.target.closest("[data-page]");
  const closeButton = event.target.closest("[data-close]");
  const subsidyButton = event.target.closest("[data-subsidy-id]");
  const conditionButton = event.target.closest("[data-condition-id]");
  const notificationButton = event.target.closest("[data-notification-id]");
  const filterButton = event.target.closest("[data-notification-filter]");
  if (authModeButton) configureAuthMode(authModeButton.dataset.authMode);
  if (pageButton) setPage(pageButton.dataset.page);
  if (closeButton) document.querySelector(`#${closeButton.dataset.close}`).close();
  if (subsidyButton) showSubsidyDetail(subsidyButton.dataset.subsidyId);
  if (conditionButton) openConditionModal(conditionButton.dataset.conditionId);
  if (notificationButton) await showNotificationDetail(notificationButton.dataset.notificationId);
  if (filterButton) {
    state.notificationFilter = filterButton.dataset.notificationFilter;
    renderNotifications();
  }
});

pageContent.addEventListener("click", async (event) => {
  if (event.target.closest("#add-condition-button")) openConditionModal();
  if (event.target.closest("#settings-logout")) {
    await run(() => repository.logout());
    leaveApp();
  }
  if (event.target.closest("#reset-demo-button") && repository.mode === "demo") {
    repository.reset();
    state.user = await repository.restoreSession();
    await loadData();
    renderShell();
    renderSettings();
    showToast("デモデータを初期化しました。", "success");
  }
});

document.querySelector("#condition-form").addEventListener("submit", saveCondition);
document.querySelector("#delete-condition").addEventListener("click", deleteCondition);
document.querySelector("#refresh-button").addEventListener("click", refreshData);
document.querySelector("#sidebar-logout").addEventListener("click", async () => {
  await run(() => repository.logout());
  leaveApp();
});

document.querySelector("#confirm-action").addEventListener("click", async () => {
  confirmDialog.close();
  const action = state.confirmAction;
  state.confirmAction = null;
  if (action) await action();
});

pageContent.addEventListener("submit", async (event) => {
  if (event.target.id !== "profile-form") return;
  event.preventDefault();
  const name = document.querySelector("#profile-name").value.trim();
  const notificationEnabled = document.querySelector("#notification-enabled").checked;
  const updated = await run(() => repository.updateProfile({
    name,
    notification_enabled: notificationEnabled
  }), { success: "プロフィールを保存しました。" });
  state.user = updated;
  renderShell();
  renderSettings();
});

pageContent.addEventListener("change", async (event) => {
  if (event.target.id !== "notification-enabled") return;
  const updated = await run(() => repository.updateProfile({
    name: state.user.name,
    notification_enabled: event.target.checked
  }), { loading: false, success: "通知設定を更新しました。" });
  state.user = updated;
  renderShell();
});

[detailDialog, conditionDialog, confirmDialog].forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
});

window.addEventListener("hashchange", () => {
  const page = location.hash.replace("#", "");
  if (pageMeta[page] && page !== state.page) setPage(page);
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  document.querySelector("#install-button").classList.remove("hidden");
});

document.querySelector("#install-button").addEventListener("click", async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = null;
  document.querySelector("#install-button").classList.add("hidden");
});

async function bootstrap() {
  const demoMode = repository.mode === "demo";
  document.querySelector("#demo-login-note").classList.toggle("hidden", !demoMode);
  if (!demoMode) {
    document.querySelector("#auth-email").value = "";
    document.querySelector("#auth-password").value = "";
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  const user = await run(() => repository.restoreSession(), { loading: true }).catch(() => null);
  if (user) await enterApp(user);
  else leaveApp();
}

bootstrap();
