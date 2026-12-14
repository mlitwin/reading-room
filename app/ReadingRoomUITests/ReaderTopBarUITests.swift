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
}
