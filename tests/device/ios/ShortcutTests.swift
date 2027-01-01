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
  }

  /// One test, because each step continues with the state of the one before.
  func testShortcuts() {
    app.launch()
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
    app.launch()
    expect("Started by: app icon")
    expect("Pressed: none")

    tap("Clear shortcuts")
    expect("Stored: none")
  }

  private func expect(_ text: String, line: UInt = #line) {
    XCTAssertTrue(
      app.staticTexts[text].waitForExistence(timeout: 30),
      "Did not find \"\(text)\". On the screen: \(app.staticTexts.allElementsBoundByIndex.map(\.label))",
      line: line)
  }

  private func tap(_ text: String) {
    // React Native's buttons are neither buttons nor texts here.
    app.descendants(matching: .any)[text].firstMatch.tap()
  }

  /// Goes through the pages of the home screen until one shows the icon of the app.
  /// Icons that are somewhere else, such as in the app library, have no position.
  private func findIcon() -> XCUIElement {
    for _ in 0..<5 {
      sleep(1)
      let icons = homeScreen.icons.matching(identifier: "ShortcutKitExample")
      for icon in icons.allElementsBoundByIndex {
        let frame = icon.frame
        if !frame.isEmpty && homeScreen.frame.contains(frame) {
          return icon
        }
      }
      homeScreen.swipeLeft()
    }
    XCTFail("The home screen does not show the app")
    return homeScreen
  }

  private func press(_ title: String, screenshot: Bool = false) {
    XCUIDevice.shared.press(.home)
    findIcon().press(forDuration: 1.5)
    let shortcut = homeScreen.buttons.matching(
      NSPredicate(format: "label BEGINSWITH %@", title)
    ).firstMatch
    XCTAssertTrue(shortcut.waitForExistence(timeout: 10), "There is no shortcut \"\(title)\"")
    if screenshot {
      let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
      attachment.name = "menu"
      attachment.lifetime = .keepAlways
      add(attachment)
    }
    shortcut.tap()
  }
}
