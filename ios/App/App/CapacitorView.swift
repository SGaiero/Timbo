import Combine
import SwiftUI
import UIKit
import WebKit
import Capacitor

public final class TimboThemeStore: ObservableObject {
    public static let shared = TimboThemeStore()
    @Published public var isLight: Bool = false
    @Published public var showSplash: Bool = true

    private init() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 6.0) { [weak self] in
            if self?.showSplash == true {
                self?.showSplash = false
            }
        }
    }
}

public final class TimboBridgeViewController: CAPBridgeViewController, WKScriptMessageHandler {
    private static let darkColor = UIColor(red: 16.0 / 255.0, green: 20.0 / 255.0, blue: 29.0 / 255.0, alpha: 1.0)
    private static let lightColor = UIColor(red: 248.0 / 255.0, green: 250.0 / 255.0, blue: 252.0 / 255.0, alpha: 1.0)
    private var handlerRegistered = false

    public override func viewDidLoad() {
        super.viewDidLoad()
        applyTheme(isLight: TimboThemeStore.shared.isLight)
    }

    public override func capacitorDidLoad() {
        super.capacitorDidLoad()
        guard !handlerRegistered, let contentController = webView?.configuration.userContentController else {
            return
        }
        handlerRegistered = true
        contentController.add(self, name: "timboTheme")
        contentController.add(self, name: "timboSplash")

        let scriptSource = """
        window.TimboNative = window.TimboNative || {
          setTheme: function(isLight) {
            try {
              window.webkit.messageHandlers.timboTheme.postMessage(Boolean(isLight));
            } catch (e) {}
          },
          hideSplash: function() {
            try {
              window.webkit.messageHandlers.timboSplash.postMessage(true);
            } catch (e) {}
          }
        };
        """
        let script = WKUserScript(source: scriptSource, injectionTime: .atDocumentStart, forMainFrameOnly: true)
        contentController.addUserScript(script)
    }

    public func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "timboSplash" {
            DispatchQueue.main.async {
                TimboThemeStore.shared.showSplash = false
            }
            return
        }
        guard message.name == "timboTheme" else { return }
        let isLight = (message.body as? Bool) ?? false
        DispatchQueue.main.async { [weak self] in
            TimboThemeStore.shared.isLight = isLight
            self?.applyTheme(isLight: isLight)
        }
    }

    private func applyTheme(isLight: Bool) {
        let bg = isLight ? Self.lightColor : Self.darkColor
        let style: UIUserInterfaceStyle = isLight ? .light : .dark

        view.backgroundColor = bg
        webView?.backgroundColor = bg
        webView?.scrollView.backgroundColor = bg
        overrideUserInterfaceStyle = style
        view.window?.overrideUserInterfaceStyle = style
        setNeedsStatusBarAppearanceUpdate()
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        TimboBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
