const SESSION_KEY = "subsidy-info-web-session-v1";

export class RemoteRepository {
  constructor(config) {
    this.baseUrl = String(config.apiBaseUrl ?? "").replace(/\/$/, "");
    this.anonKey = config.anonKey ?? "";
    this.session = this.loadSession();
  }

  get mode() { return "remote"; }

  loadSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY)) ?? {};
    } catch {
      return {};
    }
  }

  saveSession(session) {
    this.session = session ?? {};
    if (session?.access_token || session?.refresh_token) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(this.session));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  async request(path, options = {}, allowRefresh = true) {
    const headers = {
      "Content-Type": "application/json",
      apikey: this.anonKey,
      ...(options.headers ?? {})
    };
    if (this.session.access_token) headers.Authorization = `Bearer ${this.session.access_token}`;

    const response = await fetch(`${this.baseUrl}${path}`, { ...options, headers });
    if (response.status === 401 && allowRefresh && this.session.refresh_token) {
      await this.refresh();
      return this.request(path, options, false);
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `通信に失敗しました（${response.status}）`);
    return data;
  }

  async refresh() {
    const response = await fetch(`${this.baseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: this.anonKey },
      body: JSON.stringify({ refresh_token: this.session.refresh_token })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token) {
      this.saveSession(null);
      throw new Error(data.error || "セッションの有効期限が切れました。");
    }
    this.saveSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token ?? this.session.refresh_token,
      expires_at: data.expires_at
    });
    return data.user;
  }

  async restoreSession() {
    if (!this.session.access_token && !this.session.refresh_token) return null;
    try {
      return await this.request("/me");
    } catch {
      this.saveSession(null);
      return null;
    }
  }

  async login(email, password) {
    const data = await this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    }, false);
    this.saveSession(data);
    return { user: data.user, signedIn: true };
  }

  async signup(email, password, name) {
    const data = await this.request("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password, name })
    }, false);
    if (data.access_token) this.saveSession(data);
    return { user: data.user, signedIn: Boolean(data.access_token) };
  }

  async logout() {
    try {
      if (this.session.access_token) {
        await this.request("/auth/logout", { method: "POST" });
      }
    } finally {
      this.saveSession(null);
    }
  }

  updateProfile(input) {
    return this.request("/me", { method: "PUT", body: JSON.stringify(input) });
  }

  fetchConditions() { return this.request("/conditions"); }
  createCondition(input) {
    return this.request("/conditions", { method: "POST", body: JSON.stringify(input) });
  }
  updateCondition(id, input) {
    return this.request(`/conditions/${id}`, { method: "PUT", body: JSON.stringify(input) });
  }
  deleteCondition(id) {
    return this.request(`/conditions/${id}`, { method: "DELETE" });
  }
  fetchSubsidies() { return this.request("/subsidies?limit=200"); }
  fetchNotifications() { return this.request("/notifications"); }
  markNotificationRead(id) {
    return this.request(`/notifications/${id}/read`, { method: "PUT" });
  }
  matchConditions() {
    return this.request("/batch/match-user-conditions", { method: "POST" });
  }
}
