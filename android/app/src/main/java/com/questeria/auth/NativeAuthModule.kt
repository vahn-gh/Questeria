package com.questeria.auth

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableMap
import org.json.JSONObject

internal class NativeAuthModule(context: ReactApplicationContext) : NativeAuthSpec(context) {
  private val storage = AuthSessionStorage(context)
  private val recordFields = listOf("accountId", "accessToken", "refreshToken", "apiOrigin")

  override fun saveSession(record: ReadableMap, promise: Promise) {
    try {
      val json = JSONObject()
      recordFields.forEach { field -> json.put(field, requireNotNull(record.getString(field))) }
      storage.saveSession(json.toString())
      promise.resolve(null)
    } catch (_: Exception) {
      promise.reject("session_save_failed", "Could not save the session.")
    }
  }

  override fun loadSession(promise: Promise) {
    try {
      val json = storage.loadSession()?.let(::JSONObject)
      val record = json?.let {
        Arguments.createMap().apply {
          recordFields.forEach { field -> putString(field, json.getString(field)) }
        }
      }
      promise.resolve(record)
    } catch (_: Exception) {
      promise.reject("session_restore_failed", "Could not load the session.")
    }
  }

  override fun clearSession(promise: Promise) {
    try {
      storage.clearSession()
      promise.resolve(null)
    } catch (_: Exception) {
      promise.reject("session_clear_failed", "Could not clear the session.")
    }
  }
}
