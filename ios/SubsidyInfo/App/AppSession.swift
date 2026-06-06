import Foundation
import Combine

@MainActor
final class AppSession: ObservableObject {
    @Published var currentUser: UserProfile?
    @Published var conditions: [UserCondition] = []
    @Published var subsidies: [Subsidy] = []
    @Published var notifications: [AppNotification] = []
    @Published var isLoading = false
    @Published var errorMessage: String?
    @Published var notificationsEnabled: Bool {
        didSet {
            UserDefaults.standard.set(notificationsEnabled, forKey: "notifications_enabled")
        }
    }

    let isDemoMode: Bool
    private let service: APIService

    init() {
        let configuration = AppConfiguration.current
        isDemoMode = configuration.useDemoData
        notificationsEnabled = UserDefaults.standard.object(forKey: "notifications_enabled") as? Bool ?? true
        if configuration.useDemoData {
            service = DemoAPIClient()
        } else if let remoteService = try? SupabaseAPIClient(configuration: configuration) {
            service = remoteService
        } else {
            service = DemoAPIClient()
        }
    }

    func restoreSession() async {
        await perform {
            self.currentUser = try await self.service.restoreSession()
            if let user = self.currentUser {
                self.notificationsEnabled = user.notificationEnabled ?? self.notificationsEnabled
                try await self.loadAll()
            }
        }
    }

    func login(email: String, password: String) async {
        await perform {
            self.currentUser = try await self.service.login(email: email, password: password)
            self.notificationsEnabled = self.currentUser?.notificationEnabled ?? self.notificationsEnabled
            try await self.loadAll()
        }
    }

    func signUp(email: String, password: String, name: String) async {
        await perform {
            self.currentUser = try await self.service.signUp(email: email, password: password, name: name)
            self.notificationsEnabled = self.currentUser?.notificationEnabled ?? self.notificationsEnabled
            try await self.loadAll()
        }
    }

    func logout() async {
        await perform {
            try await self.service.logout()
            self.currentUser = nil
            self.conditions = []
            self.subsidies = []
            self.notifications = []
        }
    }

    func loadAll() async throws {
        async let conditions = service.fetchConditions()
        async let subsidies = service.fetchSubsidies()
        async let notifications = service.fetchNotifications()
        self.conditions = try await conditions
        self.subsidies = try await subsidies
        self.notifications = try await notifications
    }

    func refresh() async {
        await perform {
            try await self.loadAll()
        }
    }

    func saveCondition(id: UUID?, input: ConditionInput) async -> Bool {
        var succeeded = false
        await perform {
            if let id {
                _ = try await self.service.updateCondition(id: id, input: input)
            } else {
                _ = try await self.service.createCondition(input)
            }
            try await self.service.matchConditions()
            try await self.loadAll()
            succeeded = true
        }
        return succeeded
    }

    func deleteCondition(id: UUID) async {
        await perform {
            try await self.service.deleteCondition(id: id)
            self.conditions = try await self.service.fetchConditions()
        }
    }

    func markRead(id: UUID) async {
        await perform(showLoading: false) {
            try await self.service.markNotificationRead(id: id)
            if let index = self.notifications.firstIndex(where: { $0.id == id }) {
                self.notifications[index].isRead = true
            }
        }
    }

    func setNotificationsEnabled(_ enabled: Bool) async {
        let previous = notificationsEnabled
        notificationsEnabled = enabled
        await perform(showLoading: false) {
            guard let user = self.currentUser else { return }
            do {
                let updated = try await self.service.updateProfile(
                    name: user.name,
                    notificationEnabled: enabled
                )
                self.currentUser = updated
            } catch {
                self.notificationsEnabled = previous
                throw error
            }
        }
    }

    var matchedSubsidies: [Subsidy] {
        let ids = Set(notifications.map(\.subsidyId))
        return subsidies.filter { ids.contains($0.id) }
    }

    var approachingDeadline: [Subsidy] {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        let limit = Calendar.current.date(byAdding: .day, value: 60, to: Date()) ?? Date()
        return subsidies.filter {
            guard let deadline = formatter.date(from: $0.deadline) else { return false }
            return deadline >= Calendar.current.startOfDay(for: Date()) && deadline <= limit
        }
        .sorted { $0.deadline < $1.deadline }
    }

    private func perform(showLoading: Bool = true, operation: () async throws -> Void) async {
        if showLoading { isLoading = true }
        errorMessage = nil
        do {
            try await operation()
        } catch {
            errorMessage = error.localizedDescription
        }
        if showLoading { isLoading = false }
    }
}
