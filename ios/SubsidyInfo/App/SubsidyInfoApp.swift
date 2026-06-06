import SwiftUI

@main
struct SubsidyInfoApp: App {
    @StateObject private var session = AppSession()

    var body: some Scene {
        WindowGroup {
            Group {
                if session.currentUser == nil {
                    LoginView()
                } else {
                    RootTabView()
                }
            }
            .environmentObject(session)
            .task {
                await session.restoreSession()
            }
        }
    }
}
