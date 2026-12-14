import UIKit
import WebKit

/// Events from a reader WebView, reported back to whatever owns the page
/// (the single-doc `PieceWebView` or a pager page). All on the main actor.
@MainActor
protocol ReaderWebDelegate: AnyObject {
    func readerDidStartLoad(_ host: ReaderWebHost)
    func readerDidFinishLoad(_ host: ReaderWebHost, url: URL?, canGoBack: Bool)
    func readerDidFail(_ host: ReaderWebHost, message: String)
    func readerPopover(_ host: ReaderWebHost, open: Bool)
    func readerScroll(_ host: ReaderWebHost, y: Double)
    /// A link in the page to another page of the mirror. Return true when the
    /// native side takes it (pages to it in the book, or opens another work);
    /// false lets the web view follow it.
    func readerRouteLink(_ host: ReaderWebHost, htmlPath: String, fragment: String?) -> Bool
}

extension ReaderWebDelegate {
    func readerRouteLink(_ host: ReaderWebHost, htmlPath: String, fragment: String?) -> Bool { false }
}

/// A line to show once its page has loaded: set before paging or switching to
/// another work for a link like `book1-20.html#l548`, taken by the page that
/// finishes loading at that path.
@MainActor
enum PendingAnchor {
    private static var pending: (htmlPath: String, fragment: String)?

    static func set(htmlPath: String, fragment: String?) {
        guard let fragment, !fragment.isEmpty else { pending = nil; return }
        pending = (htmlPath, fragment)
    }

    /// Scroll `host` to the pending line if it's for this page, once.
    static func apply(to host: ReaderWebHost, htmlPath: String) {
        guard let p = pending, p.htmlPath == htmlPath else { return }
        pending = nil
        // Only ids the build writes (l548); setting location.hash also gives
        // the line its arrival tint (:target).
        let safe = p.fragment.filter { $0.isLetter || $0.isNumber || $0 == "-" || $0 == "_" }
        host.webView.evaluateJavaScript("location.hash = '\(safe)';")
    }
}

/// The lexicon as one injected script, built once per lexicon file (keyed by
/// its modification date, so a sync's new lexicon is picked up) and shared by
/// every reader web view.
@MainActor
enum LexiconScript {
    private static var cached: (stamp: Date, script: WKUserScript)?

