package com.questeria.auth

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.AtomicFile
import java.io.File
import java.io.FileNotFoundException
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

internal class AuthSessionStorage(context: Context) {
  private val file = AtomicFile(File(context.noBackupFilesDir, "auth-session"))

  @Synchronized
  fun saveSession(record: String) {
    val keyStore = openKeyStore()
    val key = keyStore.getKey(KEY_ALIAS, null) as? SecretKey ?: generateKey()
    val cipher = Cipher.getInstance(TRANSFORMATION)
    cipher.init(Cipher.ENCRYPT_MODE, key)
    check(cipher.iv.size == IV_BYTES)
    val bytes = cipher.iv + cipher.doFinal(record.toByteArray(Charsets.UTF_8))

    val output = file.startWrite()
    try {
      output.write(bytes)
      file.finishWrite(output)
    } catch (error: Exception) {
      file.failWrite(output)
      throw error
    }
    // AtomicFile.finishWrite() logs rename or sync failures instead of throwing.
    check(file.readFully().contentEquals(bytes))
  }

  @Synchronized
  fun loadSession(): String? {
    val bytes = try {
      file.readFully()
    } catch (error: FileNotFoundException) {
      if (file.baseFile.exists()) throw error

      return null
    }
    require(bytes.size > IV_BYTES)
    val key = openKeyStore().getKey(KEY_ALIAS, null) as SecretKey
    val cipher = Cipher.getInstance(TRANSFORMATION)
    cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, bytes, 0, IV_BYTES))

    return cipher.doFinal(bytes, IV_BYTES, bytes.size - IV_BYTES).toString(Charsets.UTF_8)
  }

  @Synchronized
  fun clearSession() {
    file.delete()
    check(!file.baseFile.exists())
  }

  private fun openKeyStore(): KeyStore =
    KeyStore.getInstance(ANDROID_KEY_STORE).apply { load(null) }

  private fun generateKey(): SecretKey {
    val parameters = KeyGenParameterSpec.Builder(
      KEY_ALIAS,
      KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
    )
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .build()

    return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEY_STORE)
      .apply { init(parameters) }
      .generateKey()
  }

  private companion object {
    const val ANDROID_KEY_STORE = "AndroidKeyStore"
    const val KEY_ALIAS = "com.questeria.auth.session"
    const val TRANSFORMATION = "AES/GCM/NoPadding"
    const val IV_BYTES = 12
  }
}
