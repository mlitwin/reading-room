import Foundation

struct Piece: Identifiable, Codable, Hashable {
    let slug: String
    let title: String
    let author: String?
    let date: String?
    let tags: [String]
    let summary: String
    let htmlPath: String
    /// The collection this piece belongs to (a work, or a study page), if any:
    /// the library lists it under the collection instead of on its own.
    let collection: String?
    /// The book's name where space is short (the reader's title menu).
    let shortTitle: String?
    /// A page at `<slug>/index.html` that is not a book: no nav.json, the
    /// system Back (a study page such as the Formulary).
    var singlePage: Bool? = nil

    var id: String { slug }

    // A Book is a folder Piece rendered at `<slug>/index.html`; its nav.json
    // lives at `<slug>/nav.json`. Single-doc Pieces render at `<slug>.html`
    // (or say `single_page`) and have no nav.json.
    var isBook: Bool { htmlPath.hasSuffix("/index.html") && singlePage != true }

    enum CodingKeys: String, CodingKey {
        case slug, title, author, date, tags, summary, collection
        case htmlPath = "html_path"
        case shortTitle = "short_title"
        case singlePage = "single_page"
    }
}

/// A group of related books read together (`content/_collections/`), e.g.
/// "Latin": its works in reading order and its shared study pages.
struct PieceCollection: Codable, Hashable, Identifiable {
    let id: String
    let title: String
    let summary: String
    let htmlPath: String
    let works: [Work]
    let study: [StudyPage]
    /// The title menu's sections, after Library and the collection
    /// (`menu` in its manifest): its texts, its language help…
    let menu: [MenuSection]

    struct MenuSection: Codable, Hashable, Identifiable {
        let title: String
        let items: [MenuItem]
        var id: String { title }
    }

    /// One of: a Reader's Guide entry (`guide`) or Reference Grammar section
    /// (`ref`), opened in the popover; a page; one work; or all of them.
    struct MenuItem: Codable, Hashable {
        let guide: String?
        let ref: String?
        let page: String?
        let work: String?
        let works: String?
        let title: String?
        let desc: String?
    }

    struct Work: Codable, Hashable, Identifiable {
        let slug: String
        let title: String
        let shortTitle: String
        let author: String?
        let summary: String
        let htmlPath: String
        var id: String { slug }

        enum CodingKeys: String, CodingKey {
            case slug, title, author, summary
            case shortTitle = "short_title"
            case htmlPath = "html_path"
        }
    }

    struct StudyPage: Codable, Hashable, Identifiable {
        let title: String
        let htmlPath: String
        var id: String { htmlPath }

        enum CodingKeys: String, CodingKey {
            case title
            case htmlPath = "html_path"
        }
    }

    enum CodingKeys: String, CodingKey {
        case id, title, summary, works, study, menu
        case htmlPath = "html_path"
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(String.self, forKey: .id)
        title = try c.decode(String.self, forKey: .title)
        summary = try c.decode(String.self, forKey: .summary)
        htmlPath = try c.decode(String.self, forKey: .htmlPath)
        works = try c.decode([Work].self, forKey: .works)
        study = (try? c.decodeIfPresent([StudyPage].self, forKey: .study)) ?? []
        menu = (try? c.decodeIfPresent([MenuSection].self, forKey: .menu)) ?? []
    }
}

struct LibraryIndex: Codable {
    let generatedAt: String?
    let pieces: [Piece]
    let collections: [PieceCollection]

    enum CodingKeys: String, CodingKey {
        case generatedAt = "generated_at"
        case pieces, collections
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        generatedAt = try c.decodeIfPresent(String.self, forKey: .generatedAt)
        pieces = try c.decode([Piece].self, forKey: .pieces)
        // Older mirrors have no collections.
        collections = (try? c.decodeIfPresent([PieceCollection].self, forKey: .collections)) ?? []
    }
}
