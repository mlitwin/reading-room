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

    var id: String { slug }

    // A Book is a folder Piece rendered at `<slug>/index.html`; its nav.json
    // lives at `<slug>/nav.json`. Single-doc Pieces render at `<slug>.html`
    // and have no nav.json.
    var isBook: Bool { htmlPath.hasSuffix("/index.html") }

    enum CodingKeys: String, CodingKey {
        case slug, title, author, date, tags, summary, collection
        case htmlPath = "html_path"
        case shortTitle = "short_title"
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
        case id, title, summary, works, study
        case htmlPath = "html_path"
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
