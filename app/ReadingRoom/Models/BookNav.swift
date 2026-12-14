import Foundation

struct BookNav: Codable {
    let pages: [NavEntry]
    // True when the book has Latin passages — gates the 5 MB lexicon injection
    // so non-Latin books never pay the parse cost. Absent/old nav.json → false.
    let usesLatin: Bool
    /// The hub button's name ("Latin", "About") where the book's hub holds
    /// more than Library; nil hides the button.
    let hubLabel: String?

    enum CodingKeys: String, CodingKey {
        case pages
        case usesLatin = "uses_latin"
        case hubLabel = "hub_label"
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        pages = try c.decode([NavEntry].self, forKey: .pages)
        usesLatin = (try? c.decodeIfPresent(Bool.self, forKey: .usesLatin) ?? false) ?? false
        hubLabel = try? c.decodeIfPresent(String.self, forKey: .hubLabel)
    }
}

struct NavEntry: Codable, Identifiable, Hashable {
    let slug: String
    let title: String
    /// The page's citation ("Met. 1.450–477"), on passages of Latin texts.
    let locator: String?
    let htmlPath: String
    let breadcrumbs: [Crumb]
    let prev: Crumb?
    let next: Crumb?

    var id: String { htmlPath }

    enum CodingKeys: String, CodingKey {
        case slug, title, locator, breadcrumbs, prev, next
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

struct Crumb: Codable, Hashable, Identifiable {
    let title: String
    let htmlPath: String

    var id: String { htmlPath }

    enum CodingKeys: String, CodingKey {
        case title
        case htmlPath = "html_path"
    }
}
