import SwiftUI
import WebKit

struct LibraryView: View {
    @Environment(LibraryStore.self) private var library
    @Environment(SiteSync.self) private var siteSync
    @State private var showSettings = false
    @State private var path = NavigationPath()
    @State private var didAutoOpen = false
    @State private var searchText = ""

    private var isSearching: Bool {
        !searchText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    // Case-insensitive match across title, author, summary, and tags. With no
    // query: the pieces in no collection (a collection lists its own).
    private var filteredPieces: [Piece] {
        let q = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !q.isEmpty else { return library.pieces.filter { $0.collection == nil } }
        return library.pieces.filter { piece in
            piece.title.lowercased().contains(q)
                || (piece.author?.lowercased().contains(q) ?? false)
                || piece.summary.lowercased().contains(q)
                || piece.tags.contains { $0.lowercased().contains(q) }
        }
    }

    var body: some View {
        NavigationStack(path: $path) {
            content
                .navigationTitle("Reading Room")
                .searchable(text: $searchText, prompt: "Search title, author, tag")
                .toolbar {
                    ToolbarItem(placement: .topBarLeading) {
                        Button {
                            Task { await hardRefresh() }
                        } label: {
                            if siteSync.isSyncing {
                                SyncRings(bytes: siteSync.progress, files: siteSync.filesProgress, lineWidth: 2.5)
                                    .frame(width: 22, height: 22)
                            } else {
                                Image(systemName: "arrow.clockwise")
                            }
                        }
                        .disabled(siteSync.isSyncing)
                        .accessibilityLabel("Refresh from source")
                    }
                    ToolbarItem(placement: .topBarTrailing) {
                        Button { showSettings = true } label: {
                            Image(systemName: "gearshape")
                        }
                    }
                }
                .refreshable { await refreshFromNetwork() }
                .sheet(isPresented: $showSettings) { SettingsView() }
                .task {
                    if case .idle = library.state {
                        await library.refresh(from: siteSync.mirrorRoot)
                    }
                    attemptAutoOpen()
                }
                .onChange(of: library.pieces) { _, _ in attemptAutoOpen() }
                .onChange(of: siteSync.lastSyncDate) { _, _ in
                    Task { await library.refresh(from: siteSync.mirrorRoot) }
                }
        }
    }

    // Reopen the piece the app was last closed inside, once, after the library
    // loads. A nil lastOpenSlug (the reader backed out before closing) leaves us
    // on the library. Runs at most once per launch.
    private func attemptAutoOpen() {
        guard !didAutoOpen, !library.pieces.isEmpty else { return }
        didAutoOpen = true
        guard let slug = ReadingPositionStore.lastOpenSlug,
              let piece = library.pieces.first(where: { $0.slug == slug }) else { return }
        // A work reopens inside its collection, so Back lands there.
        if let collection = library.collection(of: piece) { path.append(collection) }
        path.append(piece)
    }

    // Switch to another work of the same collection (the title menu, or a link
    // into another text): replace the open piece rather than stacking it.
    private func openInPlace(_ piece: Piece) {
        if !path.isEmpty { path.removeLast() }
        path.append(piece)
    }

    // Pull-to-refresh: trigger a network sync, await it, then re-read the
    // library from the (now-updated) local mirror.
    private func refreshFromNetwork() async {
        let task = siteSync.sync()
        await task.value
        await library.refresh(from: siteSync.mirrorRoot)
    }

    // Hard refresh: clear WKWebView caches AND sync. The WebView reads from
    // file:// so its data store is mostly noise now, but kept for parity with
    // the old behavior.
    private func hardRefresh() async {
        URLCache.shared.removeAllCachedResponses()
        await WKWebsiteDataStore.default().removeData(
            ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(),
            modifiedSince: .distantPast
        )
        await refreshFromNetwork()
    }

    private var syncProblem: String? {
        if let err = siteSync.lastError { return "Last update failed: \(err)" }
        let n = siteSync.partialFailures.count
        guard n > 0 else { return nil }
        return "Last update incomplete: \(n) item\(n == 1 ? "" : "s") couldn't be downloaded. Pull to retry."
    }

    @ViewBuilder
    private var content: some View {
        if library.pieces.isEmpty {
            switch library.state {
            case .idle, .loading:
                ProgressView().frame(maxWidth: .infinity, maxHeight: .infinity)
            case .failed(let message):
                VStack(spacing: 12) {
                    Image(systemName: "exclamationmark.triangle")
                        .font(.largeTitle)
                        .foregroundStyle(.secondary)
                    Text("Couldn't load library").font(.headline)
                    Text(message)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                    Button("Retry") {
                        Task { await refreshFromNetwork() }
                    }
                    .buttonStyle(.borderedProminent)
                }
                .padding()
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            case .loaded:
                Text("No pieces here yet")
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        } else {
            List {
                // A sync in progress, in full: the rings and what's left.
                if siteSync.isSyncing && siteSync.filesTotal > 0 {
                    Section {
                        HStack(spacing: 14) {
                            SyncRings(bytes: siteSync.progress, files: siteSync.filesProgress, lineWidth: 4)
                                .frame(width: 40, height: 40)
                            VStack(alignment: .leading, spacing: 2) {
                                Text("Updating the library").font(.subheadline.weight(.semibold))
                                SyncProgressText()
                            }
                        }
                        .padding(.vertical, 2)
                    }
                }
                if !isSearching {
                    ForEach(library.collections) { collection in
                        NavigationLink(value: collection) {
                            CollectionRow(collection: collection)
                        }
                    }
                }
                ForEach(filteredPieces) { piece in
                    NavigationLink(value: piece) {
                        PieceRow(piece: piece)
                    }
                }
                // A background sync that didn't fully land would otherwise be
                // invisible — the library keeps showing the last good mirror.
                if !siteSync.isSyncing, let status = syncProblem {
                    Section {
                        Label(status, systemImage: "exclamationmark.triangle")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                }
            }
            .overlay {
                if filteredPieces.isEmpty {
                    ContentUnavailableView.search(text: searchText)
                }
            }
            .navigationDestination(for: Piece.self) { piece in
                reader(piece)
            }
            .navigationDestination(for: FollowedWork.self) { followed in
                reader(followed.piece, returnLabel: followed.from)
            }
            .navigationDestination(for: PieceCollection.self) { collection in
                CollectionView(collection: collection)
            }
        }
    }

    private func reader(_ piece: Piece, returnLabel: String? = nil) -> some View {
        PieceDetailView(
            piece: piece,
            collection: library.collection(of: piece),
            openWork: openInPlace,
            followWork: { other, from in path.append(FollowedWork(piece: other, from: from)) },
            returnLabel: returnLabel,
            openStudyPage: { path.append($0) },
            goToLibrary: { path = NavigationPath() },
            goToCollection: { collection in
                var p = NavigationPath()
                p.append(collection)
                path = p
            }
        )
        // One reader per book: switching works replaces the last path
        // element, and without this SwiftUI reuses the reader — and its
        // state (pager, nav, current page) — for the new book, so the
        // title changed but the pages stayed the old book's.
        .id(piece.slug)
    }
}

/// A work opened from a link in another work ("Read in …"): pushed over the
/// reader it came from, whose name labels the Back chevron.
struct FollowedWork: Hashable {
    let piece: Piece
    let from: String
}

private struct CollectionRow: View {
    let collection: PieceCollection

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(collection.title).font(.headline)
            if !collection.summary.isEmpty {
                Text(collection.summary)
                    .font(.callout)
                    .foregroundStyle(.secondary)
            }
            Text(collection.works.map(\.title).joined(separator: " · "))
                .font(.caption)
                .foregroundStyle(.tint)
        }
        .padding(.vertical, 4)
    }
}

private struct PieceRow: View {
    let piece: Piece

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(piece.title).font(.headline)
            HStack(spacing: 8) {
                if let author = piece.author, !author.isEmpty { Text(author) }
                if let date = piece.date, !date.isEmpty { Text(date) }
            }
            .font(.caption)
            .foregroundStyle(.secondary)
            if !piece.summary.isEmpty {
                Text(piece.summary)
                    .font(.callout)
                    .foregroundStyle(.secondary)
                    .lineLimit(3)
            }
            if !piece.tags.isEmpty {
                Text(piece.tags.joined(separator: " · "))
                    .font(.caption2)
                    .foregroundStyle(.tertiary)
            }
        }
        .padding(.vertical, 4)
    }
}
