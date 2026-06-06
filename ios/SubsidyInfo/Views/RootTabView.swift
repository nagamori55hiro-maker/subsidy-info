import SwiftUI

struct RootTabView: View {
    @EnvironmentObject private var session: AppSession

    var body: some View {
        TabView {
            NavigationStack { HomeView() }
                .tabItem { Label("ホーム", systemImage: "house.fill") }

            NavigationStack { SubsidyListView(subsidies: session.subsidies) }
                .tabItem { Label("補助金", systemImage: "list.bullet.rectangle") }

            NavigationStack { ConditionsView() }
                .tabItem { Label("条件", systemImage: "slider.horizontal.3") }

            NavigationStack { NotificationHistoryView() }
                .tabItem { Label("通知", systemImage: "bell.fill") }
                .badge(session.notificationsEnabled ? session.notifications.filter { !$0.isRead }.count : 0)

            NavigationStack { SettingsView() }
                .tabItem { Label("設定", systemImage: "gearshape.fill") }
        }
        .tint(.indigo)
        .task {
            if session.subsidies.isEmpty {
                await session.refresh()
            }
        }
        .alert("エラー", isPresented: Binding(
            get: { session.errorMessage != nil },
            set: { if !$0 { session.errorMessage = nil } }
        )) {
            Button("閉じる", role: .cancel) {}
        } message: {
            Text(session.errorMessage ?? "")
        }
    }
}

struct EmptyStateView: View {
    let title: String
    let systemImage: String
    var description: String?

    var body: some View {
        VStack(spacing: 10) {
            Image(systemName: systemImage)
                .font(.largeTitle)
                .foregroundStyle(.secondary)
            Text(title)
                .font(.headline)
            if let description {
                Text(description)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
        }
        .padding()
    }
}
