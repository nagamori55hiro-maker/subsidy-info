const STORAGE_KEY = "subsidy-info-web-demo-v1";

const seedSubsidies = [
  {
    id: "s1",
    title: "小規模事業者向け販路開拓補助金",
    region: "東京都",
    prefecture: "東京都",
    city: "",
    target: "中小企業・個人事業主",
    deadline: "2026-07-31",
    summary: "東京都の小規模事業者向け販路開拓支援制度です。広告費・販促費の一部が補助されます。",
    officialUrl: "https://example.com",
    detectedAt: "2026-06-06"
  },
  {
    id: "s2",
    title: "中小企業デジタル化支援助成金",
    region: "全国",
    prefecture: "",
    city: "",
    target: "中小企業",
    deadline: "2026-06-30",
    summary: "業務効率化に必要なITツール導入費の一部を支援します。クラウドサービスや業務ソフトが対象です。",
    officialUrl: "https://example.com/digital",
    detectedAt: "2026-06-05"
  },
  {
    id: "s3",
    title: "創業・スタートアップ設備投資支援事業",
    region: "神奈川県",
    prefecture: "神奈川県",
    city: "横浜市",
    target: "創業5年以内の中小企業・個人事業主",
    deadline: "2026-08-20",
    summary: "創業初期に必要な機械装置、店舗設備、業務用システムの導入費を補助します。",
    officialUrl: "https://example.com/startup",
    detectedAt: "2026-06-04"
  },
  {
    id: "s4",
    title: "省エネルギー設備更新補助金",
    region: "大阪府",
    prefecture: "大阪府",
    city: "",
    target: "府内に事業所を持つ中小企業",
    deadline: "2026-09-15",
    summary: "空調、照明、生産設備などの省エネルギー型設備への更新費用を支援します。",
    officialUrl: "https://example.com/energy",
    detectedAt: "2026-06-03"
  }
];

const initialState = {
  user: null,
  notificationsEnabled: true,
  conditions: [
    {
      id: "c1",
      prefecture: "東京都",
      city: "",
      industry: "",
      keywords: ["販路開拓", "IT導入"],
      isActive: true
    }
  ],
  notifications: [],
  readNotificationIds: []
};

let state = loadState();
let currentPage = "home";
let authMode = "login";

