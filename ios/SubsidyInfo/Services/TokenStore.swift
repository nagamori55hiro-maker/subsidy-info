import Foundation
import Security

enum TokenStore {
    private static let service = Bundle.main.bundleIdentifier ?? "SubsidyInfo"

    static func loadAccessToken() -> String? {
        load(account: "supabase-access-token")
    }

    static func loadRefreshToken() -> String? {
        load(account: "supabase-refresh-token")
    }

    static func save(accessToken: String?, refreshToken: String?) {
        save(accessToken, account: "supabase-access-token")
        save(refreshToken, account: "supabase-refresh-token")
    }

    private static func load(account: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var result: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
              let data = result as? Data else {
            return nil
        }
        return String(data: data, encoding: .utf8)
    }

    private static func save(_ token: String?, account: String) {
        let identity: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account
        ]
        SecItemDelete(identity as CFDictionary)

        guard let token, let data = token.data(using: .utf8) else { return }
        var item = identity
        item[kSecValueData as String] = data
        item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(item as CFDictionary, nil)
    }
}
