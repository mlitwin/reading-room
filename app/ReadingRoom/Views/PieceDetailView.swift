import SwiftUI
import WebKit
import Observation

@Observable
final class BookViewState {
    var webView: WKWebView?
    var currentPath: String?
    var isLoading: Bool = true
    // True when the in-page WebView has back history — after following a link
    // out of the book. Drives the native Back control so the reader can return
    // (cards.js then restores the popover from the #g= reading-state in the URL).
    var webViewCanGoBack: Bool = false
    var errorMessage: String?
    var nav: BookNav?
    /// True while the web-side popover (#popover-host) is visible — vocab
    /// cards, prose notes, and A&G refs all render here. iOS no longer has a
    /// separate native note sheet; the in-page popover is the single surface.
    var isPopoverOpen: Bool = false
    /// Last reported page scroll offset (page coords, from the JS scroll
    /// bridge). Persisted for silent resume. Reset to 0 on each navigation.
    var scrollY: Double = 0
    /// Bumped after each sync that lands: the pager drops the pages it had
    /// loaded before it (their files may have changed or moved).
    var syncGeneration: Int = 0
    /// Gate: true once the initial resume load has applied its saved position.
    /// Suppresses saving before then so the resume load can't overwrite the
    /// stored scroll with 0.
    var didResume: Bool = false

    var currentEntry: NavEntry? {
        guard let nav, let currentPath else { return nil }
        return nav.pages.first { $0.htmlPath == currentPath }
    }

    /// Installed by the active renderer. The pager pages to the target; the
    /// single-doc reader loads it into its one web view (the default below).
    var navigator: ((String) -> Void)?

    /// Installed by PieceDetailView for a work in a collection: opens a page
    /// of another work (a passage's "Read in context", "Echoed in"). Returns
    /// false when the path isn't another work's, so the link is followed as
    /// before.
    var openOtherWork: ((String, String?) -> Bool)?

    func navigate(toHtmlPath htmlPath: String, mirrorRoot: URL) {
        if let navigator {
            navigator(htmlPath)
            return
        }
        var url = mirrorRoot
        for component in htmlPath.split(separator: "/") {
            url = url.appendingPathComponent(String(component))
        }
        webView?.load(URLRequest(url: url))
    }
}

struct PieceDetailView: View {
    let piece: Piece
    /// The collection this piece is a work of, if any: Back returns to it, the
    /// hub button carries its name, and links into its other works (from the
    /// hub's Texts, a passage, Echoed in) switch to them.
    var collection: PieceCollection? = nil
    /// Replaces this piece with another work of the collection (LibraryView).
    var openWork: ((Piece) -> Void)? = nil
    /// Opens another work over this one, from a link ("Read in …" in a
    /// preview): Back returns to this reader where it was. The second argument
    /// is this work's name, for the Back label.
    var followWork: ((Piece, String) -> Void)? = nil
    /// Set when this reader was opened by following a link from another work:
    /// that work's name, shown on the leading Back chevron.
    var returnLabel: String? = nil
    /// Opens a study page of the collection (the Formulary) over this book;
    /// Back returns here.
    var openStudyPage: ((Piece) -> Void)? = nil
    /// Leave the book for the library, or for its collection (the title menu).
    var goToLibrary: (() -> Void)? = nil
    var goToCollection: ((PieceCollection) -> Void)? = nil
    @Environment(SiteSync.self) private var siteSync
    @Environment(LibraryStore.self) private var library
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var scenePhase
    @State private var state = BookViewState()
    @State private var fallbackToast: String?
    @State private var showTOC = false
    // Delayed loading indicator: only shown if a load outlasts the threshold, so
    // snappy (pre-warmed) page loads never flash a spinner.
    @State private var showSpinner = false
    // Set once the .task has looked for nav.json and found none: the book is
    // then shown as a single page rather than waiting on a pager forever.
    @State private var navMissing = false

    private var hasTOC: Bool {
        piece.isBook && (state.nav?.pages.count ?? 0) > 1
    }

    // True when the reader is on a page outside the book with WebView history
    // to return through — a fallback link followed out of the text. Reference
    // Grammar links now open in the popover, so this is a safety net.
    private var isOnReferenceExcursion: Bool {
        state.currentPath != nil && state.currentEntry == nil && state.webViewCanGoBack
    }

