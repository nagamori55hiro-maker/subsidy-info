import Foundation

struct UserProfile: Codable, Identifiable, Hashable {
    let id: UUID
    let email: String
    var name: String
    var plan: String
    var notificationEnabled: Bool?
    let createdAt: String

    enum CodingKeys: String, CodingKey {
        case id, email, name, plan
        case notificationEnabled = "notification_enabled"
        case createdAt = "created_at"
    }
}

struct UserCondition: Codable, Identifiable, Hashable {
    let id: UUID
    let userId: UUID
    var prefecture: String
    var city: String
    var industry: String
    var keywords: [String]
    var isActive: Bool
    let createdAt: String
    var updatedAt: String

    enum CodingKeys: String, CodingKey {
        case id, prefecture, city, industry, keywords
        case userId = "user_id"
        case isActive = "is_active"
        case createdAt = "created_at"
        case updatedAt = "updated_at"
    }
}

struct ConditionInput: Codable {
    var prefecture: String
    var city: String
    var industry: String
    var keywords: [String]
    var isActive: Bool

    enum CodingKeys: String, CodingKey {
        case prefecture, city, industry, keywords
        case isActive = "is_active"
    }
}

struct ProfileInput: Codable {
    let name: String
    let notificationEnabled: Bool

    enum CodingKeys: String, CodingKey {
        case name
        case notificationEnabled = "notification_enabled"
    }
}

struct Subsidy: Codable, Identifiable, Hashable {
    let id: UUID
    let sourceId: UUID?
    let title: String
    let region: String
    let prefecture: String
    let city: String
    let target: String
    let summary: String
    let deadline: String
    let officialUrl: String
    let detectedAt: String

    enum CodingKeys: String, CodingKey {
        case id, title, region, prefecture, city, target, summary, deadline
        case sourceId = "source_id"
        case officialUrl = "official_url"
        case detectedAt = "detected_at"
    }

    var deadlineDisplay: String {
        deadline.replacingOccurrences(of: "-", with: "/")
    }
}

struct AppNotification: Codable, Identifiable, Hashable {
    let id: UUID
    let userId: UUID
    let subsidyId: UUID
    let title: String
    let message: String
    let matchedConditions: [String]
    var isRead: Bool
    let createdAt: String
    var subsidy: Subsidy?

    enum CodingKeys: String, CodingKey {
        case id, title, message, subsidy
        case userId = "user_id"
        case subsidyId = "subsidy_id"
        case matchedConditions = "matched_conditions"
        case isRead = "is_read"
        case createdAt = "created_at"
    }
}

struct AuthResponse: Codable {
    let user: UserProfile
    let accessToken: String?
    let refreshToken: String?
    let expiresAt: Int?

    enum CodingKeys: String, CodingKey {
        case user
        case accessToken = "access_token"
        case refreshToken = "refresh_token"
        case expiresAt = "expires_at"
    }
}

struct BatchResult: Codable {
    let inserted: Int?
    let notificationsCreated: Int?

    enum CodingKeys: String, CodingKey {
        case inserted
        case notificationsCreated = "notifications_created"
    }
}
