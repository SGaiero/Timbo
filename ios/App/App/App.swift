import SwiftUI
import Capacitor

private struct TimboTShape: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        let barHeight = rect.height * 0.218
        let stemWidth = rect.width * 0.260
        let stemX = (rect.width - stemWidth) / 2.0

        path.addRect(CGRect(x: 0, y: 0, width: rect.width, height: barHeight))
        path.addRect(CGRect(x: stemX, y: barHeight, width: stemWidth, height: rect.height - barHeight))
        return path
    }
}

private struct TimboJugglingSplash: View {
    let bgColor: Color
    let fgColor: Color
    @State private var startDate = Date()

    private let cycleDuration: Double = 2.35

    private func lerp(_ a: Double, _ b: Double, _ t: Double) -> Double {
        let clamped = min(max(t, 0), 1)
        return a + (b - a) * clamped
    }

    private func easeOut(_ t: Double) -> Double {
        let c = min(max(t, 0), 1)
        return 1 - pow(1 - c, 2.4)
    }

    private func easeIn(_ t: Double) -> Double {
        let c = min(max(t, 0), 1)
        return pow(c, 2.0)
    }

    private func ballArc(_ p: Double) -> (x: Double, y: Double, tY: Double, tRot: Double) {
        if p < 0.08 {
            return (0, 0, 0, 0)
        } else if p < 0.14 {
            let u = easeOut((p - 0.08) / 0.06)
            return (lerp(0, 6, u), 0, lerp(0, 3, u), lerp(0, 9, u))
        } else if p < 0.22 {
            let u = easeOut((p - 0.14) / 0.08)
            return (lerp(6, -38, u), lerp(0, -118, u), lerp(3, 0, u), lerp(9, -3, u))
        } else if p < 0.29 {
            let u = easeIn((p - 0.22) / 0.07)
            return (lerp(-38, -42, u), lerp(-118, -95, u), lerp(0, -9, u), -3)
        } else if p < 0.37 {
            let u = easeOut((p - 0.29) / 0.08)
            return (-42, lerp(-95, -152, u), lerp(-9, 0, u), lerp(-3, 0, u))
        } else if p < 0.44 {
            let u = easeIn((p - 0.37) / 0.07)
            return (lerp(-42, -40, u), lerp(-152, -96, u), lerp(0, -10, u), lerp(0, 3, u))
        } else if p < 0.52 {
            let u = easeOut((p - 0.44) / 0.08)
            return (-40, lerp(-96, -162, u), lerp(-10, 0, u), lerp(3, 0, u))
        } else if p < 0.60 {
            let u = easeIn((p - 0.52) / 0.08)
            return (lerp(-40, -42, u), lerp(-162, -95, u), lerp(0, -9, u), lerp(0, -2, u))
        } else if p < 0.68 {
            let u = easeOut((p - 0.60) / 0.08)
            return (lerp(-42, -20, u), lerp(-95, -140, u), lerp(-9, 0, u), lerp(-2, 0, u))
        } else if p < 0.80 {
            let u = easeIn((p - 0.68) / 0.12)
            return (lerp(-20, 0, u), lerp(-140, 0, u), lerp(0, 2, u), lerp(0, 4, u))
        } else if p < 0.85 {
            let u = easeOut((p - 0.80) / 0.05)
            return (0, lerp(0, -9, u), lerp(2, 0, u), lerp(4, 0, u))
        } else if p < 0.90 {
            let u = easeIn((p - 0.85) / 0.05)
            return (0, lerp(-9, 0, u), 0, 0)
        } else {
            return (0, 0, 0, 0)
        }
    }

    var body: some View {
        ZStack {
            bgColor.ignoresSafeArea()

            TimelineView(.animation) { timeline in
                let elapsed = timeline.date.timeIntervalSince(startDate)
                let p = elapsed.truncatingRemainder(dividingBy: cycleDuration) / cycleDuration
                let state = ballArc(p)

                HStack(alignment: .bottom, spacing: -10) {
                    TimboTShape()
                        .fill(fgColor)
                        .frame(width: 75, height: 80)
                        .rotationEffect(.degrees(state.tRot), anchor: .bottom)
                        .offset(y: state.tY)

                    Circle()
                        .fill(fgColor)
                        .frame(width: 20, height: 20)
                        .offset(x: state.x, y: state.y)
                }
            }
        }
    }
}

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

                TimboJugglingSplash(bgColor: bgColor, fgColor: fgColor)
                    .opacity(themeStore.showSplash ? 1 : 0)
                    .animation(.easeOut(duration: 0.3), value: themeStore.showSplash)
                    .allowsHitTesting(themeStore.showSplash)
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
