import SwiftUI

struct ConditionsView: View {
    @EnvironmentObject private var session: AppSession
    @State private var editingCondition: UserCondition?
    @State private var showingEditor = false

    var body: some View {
        List {
            if session.conditions.isEmpty {
                EmptyStateView(
                    title: "条件が未登録です",
                    systemImage: "slider.horizontal.3",
                    description: "地域やキーワードを登録すると、一致する補助金を通知履歴に保存します。"
                )
            }
            ForEach(session.conditions) { condition in
                Button {
                    editingCondition = condition
                    showingEditor = true
                } label: {
                    ConditionRow(condition: condition)
                }
                .buttonStyle(.plain)
            }
            .onDelete { offsets in
                for index in offsets {
                    let id = session.conditions[index].id
                    Task { await session.deleteCondition(id: id) }
                }
            }
        }
        .navigationTitle("条件設定")
        .toolbar {
            Button {
                editingCondition = nil
                showingEditor = true
            } label: {
                Label("追加", systemImage: "plus")
            }
        }
        .sheet(isPresented: $showingEditor) {
            ConditionEditorView(condition: editingCondition)
        }
    }
}

private struct ConditionRow: View {
    let condition: UserCondition

    private var summary: String {
        let values = [condition.prefecture, condition.city, condition.industry]
            .filter { !$0.isEmpty } + condition.keywords
        return values.joined(separator: "・")
    }

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 6) {
                Text(condition.prefecture.isEmpty ? "全国" : condition.prefecture)
                    .font(.headline)
                Text(summary.isEmpty ? "条件なし" : summary)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }
            Spacer()
            Image(systemName: condition.isActive ? "checkmark.circle.fill" : "pause.circle")
                .foregroundStyle(condition.isActive ? .green : .secondary)
        }
        .padding(.vertical, 4)
    }
}

private struct ConditionEditorView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: AppSession
    let condition: UserCondition?

    @State private var prefecture: String
    @State private var city: String
    @State private var industry: String
    @State private var keywordText: String
    @State private var isActive: Bool
    @State private var isSaving = false

    init(condition: UserCondition?) {
        self.condition = condition
        _prefecture = State(initialValue: condition?.prefecture ?? "")
        _city = State(initialValue: condition?.city ?? "")
        _industry = State(initialValue: condition?.industry ?? "")
        _keywordText = State(initialValue: condition?.keywords.joined(separator: "、") ?? "")
        _isActive = State(initialValue: condition?.isActive ?? true)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("地域") {
                    TextField("都道府県（例：東京都）", text: $prefecture)
                    TextField("市区町村", text: $city)
                }
                Section("事業") {
                    TextField("業種（例：美容）", text: $industry)
                }
                Section("キーワード") {
                    TextField("販路開拓、IT導入、設備投資", text: $keywordText, axis: .vertical)
                    Text("読点「、」またはカンマで区切って複数登録できます。")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Section {
                    Toggle("この条件を有効にする", isOn: $isActive)
                }
            }
            .navigationTitle(condition == nil ? "条件を追加" : "条件を編集")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("キャンセル") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("保存") {
                        isSaving = true
                        Task {
                            let input = ConditionInput(
                                prefecture: prefecture.trimmingCharacters(in: .whitespacesAndNewlines),
                                city: city.trimmingCharacters(in: .whitespacesAndNewlines),
                                industry: industry.trimmingCharacters(in: .whitespacesAndNewlines),
                                keywords: parsedKeywords,
                                isActive: isActive
                            )
                            if await session.saveCondition(id: condition?.id, input: input) {
                                dismiss()
                            }
                            isSaving = false
                        }
                    }
                    .disabled(isSaving)
                }
            }
        }
    }

    private var parsedKeywords: [String] {
        keywordText
            .replacingOccurrences(of: ",", with: "、")
            .split(separator: "、")
            .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
            .filter { !$0.isEmpty }
    }
}
