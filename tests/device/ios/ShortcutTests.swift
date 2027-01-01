import XCTest

/// Presses the shortcuts of the example app on the home screen, the way a user
/// would, and checks what the app receives.
final class ShortcutTests: XCTestCase {
  private let app = XCUIApplication(
    bundleIdentifier: "org.reactjs.native.example.ShortcutKitExample")
  private let homeScreen = XCUIApplication(bundleIdentifier: "com.apple.springboard")

  private let chat = #"chat {"screen":"Chat"}"#
  private let cart = #"cart {"screen":"Cart","items":[1,2,3]}"#

  override func setUp() {
    continueAfterFailure = false
    skipAnimationWaits()
  }

  /// One test, because each step continues with the state of the one before.
  func testShortcuts() {
    launch()
    expect("Stored: chat, cart, search, photo")
    expect("Started by: app icon")

    // Reaches the open app once, and so does the next one.
    press("New chat", screenshot: true)
    expect("Pressed: \(chat)")
    expect("Started by: app icon")
    press("Open cart")
    expect("Pressed: \(chat), \(cart)")

    // Waits for a listener.
    tap("Stop listening")
    press("New chat")
    tap("Start listening")
    expect("Pressed: \(chat), \(cart), \(chat)")

    // Starts the closed app.
    app.terminate()
    press("Open cart")
    expect("Started by: cart")
    expect("Pressed: \(cart)")

    // Is not repeated by the app icon.
    app.terminate()
    launch()
    expect("Started by: app icon")
    expect("Pressed: none")

    tap("Clear shortcuts")
    expect("Stored: none")
  }

  /// An open menu on the home screen never counts as finished, so Xcode waits 60 seconds
  /// before and after each press. The app is in the background then, and iOS ends it if the
  /// machine is too slow to let it finish its work in that time.
  private func skipAnimationWaits() {
    guard let process = NSClassFromString("XCUIApplicationProcess"),
      let method = class_getInstanceMethod(
        process, NSSelectorFromString("_supportsAnimationsIdleNotifications"))
    else {
      print("This version of Xcode waits for animations")
      return
    }
    let no: @convention(block) (AnyObject) -> Bool = { _ in false }
    method_setImplementation(method, imp_implementationWithBlock(no))
  }

  /// Opens the app with its icon. `app.launch()` would be shorter, but it fails if the app
  /// needs more than 40 seconds, and machines that have just started a simulator do.
  private func launch() {
    for attempt in 1...4 {
      XCUIDevice.shared.press(.home)
      if let icon = findIcon() {
        icon.tap()
        if app.wait(for: .runningForeground, timeout: 120) {
          return
        }
      }
      print("Attempt \(attempt): the app did not start")
    }
    XCTFail("The app does not start")
  }

  private func expect(_ text: String, line: UInt = #line) {
    XCTAssertTrue(
      app.staticTexts[text].waitForExistence(timeout: 120),
      "Did not find \"\(text)\". On the screen: \(app.staticTexts.allElementsBoundByIndex.map(\.label))",
      line: line)
  }

  private func tap(_ text: String) {
    // React Native's buttons are neither buttons nor texts here.
    let button = app.descendants(matching: .any)[text].firstMatch
    XCTAssertTrue(button.waitForExistence(timeout: 120), "There is no button \"\(text)\"")
    button.tap()
  }

  /// Goes through the pages of the home screen until one shows the icon of the app: first
  /// to the last page, then back, because the search can start on any of them.
  /// Icons that are somewhere else, such as in the app library, have no position.
  private func findIcon() -> XCUIElement? {
    for page in 0..<9 {
      sleep(2)
      let icons = homeScreen.icons.matching(identifier: "ShortcutKitExample")
      for icon in icons.allElementsBoundByIndex {
        let frame = icon.frame
        if !frame.isEmpty && homeScreen.frame.contains(frame) {
          return icon
        }
      }
      if page < 4 {
        homeScreen.swipeLeft()
      } else {
        homeScreen.swipeRight()
      }
    }
    return nil
  }

  private func press(_ title: String, screenshot: Bool = false) {
    let shortcut = homeScreen.buttons.matching(
      NSPredicate(format: "label BEGINSWITH %@", title)
    ).firstMatch
    // GitHub's machines are slow, and do not always notice that the icon is held, or that
    // the menu is pressed while it still appears.
    for attempt in 1...4 {
      // On the home screen, this closes what is open and shows the first page.
      XCUIDevice.shared.press(.home)
      let icon = findIcon()
      icon?.press(forDuration: 1.5)
      let hasMenu = icon != nil && shortcut.waitForExistence(timeout: 20)
      if hasMenu {
        sleep(2)
      }
      if screenshot || (!hasMenu && attempt == 4) {
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = "menu"
        attachment.lifetime = .keepAlways
        add(attachment)
      }
      if hasMenu {
        shortcut.tap()
        if app.wait(for: .runningForeground, timeout: 60) {
          return
        }
      }
      print("Attempt \(attempt): \(icon == nil ? "no icon" : hasMenu ? "the app did not open" : "no menu")")
    }
    XCTFail(
      "The shortcut \"\(title)\" does not open the app. On the screen: \(homeScreen.buttons.allElementsBoundByIndex.map(\.label))")
  }
}