const loginScreen = document.querySelector("#login-screen");
const mainScreen = document.querySelector("#main-screen");
const pageContent = document.querySelector("#page-content");
const pageTitle = document.querySelector("#page-title");
const pageEyebrow = document.querySelector("#page-eyebrow");
const detailDialog = document.querySelector("#detail-dialog");
const conditionDialog = document.querySelector("#condition-dialog");

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...structuredClone(initialState), ...stored };
  } catch {
    return structuredClone(initialState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatDate(value) {
  return value ? value.replaceAll("-", "/") : "未定";
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function matchedValues(condition, subsidy) {
  if (!condition.isActive) return [];
  const searchable = `${subsidy.title} ${subsidy.target} ${subsidy.summary}`;
  const regionMatches = !condition.prefecture ||
    subsidy.prefecture === condition.prefecture ||
    subsidy.region === "全国";
  const cityMatches = !condition.city || subsidy.city === condition.city;
  const industryMatches = !condition.industry || searchable.includes(condition.industry);
  const keywordMatches = condition.keywords.length === 0 ||
    condition.keywords.some(keyword => searchable.includes(keyword));
  if (!regionMatches || !cityMatches || !industryMatches || !keywordMatches) return [];

  return [...new Set([
    condition.prefecture && (subsidy.prefecture === condition.prefecture || subsidy.region === "全国")
      ? condition.prefecture : null,
    condition.city && subsidy.city === condition.city ? condition.city : null,
    condition.industry && searchable.includes(condition.industry) ? condition.industry : null,
    ...condition.keywords.filter(keyword => searchable.includes(keyword))
  ].filter(Boolean))];
}

function syncNotifications(showMessage = false) {
  const previousIds = new Set(state.notifications.map(item => item.id));
  const generated = [];
  for (const subsidy of seedSubsidies) {
    for (const condition of state.conditions) {
      const matched = matchedValues(condition, subsidy);
      if (!matched.length) continue;
      if (generated.some(item => item.subsidyId === subsidy.id)) continue;
      generated.push({
        id: `n-${subsidy.id}`,
        subsidyId: subsidy.id,
        title: subsidy.title,
        matchedConditions: matched,
        message: createNotificationMessage(subsidy, matched),
        createdAt: new Date().toISOString()
      });
    }
  }
  state.notifications = generated;
  saveState();
  updateBadge();
  const newCount = generated.filter(item => !previousIds.has(item.id)).length;
  if (showMessage) showToast(newCount ? `${newCount}件の一致通知を作成しました` : "最新情報に更新しました");
}

function createNotificationMessage(subsidy, matched) {
  return `【補助金情報】

名称：${subsidy.title}
地域：${subsidy.region}
対象：${subsidy.target}
締切：${formatDate(subsidy.deadline)}

一致条件：
${matched.map(value => `・${value}`).join("\n")}

要約：
${subsidy.summary}

URL：
${subsidy.officialUrl}`;
}

function subsidyCard(subsidy) {
  return `
    <button class="subsidy-card" data-subsidy-id="${subsidy.id}">
      <h3>${escapeHtml(subsidy.title)}</h3>
      <div class="meta-row">
        <span>⌖ ${escapeHtml(subsidy.region)}</span>
        <span>□ ${formatDate(subsidy.deadline)}</span>
      </div>
      <p class="summary">${escapeHtml(subsidy.summary)}</p>
    </button>`;
}

function renderHome() {
  const matchedIds = new Set(state.notifications.map(item => item.subsidyId));
  const matched = seedSubsidies.filter(item => matchedIds.has(item.id));
  const approaching = seedSubsidies
    .filter(item => item.deadline <= "2026-08-05")
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  pageContent.innerHTML = `
    <div class="demo-banner">✦ デモデータを表示中。条件を変えると通知も更新されます。</div>
    ${renderSection("新着補助金", seedSubsidies.slice(0, 3), "最新3件")}
    ${renderSection("締切が近い補助金", approaching, `${approaching.length}件`)}
    ${renderSection("自分の条件に一致", matched, `${matched.length}件`)}
  `;
}

function renderSection(title, items, countLabel) {
  return `
    <section class="section">
      <div class="section-header"><h2>${title}</h2><span>${countLabel}</span></div>
      ${items.length ? items.map(subsidyCard).join("") : emptyCard("該当する情報はありません", "条件を追加・変更してみてください。")}
    </section>`;
}

function renderSubsidies(search = "") {
  const filtered = seedSubsidies.filter(item =>
    `${item.title} ${item.region} ${item.target} ${item.summary}`.toLowerCase().includes(search.toLowerCase())
  );
  pageContent.innerHTML = `
    <div class="toolbar">
      <input id="subsidy-search" class="search-input" placeholder="名称・地域・キーワード" value="${escapeHtml(search)}">
    </div>
    <div id="subsidy-results">
      ${filtered.length ? filtered.map(subsidyCard).join("") : emptyCard("補助金が見つかりません", "検索語を変えてお試しください。")}
    </div>`;
  document.querySelector("#subsidy-search").addEventListener("input", event => renderSubsidies(event.target.value));
}

function renderConditions() {
  pageContent.innerHTML = `
    <div class="toolbar">
      <button id="add-condition" class="primary-button add-button">＋ 条件を追加</button>
    </div>
    ${state.conditions.length ? state.conditions.map(condition => {
      const values = [condition.prefecture, condition.city, condition.industry, ...condition.keywords].filter(Boolean);
      return `
        <button class="condition-card" data-condition-id="${condition.id}">
          <span class="status-dot ${condition.isActive ? "" : "off"}"></span>
          <span class="card-main">
            <h3>${escapeHtml(condition.prefecture || "全国")}</h3>
            <p>${escapeHtml(values.join("・") || "条件なし")}</p>
          </span>
          <span>›</span>
        </button>`;
    }).join("") : emptyCard("条件が未登録です", "地域やキーワードを登録すると通知が生成されます。")}
  `;
  document.querySelector("#add-condition").addEventListener("click", () => openConditionDialog());
}

function renderNotifications() {
  pageContent.innerHTML = state.notifications.length
    ? state.notifications.map(item => {
        const isRead = state.readNotificationIds.includes(item.id);
        return `
          <button class="notification-card" data-notification-id="${item.id}">
            <span class="unread-dot ${isRead ? "read" : ""}"></span>
            <span class="card-main">
              <h3>${escapeHtml(item.title)}</h3>
              <span class="pill-row">${item.matchedConditions.map(value => `<span class="pill">${escapeHtml(value)}</span>`).join("")}</span>
              <p class="notification-preview">${escapeHtml(item.message)}</p>
            </span>
          </button>`;
      }).join("")
    : emptyCard("通知はまだありません", "条件に一致した補助金がここに保存されます。");
}

function renderSettings() {
  const user = state.user || { name: "デモユーザー", email: "demo@example.com" };
  pageContent.innerHTML = `
    <section class="section">
      <div class="section-header"><h2>ユーザー情報</h2></div>
      <div class="settings-card">
        <div class="settings-row"><span>名前</span><span>${escapeHtml(user.name || "デモユーザー")}</span></div>
        <div class="settings-row"><span>メール</span><span>${escapeHtml(user.email)}</span></div>
        <div class="settings-row"><span>プラン</span><span>FREE</span></div>
      </div>
    </section>
    <section class="section">
      <div class="section-header"><h2>通知</h2></div>
      <div class="settings-card">
        <div class="settings-row">
          <span>アプリ内通知</span>
          <button id="notification-toggle" class="toggle ${state.notificationsEnabled ? "on" : ""}" aria-label="通知切り替え"></button>
        </div>
        <div class="settings-row"><span>データ接続</span><span>デモ</span></div>
      </div>
    </section>
    <button id="logout-button" class="danger-button" style="width:100%">ログアウト</button>
    <button id="reset-button" class="secondary-button" style="width:100%;margin-top:10px">デモデータを初期化</button>
  `;
  document.querySelector("#notification-toggle").addEventListener("click", () => {
    state.notificationsEnabled = !state.notificationsEnabled;
    saveState();
    updateBadge();
    renderSettings();
  });
  document.querySelector("#logout-button").addEventListener("click", logout);
  document.querySelector("#reset-button").addEventListener("click", () => {
    state = structuredClone(initialState);
    state.user = user;
    syncNotifications();
    renderCurrentPage();
    showToast("デモデータを初期状態に戻しました");
  });
}

function emptyCard(title, description) {
  return `<div class="empty-card"><strong>${title}</strong><span>${description}</span></div>`;
}

function renderCurrentPage() {
  const labels = {
    home: ["補助金情報", "ホーム"],
    subsidies: ["公式情報を中心に掲載", "補助金一覧"],
    conditions: ["あなたに合う情報を検索", "条件設定"],
    notifications: ["条件一致の保存履歴", "通知履歴"],
    settings: ["アカウントと通知", "設定"]
  };
  [pageEyebrow.textContent, pageTitle.textContent] = labels[currentPage];
  document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.page === currentPage));
  if (currentPage === "home") renderHome();
  if (currentPage === "subsidies") renderSubsidies();
  if (currentPage === "conditions") renderConditions();
  if (currentPage === "notifications") renderNotifications();
  if (currentPage === "settings") renderSettings();
  pageContent.scrollTop = 0;
}

function showSubsidyDetail(subsidyId) {
  const subsidy = seedSubsidies.find(item => item.id === subsidyId);
  const notification = state.notifications.find(item => item.subsidyId === subsidyId);
  const pills = notification?.matchedConditions.length
    ? notification.matchedConditions.map(value => `<span class="pill success">✓ ${escapeHtml(value)}</span>`).join("")
    : `<span class="pill muted">登録条件との一致なし</span>`;
  document.querySelector("#detail-content").innerHTML = `
    <div class="detail-body">
      <div class="dialog-header">
        <div><p class="eyebrow">補助金詳細</p><h2>${escapeHtml(subsidy.title)}</h2></div>
        <button class="close-button" data-close-dialog="detail-dialog" aria-label="閉じる">×</button>
      </div>
      <div class="detail-grid">
        <div class="detail-item"><small>地域</small><strong>${escapeHtml(subsidy.region)}</strong></div>
        <div class="detail-item"><small>締切</small><strong>${formatDate(subsidy.deadline)}</strong></div>
        <div class="detail-item" style="grid-column:1/-1"><small>対象</small><strong>${escapeHtml(subsidy.target)}</strong></div>
      </div>
      <div class="detail-section"><h3>一致条件</h3><div class="pill-row">${pills}</div></div>
      <div class="detail-section"><h3>要約</h3><p>${escapeHtml(subsidy.summary)}</p></div>
      <a class="official-link" href="${subsidy.officialUrl}" target="_blank" rel="noopener">公式ページを開く ↗</a>
    </div>`;
  detailDialog.showModal();
}

function showNotificationDetail(notificationId) {
  const item = state.notifications.find(notification => notification.id === notificationId);
  const subsidy = seedSubsidies.find(value => value.id === item.subsidyId);
  if (!state.readNotificationIds.includes(item.id)) {
    state.readNotificationIds.push(item.id);
    saveState();
    updateBadge();
  }
  document.querySelector("#detail-content").innerHTML = `
    <div class="detail-body">
      <div class="dialog-header">
        <div><p class="eyebrow">通知詳細</p><h2>${escapeHtml(item.title)}</h2></div>
        <button class="close-button" data-close-dialog="detail-dialog" aria-label="閉じる">×</button>
      </div>
      <div class="detail-section"><p>${escapeHtml(item.message)}</p></div>
      <a class="official-link" href="${subsidy.officialUrl}" target="_blank" rel="noopener">公式ページを開く ↗</a>
    </div>`;
  detailDialog.showModal();
}

function openConditionDialog(conditionId = null) {
  const condition = state.conditions.find(item => item.id === conditionId);
  document.querySelector("#condition-dialog-title").textContent = condition ? "条件を編集" : "条件を追加";
  document.querySelector("#condition-id").value = condition?.id || "";
  document.querySelector("#condition-prefecture").value = condition?.prefecture || "";
  document.querySelector("#condition-city").value = condition?.city || "";
  document.querySelector("#condition-industry").value = condition?.industry || "";
  document.querySelector("#condition-keywords").value = condition?.keywords.join("、") || "";
  document.querySelector("#condition-active").checked = condition?.isActive ?? true;
  conditionDialog.showModal();
}

function updateBadge() {
  const unread = state.notifications.filter(item => !state.readNotificationIds.includes(item.id)).length;
  const badge = document.querySelector("#notification-badge");
  badge.textContent = unread;
  badge.classList.toggle("hidden", !state.notificationsEnabled || unread === 0);
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function enterApp() {
  loginScreen.classList.add("hidden");
  mainScreen.classList.remove("hidden");
  syncNotifications();
  renderCurrentPage();
}

function logout() {
  state.user = null;
  saveState();
  mainScreen.classList.add("hidden");
  loginScreen.classList.remove("hidden");
}

document.querySelectorAll(".auth-tab").forEach(button => {
  button.addEventListener("click", () => {
    authMode = button.dataset.authMode;
    document.querySelectorAll(".auth-tab").forEach(item => item.classList.toggle("active", item === button));
    document.querySelector("#name-field").classList.toggle("hidden", authMode !== "signup");
    document.querySelector("#auth-submit").textContent = authMode === "signup" ? "アカウントを作成" : "ログイン";
  });
});

document.querySelector("#auth-form").addEventListener("submit", event => {
  event.preventDefault();
  const email = document.querySelector("#email-input").value.trim();
  const password = document.querySelector("#password-input").value;
  const name = document.querySelector("#name-input").value.trim();
  if (!email.includes("@") || password.length < 6) {
    showToast("メールアドレスと6文字以上のパスワードを入力してください");
    return;
  }
  state.user = { email, name: authMode === "signup" ? (name || "ユーザー") : "デモユーザー" };
  saveState();
  enterApp();
});

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    currentPage = button.dataset.page;
    renderCurrentPage();
  });
});

