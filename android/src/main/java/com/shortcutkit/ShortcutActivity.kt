package com.shortcutkit

import android.app.Activity
import android.app.ActivityOptions
import android.os.Build
import android.os.Bundle
import android.window.SplashScreen

/**
 * What a shortcut opens. It remembers the press and then does the same as the app
 * icon, so the activity of the app does not need to know about shortcuts.
 */
class ShortcutActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    intent.getStringExtra(EXTRA_JSON)?.let(ShortcutPresses::add)
    packageManager.getLaunchIntentForPackage(packageName)?.let {
      startActivity(it, splashScreenWithIcon())
    }
    finish()
  }

  /** Android leaves out the icon if an app is not started by the launcher. */
  private fun splashScreenWithIcon(): Bundle? =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      ActivityOptions.makeBasic()
        .setSplashScreenStyle(SplashScreen.SPLASH_SCREEN_STYLE_ICON)
        .toBundle()
    } else {
      null
    }

  internal companion object {
    const val EXTRA_JSON = "com.shortcutkit.JSON"
  }
}
