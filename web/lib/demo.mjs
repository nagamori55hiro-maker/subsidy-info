import { createNotificationMessage, matchedValues } from "./domain.mjs";

const STORAGE_KEY = "subsidy-info-production-web-demo-v1";
const now = () => new Date().toISOString();

export const demoSubsidies = [
  {
    id: "33333333-3333-3333-3333-333333333333",
    source_id: "22222222-2222-2222-2222-222222222222",
    title: "小規模事業者向け販路開拓補助金",
    region: "東京都",
    prefecture: "東京都",
    city: "",
    target: "中小企業・個人事業主",
    summary: "東京都の小規模事業者向け販路開拓支援制度です。広告費・販促費の一部が補助されます。",
    deadline: "2026-07-31",
    official_url: "https://example.com",
    detected_at: "2026-06-06T01:00:00Z"
  },
  {
    id: "44444444-4444-4444-4444-444444444444",
    source_id: null,
    title: "中小企業デジタル化支援助成金",
    region: "全国",
    prefecture: "",
    city: "",
    target: "中小企業",
    summary: "業務効率化に必要なITツール導入費の一部を支援します。クラウドサービスや業務ソフトが対象です。",
    deadline: "2026-06-30",
    official_url: "https://example.com/digital",
    detected_at: "2026-06-05T01:00:00Z"
  },
  {
    id: "66666666-6666-6666-6666-666666666666",
    source_id: null,
    title: "創業・スタートアップ設備投資支援事業",
    region: "神奈川県",
    prefecture: "神奈川県",
    city: "横浜市",
    target: "創業5年以内の中小企業・個人事業主",
    summary: "創業初期に必要な機械装置、店舗設備、業務用システムの導入費を補助します。",
    deadline: "2026-08-20",
    official_url: "https://example.com/startup",
    detected_at: "2026-06-04T01:00:00Z"
  },
  {
    id: "77777777-7777-7777-7777-777777777777",
    source_id: null,
    title: "省エネルギー設備更新補助金",
    region: "大阪府",
    prefecture: "大阪府",
    city: "",
    target: "府内に事業所を持つ中小企業",
    summary: "空調、照明、生産設備などの省エネルギー型設備への更新費用を支援します。",
    deadline: "2026-09-15",
    official_url: "https://example.com/energy",
    detected_at: "2026-06-03T01:00:00Z"
  },
  {
    id: "88888888-8888-8888-8888-888888888888",
    source_id: null,
    title: "地域資源活用・新商品開発支援補助金",
    region: "福岡県",
    prefecture: "福岡県",
    city: "",
    target: "中小企業・地域団体",
    summary: "地域の農林水産物や観光資源を活用した新商品・新サービスの開発費を支援します。",
    deadline: "2026-10-10",
    official_url: "https://example.com/local-product",
    detected_at: "2026-06-02T01:00:00Z"
  }
];

function freshState() {
  return {
    user: null,
    profile: {
      id: "11111111-1111-1111-1111-111111111111",
      email: "demo@example.com",
      name: "デモユーザー",
      plan: "free",
      notification_enabled: true,
      created_at: now()
    },
    conditions: [
      {
        id: "55555555-5555-5555-5555-555555555555",
        user_id: "11111111-1111-1111-1111-111111111111",
        prefecture: "東京都",
        city: "",
        industry: "",
        keywords: ["販路開拓", "IT導入"],
        is_active: true,
        created_at: now(),
        updated_at: now()
      }
    ],
    notifications: []
  };
}

export class DemoRepository {
  constructor() {
    this.state = this.load();
    this.generateNotifications();
  }

  get mode() { return "demo"; }

  load() {
    try {
      return { ...freshState(), ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
    } catch {
      return freshState();
    }
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  async restoreSession() {
    return this.state.user ? this.state.profile : null;
  }

  async login(email, password) {
    if (!email.includes("@") || password.length < 6) throw new Error("ログイン情報を確認してください。");
    this.state.profile.email = email;
    this.state.user = this.state.profile.id;
    this.save();
    return { user: this.state.profile, signedIn: true };
  }

  async signup(email, password, name) {
    if (!email.includes("@") || password.length < 6) {
      throw new Error("メールアドレスと6文字以上のパスワードを入力してください。");
    }
    this.state.profile = { ...this.state.profile, email, name: name || "ユーザー" };
    this.state.user = this.state.profile.id;
    this.save();
    return { user: this.state.profile, signedIn: true };
  }

  async logout() {
    this.state.user = null;
    this.save();
  }

  async updateProfile(input) {
    this.state.profile = {
      ...this.state.profile,
      name: input.name ?? this.state.profile.name,
      notification_enabled: input.notification_enabled ?? this.state.profile.notification_enabled
    };
    this.save();
    return this.state.profile;
  }

  async fetchConditions() { return structuredClone(this.state.conditions); }
  async fetchSubsidies() { return structuredClone(demoSubsidies); }
  async fetchNotifications() { return structuredClone(this.state.notifications); }

  async createCondition(input) {
    const condition = {
      ...input,
      id: crypto.randomUUID(),
      user_id: this.state.profile.id,
      created_at: now(),
      updated_at: now()
    };
    this.state.conditions.unshift(condition);
    this.generateNotifications();
    return condition;
  }

  async updateCondition(id, input) {
    const index = this.state.conditions.findIndex((item) => item.id === id);
    if (index < 0) throw new Error("条件が見つかりません。");
    this.state.conditions[index] = {
      ...this.state.conditions[index],
      ...input,
      updated_at: now()
    };
    this.generateNotifications();
    return this.state.conditions[index];
  }

  async deleteCondition(id) {
    this.state.conditions = this.state.conditions.filter((item) => item.id !== id);
    this.generateNotifications();
  }

  async markNotificationRead(id) {
    const item = this.state.notifications.find((notification) => notification.id === id);
    if (item) item.is_read = true;
    this.save();
  }

  async matchConditions() {
    this.generateNotifications();
    return { notifications_created: this.state.notifications.length };
  }

  reset() {
    this.state = freshState();
    this.state.user = this.state.profile.id;
    this.generateNotifications();
  }

  generateNotifications() {
    const previous = new Map(this.state.notifications.map((item) => [item.subsidy_id, item]));
    const generated = [];
    for (const subsidy of demoSubsidies) {
      for (const condition of this.state.conditions) {
        const matched = matchedValues(condition, subsidy);
        if (!matched.length || generated.some((item) => item.subsidy_id === subsidy.id)) continue;
        const existing = previous.get(subsidy.id);
        generated.push({
          id: existing?.id ?? crypto.randomUUID(),
          user_id: this.state.profile.id,
          subsidy_id: subsidy.id,
          title: subsidy.title,
          message: createNotificationMessage(subsidy, matched),
          matched_conditions: matched,
          is_read: existing?.is_read ?? false,
          created_at: existing?.created_at ?? now(),
          subsidy
        });
      }
    }
    this.state.notifications = generated;
    this.save();
  }
}
