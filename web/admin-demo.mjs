const icons = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  subsidies: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
  sources: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  notifications: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  system: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21H9.6v-.09A1.7 1.7 0 0 0 8.5 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3V9.6h.09A1.7 1.7 0 0 0 4.6 8.5a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.09A1.7 1.7 0 0 0 15.5 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.14.38.36.72.66 1 .3.28.68.42 1.1.4H21v4h-.09A1.7 1.7 0 0 0 19.4 15z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.34 5.66"/><path d="M20 4v7h-7"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>',
};

const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] ?? ""}</svg>`;

const subsidies = [
  { id: 1, title: "中小企業デジタル化支援助成金", source: "中小企業庁", region: "全国", deadline: "2026/07/18", detected: "12分前", status: "review", statusLabel: "要確認", target: "中小企業・小規模事業者", summary: "業務効率化に必要なITツール導入費の一部を支援します。クラウドサービスや業務ソフトが対象です。", url: "https://example.go.jp/digital-support" },
  { id: 2, title: "東京都創業支援助成事業 第2回", source: "東京都", region: "東京都", deadline: "2026/08/30", detected: "28分前", status: "review", statusLabel: "要確認", target: "都内で創業予定または創業5年未満の事業者", summary: "創業初期に必要な賃借料、広告費、器具備品購入費などの一部を助成します。", url: "https://example.metro.tokyo.lg.jp/startup" },
  { id: 3, title: "省エネ設備更新促進補助金", source: "大阪府", region: "大阪府", deadline: "2026/09/15", detected: "1時間前", status: "draft", statusLabel: "下書き", target: "大阪府内の中小企業", summary: "高効率空調やLED照明、生産設備の省エネルギー化を支援する制度です。", url: "https://example.pref.osaka.lg.jp/energy" },
  { id: 4, title: "小規模事業者持続化補助金 一般型", source: "ミラサポplus", region: "全国", deadline: "2026/07/31", detected: "3時間前", status: "published", statusLabel: "公開中", target: "小規模事業者", summary: "販路開拓や生産性向上の取組に必要な経費の一部を補助します。", url: "https://example.go.jp/jizokuka" },
  { id: 5, title: "地域資源活用・新商品開発支援補助金", source: "福岡県", region: "福岡県", deadline: "2026/10/10", detected: "昨日", status: "published", statusLabel: "公開中", target: "県内中小企業・地域団体", summary: "地域資源を活用した新商品・新サービスの開発費を支援します。", url: "https://example.pref.fukuoka.lg.jp/product" },
];

const sources = [
  { mark: "中", name: "中小企業庁", url: "chusho.meti.go.jp", last: "12分前", found: 34, success: "99.8%" },
  { mark: "ミ", name: "ミラサポplus", url: "mirasapo-plus.go.jp", last: "25分前", found: 61, success: "99.5%" },
  { mark: "東", name: "東京都産業労働局", url: "sangyo-rodo.metro.tokyo.lg.jp", last: "28分前", found: 18, success: "98.9%" },
  { mark: "大", name: "大阪府", url: "pref.osaka.lg.jp", last: "1時間前", found: 12, success: "100%" },
  { mark: "福", name: "福岡県", url: "pref.fukuoka.lg.jp", last: "2時間前", found: 9, success: "97.6%" },
  { mark: "J", name: "J-Net21", url: "j-net21.smrj.go.jp", last: "2時間前", found: 27, success: "99.2%" },
];

const nav = [
  ["overview", "ダッシュボード", "overview"],
  ["subsidies", "補助金管理", "subsidies", 2],
  ["sources", "情報源・クロール", "sources"],
  ["users", "ユーザー", "users"],
  ["notifications", "通知配信", "notifications"],
  ["system", "システム設定", "system"],
];

const state = { page: "overview", filter: "all" };
const page = document.querySelector("#admin-page");
const drawer = document.querySelector("#review-drawer");
const backdrop = document.querySelector("#drawer-backdrop");

function renderNav() {
  document.querySelector("#admin-nav").innerHTML = `
    <div class="admin-nav-group">OPERATIONS</div>
    ${nav.slice(0, 5).map(([id, label, icon, count]) => navButton(id, label, icon, count)).join("")}
    <div class="admin-nav-group">CONFIGURATION</div>
    ${nav.slice(5).map(([id, label, icon, count]) => navButton(id, label, icon, count)).join("")}
  `;
}

function navButton(id, label, icon, count) {
  return `<button class="admin-nav-button ${state.page === id ? "active" : ""}" data-admin-page="${id}">${svg(icon)}<span>${label}</span>${count ? `<b>${count}</b>` : ""}</button>`;
}

function pageHeading(overline, title, description, actions = "") {
  return `<div class="page-heading"><div><span class="eyebrow">${overline}</span><h1>${title}</h1><p>${description}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ""}</div>`;
}

function metric(label, value, unit, trend, icon, trendClass = "") {
  return `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${svg(icon)}</span></div><strong>${value}<small>${unit}</small></strong><span class="metric-trend ${trendClass}">${trend}</span></article>`;
}

function statusPill(item) {
  return `<span class="status-pill ${item.status}">${item.statusLabel}</span>`;
}

function renderOverview() {
  page.innerHTML = `
    ${pageHeading("OPERATIONS OVERVIEW", "運営ダッシュボード", "補助金情報の収集・公開・通知状況を確認できます。",
      `<button class="admin-button secondary" data-demo-action="crawl">${svg("refresh")}今すぐ巡回</button><button class="admin-button primary" data-admin-page="subsidies">${svg("check")}審査を始める</button>`)}
    <section class="metric-grid">
      ${metric("公開中の補助金", "1,284", "件", "↗ 今週 +46件", "subsidies")}
      ${metric("審査待ち", "12", "件", "2件は締切間近", "clock", "warning")}
      ${metric("登録ユーザー", "438", "人", "↗ 前月比 12.4%", "users")}
      ${metric("通知作成数", "2,916", "件", "過去30日", "notifications", "neutral")}
    </section>
    <section class="admin-grid">
      <article class="admin-panel">
        <div class="panel-head"><div><h2>優先確認キュー</h2><p>自動収集後、公開前の確認が必要な情報</p></div><button class="panel-link" data-admin-page="subsidies">すべて確認 →</button></div>
        <div class="review-list">${subsidies.filter((item) => item.status === "review").map(reviewRow).join("")}</div>
      </article>
      <article class="admin-panel">
        <div class="panel-head"><div><h2>最近の運営アクティビティ</h2><p>自動処理と管理者操作</p></div></div>
        <div class="panel-body activity-list">
          ${activity("success", "check", "新着補助金を検出", "中小企業庁から3件を取得・重複1件を除外", "12分前")}
          ${activity("", "notifications", "一致通知を作成", "84ユーザーへ126件の通知履歴を生成", "14分前")}
          ${activity("warning", "clock", "公開前確認が必要", "東京都創業支援助成事業の締切表記を確認してください", "28分前")}
          ${activity("", "users", "新規ユーザー登録", "本日8名がアカウントを作成", "1時間前")}
        </div>
      </article>
      <article class="admin-panel">
        <div class="panel-head"><div><h2>新規登録ユーザー</h2><p>直近7日間の登録推移</p></div><button class="panel-link" data-admin-page="users">ユーザー一覧 →</button></div>
        <div class="panel-body"><div class="mini-chart">${[35,52,44,68,59,82,75].map((height, index) => `<div class="chart-column"><span style="height:${height}%"></span><span>${["月","火","水","木","金","土","日"][index]}</span></div>`).join("")}</div></div>
      </article>
      <article class="admin-panel">
        <div class="panel-head"><div><h2>クロール稼働状況</h2><p>有効な情報源 18件</p></div><button class="panel-link" data-admin-page="sources">情報源を管理 →</button></div>
        <div class="panel-body activity-list">
          ${activity("success", "sources", "正常稼働", "17情報源・直近24時間の成功率 99.4%", "稼働中")}
          ${activity("warning", "clock", "要確認", "1情報源でページ構造の変更を検出", "3時間前")}
          ${activity("", "trend", "本日の取得", "新規9件・更新18件・重複除外31件", "集計")}
        </div>
      </article>
    </section>
  `;
}

function activity(className, iconName, title, description, time) {
  return `<div class="activity-item"><span class="activity-icon ${className}">${svg(iconName)}</span><div><strong>${title}</strong><p>${description}<br>${time}</p></div></div>`;
}

function reviewRow(item) {
  return `<button class="review-row" data-review-id="${item.id}"><span class="source-favicon">${item.source.slice(0, 1)}</span><span class="review-main"><strong>${item.title}</strong><span class="review-meta">${statusPill(item)}<span>${item.source}</span><span>${item.region}</span><span>締切 ${item.deadline}</span></span></span><span class="row-arrow">›</span></button>`;
}

function renderSubsidies() {
  const filtered = state.filter === "all" ? subsidies : subsidies.filter((item) => item.status === state.filter);
  page.innerHTML = `
    ${pageHeading("SUBSIDY MANAGEMENT", "補助金管理", "収集した制度を確認し、顧客画面への公開状態を管理します。",
      `<button class="admin-button secondary">${svg("upload")}CSV取込</button><button class="admin-button primary">${svg("plus")}手動で追加</button>`)}
    <div class="data-toolbar">
      <div class="tab-set">
        ${[["all","すべて"],["review","要確認 2"],["draft","下書き"],["published","公開中"]].map(([id,label]) => `<button class="tab-button ${state.filter === id ? "active" : ""}" data-status-filter="${id}">${label}</button>`).join("")}
      </div>
      <div class="table-tools"><select class="compact-select"><option>すべての地域</option><option>全国</option><option>東京都</option></select><select class="compact-select"><option>新着順</option><option>締切順</option></select></div>
    </div>
    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>補助金名</th><th>情報源</th><th>地域</th><th>締切</th><th>状態</th><th></th></tr></thead>
        <tbody>${filtered.map((item) => `<tr data-review-id="${item.id}"><td><strong class="table-title">${item.title}</strong><span class="table-sub">検出 ${item.detected}</span></td><td><span class="source-cell"><span class="source-favicon">${item.source.slice(0,1)}</span>${item.source}</span></td><td>${item.region}</td><td>${item.deadline}</td><td>${statusPill(item)}</td><td><button class="row-menu">•••</button></td></tr>`).join("")}</tbody>
      </table>
    </div>
  `;
}

function renderSources() {
  page.innerHTML = `
    ${pageHeading("SOURCE MONITORING", "情報源・クロール管理", "公式サイトの巡回状況、取得件数、エラーを監視します。",
      `<button class="admin-button secondary" data-demo-action="crawl">${svg("refresh")}全情報源を巡回</button><button class="admin-button primary">${svg("plus")}情報源を追加</button>`)}
    <section class="metric-grid">
      ${metric("有効な情報源", "18", "件", "すべて監視中", "sources", "neutral")}
      ${metric("本日の新規検出", "9", "件", "↗ 昨日比 +3", "subsidies")}
      ${metric("成功率", "99.4", "%", "過去24時間", "check")}
      ${metric("要確認エラー", "1", "件", "HTML構造変更", "clock", "warning")}
    </section>
    <section class="source-grid">
      ${sources.map((source) => `<article class="source-card"><div class="source-card-head"><span class="source-favicon">${source.mark}</span><span><strong>${source.name}</strong><small>${source.url}</small></span><span class="source-health">● 正常</span></div><div class="source-stats"><span>最終巡回<strong>${source.last}</strong></span><span>取得制度数<strong>${source.found}件</strong></span><span>30日成功率<strong>${source.success}</strong></span><span>巡回間隔<strong>6時間</strong></span></div></article>`).join("")}
    </section>
  `;
}

function renderPlaceholder(type) {
  const content = {
    users: ["USER MANAGEMENT", "ユーザー管理", "登録ユーザー、利用状況、プラン、停止アカウントを管理します。", "ユーザー一覧・利用状況", "登録条件数、通知利用状況、最終ログインを確認する画面を想定しています。"],
    notifications: ["DELIVERY OPERATIONS", "通知配信管理", "条件一致通知の生成数、失敗、既読率を確認します。", "通知配信レポート", "通知生成履歴、ユーザー別の配信状況、将来のPush通知結果を確認する画面です。"],
    system: ["SYSTEM CONFIGURATION", "システム設定", "権限、バッチ、メール、外部サービスの接続状態を管理します。", "運営・連携設定", "管理者権限、SMTP、Supabase、監視バッチ、監査ログを設定する画面です。"],
  }[type];
  page.innerHTML = `
    ${pageHeading(content[0], content[1], content[2])}
    <section class="placeholder-panel"><div><span>${svg(type)}</span><h2>${content[3]}</h2><p>${content[4]}<br>このUIモックではダッシュボード、補助金審査、情報源監視を中心に作り込んでいます。</p></div></section>
  `;
}

function renderPage() {
  renderNav();
  if (state.page === "overview") renderOverview();
  else if (state.page === "subsidies") renderSubsidies();
  else if (state.page === "sources") renderSources();
  else renderPlaceholder(state.page);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openReview(id) {
  const item = subsidies.find((subsidy) => subsidy.id === Number(id));
  if (!item) return;
  document.querySelector("#drawer-title").textContent = item.title;
  document.querySelector("#drawer-content").innerHTML = `
    <div class="drawer-summary"><div><span>公開状態</span>${statusPill(item)}</div><div><span>検出日時</span><strong>${item.detected}</strong></div><div><span>地域</span><strong>${item.region}</strong></div><div><span>締切</span><strong>${item.deadline}</strong></div></div>
    <section class="drawer-section"><h3>対象</h3><p>${item.target}</p></section>
    <section class="drawer-section"><h3>要約</h3><p>${item.summary}</p></section>
    <section class="drawer-section"><h3>自動品質チェック</h3><div class="quality-checks"><div class="quality-row"><span>公式ドメイン</span><span>✓ 確認済み</span></div><div class="quality-row"><span>締切日</span><span>✓ 取得済み</span></div><div class="quality-row"><span>重複情報</span><span>✓ なし</span></div><div class="quality-row"><span>本文変更</span><span>✓ 初回検出</span></div></div></section>
    <section class="drawer-section"><h3>公式URL</h3><a class="drawer-url" href="${item.url}" target="_blank" rel="noopener noreferrer">${item.url}</a></section>
    <div class="drawer-actions"><button class="admin-button danger" data-review-action="reject" data-id="${item.id}">非公開</button><button class="admin-button secondary" data-review-action="draft" data-id="${item.id}">下書き保存</button><button class="admin-button success" data-review-action="publish" data-id="${item.id}">確認して公開</button></div>
  `;
  drawer.classList.add("open");
  backdrop.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
}

function closeReview() {
  drawer.classList.remove("open");
  backdrop.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
}

function showToast(message) {
  const toast = document.querySelector("#admin-toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2500);
}

document.addEventListener("click", (event) => {
  const pageButton = event.target.closest("[data-admin-page]");
  const reviewTarget = event.target.closest("[data-review-id]");
  const filter = event.target.closest("[data-status-filter]");
  const action = event.target.closest("[data-review-action]");
  const demoAction = event.target.closest("[data-demo-action]");
  if (pageButton) {
    state.page = pageButton.dataset.adminPage;
    renderPage();
  }
  if (reviewTarget) openReview(reviewTarget.dataset.reviewId);
  if (filter) {
    state.filter = filter.dataset.statusFilter;
    renderSubsidies();
  }
  if (demoAction) showToast("巡回バッチを開始しました（UIモック）");
  if (action) {
    const item = subsidies.find((subsidy) => subsidy.id === Number(action.dataset.id));
    if (!item) return;
    const next = action.dataset.reviewAction;
    item.status = next === "publish" ? "published" : next === "reject" ? "rejected" : "draft";
    item.statusLabel = next === "publish" ? "公開中" : next === "reject" ? "非公開" : "下書き";
    closeReview();
    renderPage();
    showToast(next === "publish" ? "補助金情報を公開しました（UIモック）" : "公開状態を更新しました（UIモック）");
  }
});

document.querySelector("#drawer-close").addEventListener("click", closeReview);
backdrop.addEventListener("click", closeReview);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeReview();
});

renderPage();
