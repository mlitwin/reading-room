import XCTest

/// The reader's top bar: a book's title is a menu of the library around it
/// (Library, the collection, its texts and language help). Run against a
/// synced mirror (`make serve` at the repo root, then `make uitest`).
final class ReaderTopBarUITests: XCTestCase {
    override func setUp() {
        continueAfterFailure = false
    }

    /// Open Ovid from the library (or wherever the app reopened).
    private func openOvid(_ app: XCUIApplication) {
        sleep(6)
        print("AT LAUNCH:\n\(app.debugDescription)")
        let title = app.navigationBars.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Metamorphoses'")).firstMatch
        if title.exists { return }
        let latin = app.staticTexts["Latin"].firstMatch
        XCTAssertTrue(latin.waitForExistence(timeout: 20), "library shows the Latin collection")
        latin.tap()
        let ovid = app.staticTexts["Ovid's Metamorphoses"].firstMatch
        XCTAssertTrue(ovid.waitForExistence(timeout: 5))
        ovid.tap()
        XCTAssertTrue(title.waitForExistence(timeout: 10), "reader title is the short title")
    }

    func testTitleMenuOffersTheLibraryAroundTheText() {
        let app = XCUIApplication()
        app.launch()
        openOvid(app)
        print("NAVBAR:\n\(app.navigationBars.firstMatch.debugDescription)")
        // The title (with its chevron) is the menu's button.
        let bar = app.navigationBars.firstMatch
        let titleButton = bar.buttons.matching(NSPredicate(format: "label CONTAINS 'Metamorphoses'")).firstMatch
        if titleButton.exists { titleButton.tap() } else { bar.staticTexts["Metamorphoses"].tap() }
        sleep(1)
        print("AFTER TAP:\n\(app.debugDescription)")
        XCTAssertTrue(app.buttons["Library"].waitForExistence(timeout: 3), "title menu: Library")
        XCTAssertTrue(app.buttons["Latin"].exists, "title menu: the collection")
        XCTAssertTrue(app.buttons["Grammar"].exists, "title menu: language help")
        XCTAssertTrue(app.buttons["Marvell: Hortus / The Garden"].exists, "title menu: the other work")
        // Library leaves the book.
        app.buttons["Library"].tap()
        XCTAssertTrue(app.navigationBars["Reading Room"].waitForExistence(timeout: 5), "back at the library")
    }

    private func openTitleMenu(_ app: XCUIApplication, _ name: String) {
        let button = app.navigationBars.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", name)).firstMatch
        XCTAssertTrue(button.waitForExistence(timeout: 10), "title menu button \(name)")
        button.tap()
        sleep(1)
    }