    // Silent resume: reopen at the saved page if it still exists in the mirror,
    // otherwise the piece's own entry page. The saved scroll offset (if any) is
    // handed to the WebView and restored after the first load finishes.
    private var savedPosition: ReadingPosition? {
        ReadingPositionStore.position(forSlug: piece.slug)
    }

    // Resume at the saved page if it still exists, else the piece's entry page.
    private var initialPath: String {
        if let pos = savedPosition {
            let url = siteSync.localURL(for: pos.htmlPath)
            if FileManager.default.fileExists(atPath: url.path) { return pos.htmlPath }
        }
        return piece.htmlPath
    }

    private var initialURL: URL { siteSync.localURL(for: initialPath) }

    var body: some View {
        VStack(spacing: 0) {
            // No breadcrumb row: the title menu says where the book is in the
            // library, and the contents button where the page is in the book
            // (the web reading bar's two controls).

            ZStack {
                if piece.isBook {
                    // Native horizontal pager over the book's pages. Waits for
                    // nav.json (loaded in .task) so it knows the page sequence.
                    if let nav = state.nav {
                        BookPager(
                            nav: nav,
                            mirrorRoot: siteSync.mirrorRoot,
                            state: state,
                            initialPath: initialPath,
                            initialScrollY: savedPosition?.scrollY ?? 0
                        )
                    } else if navMissing {
                        PieceWebView(
                            initialURL: initialURL,
                            initialScrollY: savedPosition?.scrollY ?? 0,
                            mirrorRoot: siteSync.mirrorRoot,
                            state: state
                        )
                    } else {
                        Color.clear
                    }
                } else {
                    PieceWebView(
                        initialURL: initialURL,
                        initialScrollY: savedPosition?.scrollY ?? 0,
                        mirrorRoot: siteSync.mirrorRoot,
                        state: state
                    )
                }

                if showSpinner && state.errorMessage == nil {
                    ProgressView()
                }

                if let errorMessage = state.errorMessage {
                    VStack(spacing: 10) {
                        Text("Couldn't load page").font(.headline)
                        Text(errorMessage).font(.caption).foregroundStyle(.secondary)
                            .multilineTextAlignment(.center)
                        HStack(spacing: 12) {
                            if state.webViewCanGoBack {
                                Button("Back") {
                                    state.errorMessage = nil
                                    state.webView?.goBack()
                                }
                            }
                            Button("Dismiss") { state.errorMessage = nil }
                                .buttonStyle(.borderedProminent)
                        }
                        .padding(.top, 2)
                    }
                    .padding()
                    .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 12))
                    .padding()
                }
            }

