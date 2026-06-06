import Foundation

actor DemoAPIClient: APIService {
    private let demoUserId = UUID(uuidString: "11111111-1111-1111-1111-111111111111")!
    private let subsidyId = UUID(uuidString: "33333333-3333-3333-3333-333333333333")!
    private var currentUser: UserProfile?
    private var conditions: [UserCondition] = []
    private var subsidies: [Subsidy] = []
    private var notifications: [AppNotification] = []

    init() {
        let now = ISO8601DateFormatter().string(from: Date())
        subsidies = [
            Subsidy(
                id: subsidyId,
                sourceId: UUID(uuidString: "22222222-2222-2222-2222-222222222222"),
                title: "小規模事業者向け販路開拓補助金",
                region: "東京都",
                prefecture: "東京都",
                city: "",
                target: "中小企業・個人事業主",
                summary: "東京都の小規模事業者向け販路開拓支援制度です。広告費・販促費の一部が補助されます。",
                deadline: "2026-07-31",
                officialUrl: "https://example.com",
                detectedAt: now
            ),
            Subsidy(
                id: UUID(uuidString: "44444444-4444-4444-4444-444444444444")!,
                sourceId: nil,
                title: "中小企業デジタル化支援助成金",
                region: "全国",
                prefecture: "",
                city: "",
                target: "中小企業",
                summary: "業務効率化に必要なITツール導入費の一部を支援します。",
                deadline: "2026-06-30",
                officialUrl: "https://example.com/digital",
                detectedAt: now
            )
        ]
    }

    func restoreSession() async throws -> UserProfile? {
        currentUser
    }

    func signUp(email: String, password: String, name: String) async throws -> UserProfile {
        guard email.contains("@"), password.count >= 6 else {
            throw APIError.server("メールアドレスと6文字以上のパスワードを入力してください。")
        }
        let user = UserProfile(
            id: demoUserId,
            email: email,
            name: name.isEmpty ? "ユーザー" : name,
            plan: "free",
            notificationEnabled: true,
            createdAt: ISO8601DateFormatter().string(from: Date())
        )
        currentUser = user
        seedUserDataIfNeeded(userId: user.id)
        return user
    }

    func login(email: String, password: String) async throws -> UserProfile {
        guard email.contains("@"), password.count >= 6 else {
            throw APIError.server("メールアドレスまたはパスワードを確認してください。")
        }
        let user = UserProfile(
            id: demoUserId,
            email: email,
            name: "デモユーザー",
            plan: "free",
            notificationEnabled: true,
            createdAt: ISO8601DateFormatter().string(from: Date())
        )
        currentUser = user
        seedUserDataIfNeeded(userId: user.id)
        return user
    }

    func logout() async throws {
        currentUser = nil
    }

    func updateProfile(name: String, notificationEnabled: Bool) async throws -> UserProfile {
        var user = try requireLogin()
        user.name = name
        user.notificationEnabled = notificationEnabled
        currentUser = user
        return user
    }

    func fetchConditions() async throws -> [UserCondition] {
        try requireLogin()
        return conditions
    }

    func createCondition(_ input: ConditionInput) async throws -> UserCondition {
        let user = try requireLogin()
        let now = ISO8601DateFormatter().string(from: Date())
        let condition = UserCondition(
            id: UUID(),
            userId: user.id,
            prefecture: input.prefecture,
            city: input.city,
            industry: input.industry,
            keywords: input.keywords,
            isActive: input.isActive,
            createdAt: now,
            updatedAt: now
        )
        conditions.append(condition)
        generateNotifications()
        return condition
    }

    func updateCondition(id: UUID, input: ConditionInput) async throws -> UserCondition {
        try requireLogin()
        guard let index = conditions.firstIndex(where: { $0.id == id }) else {
            throw APIError.server("条件が見つかりません。")
        }
        conditions[index].prefecture = input.prefecture
        conditions[index].city = input.city
        conditions[index].industry = input.industry
        conditions[index].keywords = input.keywords
        conditions[index].isActive = input.isActive
        conditions[index].updatedAt = ISO8601DateFormatter().string(from: Date())
        generateNotifications()
        return conditions[index]
    }

    func deleteCondition(id: UUID) async throws {
        try requireLogin()
        conditions.removeAll { $0.id == id }
    }

    func fetchSubsidies() async throws -> [Subsidy] {
        try requireLogin()
        return subsidies.sorted { $0.detectedAt > $1.detectedAt }
    }

    func fetchSubsidy(id: UUID) async throws -> Subsidy {
        try requireLogin()
        guard let subsidy = subsidies.first(where: { $0.id == id }) else {
            throw APIError.server("補助金情報が見つかりません。")
        }
        return subsidy
    }

    func fetchNotifications() async throws -> [AppNotification] {
        try requireLogin()
        return notifications.sorted { $0.createdAt > $1.createdAt }
    }

    func markNotificationRead(id: UUID) async throws {
        try requireLogin()
        if let index = notifications.firstIndex(where: { $0.id == id }) {
            notifications[index].isRead = true
        }
    }

    func matchConditions() async throws {
        try requireLogin()
        generateNotifications()
    }

    @discardableResult
    private func requireLogin() throws -> UserProfile {
        guard let currentUser else { throw APIError.unauthorized }
        return currentUser
    }

    private func seedUserDataIfNeeded(userId: UUID) {
        guard conditions.isEmpty else { return }
        let now = ISO8601DateFormatter().string(from: Date())
        conditions = [
            UserCondition(
                id: UUID(uuidString: "55555555-5555-5555-5555-555555555555")!,
                userId: userId,
                prefecture: "東京都",
                city: "",
                industry: "",
                keywords: ["販路開拓", "IT導入"],
                isActive: true,
                createdAt: now,
                updatedAt: now
            )
        ]
        generateNotifications()
    }

    private func generateNotifications() {
        guard let user = currentUser else { return }
        for subsidy in subsidies {
            for condition in conditions where condition.isActive {
                let matched = matchedValues(condition: condition, subsidy: subsidy)
                guard conditionMatches(condition, subsidy: subsidy), !matched.isEmpty else { continue }
                guard !notifications.contains(where: { $0.userId == user.id && $0.subsidyId == subsidy.id }) else {
                    continue
                }
                notifications.append(
                    AppNotification(
                        id: UUID(),
                        userId: user.id,
                        subsidyId: subsidy.id,
                        title: subsidy.title,
                        message: notificationMessage(subsidy: subsidy, matched: matched),
                        matchedConditions: matched,
                        isRead: false,
                        createdAt: ISO8601DateFormatter().string(from: Date()),
                        subsidy: subsidy
                    )
                )
            }
        }
    }

    private func conditionMatches(_ condition: UserCondition, subsidy: Subsidy) -> Bool {
        let searchable = [subsidy.title, subsidy.target, subsidy.summary].joined(separator: " ")
        let regionMatches = condition.prefecture.isEmpty
            || subsidy.prefecture == condition.prefecture
            || subsidy.region == "全国"
        let cityMatches = condition.city.isEmpty || subsidy.city == condition.city
        let industryMatches = condition.industry.isEmpty || searchable.localizedCaseInsensitiveContains(condition.industry)
        let keywordMatches = condition.keywords.isEmpty
            || condition.keywords.contains { searchable.localizedCaseInsensitiveContains($0) }
        return regionMatches && cityMatches && industryMatches && keywordMatches
    }

    private func matchedValues(condition: UserCondition, subsidy: Subsidy) -> [String] {
        let searchable = [subsidy.title, subsidy.target, subsidy.summary].joined(separator: " ")
        var values: [String] = []
        if !condition.prefecture.isEmpty,
           subsidy.prefecture == condition.prefecture || subsidy.region == "全国" {
            values.append(condition.prefecture)
        }
        if !condition.city.isEmpty, subsidy.city == condition.city {
            values.append(condition.city)
        }
        if !condition.industry.isEmpty, searchable.localizedCaseInsensitiveContains(condition.industry) {
            values.append(condition.industry)
        }
        values.append(contentsOf: condition.keywords.filter {
            searchable.localizedCaseInsensitiveContains($0)
        })
        return NSOrderedSet(array: values).array.compactMap { $0 as? String }
    }

    private func notificationMessage(subsidy: Subsidy, matched: [String]) -> String {
        let bullets = matched.map { "・\($0)" }.joined(separator: "\n")
        return """
        【補助金情報】

        名称：\(subsidy.title)
        地域：\(subsidy.region)
        対象：\(subsidy.target)
        締切：\(subsidy.deadlineDisplay)

        一致条件：
        \(bullets)

        要約：
        \(subsidy.summary)

        URL：
        \(subsidy.officialUrl)
        """
    }
}
