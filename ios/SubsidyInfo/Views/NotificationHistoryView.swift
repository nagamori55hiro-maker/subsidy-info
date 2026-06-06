import SwiftUI

struct NotificationHistoryView: View {
    @EnvironmentObject private var session: AppSession

    var body: some View {
        List(session.notifications) { notification in
            NavigationLink {
                NotificationDetailView(notification: notification)
                    .task { await session.markRead(id: notification.id) }
            } label: {
                HStack(alignment: .top, spacing: 12) {
                    Circle()
                        .fill(notification.isRead ? Color.clear : Color.indigo)
                        .frame(width: 8, height: 8)
                        .padding(.top, 7)
                    VStack(alignment: .leading, spacing: 6) {
                        Text(notification.title)
                            .font(.headline)
                        Text(notification.matchedConditions.joined(separator: "・"))
                            .font(.subheadline)
                            .foregroundStyle(.indigo)
                        Text(notification.message)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .lineLimit(3)
                    }
                }
                .padding(.vertical, 4)
            }
        }
        .navigationTitle("通知履歴")
        .overlay {
            if session.notifications.isEmpty {
                EmptyStateView(
                    title: "通知はまだありません",
                    systemImage: "bell.slash",
                    description: "条件に一致した補助金がここに保存されます。"
                )
            }
        }
    }
}

private struct NotificationDetailView: View {
    let notification: AppNotification

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Text(notification.message)
                    .font(.body)
                    .textSelection(.enabled)
                    .frame(maxWidth: .infinity, alignment: .leading)
                if let urlString = notification.subsidy?.officialUrl,
                   let url = URL(string: urlString) {
                    Link(destination: url) {
                        Label("公式ページを開く", systemImage: "arrow.up.right.square")
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 8)
                    }
                    .buttonStyle(.borderedProminent)
                }
            }
            .padding()
        }
        .navigationTitle("通知詳細")
        .navigationBarTitleDisplayMode(.inline)
    }
}