            if piece.isBook, let entry = state.currentEntry, (entry.prev != nil || entry.next != nil) {
                bottomNavBar(entry: entry)
                    .modifier(InertWhilePopover(active: state.isPopoverOpen))
            }
        }
        .overlay(alignment: .top) {
            if let msg = fallbackToast {
                Text(msg)
                    .font(.caption)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 8)
                    .background(.regularMaterial, in: Capsule())
                    .padding(.top, 8)
                    .transition(.move(edge: .top).combined(with: .opacity))
            }
        }
        .navigationTitle(piece.isBook ? (piece.shortTitle ?? piece.title) : piece.title)
        .navigationBarTitleDisplayMode(.inline)
        // Books hide the system back: the title menu is the way out, and the
        // leading chevron appears only on a link excursion (below). Non-book
        // pieces keep the system back (and its edge-swipe). Either is hidden
        // while the popover is open, so the top bar is inert.
        .navigationBarBackButtonHidden(piece.isBook || state.isPopoverOpen)
        // Freeze the page scroll behind the popover. Without this, a drag on the
        // popover — especially its non-scrolling header — bleeds through to the
        // WebView's scroll view and moves the article underneath. The popover's
        // own `.popover-body` keeps its inner scroll (a separate scroller).
        .onChange(of: state.isPopoverOpen) { _, open in
            state.webView?.scrollView.isScrollEnabled = !open
        }
        .toolbar {
            // A book's title is its place in the library, and a menu — the
            // same two-control model as the web reading bar: the title (the
            // library around this text — Library, its collection, the
            // collection's texts and language help) and contents (this text).
            // It's the way out of a book (no back chevron; swipe turns pages).
            // An explicit Menu in the principal slot, not .toolbarTitleMenu:
            // that one doesn't attach to a book switched in by replacing the
            // navigation path (ReaderTopBarUITests).
            if piece.isBook {
                ToolbarItem(placement: .principal) {
                    Menu {
                        titleMenuItems
                    } label: {
                        HStack(spacing: 5) {
                            Text(piece.shortTitle ?? piece.title)
                                .font(.headline)
                                .foregroundStyle(.primary)
                                .lineLimit(1)
                            Image(systemName: "chevron.down.circle.fill")
                                .font(.subheadline)
                                .symbolRenderingMode(.hierarchical)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .accessibilityLabel(piece.shortTitle ?? piece.title)
                    .accessibilityHint("The library around this text")
                    .disabled(state.isPopoverOpen)
                }
            }
            // On an off-book page reached by a link out of the text, one back
            // control returns to the reading spot (cards.js restores the popover
            // from #g=). Otherwise the title menu is the way out of a book.
            // A work opened from a link in another work returns to it (the
            // reader underneath, still at its place): the same single chevron.
            ToolbarItem(placement: .topBarLeading) {
                if piece.isBook && !state.isPopoverOpen && isOnReferenceExcursion {
                    Button {
                        state.webView?.goBack()
                    } label: {
                        HStack(spacing: 4) {
                            Image(systemName: "chevron.backward")
                            Text("Reading")
                        }
                    }
                } else if piece.isBook && !state.isPopoverOpen, let returnLabel {
                    Button {
                        dismiss()
                    } label: {
                        HStack(spacing: 4) {
                            Image(systemName: "chevron.backward")
                            Text(returnLabel).lineLimit(1)
                        }
                        .frame(maxWidth: 110, alignment: .leading)
                    }
                    .accessibilityLabel("Back to \(returnLabel)")
                }
            }
            ToolbarItem(placement: .topBarTrailing) {
                // Table of contents — jump anywhere in the book. Hidden while the
                // popover is open, matching the inert-top-bar modal behavior.
                if hasTOC && !state.isPopoverOpen {
                    Button {
                        showTOC = true
                    } label: {
                        // On a passage, its lines (the reading bar's locator);
                        // elsewhere the contents icon.
                        if let lines = state.currentEntry?.shortLocator {
                            Text(lines).monospacedDigit()
                        } else {
                            Label("Contents", systemImage: "list.bullet")
                        }
                    }
                    .accessibilityLabel("Contents")
                }
            }
        }
        .sheet(isPresented: $showTOC) {
            BookTOCView(
                pages: (state.nav?.pages ?? []).filter { $0.notes != true },
                thisText: state.nav?.thisText ?? [],
                currentPath: state.currentPath,
                onSelect: { htmlPath in
                    state.navigate(toHtmlPath: htmlPath, mirrorRoot: siteSync.mirrorRoot)
                },
                onOpenNote: { note in openInPopover("window.readingRoom && window.readingRoom.openNote('note-\(note)')") }
            )
        }
        // Page turning is handled natively by the BookPager (UIPageViewController):
        // horizontal swipe = prev/next page with live preview, vertical scroll
        // stays with the WebView — UIKit arbitrates the two axes.
        // Disable the NavigationStack's interactive pop gesture while on a
        // book page that has card-level prev/next navigation, so horizontal
        // swipes navigate cards rather than popping to the library.
        // Disable the pop gesture for the entire book view — swipe is claimed
        // for card-level prev/next and should never exit to the library.
        // Non-book pieces leave the pop gesture intact (swipe → back to library).
        .background(NavigationPopGestureControl(disabled: piece.isBook))
        .onAppear { installOpenOtherWork() }
        .task {
            guard piece.isBook, state.nav == nil else { return }
            state.nav = loadNavFromMirror(slug: piece.slug)
            navMissing = state.nav == nil
        }
        // Drive the spinner with a delay so it only appears for genuinely slow
        // loads. Re-runs on each isLoading change, cancelling the pending show
        // when a load finishes within the threshold.
        .task(id: state.isLoading) {
            guard state.isLoading else { showSpinner = false; return }
            try? await Task.sleep(for: .milliseconds(250))
            if !Task.isCancelled { showSpinner = true }
        }
        .onChange(of: siteSync.lastSyncDate) { _, _ in
            handleSyncCompleted()
        }
        // Persist eagerly: on each navigation (page identity), on each settled
        // scroll update (from the JS bridge, debounced), and on leave/background.
        // The scroll-update path is what survives a hard kill — lifecycle events
        // don't fire when the process is SIGKILLed (e.g. relaunch from Xcode).
        .onChange(of: state.currentPath) { _, _ in saveReadingPosition() }
        .onChange(of: state.scrollY) { _, _ in saveReadingPosition() }
        .onChange(of: scenePhase) { _, phase in
            if phase != .active { saveReadingPosition() }
        }
        // Mark this as the open piece for reopen-on-launch. Cleared on disappear,
        // which fires on a pop back to the library but NOT on backgrounding/kill —
        // so we only auto-reopen when the app was closed while reading.
        .onAppear { ReadingPositionStore.lastOpenSlug = piece.slug }
        .onDisappear {
            saveReadingPosition()
            ReadingPositionStore.lastOpenSlug = nil
        }
    }

    /// The title menu: Library, the collection, then the collection's own
    /// sections (its works, the current one checked; its language help).
    @ViewBuilder
    private var titleMenuItems: some View {
        Button { goToLibrary?() } label: {
            Label("Library", systemImage: "building.columns")
        }
        if let collection {
            Button { goToCollection?(collection) } label: {
                Label(collection.title, systemImage: "square.stack")
            }
            ForEach(collection.menu) { section in
                Section(section.title) {
                    ForEach(Array(section.items.enumerated()), id: \.offset) { _, item in
                        menuItem(item, in: collection)
                    }
                }
            }
        }
    }

    /// One row of the collection's title-menu sections: its works (the current
    /// one checked), or language help opened in the page's popover.
    @ViewBuilder
    private func menuItem(_ item: PieceCollection.MenuItem, in collection: PieceCollection) -> some View {
        if item.works != nil {
            ForEach(collection.works) { work in workButton(work) }
        } else if let slug = item.work, let work = collection.works.first(where: { $0.slug == slug }) {
            workButton(work)
        } else if let guide = item.guide {
            Button(item.title ?? guide.capitalized) {
                openInPopover("window.readingRoom && window.readingRoom.openNote('note-guide-\(guide)')")
            }
        } else if let ref = item.ref {
            Button(item.title ?? "Reference Grammar") {
                openInPopover("window.readingRoom && window.readingRoom.openReference('\(ref)')")
            }
        } else if let page = item.page {
            Button(item.title ?? page) { openMenuPage(page) }
        }
    }

    /// A menu page: one of this book's pages, or a page of its own (a study
    /// page such as the Formulary).
    private func openMenuPage(_ htmlPath: String) {
        if htmlPath.hasPrefix(piece.slug + "/") {
            state.navigate(toHtmlPath: htmlPath, mirrorRoot: siteSync.mirrorRoot)
        } else if let other = library.piece(atHtmlPath: htmlPath) {
            openStudyPage?(other)
        }
    }

    private func workButton(_ work: PieceCollection.Work) -> some View {
        Button {
            if work.slug != piece.slug, let other = library.piece(atHtmlPath: work.htmlPath) {
                openWork?(other)
            }
        } label: {
            if work.slug == piece.slug {
                Label(work.title, systemImage: "checkmark")
            } else {
                Text(work.title)
            }
        }
    }

    /// Run a readingRoom.* call that opens something in the page's popover —
    /// once the menu or sheet that asked has gone.
    private func openInPopover(_ js: String) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
            state.webView?.evaluateJavaScript(js)
        }
    }

    // A link into another work of the collection opens that work at the
    // linked page (and line): over this one, with Back, where the library
    // allows it; otherwise replacing this one.
    private func installOpenOtherWork() {
        guard let collection, followWork != nil || openWork != nil else { return }
        state.openOtherWork = { htmlPath, fragment in
            let slug = htmlPath.split(separator: "/").first.map(String.init) ?? ""
            guard slug != piece.slug,
                  let work = collection.works.first(where: { $0.slug == slug }),
                  let other = library.piece(atHtmlPath: work.htmlPath) else { return false }
            ReadingPositionStore.save(ReadingPosition(htmlPath: htmlPath, scrollY: 0), forSlug: other.slug)
            PendingAnchor.set(htmlPath: htmlPath, fragment: fragment)
            if let followWork {
                followWork(other, piece.shortTitle ?? piece.title)
            } else {
                openWork?(other)
            }
            return true
        }
    }

    private func saveReadingPosition() {
        // Don't persist until the resume load has settled, or the initial
        // currentPath/scrollY writes would clobber the stored scroll with 0.
        guard state.didResume, let path = state.currentPath else { return }
        ReadingPositionStore.save(
            ReadingPosition(htmlPath: path, scrollY: state.scrollY),
            forSlug: piece.slug
        )
    }

    // Called after each successful sync. If the page the user is reading
    // still exists in the mirror, do nothing. Otherwise, fall back: book
    // root if it survived; otherwise dismiss to the library.
    private func handleSyncCompleted() {
        state.syncGeneration += 1
        if piece.isBook {
            state.nav = loadNavFromMirror(slug: piece.slug)
            navMissing = state.nav == nil
        }
        guard let current = state.currentPath else { return }
        let currentURL = siteSync.localURL(for: current)
        if FileManager.default.fileExists(atPath: currentURL.path) { return }

        // The page is gone. Try book root first.
        if piece.isBook {
            let rootURL = siteSync.localURL(for: piece.htmlPath)
            if FileManager.default.fileExists(atPath: rootURL.path) {
                showToast("Page removed; showing book index.")
                state.navigate(toHtmlPath: piece.htmlPath, mirrorRoot: siteSync.mirrorRoot)
                return
            }
        }
        // Book itself is gone — dismiss to the library.
        showToast("Page removed.")
        dismiss()
    }

    private func showToast(_ message: String) {
        withAnimation { fallbackToast = message }
        Task {
            try? await Task.sleep(nanoseconds: 2_500_000_000)
            withAnimation { fallbackToast = nil }
        }
    }

    private func loadNavFromMirror(slug: String) -> BookNav? {
        let url = siteSync.localURL(for: "\(slug)/nav.json")
        guard let data = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(BookNav.self, from: data)
    }

    @ViewBuilder
    private func bottomNavBar(entry: NavEntry) -> some View {
        HStack(spacing: 12) {
            navButton(crumb: entry.prev, direction: .prev)
            Spacer(minLength: 8)
            navButton(crumb: entry.next, direction: .next)
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .background(.thinMaterial)
        .overlay(alignment: .top) {
            Divider()
        }
    }

    private enum NavDirection { case prev, next }

    @ViewBuilder
    private func navButton(crumb: Crumb?, direction: NavDirection) -> some View {
        if let crumb {
            Button {
                state.navigate(toHtmlPath: crumb.htmlPath, mirrorRoot: siteSync.mirrorRoot)
            } label: {
                HStack(spacing: 4) {
                    if direction == .prev {
                        Image(systemName: "chevron.backward")
                        Text(crumb.title).lineLimit(1)
                    } else {
                        Text(crumb.title).lineLimit(1)
                        Image(systemName: "chevron.forward")
                    }
                }
                .font(.callout)
            }
            .buttonStyle(.plain)
            .foregroundStyle(.tint)
        } else {
            // Keeps the opposite-side button anchored.
            Color.clear.frame(width: 1, height: 1)
        }
    }
}

