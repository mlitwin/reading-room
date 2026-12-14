import SwiftUI

/// A collection (e.g. "Latin"): its works in reading order — each with where
/// the reader left off — and its shared study pages. The native twin of the
/// web collection page (docs/<id>/index.html).
struct CollectionView: View {
    let collection: PieceCollection
    @Environment(LibraryStore.self) private var library

    var body: some View {
        List {
            if !collection.summary.isEmpty {
                Section {
                    Text(collection.summary)
                        .font(.callout)
                        .foregroundStyle(.secondary)
                }
            }
            Section("Works") {
                ForEach(collection.works) { work in
                    if let piece = library.piece(atHtmlPath: work.htmlPath) {
                        NavigationLink(value: piece) {
                            WorkRow(work: work)
                        }
                    }
                }
            }
            if !collection.study.isEmpty {
                Section("Study") {
                    ForEach(collection.study) { page in
                        if let piece = library.piece(atHtmlPath: page.htmlPath) {
                            NavigationLink(value: piece) {
                                Text(page.title)
                            }
                        }
                    }
                }
            }
        }
        .navigationTitle(collection.title)
    }
}

private struct WorkRow: View {
    let work: PieceCollection.Work

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(work.title).font(.headline)
            if let author = work.author, !author.isEmpty {
                Text(author).font(.caption).foregroundStyle(.secondary)
            }
            if !work.summary.isEmpty {
                Text(work.summary)
                    .font(.callout)
                    .foregroundStyle(.secondary)
                    .lineLimit(3)
            }
            if ReadingPositionStore.position(forSlug: work.slug) != nil {
                Label("Continue reading", systemImage: "bookmark")
                    .font(.caption)
                    .foregroundStyle(.tint)
            }
        }
        .padding(.vertical, 4)
    }
}
