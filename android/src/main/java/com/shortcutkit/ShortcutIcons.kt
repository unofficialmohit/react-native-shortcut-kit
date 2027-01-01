package com.shortcutkit

import android.annotation.SuppressLint
import android.content.Context
import android.content.res.Resources
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.util.Base64
import android.util.Log
import androidx.annotation.RequiresApi
import com.facebook.react.bridge.ReadableMap
import java.io.InputStream
import java.net.URL

/** Finds the icons of shortcuts. `size` is the largest that Android keeps, in pixels. */
@RequiresApi(Build.VERSION_CODES.N_MR1)
internal class ShortcutIcons(private val context: Context, private val size: Int) {

  /** The first of the icons of a shortcut that exists. */
  fun find(shortcut: ReadableMap): Icon? =
    shortcut.getString("image")?.let(::loadImage)
      ?: shortcut.getString("icon")?.let(::findLinkedIcon)
      ?: shortcut.getString("androidSystemIcon")?.let(::drawSystemIcon)

  private fun loadImage(address: String): Icon? {
    val bytes =
      try {
        open(address).use { it.readBytes() }
      } catch (error: Exception) {
        Log.w("ShortcutKit", "Cannot load the image ${address.take(200)}", error)
        return null
      }
    val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)
    options.inJustDecodeBounds = false
    // Android shrinks icons by itself. This avoids having a large photo in memory.
    options.inSampleSize = maxOf(options.outWidth, options.outHeight) / size
    return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)?.let(Icon::createWithBitmap)
  }

  /** In release builds, React Native turns the images of an app into resources. */
  private fun open(address: String): InputStream {
    val uri = Uri.parse(address)
    return when (uri.scheme) {
      null -> context.resources.openRawResource(findDrawable(address))
      "data" -> Base64.decode(address.substringAfter(','), Base64.DEFAULT).inputStream()
      "http",
      "https" ->
        URL(address)
          .openConnection()
          .apply {
            connectTimeout = TIMEOUT
            readTimeout = TIMEOUT
          }
          .getInputStream()
      else -> requireNotNull(context.contentResolver.openInputStream(uri))
    }
  }

  private fun findLinkedIcon(name: String): Icon? {
    val id = findDrawable("shortcut_kit_$name")
    return if (id == 0) null else Icon.createWithResource(context, id)
  }

  /** The names are only known to the app, so there are no constants for them. */
  @SuppressLint("DiscouragedApi")
  private fun findDrawable(name: String): Int =
    context.resources.getIdentifier(name, "drawable", context.packageName)

  /**
   * Shortcuts cannot refer to the icons of Android, and these are made for dark menus. This draws
   * them the way other shortcuts look: dark, on a light circle.
   */
  @SuppressLint("DiscouragedApi")
  private fun drawSystemIcon(name: String): Icon? {
    val id = Resources.getSystem().getIdentifier(name, "drawable", "android")
    val drawable = (if (id == 0) null else context.getDrawable(id)?.mutate()) ?: return null
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val center = size / 2
    // Launchers cut adaptive icons into their own shape, which is two thirds of the size.
    val isAdaptive = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
    val diameter = if (isAdaptive) size * 2 / 3 else size
    if (isAdaptive) {
      canvas.drawColor(BACKGROUND)
    } else {
      val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = BACKGROUND }
      canvas.drawCircle(center.toFloat(), center.toFloat(), center.toFloat(), paint)
    }
    // The largest that also fits into a circle with its corners, halved.
    val scale = diameter * 0.34f / maxOf(drawable.intrinsicWidth, drawable.intrinsicHeight, 1)
    val halfWidth = (drawable.intrinsicWidth * scale).toInt()
    val halfHeight = (drawable.intrinsicHeight * scale).toInt()
    drawable.setBounds(
      center - halfWidth,
      center - halfHeight,
      center + halfWidth,
      center + halfHeight,
    )
    drawable.colorFilter = FOREGROUND
    drawable.draw(canvas)
    return if (isAdaptive) Icon.createWithAdaptiveBitmap(bitmap) else Icon.createWithBitmap(bitmap)
  }

  private companion object {
    const val TIMEOUT = 10_000
    val BACKGROUND = Color.rgb(241, 243, 244)

    /** Dark gray instead of every color. Many of the icons are half transparent, so less of that. */
    val FOREGROUND =
      ColorMatrixColorFilter(
        floatArrayOf(
          0f, 0f, 0f, 0f, 68f,
          0f, 0f, 0f, 0f, 71f,
          0f, 0f, 0f, 0f, 70f,
          0f, 0f, 0f, 1.6f, 0f,
        )
      )
  }
}
