import Foundation
import Observation

@Observable
final class LibraryStore {
    enum LoadState {
        case idle
        case loading
        case loaded
        case failed(String)
    }

    var pieces: [Piece] = []
    var collections: [PieceCollection] = []
    var state: LoadState = .idle

    /// The collection a piece belongs to, if any.
    func collection(of piece: Piece) -> PieceCollection? {
        guard let id = piece.collection else { return nil }
        return collections.first { $0.id == id }
    }

    /// The piece behind a collection's work or study page.
    func piece(atHtmlPath htmlPath: String) -> Piece? {
        pieces.first { $0.htmlPath == htmlPath }
    }

    private let settings: SettingsStore

    init(settings: SettingsStore) {
        self.settings = settings
    }

    /// Reload the library from the on-disk mirror at `mirrorRoot`.
    /// Content comes from the local file system; the network is the
    /// SiteSync's concern.
    func refresh(from mirrorRoot: URL) async {
        state = .loading
        let indexPath = mirrorRoot.appendingPathComponent("index.json")
        do {
            let data = try Data(contentsOf: indexPath)
            let index = try JSONDecoder().decode(LibraryIndex.self, from: data)
            pieces = index.pieces
            collections = index.collections
            state = .loaded
        } catch {
            state = .failed(error.localizedDescription)
        }
    }
}
