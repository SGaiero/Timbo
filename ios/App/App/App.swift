import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate
    @StateObject private var themeStore = TimboThemeStore.shared

    var body: some Scene {
        WindowGroup {
            let bgColor = themeStore.isLight
                ? Color(red: 248.0 / 255.0, green: 250.0 / 255.0, blue: 252.0 / 255.0)
                : Color(red: 16.0 / 255.0, green: 20.0 / 255.0, blue: 29.0 / 255.0)
            let fgColor = themeStore.isLight
                ? Color(red: 15.0 / 255.0, green: 23.0 / 255.0, blue: 42.0 / 255.0)
                : Color(red: 241.0 / 255.0, green: 245.0 / 255.0, blue: 249.0 / 255.0)

            ZStack {
                bgColor.ignoresSafeArea()
                CapacitorView()

                if themeStore.showSplash {
                    ZStack {
                        bgColor.ignoresSafeArea()
                        HStack(alignment: .lastTextBaseline, spacing: 3) {
                            Text("T")
                                .font(.system(size: 116, weight: .bold))
                                .foregroundColor(fgColor)
                            Circle()
                                .fill(fgColor)
                                .frame(width: 21, height: 21)
                        }
                    }
                    .allowsHitTesting(false)
                }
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
