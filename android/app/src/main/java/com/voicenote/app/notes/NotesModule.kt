package com.voicenote.app.notes

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import com.voicenote.app.NativeNotesSpec
import java.io.File

@ReactModule(name = NotesModule.NAME)
class NotesModule(reactContext: ReactApplicationContext) : NativeNotesSpec(reactContext) {
  override fun getName(): String = NAME

  override fun loadNotes(promise: Promise) {
    try {
      val file = notesFile()
      promise.resolve(if (file.exists()) file.readText() else "[]")
    } catch (error: Throwable) {
      promise.reject("E_NOTES", error)
    }
  }

  override fun saveNotes(json: String, promise: Promise) {
    try {
      val dest = notesFile()
      dest.parentFile?.mkdirs()
      val tmp = File(dest.parentFile, "notes.json.tmp")
      tmp.writeText(json)
      if (dest.exists()) {
        dest.delete()
      }
      if (!tmp.renameTo(dest)) {
        tmp.copyTo(dest, overwrite = true)
        tmp.delete()
      }
      promise.resolve("ok")
    } catch (error: Throwable) {
      promise.reject("E_NOTES", error)
    }
  }

  private fun notesFile(): File = File(reactApplicationContext.filesDir, "notes.json")

  companion object {
    const val NAME = "Notes"
  }
}
