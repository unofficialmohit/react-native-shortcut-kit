package com.shortcutkit

import android.content.Intent
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.graphics.drawable.Icon
import android.os.Build
import android.os.PersistableBundle
import androidx.annotation.RequiresApi
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import java.util.concurrent.Executors

internal class ShortcutKitModule(private val context: ReactApplicationContext) :
  NativeShortcutKitSpec(context) {

  private var pressRequest: Promise? = null

  /** All modules share a thread, which must not wait for images from the network. */
  private val executor = Executors.newSingleThreadExecutor()

  @get:RequiresApi(Build.VERSION_CODES.N_MR1)
  private val icons by lazy { ShortcutIcons(context, shortcutManager().iconMaxWidth) }

  override fun setShortcuts(shortcuts: ReadableArray, promise: Promise) =
    run(promise) {
      val withoutIcon = Arguments.createArray()
      // Android 7.0 has no shortcuts.
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N_MR1) {
        val items =
          List(shortcuts.size()) { index ->
            val item = requireNotNull(shortcuts.getMap(index))
            val icon = icons.find(item)
            if (icon == null) {
              withoutIcon.pushString(item.getString("id"))
            }
            createShortcut(item, icon).setRank(index).build()
          }
        check(shortcutManager().setDynamicShortcuts(items)) {
          "Android limits how often an app in the background can change its shortcuts. " +
            "Try again when the app is open."
        }
      }
      withoutIcon
    }

  override fun getShortcuts(promise: Promise) =
    run(promise) {
      val result = Arguments.createArray()
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N_MR1) {
        shortcutManager()
          .dynamicShortcuts
          .sortedBy { it.rank }
          .mapNotNull { it.extras?.getString(ShortcutActivity.EXTRA_JSON) }
          .forEach(result::pushString)
      }
      result
    }

  override fun canPinShortcuts(): Boolean =
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
      shortcutManager().isRequestPinShortcutSupported

  override fun pinShortcut(shortcut: ReadableMap, promise: Promise) =
    run(promise) {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
        shortcutManager()
          .requestPinShortcut(createShortcut(shortcut, icons.find(shortcut)).build(), null)
    }

  override fun takePress(): String? = ShortcutPresses.take()

  override fun waitForPress(promise: Promise) {
    pressRequest = promise
    ShortcutPresses.waitForNext(promise)
  }

  override fun invalidate() {
    ShortcutPresses.cancel(pressRequest)
    executor.shutdown()
    super.invalidate()
  }

  /** Settles the promise with the result of `work`, which runs after all earlier work. */
  private fun run(promise: Promise, work: () -> Any) =
    executor.execute {
      try {
        promise.resolve(work())
      } catch (error: Exception) {
        promise.reject(ERROR, error.message, error)
      }
    }

  @RequiresApi(Build.VERSION_CODES.N_MR1)
  private fun shortcutManager() = context.getSystemService(ShortcutManager::class.java)

  @RequiresApi(Build.VERSION_CODES.N_MR1)
  private fun createShortcut(item: ReadableMap, icon: Icon?): ShortcutInfo.Builder {
    val json = item.getString("json")
    val builder =
      ShortcutInfo.Builder(context, requireNotNull(item.getString("id")))
        .setShortLabel(requireNotNull(item.getString("title")))
        .setIntent(
          Intent(context, ShortcutActivity::class.java)
            .setAction(Intent.ACTION_VIEW)
            .putExtra(ShortcutActivity.EXTRA_JSON, json)
        )
        .setExtras(
          PersistableBundle().apply { putString(ShortcutActivity.EXTRA_JSON, json) }
        )
    return if (icon == null) builder else builder.setIcon(icon)
  }

  companion object {
    const val NAME = NativeShortcutKitSpec.NAME
    private const val ERROR = "ERR_SHORTCUT_KIT"
  }
}
