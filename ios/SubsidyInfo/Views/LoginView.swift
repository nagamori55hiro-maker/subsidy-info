import SwiftUI

struct LoginView: View {
    @EnvironmentObject private var session: AppSession
    @State private var isSignUp = false
    @State private var email = "demo@example.com"
    @State private var password = "password"
    @State private var name = ""

    var body: some View {
        NavigationStack {
            VStack(spacing: 24) {
                Spacer()
                Image(systemName: "building.columns.fill")
                    .font(.system(size: 56))
                    .foregroundStyle(.indigo)
                VStack(spacing: 8) {
                    Text("補助金情報")
                        .font(.largeTitle.bold())
                    Text("事業に合う支援制度を、見逃さない。")
                        .foregroundStyle(.secondary)
                }

                Picker("認証方法", selection: $isSignUp) {
                    Text("ログイン").tag(false)
                    Text("新規登録").tag(true)
                }
                .pickerStyle(.segmented)

                VStack(spacing: 14) {
                    if isSignUp {
                        TextField("お名前", text: $name)
                            .textContentType(.name)
                    }
                    TextField("メールアドレス", text: $email)
                        .textContentType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        .keyboardType(.emailAddress)
                    SecureField("パスワード（6文字以上）", text: $password)
                        .textContentType(isSignUp ? .newPassword : .password)
                }
                .textFieldStyle(.roundedBorder)

                Button {
                    Task {
                        if isSignUp {
                            await session.signUp(email: email, password: password, name: name)
                        } else {
                            await session.login(email: email, password: password)
                        }
                    }
                } label: {
                    HStack {
                        if session.isLoading { ProgressView().tint(.white) }
                        Text(isSignUp ? "アカウントを作成" : "ログイン")
                            .frame(maxWidth: .infinity)
                    }
                    .padding(.vertical, 8)
                }
                .buttonStyle(.borderedProminent)
                .disabled(session.isLoading || email.isEmpty || password.count < 6)

                if session.isDemoMode {
                    Label("デモモード：入力済みの情報で試せます", systemImage: "sparkles")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
                Spacer()
            }
            .padding(24)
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
}
