import SwiftUI

/// A sheet listing a book's full page tree, reconstructed from `nav.json`'s flat
/// `pages` array (indent = breadcrumb depth). The current page is highlighted
/// and scrolled into view on open. Tapping a row jumps there and dismisses.
struct BookTOCView: View {
    let pages: [NavEntry]
    /// This text's own matter, listed first (About, Notes), as the web
    /// contents dialog lists it.
    var thisText: [ThisTextRow] = []
    let currentPath: String?
    let onSelect: (String) -> Void   // html path
    var onOpenNote: (String) -> Void = { _ in }   // note id, in the popover

    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollViewReader { proxy in
                List {
                    if !thisText.isEmpty {
                        Section {
                            ForEach(thisText) { item in
                                Button {
                                    if let note = item.note { onOpenNote(note) }
                                    else if let path = item.htmlPath { onSelect(path) }
                                    dismiss()
                                } label: {
                                    Text(item.label)
                                }
                            }
                        }
                    }
                    Section {
                        ForEach(rows) { item in
                            switch item {
                            case .page(let entry):
                                Button {
                                    onSelect(entry.htmlPath)
                                    dismiss()
                                } label: {
                                    row(entry)
                                }
                                .id(entry.htmlPath)
                                .listRowBackground(
                                    entry.htmlPath == currentPath
                                        ? Color.accentColor.opacity(0.15)
                                        : Color.clear
                                )
                            case .episode(let ep, let href):
                                Button {
                                    onSelect(href)
                                    dismiss()
                                } label: {
                                    episodeRow(ep)
                                }
                            }
                        }
                    }
                }
                .listStyle(.plain)
                .navigationTitle("Contents")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button("Done") { dismiss() }
                    }
                }
                .onAppear {
                    guard let currentPath else { return }
                    // Defer one tick so the list has laid out before scrolling.
                    DispatchQueue.main.async {
                        proxy.scrollTo(currentPath, anchor: .center)
                    }
                }
            }
        }
    }

    /// A page, or an episode heading (Ovid's Lactantian fabulae) before the
    /// pages that begin inside it — the web contents' grouping, flat: a
    /// heading links to its rubric, which rarely opens a page.
    enum Row: Identifiable {
        case page(NavEntry)
        case episode(NavEpisode, href: String)

        var id: String {
            switch self {
            case .page(let e): return e.htmlPath
            case .episode(_, let href): return href
            }
        }
    }

    private var rows: [Row] {
        var out: [Row] = []
        for entry in pages {
            var eps = (entry.episodes ?? []).sorted { $0.line < $1.line }
            if let first = eps.first, first.line == entry.lines?.first {
                out.append(.episode(first, href: entry.htmlPath))
                eps.removeFirst()
            }
            out.append(.page(entry))
            out += eps.map { .episode($0, href: "\(entry.htmlPath)#episode-\($0.line)") }
        }
        return out
    }

    private func episodeRow(_ ep: NavEpisode) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(ep.heading)
                .font(.subheadline.smallCaps())
                .foregroundStyle(Color.rubric)
            if let english = ep.english {
                Text(english)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
        }
        .padding(.top, 8)
        .padding(.leading, 14)
        .contentShape(Rectangle())
    }

    @ViewBuilder
    private func row(_ entry: NavEntry) -> some View {
        let depth = max(0, entry.breadcrumbs.count - 1)
        let isCurrent = entry.htmlPath == currentPath
        HStack(spacing: 8) {
            // Fixed-width marker so indentation stays aligned whether or not the
            // row is the current page.
            Circle()
                .fill(isCurrent ? Color.accentColor : .clear)
                .frame(width: 6, height: 6)
            Text(entry.title)
                .font(font(forDepth: depth))
                .fontWeight(isCurrent ? .semibold : .regular)
                .foregroundStyle(
                    isCurrent
                        ? AnyShapeStyle(Color.accentColor)
                        : (depth >= 2 ? AnyShapeStyle(.secondary) : AnyShapeStyle(.primary))
                )
            Spacer(minLength: 0)
            if let locator = entry.locator {
                Text(locator)
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(.secondary)
            }
        }
        .padding(.leading, CGFloat(depth) * 16)
        .padding(.vertical, 2)
        .contentShape(Rectangle())
    }

    private func font(forDepth depth: Int) -> Font {
        switch depth {
        case 0: return .headline
        case 1: return .body
        default: return .callout
        }
    }
}

extension Color {
    /// The manuscripts' red (the web's --rubric), light and dark.
    static let rubric = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0xE3 / 255, green: 0x9A / 255, blue: 0x85 / 255, alpha: 1)
            : UIColor(red: 0x9A / 255, green: 0x33 / 255, blue: 0x24 / 255, alpha: 1)
    })
}
