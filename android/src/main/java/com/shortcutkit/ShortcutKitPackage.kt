package com.shortcutkit

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class ShortcutKitPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == ShortcutKitModule.NAME) ShortcutKitModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(
      ShortcutKitModule.NAME to
        // Without parameter names, because React Native 0.76 has different ones.
        ReactModuleInfo(
          ShortcutKitModule.NAME,
          ShortcutKitModule.NAME,
          /* canOverrideExistingModule */ false,
          /* needsEagerInit */ false,
          /* isCxxModule */ false,
          /* isTurboModule */ true,
        )
    )
  }
}
