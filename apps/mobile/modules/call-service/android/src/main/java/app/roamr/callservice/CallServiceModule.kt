package app.roamr.callservice

import android.content.Intent
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CallServiceModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CallService")

    // Must be called while the app is on screen: Android refuses to start a microphone service from the background.
    Function("start") {
      appContext.reactContext?.let { ContextCompat.startForegroundService(it, Intent(it, CallService::class.java)) }
    }

    Function("stop") {
      appContext.reactContext?.let { it.stopService(Intent(it, CallService::class.java)) }
    }
  }
}
