import SwiftUI

struct HomeView: View {
    @EnvironmentObject private var session: AppSession

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 24) {
                if session.isDemoMode {
                    Label("デモデータを表示中", systemImage: "info.circle")
                        .font(.footnote)
                        .foregroundStyle(.indigo)
                }
                SubsidySection(title: "新着補助金", items: Array(session.subsidies.prefix(3)))
                SubsidySection(title: "締切が近い補助金", items: Array(session.approachingDeadline.prefix(3)))
                SubsidySection(title: "自分の条件に一致", items: Array(session.matchedSubsidies.prefix(3)))
            }
            .padding()
        }
        .navigationTitle("ホーム")
        .refreshable { await session.refresh() }
        .overlay {
            if session.isLoading && session.subsidies.isEmpty {
                ProgressView()
            }
        }
    }
}

private struct SubsidySection: View {
    let title: String
    let items: [Subsidy]

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title)
                .font(.title3.bold())
            if items.isEmpty {
                Text("該当する情報はありません")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .padding(.vertical, 12)
            } else {
                ForEach(items) { subsidy in
                    NavigationLink(value: subsidy) {
                        SubsidyRow(subsidy: subsidy)
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .navigationDestination(for: Subsidy.self) {
            SubsidyDetailView(subsidy: $0)
        }
    }
}