    func testTitleMenuSwitchesWorks() {
        let app = XCUIApplication()
        app.launch()
        openOvid(app)
        openTitleMenu(app, "Metamorphoses")
        app.buttons["Marvell: Hortus / The Garden"].tap()
        sleep(3)
        print("AFTER HORTUS:\n\(app.navigationBars.firstMatch.debugDescription)")
        XCTAssertTrue(app.navigationBars.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Hortus'")).firstMatch.waitForExistence(timeout: 8), "switched to Hortus")
        // …and the pages are Hortus's, not Ovid's under a new title.
        let hortusPage = app.webViews.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Hortus ' OR label CONTAINS 'Marvell'")).firstMatch
        XCTAssertTrue(hortusPage.waitForExistence(timeout: 10), "Hortus's page is showing")
        XCTAssertFalse(app.webViews.staticTexts["Met. 1.1–22"].exists, "Ovid's page is gone")
        // …and its title is still the menu, back to Ovid.
        let menu = app.navigationBars.buttons["Hortus"]
        XCTAssertTrue(menu.waitForExistence(timeout: 8), "Hortus's title is a menu")
        menu.tap()
        sleep(1)
        // The menu's row (the page has another "Ovid's Metamorphoses" link).
        app.collectionViews.buttons["Ovid's Metamorphoses"].firstMatch.tap()
        XCTAssertTrue(app.navigationBars.buttons["Metamorphoses"].waitForExistence(timeout: 8), "back in Ovid")
    }

    func testTitleMenuGoesToTheCollection() {
        let app = XCUIApplication()
        app.launch()
        openOvid(app)
        openTitleMenu(app, "Metamorphoses")
        app.buttons["Latin"].firstMatch.tap()
        sleep(2)
        print("AFTER LATIN:\n\(app.navigationBars.firstMatch.debugDescription)")
        XCTAssertTrue(app.navigationBars["Latin"].waitForExistence(timeout: 5), "at the Latin collection")
    }

    func testTitleMenuOpensGrammar() {
        let app = XCUIApplication()
        app.launch()
        openOvid(app)
        openTitleMenu(app, "Metamorphoses")
        app.buttons["Grammar"].tap()
        sleep(3)
        let found = app.webViews.firstMatch.staticTexts.matching(NSPredicate(format: "label CONTAINS 'grouped as in a grammar'")).firstMatch
        print("AFTER GRAMMAR exists=\(found.exists)")
        XCTAssertTrue(found.waitForExistence(timeout: 5), "Grammar opened in the popover")
    }

    /// Arriving from the library (Library › Latin › the work), not by relaunch.
    func testTitleMenuAfterOpeningFromTheLibrary() {
        let app = XCUIApplication()
        app.launch()
        openOvid(app)
        openTitleMenu(app, "Metamorphoses")
        app.buttons["Library"].tap()
        let latin = app.staticTexts["Latin"].firstMatch
        XCTAssertTrue(latin.waitForExistence(timeout: 5))
        latin.tap()
        let ovid = app.staticTexts["Ovid's Metamorphoses"].firstMatch
        XCTAssertTrue(ovid.waitForExistence(timeout: 5))
        ovid.tap()
        openTitleMenu(app, "Metamorphoses")
        XCTAssertTrue(app.buttons["Grammar"].waitForExistence(timeout: 3), "title menu opens after arriving from the library")
    }

    /// The title menu answers as soon as the reopened book's title shows —
    /// not only after the launch has settled.
    func testTitleMenuRespondsRightAfterLaunch() {
        for attempt in 1...3 {
            let app = XCUIApplication()
            app.launch()
            let start = Date()
            let title = app.navigationBars.buttons["Metamorphoses"]
            XCTAssertTrue(title.waitForExistence(timeout: 15), "reopened in Ovid (attempt \(attempt))")
            let shownAfter = Date().timeIntervalSince(start)
            title.tap()
            let opened = app.buttons["Library"].waitForExistence(timeout: 2)
            print("LAUNCH attempt \(attempt): title after \(String(format: "%.1f", shownAfter))s, menu opened: \(opened)")
            XCTAssertTrue(opened, "title menu opens right after launch (attempt \(attempt))")
            app.terminate()
        }
    }

    /// A work reopens where it was left — page and scroll — after switching
    /// away and back, however long its page takes to lay out.
    func testSwitchingBackRestoresTheScroll() {
        let app = XCUIApplication()
        app.launch()
        openOvid(app)
        let web = app.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout: 10))
        let heading = web.staticTexts.element(boundBy: 0)
        XCTAssertTrue(heading.waitForExistence(timeout: 10))
        web.swipeUp(); web.swipeUp()
        sleep(2)   // the scroll bridge reports after 250 ms; the position is saved
        let before = heading.frame.minY
        print("SCROLL before switch: heading at \(before)")
        openTitleMenu(app, "Metamorphoses")
        app.buttons["Marvell: Hortus / The Garden"].tap()
        XCTAssertTrue(app.navigationBars.buttons["Hortus"].waitForExistence(timeout: 8))
        sleep(2)
        openTitleMenu(app, "Hortus")
        app.collectionViews.buttons["Ovid's Metamorphoses"].firstMatch.tap()
        XCTAssertTrue(app.navigationBars.buttons["Metamorphoses"].waitForExistence(timeout: 8))
        sleep(3)
        let after = app.webViews.firstMatch.staticTexts.element(boundBy: 0).frame.minY
        print("SCROLL after switching back: heading at \(after)")
        XCTAssertLessThan(before, 0, "the page was scrolled before switching")
        XCTAssertEqual(after, before, accuracy: 80, "the page comes back where it was left")
    }

    /// The contents lists Ovid's pages under the Lactantian fabulae; a
    /// heading opens the page where its episode begins, at its rubric.
    func testContentsGroupsByEpisode() {
        let app = XCUIApplication()
        app.launch()
        openOvid(app)
        let contents = app.navigationBars.buttons["Contents"].firstMatch
        XCTAssertTrue(contents.waitForExistence(timeout: 10))
        contents.tap()
        let giants = app.buttons.matching(NSPredicate(format: "label CONTAINS 'Gigantum sanguis in homines'")).firstMatch
        XCTAssertTrue(giants.waitForExistence(timeout: 5), "contents: fabula V")
        giants.tap()
        let rubric = app.webViews.firstMatch.staticTexts.matching(NSPredicate(format: "label CONTAINS 'Gigantum sanguis'")).firstMatch
        XCTAssertTrue(rubric.waitForExistence(timeout: 5), "the rubric is on the page")
        XCTAssertTrue(rubric.isHittable, "scrolled to the rubric")
        let verse = app.webViews.firstMatch.buttons["Neve"].firstMatch
        XCTAssertTrue(verse.exists && verse.isHittable, "1.151, the episode's first verse, is in view")
    }

    /// Open the tensor book from the library (Mathematical Physics).
    private func openTensors(_ app: XCUIApplication) {
        sleep(6)
        let title = app.navigationBars.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Tensor Calculus'")).firstMatch
        if title.exists { return }
        // The app reopens where it was left: back out to the library.
        if !app.navigationBars["Reading Room"].exists {
            app.navigationBars.buttons.element(boundBy: 0).tap() // a reader's title menu, or Back
            sleep(1)
            if app.buttons["Library"].exists { app.buttons["Library"].tap() }
        }
        let collection = app.staticTexts["Mathematical Physics"].firstMatch
        if !collection.waitForExistence(timeout: 20) { print("NO COLLECTION:\n\(app.debugDescription)") }
        XCTAssertTrue(collection.exists, "library shows Mathematical Physics")
        collection.tap()
        let book = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Tensor Calculus on Manifolds'")).firstMatch
        XCTAssertTrue(book.waitForExistence(timeout: 5))
        book.tap()
        XCTAssertTrue(title.waitForExistence(timeout: 10), "reader title is the short title")
    }

    /// A menu page outside the book (the Formulary) opens over it; Back
    /// returns to the book. A menu page inside it (Notation) opens in place.
    func testTitleMenuOpensFormularyAndNotation() {
        let app = XCUIApplication()
        app.launch()
        openTensors(app)
        openTitleMenu(app, "Tensor Calculus")
        XCTAssertTrue(app.buttons["Formulary"].waitForExistence(timeout: 3), "title menu: Formulary")
        app.buttons["Formulary"].tap()
        let entry = app.webViews.firstMatch.staticTexts["Killing vector"].firstMatch
        XCTAssertTrue(entry.waitForExistence(timeout: 10), "the Formulary page is showing")
        // The system Back (a study page is not a book) returns to the book.
        app.navigationBars.buttons.element(boundBy: 0).tap()
        sleep(2)
        openTitleMenu(app, "Tensor Calculus")
        app.collectionViews.buttons["Notation and conventions"].firstMatch.tap() // the menu row
        let heading = app.webViews.firstMatch.staticTexts["Greek alphabet"].firstMatch
        XCTAssertTrue(heading.waitForExistence(timeout: 10), "the notation page is showing")
    }

    /// A link into another work previews its section in the popover; "Read
    /// in …" opens that work over this one, and Back returns here.
    func testReadInAnotherWorkHasBack() {
        let app = XCUIApplication()
        app.launch()
        openTensors(app)
        openTitleMenu(app, "Tensor Calculus")
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Quantum Mechanics'")).firstMatch.tap()
        XCTAssertTrue(app.navigationBars.buttons["Quantum Mechanics"].waitForExistence(timeout: 8), "in the quantum book")
        // The reader settles before the Contents button answers.
        sleep(3)
        let chapter = app.buttons["States and observables"].firstMatch
        for _ in 0..<2 where !chapter.exists {
            app.navigationBars.buttons["Contents"].firstMatch.tap()
            _ = chapter.waitForExistence(timeout: 5)
        }
        XCTAssertTrue(chapter.exists, "the contents list the chapter")
        chapter.tap()
        let link = app.webViews.firstMatch.buttons["Koopman"].firstMatch
        XCTAssertTrue(link.waitForExistence(timeout: 10), "the chapter's Koopman link")
        link.tap()
        let go = app.webViews.firstMatch.links["Read in Tensor Calculus on Manifolds →"].firstMatch
        XCTAssertTrue(go.waitForExistence(timeout: 5), "the preview offers Read in …")
        go.tap()
        let back = app.navigationBars.buttons["Back to Quantum Mechanics"]
        XCTAssertTrue(back.waitForExistence(timeout: 10), "the other work opens with Back")
        XCTAssertTrue(app.navigationBars.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Tensor Calculus'")).firstMatch.exists)
        back.tap()
        XCTAssertTrue(app.navigationBars.buttons["Quantum Mechanics"].waitForExistence(timeout: 8), "back in the quantum book")
        XCTAssertTrue(app.webViews.firstMatch.buttons["Koopman"].firstMatch.waitForExistence(timeout: 5), "at the same page")
    }
}
