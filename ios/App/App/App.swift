import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate
    @StateObject private var themeStore = TimboThemeStore.shared

    var body: some Scene {
        WindowGroup {
            ZStack {
                (themeStore.isLight
                    ? Color(red: 248.0 / 255.0, green: 250.0 / 255.0, blue: 252.0 / 255.0)
                    : Color(red: 16.0 / 255.0, green: 20.0 / 255.0, blue: 29.0 / 255.0))
                    .ignoresSafeArea()
                CapacitorView()
            }
            .preferredColorScheme(themeStore.isLight ? .light : .dark)
            .onOpenURL { url in
                SceneDelegateProxy.shared.handle(openURL: url)
            }
            .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                SceneDelegateProxy.shared.handle(userActivity: activity)
            }
        }
    }
}
