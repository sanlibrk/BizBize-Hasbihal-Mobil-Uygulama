import XCTest

final class PreviewKeyboardTests: XCTestCase {
    func testCameraCloseStaysOutsideSystemStatusAreaAndReturnsToChat() {
        let app = XCUIApplication()
        app.launchArguments += ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        app.launch()
        let preview = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Örnek dünyayı keşfet")).firstMatch
        XCTAssertTrue(preview.waitForExistence(timeout: 30))
        preview.tap()
        let chat = app.descendants(matching: .any).matching(identifier: "home-tab-chat").firstMatch
        XCTAssertTrue(chat.waitForExistence(timeout: 15))
        chat.tap()

        let camera = app.buttons["private-photo-pick"].firstMatch
        XCTAssertTrue(camera.waitForExistence(timeout: 10))
        camera.tap()
        let close = app.buttons["chat-camera-close"].firstMatch
        XCTAssertTrue(close.waitForExistence(timeout: 8))
        let statusBar = app.statusBars.firstMatch
        if statusBar.exists && !statusBar.frame.isEmpty {
            XCTAssertGreaterThanOrEqual(close.frame.minY, statusBar.frame.maxY)
        }
        XCTAssertTrue(close.isHittable)
        close.tap()
        XCTAssertTrue(app.textViews["chat-compose-input"].firstMatch.waitForExistence(timeout: 8))
        XCTAssertFalse(close.exists)
    }

