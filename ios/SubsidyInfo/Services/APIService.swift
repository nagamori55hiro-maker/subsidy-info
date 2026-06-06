import Foundation

protocol APIService {
    func restoreSession() async throws -> UserProfile?
    func signUp(email: String, password: String, name: String) async throws -> UserProfile
    func login(email: String, password: String) async throws -> UserProfile
    func logout() async throws
    func updateProfile(name: String, notificationEnabled: Bool) async throws -> UserProfile

    func fetchConditions() async throws -> [UserCondition]
    func createCondition(_ input: ConditionInput) async throws -> UserCondition
    func updateCondition(id: UUID, input: ConditionInput) async throws -> UserCondition
    func deleteCondition(id: UUID) async throws

    func fetchSubsidies() async throws -> [Subsidy]
    func fetchSubsidy(id: UUID) async throws -> Subsidy
    func fetchNotifications() async throws -> [AppNotification]
    func markNotificationRead(id: UUID) async throws
    func matchConditions() async throws
}

enum APIError: LocalizedError {
    case invalidConfiguration
    case invalidResponse
    case unauthorized
    case server(String)

    var errorDescription: String? {
        switch self {
        case .invalidConfiguration:
            return "Supabaseの接続設定が不足しています。"
        case .invalidResponse:
            return "サーバーから不正な応答が返されました。"
        case .unauthorized:
            return "ログインの有効期限が切れました。"
        case .server(let message):
            return message
        }
    }
}
