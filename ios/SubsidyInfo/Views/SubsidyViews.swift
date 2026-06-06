import SwiftUI

struct SubsidyListView: View {
    let subsidies: [Subsidy]
    @State private var searchText = ""

    private var filtered: [Subsidy] {
        guard !searchText.isEmpty else { return subsidies }
        return subsidies.filter {
            [$0.title, $0.region, $0.target, $0.summary]
                .joined(separator: " ")
                .localizedCaseInsensitiveContains(searchText)
        }
    }

    var body: some View {
        List(filtered) { subsidy in
            NavigationLink(value: subsidy) {
                SubsidyRow(subsidy: subsidy)
            }
        }
        .navigationTitle("補助金一覧")
        .searchable(text: $searchText, prompt: "名称・地域・キーワード")
        .navigationDestination(for: Subsidy.self) {
            SubsidyDetailView(subsidy: $0)
        }
        .overlay {
            if filtered.isEmpty {
                EmptyStateView(title: "補助金が見つかりません", systemImage: "magnifyingglass")
            }
        }
    }
}

struct SubsidyRow: View {
    let subsidy: Subsidy

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(subsidy.title)
                .font(.headline)
                .foregroundStyle(.primary)
            HStack {
                Label(subsidy.region, systemImage: "mappin.and.ellipse")
                Spacer()
                Label(subsidy.deadlineDisplay, systemImage: "calendar")
            }
            .font(.caption)
            .foregroundStyle(.secondary)
            Text(subsidy.target)
                .font(.subheadline)
                .foregroundStyle(.secondary)
            Text(subsidy.summary)
                .font(.subheadline)
                .foregroundStyle(.primary)
                .lineLimit(2)
        }
        .padding(.vertical, 6)
    }
}

struct SubsidyDetailView: View {
    @EnvironmentObject private var session: AppSession
    let subsidy: Subsidy

    private var matchedConditions: [String] {
        session.notifications
            .first(where: { $0.subsidyId == subsidy.id })?
            .matchedConditions ?? []
    }

    var body: some View {
        List {
            Section("基本情報") {
                DetailRow(label: "名称", value: subsidy.title)
                DetailRow(label: "地域", value: subsidy.region)
                DetailRow(label: "対象", value: subsidy.target)
                DetailRow(label: "締切", value: subsidy.deadlineDisplay)
            }
            Section("一致条件") {
                if matchedConditions.isEmpty {
                    Text("登録条件との一致はありません")
                        .foregroundStyle(.secondary)
                } else {
                    ForEach(matchedConditions, id: \.self) {
                        Label($0, systemImage: "checkmark.circle.fill")
                            .foregroundStyle(.indigo)
                    }
                }
            }
            Section("要約") {
                Text(subsidy.summary)
            }
            Section("公式情報") {
                if let url = URL(string: subsidy.officialUrl) {
                    Link(destination: url) {
                        Label("公式ページを開く", systemImage: "arrow.up.right.square")
                    }
                }
                Text(subsidy.officialUrl)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .textSelection(.enabled)
            }
        }
        .navigationTitle("補助金詳細")
        .navigationBarTitleDisplayMode(.inline)
    }
}

private struct DetailRow: View {
    let label: String
    let value: String

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label)
                .font(.caption)
                .foregroundStyle(.secondary)
            Text(value)
        }
    }
}
