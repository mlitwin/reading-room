import Foundation

struct BookNav: Codable {
    let pages: [NavEntry]
    // True when the book has Latin passages — gates the 5 MB lexicon injection
    // so non-Latin books never pay the parse cost. Absent/old nav.json → false.
    let usesLatin: Bool
    /// This text's own matter, first in its contents: the About note and the
    /// notes (a popover note, or the notes page).
    let thisText: [ThisTextRow]

    enum CodingKeys: String, CodingKey {
        case pages
        case usesLatin = "uses_latin"
        case thisText = "this_text"
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        pages = try c.decode([NavEntry].self, forKey: .pages)
        usesLatin = (try? c.decodeIfPresent(Bool.self, forKey: .usesLatin) ?? false) ?? false
        thisText = (try? c.decodeIfPresent([ThisTextRow].self, forKey: .thisText)) ?? []
    }
}

struct ThisTextRow: Codable, Hashable, Identifiable {
    let label: String
    /// A note on the page (opened in the popover), or…
    let note: String?
    /// …a page of the book.
    let htmlPath: String?
    var id: String { label }

    enum CodingKeys: String, CodingKey {
        case label, note
        case htmlPath = "html_path"
    }
}

struct NavEntry: Codable, Identifiable, Hashable {
    let slug: String
    let title: String
    /// The page's citation ("Met. 1.450–477"), on passages of Latin texts.
    let locator: String?
    /// True on a book's notes page (reached from This text, not listed).
    let notes: Bool?
    /// A passage's first and last line, and the episodes (Ovid's Lactantian
    /// fabulae) beginning on it — the contents groups the pages by them.
    let lines: [Int]?
    let episodes: [NavEpisode]?
    let htmlPath: String
    let breadcrumbs: [Crumb]
    let prev: Crumb?
    let next: Crumb?

    var id: String { htmlPath }

    enum CodingKeys: String, CodingKey {
        case slug, title, locator, notes, lines, episodes, breadcrumbs, prev, next
        case htmlPath = "html_path"
    }

    /// The locator as the reading bar shows it — the lines, without the
    /// work's name: "Met. 1.450–477" → "1.450–477", "Hortus 7–19 · The Garden
    /// II" → "7–19".
    var shortLocator: String? {
        guard let locator, let first = locator.components(separatedBy: " · ").first else { return nil }
        guard let start = first.firstIndex(where: \.isNumber) else { return nil }
        return String(first[start...])
    }
}

/// An episode heading over a text's pages (build.js `byEpisode`): it begins
/// before verse `line`, where the page sets its rubric (`#episode-<line>`).
struct NavEpisode: Codable, Hashable {
    let numeral: String
    let title: String
    let english: String?
    let line: Int
    let book: String?

    /// "VI. Lycaon, Pelasgi filius, in lupum"; "II.I. Phaethon…" for a
    /// heading the tradition counts in another book.
    var heading: String { "\(book.map { "\($0)." } ?? "")\(numeral). \(title)" }
}

struct Crumb: Codable, Hashable, Identifiable {
    let title: String
    let htmlPath: String

    var id: String { htmlPath }

    enum CodingKeys: String, CodingKey {
        case title
        case htmlPath = "html_path"
    }
}
