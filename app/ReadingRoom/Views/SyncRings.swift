import SwiftUI

/// Sync progress as two concentric rings closing clockwise: the outer one by
/// bytes (how much of the download has landed), the inner one by files (how
/// many of them). A long sync of a few big files and many small ones moves
/// each at its own pace, so together they show that it's moving.
struct SyncRings: View {
    let bytes: Double   // 0...1
    let files: Double   // 0...1
    var lineWidth: CGFloat = 6

    var body: some View {
        ZStack {
            ring(bytes, tint: AnyShapeStyle(.tint))
            ring(files, tint: AnyShapeStyle(.tint.opacity(0.55)))
                .padding(lineWidth * 1.75)
        }
        .animation(.easeOut(duration: 0.25), value: bytes)
        .animation(.easeOut(duration: 0.25), value: files)
        .accessibilityElement()
        .accessibilityLabel("Updating")
        .accessibilityValue("\(Int(bytes * 100)) percent")
    }

    private func ring(_ fraction: Double, tint: AnyShapeStyle) -> some View {
        ZStack {
            Circle().stroke(.quaternary, lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: max(0.001, min(1, fraction)))
                .stroke(tint, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                .rotationEffect(.degrees(-90))
        }
    }
}

/// The sync's progress in words, under the rings: "12.3 of 40.1 MB · 210 of
/// 640 files".
struct SyncProgressText: View {
    @Environment(SiteSync.self) private var siteSync

    var body: some View {
        let fmt = ByteCountFormatter()
        Text("\(fmt.string(fromByteCount: Int64(siteSync.bytesDone))) of \(fmt.string(fromByteCount: Int64(siteSync.bytesTotal))) · \(siteSync.filesDone) of \(siteSync.filesTotal) files")
            .font(.caption.monospacedDigit())
            .foregroundStyle(.secondary)
    }
}
