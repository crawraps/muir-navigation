package com.crawraps.uilim.navigation

import androidx.activity.BackEventCompat
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DefaultHardwareBackBtnHandler
import java.lang.ref.WeakReference

/**
 * Takes back, with the frames of its gesture, while JavaScript has something to go back to.
 * Disabled, it leaves back to React Native and Android.
 */
class BackGestureModule(reactContext: ReactApplicationContext) :
  NativeBackGestureSpec(reactContext), LifecycleEventListener {

  private var attachedTo = WeakReference<ComponentActivity>(null)

  private val callback = object : OnBackPressedCallback(false) {
    override fun handleOnBackStarted(backEvent: BackEventCompat) {
      emitOnStart(frame(backEvent).apply {
        putString("edge", if (backEvent.swipeEdge == BackEventCompat.EDGE_RIGHT) "right" else "left")
      })
    }

    override fun handleOnBackProgressed(backEvent: BackEventCompat) = emitOnProgress(frame(backEvent))

    override fun handleOnBackCancelled() = emitOnCancel()

    override fun handleOnBackPressed() = emitOnBack()
  }

  override fun initialize() {
    super.initialize()
    reactApplicationContext.addLifecycleEventListener(this)
    UiThreadUtil.runOnUiThread { attach() }
  }

  override fun invalidate() {
    reactApplicationContext.removeLifecycleEventListener(this)
    UiThreadUtil.runOnUiThread { callback.remove() }
    super.invalidate()
  }

  override fun setEnabled(enabled: Boolean) {
    UiThreadUtil.runOnUiThread { callback.isEnabled = enabled }
  }

  /** React Native would run this callback too, and JavaScript would be asked again. */
  override fun leave() {
    UiThreadUtil.runOnUiThread {
      val wasEnabled = callback.isEnabled
      callback.isEnabled = false
      (reactApplicationContext.currentActivity as? DefaultHardwareBackBtnHandler)?.invokeDefaultOnBackPressed()
      // Android may only have moved the app to the background
      callback.isEnabled = wasEnabled
    }
  }

  override fun onHostResume() = attach()

  override fun onHostPause() = Unit

  override fun onHostDestroy() = Unit

  /** The callback added last is asked first, so it goes after the one ReactActivity adds for itself. */
  private fun attach() {
    val activity = reactApplicationContext.currentActivity as? ComponentActivity ?: return
    if (attachedTo.get() === activity) return
    callback.remove()
    activity.onBackPressedDispatcher.addCallback(activity, callback)
    attachedTo = WeakReference(activity)
  }

  /** The finger's height in density-independent pixels, as JavaScript measures them. */
  private fun frame(event: BackEventCompat): WritableMap =
    Arguments.createMap().apply {
      putDouble("progress", event.progress.toDouble())
      putDouble("y", (event.touchY / reactApplicationContext.resources.displayMetrics.density).toDouble())
    }

  companion object {
    const val NAME = NativeBackGestureSpec.NAME
  }
}
