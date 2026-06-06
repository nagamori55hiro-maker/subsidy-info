import Foundation

actor SupabaseAPIClient: APIService {
    private let baseURL: URL
    private let anonKey: String
    private var accessToken: String?
    private var refreshToken: String?
    private let session: URLSession

    init(configuration: AppConfiguration = .current, session: URLSession = .shared) throws {
        guard let projectURL = configuration.supabaseURL else {
            throw APIError.invalidConfiguration
        }
        self.baseURL = projectURL.appendingPathComponent("functions/v1/api")
        self.anonKey = configuration.supabaseAnonKey
        self.session = session
        self.accessToken = TokenStore.loadAccessToken()
        self.refreshToken = TokenStore.loadRefreshToken()
    }

    func restoreSession() async throws -> UserProfile? {
        guard accessToken != nil else { return nil }
        do {
            let response: UserProfile = try await request(path: "/me")
            return response
        } catch {
            saveTokens(accessToken: nil, refreshToken: nil)
            return nil
        }
    }

    func signUp(email: String, password: String, name: String) async throws -> UserProfile {
        let body = ["email": email, "password": password, "name": name]
        let response: AuthResponse = try await request(path: "/auth/signup", method: "POST", body: body)
        guard response.accessToken != nil else {
            throw APIError.server("確認メールを送信しました。メール確認後にログインしてください。")
        }
        saveTokens(accessToken: response.accessToken, refreshToken: response.refreshToken)
        return response.user
    }

    func login(email: String, password: String) async throws -> UserProfile {
        let body = ["email": email, "password": password]
        let response: AuthResponse = try await request(path: "/auth/login", method: "POST", body: body)
        saveTokens(accessToken: response.accessToken, refreshToken: response.refreshToken)
        return response.user
    }

    func logout() async throws {
        defer { saveTokens(accessToken: nil, refreshToken: nil) }
        let _: EmptyResponse = try await request(path: "/auth/logout", method: "POST")
    }

    func updateProfile(name: String, notificationEnabled: Bool) async throws -> UserProfile {
        let body = ProfileInput(name: name, notificationEnabled: notificationEnabled)
        return try await request(path: "/me", method: "PUT", body: body)
    }

    func fetchConditions() async throws -> [UserCondition] {
        try await request(path: "/conditions")
    }

    func createCondition(_ input: ConditionInput) async throws -> UserCondition {
        try await request(path: "/conditions", method: "POST", body: input)
    }

    func updateCondition(id: UUID, input: ConditionInput) async throws -> UserCondition {
        try await request(path: "/conditions/\(id)", method: "PUT", body: input)
    }

    func deleteCondition(id: UUID) async throws {
        let _: EmptyResponse = try await request(path: "/conditions/\(id)", method: "DELETE")
    }

    func fetchSubsidies() async throws -> [Subsidy] {
        try await request(path: "/subsidies")
    }

    func fetchSubsidy(id: UUID) async throws -> Subsidy {
        try await request(path: "/subsidies/\(id)")
    }

    func fetchNotifications() async throws -> [AppNotification] {
        try await request(path: "/notifications")
    }

    func markNotificationRead(id: UUID) async throws {
        let _: EmptyResponse = try await request(path: "/notifications/\(id)/read", method: "PUT")
    }

    func matchConditions() async throws {
        let _: BatchResult = try await request(path: "/batch/match-user-conditions", method: "POST")
    }

    private func saveTokens(accessToken: String?, refreshToken: String?) {
        self.accessToken = accessToken
        self.refreshToken = refreshToken
        TokenStore.save(accessToken: accessToken, refreshToken: refreshToken)
    }

    private func request<Response: Decodable>(
        path: String,
        method: String = "GET"
    ) async throws -> Response {
        try await performRequest(path: path, method: method, body: nil, allowRefresh: true)
    }

    private func request<Response: Decodable, Body: Encodable>(
        path: String,
        method: String,
        body: Body
    ) async throws -> Response {
        try await performRequest(path: path, method: method, body: JSONEncoder().encode(body), allowRefresh: true)
    }

    private func performRequest<Response: Decodable>(
        path: String,
        method: String,
        body: Data?,
        allowRefresh: Bool
    ) async throws -> Response {
        var request = URLRequest(url: baseURL.appendingPathComponent(path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))))
        request.httpMethod = method
        request.setValue(anonKey, forHTTPHeaderField: "apikey")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let accessToken {
            request.setValue("Bearer \(accessToken)", forHTTPHeaderField: "Authorization")
        }
        request.httpBody = body

        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }
        guard (200..<300).contains(http.statusCode) else {
            if http.statusCode == 401, allowRefresh, refreshToken != nil {
                try await refreshSession()
                return try await performRequest(path: path, method: method, body: body, allowRefresh: false)
            }
            if http.statusCode == 401 { throw APIError.unauthorized }
            let message = (try? JSONDecoder().decode(ErrorResponse.self, from: data).error)
                ?? "サーバーエラーが発生しました。"
            throw APIError.server(message)
        }
        return try JSONDecoder().decode(Response.self, from: data)
    }

    private func refreshSession() async throws {
        guard let refreshToken else { throw APIError.unauthorized }
        let body = ["refresh_token": refreshToken]
        let data = try JSONEncoder().encode(body)
        let response: AuthResponse = try await performRequest(
            path: "/auth/refresh",
            method: "POST",
            body: data,
            allowRefresh: false
        )
        guard let accessToken = response.accessToken else { throw APIError.unauthorized }
        saveTokens(accessToken: accessToken, refreshToken: response.refreshToken ?? refreshToken)
    }
}

private struct ErrorResponse: Decodable {
    let error: String
}

private struct EmptyResponse: Decodable {}
