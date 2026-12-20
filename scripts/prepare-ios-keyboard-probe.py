#!/usr/bin/env python3
"""Tap UIKit's independent keyboard geometry in disposable simulator CI only."""
import os
from pathlib import Path

if os.environ.get("BIZBIZE_STORE_CAPTURE_FIXTURE") != "ci-simulator-only" or os.environ.get("GITHUB_ACTIONS") != "true":
    raise SystemExit("Refusing keyboard probe outside simulator CI")
paths = list(Path("ios").glob("*/SceneDelegate.swift"))
if len(paths) != 1:
    raise SystemExit("Expected a single generated SceneDelegate")
delegate = paths[0]
source = delegate.read_text()
needle = "class SceneDelegate: ExpoAppSceneDelegate {"
if source.count(needle) != 1:
    raise SystemExit("Unrecognized generated SceneDelegate")
delegate.write_text("import UIKit\n" + source.replace(needle, needle + '''
  override func sceneDidBecomeActive(_ scene: UIScene) {
    super.sceneDidBecomeActive(scene)
#if targetEnvironment(simulator)
    guard ProcessInfo.processInfo.arguments.contains("-BizKeyboardProbe"),
          let window,
          window.viewWithTag(723861) == nil else { return }
    // A fixed visible accessibility element reports the OS's completed
    // keyboard transition instead of relying on AX's keyboard-key bounds.
    let probe = UILabel(frame: CGRect(x: 1, y: 80, width: 4, height: 4))
    probe.tag = 723861
    probe.isAccessibilityElement = true
    probe.accessibilityIdentifier = "qa-system-keyboard-edge"
    probe.accessibilityLabel = "Simulator keyboard surface reference"
    probe.accessibilityValue = "pending"
    probe.backgroundColor = UIColor.systemBlue.withAlphaComponent(0.8)
    probe.isUserInteractionEnabled = false
    window.addSubview(probe)
    let safe = UILabel(frame: CGRect(x: 7, y: 80, width: 4, height: 4))
    safe.isAccessibilityElement = true
    safe.accessibilityIdentifier = "qa-system-safe-edges"
    safe.accessibilityLabel = "Simulator safe area reference"
    safe.isUserInteractionEnabled = false
    safe.backgroundColor = UIColor.systemBlue.withAlphaComponent(0.8)
    window.addSubview(safe)
    DispatchQueue.main.async { [weak safe, weak window] in
      guard let window else { return }
      let frame = window.convert(window.bounds.inset(by: window.safeAreaInsets), to: window.screen.coordinateSpace)
      safe?.accessibilityValue = String(Double(frame.minY)) + "," + String(Double(frame.maxY))
    }
    NotificationCenter.default.addObserver(forName: UIResponder.keyboardDidChangeFrameNotification,
                                           object: nil, queue: .main) { [weak probe] note in
      guard let rect = (note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue
        else { return }
      probe?.accessibilityValue = String(Double(rect.minY))
    }
#endif
  }
'''))
