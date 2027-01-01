// swift-tools-version: 6.0

// For apps that use Swift Package Manager instead of CocoaPods.
// scripts/spm-plugin.js links this directory into
// build/generated/autolinking/plugins of the app.
import PackageDescription

// Relative to that link.
let appBuildDirectory = "../../../.."

let package = Package(
    name: "RNShortcutKit",
    platforms: [.iOS("15.1")],
    products: [
        .library(name: "RNShortcutKit", targets: ["RNShortcutKit"]),
    ],
    dependencies: [
        .package(name: "ReactNative", path: "\(appBuildDirectory)/xcframeworks"),
        .package(name: "React-GeneratedCode", path: "\(appBuildDirectory)/generated/ios"),
    ],
    targets: [
        .target(
            name: "RNShortcutKit",
            dependencies: [
                .product(name: "ReactHeaders", package: "ReactNative"),
                .product(name: "ReactNativeHeaders", package: "ReactNative"),
                .product(name: "ReactNativeDependenciesHeaders", package: "ReactNative"),
                .product(name: "ReactAppHeaders", package: "React-GeneratedCode"),
            ],
            path: "ios",
            publicHeadersPath: ".",
            cxxSettings: [
                // React Native has a different binary interface in debug builds.
                .define("DEBUG", .when(configuration: .debug)),
                .define("NDEBUG", .when(configuration: .release)),
            ],
            linkerSettings: [.linkedFramework("UIKit")]
        ),
    ],
    cxxLanguageStandard: .cxx20
)
