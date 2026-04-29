package com.example.revragdemo

import android.app.Application
import com.example.revragdemo.revrag.RevragIntegrationManager

class MyApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        RevragIntegrationManager.initialize(this)
    }
}
