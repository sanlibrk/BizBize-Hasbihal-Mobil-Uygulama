import XCTest
import UIKit

final class PreviewKeyboardTests: XCTestCase {
    // UIKit's accessory/predictive area is not always included in
    // XCUIElementTypeKeyboard. A simulator-only UIKit observer publishes the
    // last completed OS keyboard frame independently of application layout.
    private func keyboardSurfaceTop(_ app: XCUIApplication, _ keyboard: XCUIElement) -> CGFloat {
        guard app.launchArguments.contains("-BizKeyboardProbe") else { return keyboard.frame.minY }
        let probe = app.descendants(matching: .any).matching(identifier: "qa-system-keyboard-edge").firstMatch
        XCTAssertTrue(probe.waitForExistence(timeout: 4), "UIKit keyboard surface reference missing")
        let current = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            guard let value = probe.value as? String, let top = Double(value) else { return false }
            return top > 0 && top <= Double(keyboard.frame.minY + 2)
        }, object: nil)
        guard XCTWaiter.wait(for: [current], timeout: 6) == .completed,
              let value = probe.value as? String, let top = Double(value) else {
            XCTFail("No valid completed UIKit keyboard frame: \(probe.value ?? "") keys=\(keyboard.frame)")
            return 0
        }
        return CGFloat(top)
    }

    private func attachSnapshot(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }

    func testChatControlsStayInsideNativeSafeArea() {
        let app = XCUIApplication()
        app.launchArguments += ["-BizKeyboardProbe", "-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        app.launch()
        let find = { (id: String) in app.descendants(matching: .any).matching(identifier: id).firstMatch }
        let chat = find("home-tab-chat")
        XCTAssertTrue(chat.waitForExistence(timeout: 45))
        chat.tap()
        let probe = app.staticTexts["qa-system-safe-edges"]
        XCTAssertTrue(probe.waitForExistence(timeout: 10))
        let ready = NSPredicate { _, _ in (probe.value as? String)?.contains(",") == true }
        expectation(for: ready, evaluatedWith: probe)
        waitForExpectations(timeout: 10)
        let edges = (probe.value as? String ?? "").split(separator: ",").compactMap { Double($0) }
        guard edges.count == 2 else { XCTFail("No UIKit safe area geometry"); return }
        XCTAssertGreaterThan(edges[0], Double(app.frame.minY))
        XCTAssertLessThan(edges[1], Double(app.frame.maxY))
        for id in ["home-tab-map", "home-tab-chat", "home-tab-album"] {
            let tab = find(id)
            XCTAssertTrue(tab.isHittable)
            XCTAssertGreaterThanOrEqual(tab.frame.height, 44)
            XCTAssertLessThanOrEqual(Double(tab.frame.maxY), edges[1] + 1)
        }
        let top = app.buttons["Görevler"].firstMatch
        XCTAssertTrue(top.isHittable)
        XCTAssertGreaterThanOrEqual(Double(top.frame.minY), edges[0] - 1)
    }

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
        let composer = app.textViews["chat-compose-input"].firstMatch
        let close = app.buttons["chat-camera-close"].firstMatch
        let cameraSurface = app.descendants(matching: .any).matching(identifier: "chat-camera").firstMatch
        func openAndClose(_ phase: String) {
            // The tab can exist before the initial screen/map exit transition
            // and keyboard dock layout have settled. Existence alone is not a
            // reliable readiness signal for a touch at the bottom of the app.
            let ready = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
                camera.exists && camera.isHittable && camera.isEnabled
                    && composer.exists && composer.isHittable
                    && !app.keyboards.firstMatch.exists
                    && abs(camera.frame.midY - composer.frame.midY) < 3
            }, object: nil)
            guard XCTWaiter.wait(for: [ready], timeout: 15) == .completed else {
                attachSnapshot("camera-trigger-not-ready-\(phase)")
                XCTFail("Camera trigger and composer never became interactive: \(phase)")
                return
            }
            // Retain the actual user tap and require a single tap to present.
            attachSnapshot("camera-before-open-\(phase)")
            camera.tap()
            guard close.waitForExistence(timeout: 10) else {
                attachSnapshot("camera-open-missing-\(phase)")
                XCTFail("One tap did not present a usable camera: \(phase), root present=\(cameraSurface.exists)")
                return
            }
            let statusBar = app.statusBars.firstMatch
            if statusBar.exists && !statusBar.frame.isEmpty {
                XCTAssertGreaterThanOrEqual(close.frame.minY, statusBar.frame.maxY)
            }
            guard close.isHittable && close.isEnabled else {
                attachSnapshot("camera-close-not-interactive-\(phase)")
                XCTFail("Camera close button is not interactive: \(phase)")
                return
            }
            attachSnapshot("camera-close-in-safe-area-\(phase)")
            close.tap()
            let dismissed = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
                !close.exists && composer.exists && composer.isHittable
            }, object: nil)
            XCTAssertEqual(XCTWaiter.wait(for: [dismissed], timeout: 8), .completed,
                           "Camera did not dismiss back to the composer: \(phase)")
        }
        continueAfterFailure = false
        openAndClose("first")
        openAndClose("reopen")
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
            let edge = keyboardSurfaceTop(app, keyboard)
            attachSnapshot(chunk == "Taslak" ? "keyboard-first-open" : "keyboard-reopen")
            let diagnostic = "systemEdge=\(edge), app=\(app.frame), compose=\(composer.frame), keyboard=\(keyboard.frame), dock=\(dock.frame), navigation=\(navigation.frame)"
            XCTAssertLessThanOrEqual(abs(edge - composer.frame.maxY), 8,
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
        XCTAssertTrue((field.value as? String)?.contains("Ikinci satir") == true, "Multiline draft not retained on reopen")

        let stickers = app.buttons["chat-sticker-toggle"].firstMatch
        XCTAssertTrue(stickers.isHittable, "Sticker switch not tappable above keyboard")
        stickers.tap()
        let panel = app.descendants(matching: .any).matching(identifier: "chat-sticker-panel").firstMatch
        XCTAssertTrue(panel.waitForExistence(timeout: 6), "Sticker panel did not open")
        let edge = app.descendants(matching: .any).matching(identifier: "chat-sticker-top-edge").firstMatch
        let collapsed = panel.frame.height
        XCTAssertTrue(edge.exists, "Panel resize row missing")
        let grip = edge.coordinate(withNormalizedOffset: CGVector(dx: 0.88, dy: 0.5))
        grip.press(forDuration: 0.08, thenDragTo: grip.withOffset(CGVector(dx: 0, dy: -124)),
                   withVelocity: .slow, thenHoldForDuration: 0)
        let expanded = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            panel.frame.height >= collapsed + 30
        }, object: nil)
        XCTAssertEqual(XCTWaiter.wait(for: [expanded], timeout: 5), .completed)
        XCTAssertGreaterThanOrEqual(timeline.frame.height, 71)
        XCTAssertTrue(field.isHittable)
        let recent = app.descendants(matching: .any).matching(identifier: "chat-sticker-recent-heading").firstMatch
        XCTAssertTrue(recent.isHittable, "Recent stickers must be at the top")
        let draftBeforePick = field.value as? String
        let sticker = app.buttons.matching(NSPredicate(format:
            "identifier BEGINSWITH %@ AND NOT identifier BEGINSWITH %@ AND NOT identifier IN %@",
            "chat-sticker-", "chat-sticker-recent", ["chat-sticker-toggle", "chat-sticker-source-official",
             "chat-sticker-source-mine", "chat-sticker-search-toggle", "chat-sticker-filter-toggle",
             "chat-sticker-create-shortcut"])).allElementsBoundByIndex.first(where: { $0.isHittable })
        if let sticker {
            let recentID = "chat-sticker-recent-art-" + String(sticker.identifier.dropFirst("chat-sticker-".count))
            sticker.tap()
            XCTAssertTrue(app.buttons[recentID].firstMatch.waitForExistence(timeout: 8),
                          "Only a sent sticker should appear in recents")
            XCTAssertEqual(field.value as? String, draftBeforePick,
                           "Sticker must not be inserted into the text draft")
        } else { XCTFail("Original sticker grid is unavailable") }
        attachSnapshot("sticker-expanded-keeps-chat-visible")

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
        XCTAssertTrue(search.isHittable, "Visible sticker search input not tappable")
        search.tap()
        XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
        stickers.tap()
        assertKeyboardDoesNotBounce()
        XCTAssertFalse(panel.exists)
        let saved = field.value as? String
        XCTAssertEqual(saved, draftBeforePick, "Sticker search must not change the saved draft.")
        let composeFocused = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "hasKeyboardFocus == true"), object: field)
        XCTAssertEqual(XCTWaiter.wait(for: [composeFocused], timeout: 5), .completed,
                       "Keyboard focus must transfer to the composer, not just remain visible.")
        field.typeText(" geri")
        let typed = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            (field.value as? String)?.replacingOccurrences(of: " geri", with: "") == saved &&
                (field.value as? String)?.contains(" geri") == true
        }, object: nil)
        XCTAssertEqual(XCTWaiter.wait(for: [typed], timeout: 5), .completed,
                       "The exact resumed text must settle without interleaving or loss.")
        let resumed = field.value as? String
        XCTAssertTrue(resumed?.contains(" geri") == true, "Composer must accept typing after sticker search.")
        XCTAssertEqual(resumed?.replacingOccurrences(of: " geri", with: ""), saved,
                       "Resuming typing must preserve the full previously composed draft.")
    }
    func testOtherEditorsKeepTheFocusedTextAboveTheKeyboard() {
        continueAfterFailure = false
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
            // XCUI's inferred tap landed at x=206 on a field starting at
            // x=201 on iPad, outside the visible text inset. Tap the text
            // surface explicitly; require the system keyboard on one tap.
            field.coordinate(withNormalizedOffset: CGVector(dx: 0.25, dy: 0.5)).tap()
            guard keyboard.waitForExistence(timeout: 8) else {
                attachSnapshot("form-\(stage.lowercased())-keyboard-missing")
                XCTFail("\(stage): one tap did not show the software keyboard, field=\(field.frame)")
                return
            }
            let top = keyboardSurfaceTop(app, keyboard)
            field.typeText(sample)
            let textReady = XCTNSPredicateExpectation(predicate: NSPredicate(format: "value == %@", sample),
                                                        object: field)
            XCTAssertEqual(XCTWaiter.wait(for: [textReady], timeout: 8), .completed,
                           "\(stage): draft text did not become exactly \(sample) (actual: \(field.value ?? ""))")
            XCTAssertEqual(field.value as? String, sample, "\(stage): draft changed after entry.")
            XCTAssertLessThanOrEqual(field.frame.maxY, top + 2,
                                     "The editing field must stay visible above the native keyboard (\(stage)), field=\(field.frame), system=\(top), keys=\(keyboard.frame).")
            attachSnapshot("form-\(stage.lowercased())-keyboard-open")
            XCTAssertTrue(field.isHittable, "\(stage): field not hittable")
        }

        item("chat-finder-open").tap()
        let search = app.textViews["chat-finder-query"].firstMatch
        assertVisibleDraft(search, sample: "test", stage: "Search")
        XCTAssertEqual(search.value as? String, "test", "Rapid search input must not duplicate or discard letters.")
        search.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 4))
        search.typeText("birlikte")
        let result = app.buttons.matching(identifier: "chat-finder-result")
            .matching(NSPredicate(format: "label CONTAINS[c] %@", "birlikte")).firstMatch
        XCTAssertTrue(result.waitForExistence(timeout: 7), "Matching chat history must follow the current query.")
        XCTAssertEqual(search.value as? String, "birlikte")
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
    func testFullscreenPhotoSupportsPinchAndManualGallerySave() throws {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchArguments += ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        app.launch()
        XCTAssertTrue(app.descendants(matching: .any).matching(identifier: "home-tab-chat").firstMatch.waitForExistence(timeout: 45))

        let open = app.buttons["private-photo-open"].firstMatch
        for _ in 0..<4 where !open.isHittable { app.swipeDown() }
        XCTAssertTrue(open.isHittable, "Synthetic conversation photo could not be opened")
        open.tap()
        let zoom = app.descendants(matching: .any).matching(identifier: "photo-fullscreen-zoom").firstMatch
        let close = app.buttons["photo-fullscreen-close"].firstMatch
        let save = app.buttons["photo-gallery-save"].firstMatch
        XCTAssertTrue(zoom.waitForExistence(timeout: 10))
        XCTAssertGreaterThan(zoom.frame.height, 200)
        XCTAssertTrue(close.isHittable)
        XCTAssertTrue(save.isEnabled)
        XCTAssertLessThan(save.frame.midX, close.frame.midX)

        func sample() throws -> [UInt8] {
            let resolution = 32
            let image = try XCTUnwrap(zoom.screenshot().image.cgImage)
            var output = [UInt8](repeating: 0, count: resolution * resolution * 4)
            let ok = output.withUnsafeMutableBytes { buffer in
                guard let context = CGContext(data: buffer.baseAddress, width: resolution, height: resolution,
                    bitsPerComponent: 8, bytesPerRow: resolution * 4, space: CGColorSpaceCreateDeviceRGB(),
                    bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return false }
                context.interpolationQuality = .medium
                context.draw(image, in: CGRect(x: 0, y: 0, width: CGFloat(resolution), height: CGFloat(resolution)))
                return true
            }
            XCTAssertTrue(ok, "Could not compare simulator image pixels")
            return output
        }
        func difference(_ a: [UInt8], _ b: [UInt8]) -> Double {
            let absolute = zip(a,b).reduce(0) { sum, pair in sum + abs(Int(pair.0) - Int(pair.1)) }
            return Double(absolute) / Double(a.count * 255)
        }
        let initial = try sample()
        zoom.pinch(withScale: 2, velocity: 1)
        let expanded = try sample()
        let increase = difference(initial, expanded)
        XCTAssertGreaterThan(increase, 0.018, "Pinching in must actually change the photo viewport")
        attachSnapshot("photo-pinch-in")
        zoom.pinch(withScale: 0.4, velocity: -1)
        let restored = try sample()
        XCTAssertLessThan(difference(initial, restored), increase * 0.65, "Pinching out must restore the original framing")
        attachSnapshot("photo-pinch-out")

        save.tap()
        let saved = XCTNSPredicateExpectation(predicate: NSPredicate(format: "label == %@", "Galeriye kaydedildi."), object: save)
        XCTAssertEqual(XCTWaiter.wait(for: [saved], timeout: 12), .completed, "Manual gallery save did not return success")
        attachSnapshot("photo-gallery-saved")
        close.tap()
        XCTAssertTrue(app.textViews["chat-compose-input"].firstMatch.waitForExistence(timeout: 8))
        XCTAssertFalse(zoom.exists)
    }

    func testLongPressShowsQuickAndExpandedChatReactions() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchArguments += ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
        app.launch()
        XCTAssertTrue(app.textViews["chat-compose-input"].firstMatch.waitForExistence(timeout: 45))
        let bubble = app.descendants(matching: .any).matching(identifier: "qa-reaction-demo-msg-2").firstMatch
        for _ in 0..<4 where !bubble.isHittable { app.swipeDown() }
        XCTAssertTrue(bubble.isHittable, "The synthetic conversation bubble must be visible")
        bubble.press(forDuration: 0.7)
        let quick = app.buttons["chat-reaction-emoji-1"].firstMatch
        let more = app.buttons["chat-reaction-more"].firstMatch
        XCTAssertTrue(quick.waitForExistence(timeout: 10))
        XCTAssertTrue(quick.isHittable, "Heart needs to be immediately accessible")
        XCTAssertTrue(more.isHittable)
        attachSnapshot("reaction-quick-visible")
        more.tap()
        let expanded = app.buttons["chat-reaction-emoji-7"].firstMatch
        XCTAssertTrue(expanded.waitForExistence(timeout: 7))
        XCTAssertTrue(expanded.isHittable)
        attachSnapshot("reaction-expanded-visible")
        expanded.tap()
        let closed = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: quick)
        XCTAssertEqual(XCTWaiter.wait(for: [closed], timeout: 8), .completed)
        XCTAssertTrue(app.textViews["chat-compose-input"].firstMatch.isHittable)
    }

}
