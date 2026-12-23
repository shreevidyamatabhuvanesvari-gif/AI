plugins {
    id("com.android.application")
}

android {
    namespace = "com.swarsadhika.ai"
    compileSdk = 37

    defaultConfig {
        applicationId = "com.swarsadhika.ai"
        minSdk = 23
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.18.0")
}