document.querySelector("#refresh-button").addEventListener("click", () => {
  syncNotifications(true);
  renderCurrentPage();
});

pageContent.addEventListener("click", event => {
  const subsidyButton = event.target.closest("[data-subsidy-id]");
  const conditionButton = event.target.closest("[data-condition-id]");
  const notificationButton = event.target.closest("[data-notification-id]");
  if (subsidyButton) showSubsidyDetail(subsidyButton.dataset.subsidyId);
  if (conditionButton) openConditionDialog(conditionButton.dataset.conditionId);
  if (notificationButton) showNotificationDetail(notificationButton.dataset.notificationId);
});

document.querySelector("#condition-form").addEventListener("submit", event => {
  event.preventDefault();
  const id = document.querySelector("#condition-id").value;
  const keywords = document.querySelector("#condition-keywords").value
    .replaceAll(",", "、").split("、").map(value => value.trim()).filter(Boolean);
  const condition = {
    id: id || `c-${Date.now()}`,
    prefecture: document.querySelector("#condition-prefecture").value.trim(),
    city: document.querySelector("#condition-city").value.trim(),
    industry: document.querySelector("#condition-industry").value.trim(),
    keywords,
    isActive: document.querySelector("#condition-active").checked
  };
  const index = state.conditions.findIndex(item => item.id === id);
  if (index >= 0) state.conditions[index] = condition;
  else state.conditions.push(condition);
  syncNotifications();
  conditionDialog.close();
  renderConditions();
  showToast("条件を保存し、通知を更新しました");
});

document.addEventListener("click", event => {
  const close = event.target.closest("[data-close-dialog]");
  if (close) document.querySelector(`#${close.dataset.closeDialog}`).close();
});

[detailDialog, conditionDialog].forEach(dialog => {
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
});

if (state.user) enterApp();
else updateBadge();
