package com.shortcutkit

import com.facebook.react.bridge.Promise

/** Hands presses over to JavaScript, and keeps the last one until it asks for it. */
internal object ShortcutPresses {
  private var request: Promise? = null
  private var waiting: String? = null

  @Synchronized
  fun add(json: String) {
    val current = request
    request = null
    if (current == null) waiting = json else current.resolve(json)
  }

  /** Returns the press that came before, if there was one. */
  @Synchronized fun take(): String? = waiting.also { waiting = null }

  /** Resolves the promise with the next press. */
  @Synchronized
  fun waitForNext(promise: Promise) {
    val json = take()
    if (json == null) request = promise else promise.resolve(json)
  }

  /** Has to be called when JavaScript ends, or the next press would be lost. */
  @Synchronized
  fun cancel(promise: Promise?) {
    if (request === promise) {
      request = null
    }
  }
}