    static func script(mirrorRoot: URL) -> WKUserScript? {
        let url = mirrorRoot.appendingPathComponent("assets/lexicon.json")
        let stamp = (try? FileManager.default.attributesOfItem(atPath: url.path)[.modificationDate] as? Date) ?? .distantPast
        if let cached, cached.stamp == stamp { return cached.script }
        guard let data = try? Data(contentsOf: url),
              let json = String(data: data, encoding: .utf8) else { return nil }
        let script = WKUserScript(
            source: "window.__readingRoomLexicon = \(json);",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
        cached = (stamp, script)
        return script
    }

    /// Build it ahead of the first book (app launch): the 5 MB read and copy
    /// off the main thread, so opening a book doesn't do it.
    static func warm(mirrorRoot: URL) {
        let url = mirrorRoot.appendingPathComponent("assets/lexicon.json")
        Task.detached(priority: .utility) {
            let stamp = (try? FileManager.default.attributesOfItem(atPath: url.path)[.modificationDate] as? Date) ?? .distantPast
            guard let data = try? Data(contentsOf: url),
                  let json = String(data: data, encoding: .utf8) else { return }
            let source = "window.__readingRoomLexicon = \(json);"
            await MainActor.run {
                if cached?.stamp == stamp { return }
                cached = (stamp, WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
            }
        }
    }
}

/// Owns one configured reader WKWebView: the chrome-hiding + popover/scroll
/// bridges, the on-demand reference-notes channel, file-link policy, and the
/// (optionally injected) lexicon. Shared by the single-doc reader and every
/// page of the book pager so they behave identically.
final class ReaderWebHost: NSObject {
    let mirrorRoot: URL
    weak var delegate: ReaderWebDelegate?
    let webView: WKWebView

    init(mirrorRoot: URL, injectLexicon: Bool, delegate: ReaderWebDelegate?) {
        self.mirrorRoot = mirrorRoot
        self.delegate = delegate

        let userContent = WKUserContentController()

        // fetch() is blocked for file:// in WKWebView, so cards.js reads the
        // lexicon from this global instead. 5 MB — only injected for Latin books
        // (gated by the caller) so non-Latin books never pay the parse cost.
        // Read once and shared by every page's web view (LexiconScript): a
        // book opens three at once (the page and its pre-warmed neighbours),
        // and reading and copying 5 MB each time held the main thread long
        // enough on a phone to swallow the first taps after launch.
        // (Hosts are made by the views, on the main thread.)
        if injectLexicon, let script = MainActor.assumeIsolated({ LexiconScript.script(mirrorRoot: mirrorRoot) }) {
            userContent.addUserScript(script)
        }
        for source in [Self.hideChromeJS, Self.popoverBridgeJS, Self.scrollBridgeJS] {
            userContent.addUserScript(WKUserScript(
                source: source,
                injectionTime: .atDocumentEnd,
                forMainFrameOnly: true
            ))
        }

        let config = WKWebViewConfiguration()
        config.userContentController = userContent
        webView = WKWebView(frame: .zero, configuration: config)

        super.init()

        // Weak proxy so the content controller doesn't retain-cycle the host.
        let proxy = WeakScriptMessageHandler(self)
        userContent.add(proxy, name: "popover")
        userContent.add(proxy, name: "scrollpos")
        userContent.add(proxy, name: "refnotes")

        webView.navigationDelegate = self
        webView.scrollView.contentInsetAdjustmentBehavior = .automatic
        webView.scrollView.alwaysBounceHorizontal = false
        webView.isOpaque = false
        webView.allowsBackForwardNavigationGestures = false
    }

    func loadFile(_ url: URL) {
        // file:// needs explicit read access to the mirror root for ../assets.
        webView.loadFileURL(url, allowingReadAccessTo: mirrorRoot)
    }

    func load(htmlPath: String) {
        loadFile(localURL(for: htmlPath))
    }

    func localURL(for htmlPath: String) -> URL {
        var url = mirrorRoot
        for component in htmlPath.split(separator: "/") {
            url = url.appendingPathComponent(String(component))
        }
        return url
    }

    /// The mirror-relative html path of a loaded file URL, or nil if it's not
    /// under the mirror (external link).
    func htmlPath(from url: URL) -> String? {
        guard url.isFileURL else { return nil }
        let pagePath = url.standardizedFileURL.path
        let rootPath = mirrorRoot.standardizedFileURL.path
        let prefix = rootPath.hasSuffix("/") ? rootPath : rootPath + "/"
        guard pagePath.hasPrefix(prefix) else { return nil }
        return String(pagePath.dropFirst(prefix.count))
    }

    // MARK: - Injected scripts

    /// Scroll to a saved offset once the page can hold it: after the fonts
    /// have loaded and the page is laid out tall enough (up to ~2 s), not at a
    /// fixed delay — a long verse page wasn't laid out in time and the scroll
    /// was silently clamped to the top.
    static func restoreScrollJS(_ y: Double) -> String {
        """
        (function (y) {
          var tries = 0;
          function go() {
            var max = document.documentElement.scrollHeight - window.innerHeight;
            if (max >= y || tries++ > 40) { window.scrollTo(0, Math.min(y, Math.max(0, max))); return; }
            setTimeout(go, 50);
          }
          (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);
        })(\(y));
        """
    }

    private static let hideChromeJS = """
        (function() {
          var style = document.createElement('style');
          style.textContent = 'header.site, nav.breadcrumb, nav.page-nav, .study-button, .reading-bar { display: none !important; } article { margin-top: 1rem !important; }';
          document.head.appendChild(style);
        })();
        """

    private static let popoverBridgeJS = """
        (function() {
          var host = document.getElementById('popover-host');
          if (!host) return;
          host.addEventListener('toggle', function(e) {
            var open = e.newState === 'open';
            if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.popover) {
              window.webkit.messageHandlers.popover.postMessage({ open: open });
            }
          });
        })();
        """

    private static let scrollBridgeJS = """
        (function() {
          var t;
          function post() {
            if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.scrollpos) {
              window.webkit.messageHandlers.scrollpos.postMessage({ y: window.scrollY });
            }
          }
          window.addEventListener('scroll', function() {
            clearTimeout(t);
            t = setTimeout(post, 250);
          }, { passive: true });
        })();
        """
}

// MARK: - Message handling

extension ReaderWebHost: WKScriptMessageHandler {
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        let body = message.body as? [String: Any] ?? [:]
        switch message.name {
        case "popover":
            delegate?.readerPopover(self, open: body["open"] as? Bool ?? false)
        case "scrollpos":
            if let y = body["y"] as? Double { delegate?.readerScroll(self, y: y) }
        case "refnotes":
            provideReferenceNotes()
        default:
            break
        }
    }

    // Read the synced reference-notes asset (FileManager — WKWebView can't fetch
    // file://), inject it as a JS global, and resolve the pending cards.js
    // promise. Loaded only on the first ag: tap. 2.4 MB, never always-on.
    private func provideReferenceNotes() {
        let url = mirrorRoot.appendingPathComponent("assets/latin-reference-notes.json")
        let resolve = "if (window.__resolveReferenceNotes) window.__resolveReferenceNotes();"
        var js = resolve
        if let data = try? Data(contentsOf: url),
           let json = String(data: data, encoding: .utf8) {
            // Sections, plus the contents tree and title for the popover's
            // Reference Grammar contents entries.
            js = "(function (d) { window.__readingRoomReferenceNotes = d.notes; "
                + "window.__readingRoomReferenceToc = d.toc; window.__readingRoomReferenceTitle = d.title; })(\(json)); "
                + resolve
        }
        webView.evaluateJavaScript(js)
    }
}

// MARK: - Navigation

extension ReaderWebHost: WKNavigationDelegate {
    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        if navigationAction.navigationType == .linkActivated,
           let target = navigationAction.request.url {
            if target.isFileURL, target.path.hasPrefix(mirrorRoot.path) {
                // Another page of the mirror: the native side may take it
                // (page there, or switch works). A same-page #anchor stays web.
                if let path = htmlPath(from: target),
                   path != webView.url.flatMap({ htmlPath(from: $0) }),
                   delegate?.readerRouteLink(self, htmlPath: path, fragment: target.fragment) == true {
                    decisionHandler(.cancel)
                    return
                }
                decisionHandler(.allow)
            } else {
                UIApplication.shared.open(target)
                decisionHandler(.cancel)
            }
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        delegate?.readerDidStartLoad(self)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        delegate?.readerDidFinishLoad(self, url: webView.url, canGoBack: webView.canGoBack)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        delegate?.readerDidFail(self, message: error.localizedDescription)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        delegate?.readerDidFail(self, message: error.localizedDescription)
    }
}

/// Forwards content-controller messages to a weakly-held target, so the
/// WKUserContentController (retained by the web view config) doesn't form a
/// retain cycle with the host that owns the web view.
private final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        target?.userContentController(c, didReceive: m)
    }
}
