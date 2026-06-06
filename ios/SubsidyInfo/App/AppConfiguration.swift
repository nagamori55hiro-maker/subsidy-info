import Foundation

struct AppConfiguration {
    let useDemoData: Bool
    let supabaseURL: URL?
    let supabaseAnonKey: String

    static let current: AppConfiguration = {
        let info = Bundle.main.infoDictionary ?? [:]
        let demoEnabled: Bool
        if let value = info["USE_DEMO_DATA"] as? Bool {
            demoEnabled = value
        } else if let value = info["USE_DEMO_DATA"] as? String {
            demoEnabled = value.uppercased() != "NO"
        } else {
            demoEnabled = true
        }
        let urlString = info["SUPABASE_URL"] as? String ?? ""
        let key = info["SUPABASE_ANON_KEY"] as? String ?? ""

        return AppConfiguration(
            useDemoData: demoEnabled || urlString.isEmpty || key.isEmpty,
            supabaseURL: URL(string: urlString),
            supabaseAnonKey: key
        )
    }()
}