    func testSwipeDownDismissesAndReopensWithoutLosingDraft() {
        let app = XCUIApplication()
        app.launchArguments += ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        app.launch()

        let preview = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Örnek dünyayı keşfet")).firstMatch
        XCTAssertTrue(preview.waitForExistence(timeout: 30))
        preview.tap()
        let chat = app.descendants(matching: .any).matching(identifier: "home-tab-chat").firstMatch
        XCTAssertTrue(chat.waitForExistence(timeout: 15))
        chat.tap()

        let field = app.textViews.matching(identifier: "chat-compose-input").firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 10))
        let mic = app.descendants(matching: .any).matching(identifier: "chat-voice-preview").firstMatch
        let send = app.descendants(matching: .any).matching(identifier: "chat-send").firstMatch
        let read = app.descendants(matching: .any).matching(identifier: "chat-read-receipt").firstMatch
        XCTAssertTrue(mic.waitForExistence(timeout: 5))
        XCTAssertTrue(read.exists)
        XCTAssertFalse(send.exists)
        let keyboard = app.keyboards.firstMatch
        let composer = app.descendants(matching: .any).matching(identifier: "chat-composer").firstMatch
        let dock = app.descendants(matching: .any).matching(identifier: "chat-keyboard-frame").firstMatch
        let navigation = app.descendants(matching: .any).matching(identifier: "home-tab-chat").firstMatch
        XCTAssertTrue(composer.exists)
        let timeline = app.descendants(matching: .any).matching(identifier: "chat-timeline").firstMatch
        XCTAssertTrue(timeline.exists)
        func assertKeyboardDoesNotBounce() {
            XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
            let earlyHide = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: keyboard)
            earlyHide.isInverted = true
            XCTAssertEqual(XCTWaiter.wait(for: [earlyHide], timeout: 0.8), .completed,
                           "The initial tap must not dismiss the keyboard as the composer moves.")
        }
        for chunk in ["Taslak", "\nIkinci satir"] {
            field.tap()
            assertKeyboardDoesNotBounce()
            field.typeText(chunk)
            XCTAssertTrue(send.waitForExistence(timeout: 5))
            XCTAssertFalse(mic.exists)
            let before = field.value as? String
            XCTAssertTrue(before?.contains("Taslak") == true)
            let diagnostic = "app=\(app.frame), compose=\(composer.frame), keyboard=\(keyboard.frame), dock=\(dock.frame), navigation=\(navigation.frame)"
            XCTAssertLessThanOrEqual(abs(keyboard.frame.minY - composer.frame.maxY), 8,
                                     "The outside edge of the composer must meet the keyboard without a gap or overlap. \(diagnostic)")
            XCTAssertTrue(field.isHittable, "Draft remains visible and editable above the keyboard.")
            let corner = app.coordinate(withNormalizedOffset: .zero)
            let x = min(app.frame.width - 20, field.frame.midX - app.frame.minX)
            let y = timeline.frame.maxY - app.frame.minY
            let end = min(app.frame.height - 12, y + keyboard.frame.height * 0.83)
            corner.withOffset(CGVector(dx: x, dy: y - 5))
                .press(forDuration: 0.1, thenDragTo: corner.withOffset(CGVector(dx: x, dy: end)),
                       withVelocity: .slow, thenHoldForDuration: 0)
            let hidden = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: keyboard)
            XCTAssertEqual(XCTWaiter.wait(for: [hidden], timeout: 6), .completed)
            XCTAssertEqual(field.value as? String, before)
            let navReady = XCTNSPredicateExpectation(predicate: NSPredicate(format: "hittable == true"), object: navigation)
            XCTAssertEqual(XCTWaiter.wait(for: [navReady], timeout: 3), .completed,
                           "The bottom tab bar must be usable when the keyboard closes.")
        }
        field.tap()
        assertKeyboardDoesNotBounce()
        XCTAssertTrue((field.value as? String)?.contains("Ikinci satir") == true)

        let stickers = app.buttons["chat-sticker-toggle"].firstMatch
        XCTAssertTrue(stickers.isHittable)
        stickers.tap()
        let panel = app.descendants(matching: .any).matching(identifier: "chat-sticker-panel").firstMatch
        XCTAssertTrue(panel.waitForExistence(timeout: 6))
        let search = app.textFields["chat-sticker-search"].firstMatch
        XCTAssertFalse(search.exists)
        let filters = app.buttons["chat-sticker-filter-toggle"].firstMatch
        XCTAssertTrue(filters.isHittable)
        filters.tap()
        let rex = app.descendants(matching: .any).matching(identifier: "chat-sticker-character-rex").firstMatch
        XCTAssertTrue(rex.waitForExistence(timeout: 5))
        filters.tap()
        XCTAssertFalse(rex.exists)
        app.buttons["chat-sticker-search-toggle"].firstMatch.tap()
        XCTAssertTrue(search.isHittable)
        search.tap()
        XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
        stickers.tap()
        assertKeyboardDoesNotBounce()
        XCTAssertFalse(panel.exists)
        field.typeText(" geri")
        XCTAssertTrue((field.value as? String)?.contains("Ikinci satir geri") == true)
    }
    func testOtherEditorsKeepTheFocusedTextAboveTheKeyboard() {
        let app = XCUIApplication()
        app.launchArguments += ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        app.launch()
        func item(_ id: String) -> XCUIElement {
            app.descendants(matching: .any).matching(identifier: id).firstMatch
        }
        let chat = item("home-tab-chat")
        XCTAssertTrue(chat.waitForExistence(timeout: 45))
        let keyboard = app.keyboards.firstMatch
        func assertVisibleDraft(_ field: XCUIElement, sample: String, stage: String) {
            XCTAssertTrue(field.waitForExistence(timeout: 8), "\(stage): field missing")
            XCTAssertTrue(field.isHittable, "\(stage): field not hittable")
            field.tap()
            XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
            field.typeText(sample)
            XCTAssertTrue((field.value as? String)?.contains(sample) == true, "\(stage): draft text did not remain")
            XCTAssertLessThanOrEqual(field.frame.maxY, keyboard.frame.minY + 2,
                                     "The editing field must stay visible above the native keyboard (\(stage)).")
            XCTAssertTrue(field.isHittable, "\(stage): field not hittable")
        }

        item("chat-finder-open").tap()
        assertVisibleDraft(app.textFields["chat-finder-query"].firstMatch, sample: "test", stage: "Search")
        item("chat-finder-close").tap()

        item("chat-task-board-open").tap()
        let createTask = app.buttons["Görev gönder"].firstMatch
        XCTAssertTrue(createTask.waitForExistence(timeout: 8), "Task: create button missing")
        createTask.tap()
        assertVisibleDraft(app.textViews["chat-task-create-input"].firstMatch, sample: "Yeni gorev", stage: "Task")

        app.terminate()
        app.launch()
        let album = item("home-tab-album")
        XCTAssertTrue(album.waitForExistence(timeout: 45))
        album.tap()
        let newMemory = app.buttons["Anı notu yaz"].firstMatch
        XCTAssertTrue(newMemory.waitForExistence(timeout: 8), "Memory: create button missing")
        newMemory.tap()
        let note = app.textViews["daily-memory-input"].firstMatch
        assertVisibleDraft(note, sample: "Ani taslagi", stage: "Memory")
        let heading = item("daily-memory-editor-heading")
        XCTAssertTrue(heading.isHittable, "Memory: drag start is obstructed")
        let start = heading.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        start.press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.94)),
                    withVelocity: .slow, thenHoldForDuration: 0)
        let hidden = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: keyboard)
        XCTAssertEqual(XCTWaiter.wait(for: [hidden], timeout: 6), .completed)
        XCTAssertTrue((note.value as? String)?.contains("Ani taslagi") == true, "Memory: draft lost after drag")
    }
}
