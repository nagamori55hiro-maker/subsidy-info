import SwiftUI

struct SettingsView: View {
    @EnvironmentObject private var session: AppSession

    var body: some View {
        Form {
            Section("ユーザー情報") {
                LabeledContent("名前", value: session.currentUser?.name ?? "")
                LabeledContent("メール", value: session.currentUser?.email ?? "")
                LabeledContent("プラン", value: session.currentUser?.plan.uppercased() ?? "FREE")
            }
            Section("通知") {
                Toggle("アプリ内通知", isOn: Binding(
                    get: { session.notificationsEnabled },
                    set: { enabled in
                        Task { await session.setNotificationsEnabled(enabled) }
                    }
                ))
                Text("OFFにすると未読バッジを非表示にします。条件一致の履歴は引き続き保存されます。MVPではPush通知は送信しません。")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Section("接続") {
                LabeledContent("データ", value: session.isDemoMode ? "デモ" : "Supabase")
            }
            Section {
                Button("ログアウト", role: .destructive) {
                    Task { await session.logout() }
                }
            }
        }
        .navigationTitle("設定")
    }
}
