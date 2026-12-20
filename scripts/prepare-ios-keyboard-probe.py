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
    let probe = UIView()
    probe.tag = 723861
    probe.translatesAutoresizingMaskIntoConstraints = false
    probe.isAccessibilityElement = true
    probe.accessibilityIdentifier = "qa-system-keyboard-edge"
    probe.accessibilityLabel = "Simulator keyboard surface reference"
    probe.backgroundColor = .clear
    window.addSubview(probe)
    NSLayoutConstraint.activate([
      probe.leadingAnchor.constraint(equalTo: window.leadingAnchor, constant: 2),
      probe.topAnchor.constraint(equalTo: window.keyboardLayoutGuide.topAnchor),
      probe.widthAnchor.constraint(equalToConstant: 2),
      probe.heightAnchor.constraint(equalToConstant: 2),
    ])
#endif
  }
'''))