// Dims and disables native book chrome (breadcrumb row, bottom nav bar) while
// the web popover is open, so only the popover is live — a modal feel without
// the layout shift that hiding the rows would cause.
private struct InertWhilePopover: ViewModifier {
    let active: Bool

    func body(content: Content) -> some View {
        content
            .disabled(active)
            .opacity(active ? 0.35 : 1)
            .animation(.easeInOut(duration: 0.15), value: active)
    }
}

// Disables the UINavigationController's interactive pop gesture recognizer
// while active, so horizontal swipes can be claimed for card-level navigation.
// Stores a weak reference to the nav controller in its Coordinator so the
// gesture is reliably re-enabled when the view leaves the hierarchy.
private struct NavigationPopGestureControl: UIViewRepresentable {
    let disabled: Bool

    final class Coordinator {
        weak var navigationController: UINavigationController?
    }

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> UIView {
        let view = UIView()
        view.backgroundColor = .clear
        view.isUserInteractionEnabled = false
        return view
    }

    func updateUIView(_ uiView: UIView, context: Context) {
        // Defer to avoid mutating UIKit state during a SwiftUI layout pass.
        DispatchQueue.main.async {
            if context.coordinator.navigationController == nil {
                var r: UIResponder? = uiView.next
                while let responder = r {
                    if let nc = responder as? UINavigationController {
                        context.coordinator.navigationController = nc
                        break
                    }
                    r = responder.next
                }
            }
            context.coordinator.navigationController?
                .interactivePopGestureRecognizer?.isEnabled = !disabled
        }
    }

    static func dismantleUIView(_ uiView: UIView, coordinator: Coordinator) {
        coordinator.navigationController?.interactivePopGestureRecognizer?.isEnabled = true
    }
}
