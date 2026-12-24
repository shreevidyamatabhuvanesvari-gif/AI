# Swar-Sadhika Native PCM Speech-to-Singing — File Tracker

**यह अनुस्मारक 17 अनिवार्य फाइलों और 1 वैकल्पिक Master Generator की लॉक की हुई संरचना का आधिकारिक स्थिति-रजिस्टर है।**

- कुल निर्धारित फाइलें: **18**
- अनिवार्य फाइलें: **17**
- वैकल्पिक फाइलें: **1**
- स्थिति का आधार: `main` branch, commit `0c56c95d7082e70192a5725ad21d0dc7d56e792b`
- अंतिम मिलान: **24 दिसंबर 2026**

## स्थिति के निशान का अर्थ

- **✅ Main Branch में मौजूद** — फाइल Main Branch के वर्तमान tree में सत्यापित है।
- **✅ PR में Commit** — फाइल किसी PR branch में commit है, लेकिन Main Branch में merge नहीं हुई है।
- **⬜ शेष** — फाइल अभी निर्धारित स्थान पर मौजूद नहीं है।
- **वैकल्पिक** — कुल 18 में शामिल है, लेकिन 17 अनिवार्य फाइलों की completion के लिए आवश्यक नहीं।

> ✅ का निशान अकेले “Main Branch में merge” का दावा नहीं करता। हर फाइल के आगे उसकी वास्तविक branch/PR/build स्थिति लिखी गई है।

## लॉक की गई 18 फाइलों की क्रमवार स्थिति

| क्रम | फाइल पथ | वर्ग | वर्तमान स्थिति |
|---:|---|---|---|
| 1 | `android/settings.gradle.kts` | अनिवार्य | ✅ Main Branch में मौजूद; Android Gradle settings. |
| 2 | `android/build.gradle.kts` | अनिवार्य | ✅ Main Branch में मौजूद; Android Gradle Plugin declaration. |
| 3 | `android/gradle.properties` | अनिवार्य | ✅ Main Branch में मौजूद; Gradle build properties. |
| 4 | `android/gradle/wrapper/gradle-wrapper.properties` | अनिवार्य | ✅ Main Branch में मौजूद; Gradle 9.9.3 wrapper configuration. |
| 5 | `android/gradle/wrapper/gradle-wrapper.jar` | अनिवार्य | ✅ Main Branch में मौजूद; Gradle wrapper binary. |
| 6 | `android/gradlew` | अनिवार्य | ✅ Main Branch में मौजूद; Unix wrapper script. |
| 7 | `android/gradlew.bat` | अनिवार्य | ✅ Main Branch में मौजूद; Windows wrapper script. |
| 8 | `android/app/build.gradle.kts` | अनिवार्य | ✅ Main Branch में मौजूद; Android app module build configuration. |
| 9 | `android/app/src/main/AndroidManifest.xml` | अनिवार्य | ✅ Main Branch में मौजूद; app manifest और MainActivity class declaration. |
| 10 | `android/app/src/main/java/com/swarsadhika/ai/NativeAudioBridge.kt` | अनिवार्य | ✅ PR #11 की branch में commit; Main Branch merge लंबित। 9 घटक; 30 stub-based checks पास, वास्तविक Android SDK compile/device test लंबित. |
| 11 | `android/app/src/main/res/values/app-values.xml` | अनिवार्य | ⬜ बनानी शेष। 5 घटक। अगली निर्धारित फाइल; प्रकार ADD. |
| 12 | `assets/js/native/native-audio-bridge.js` | अनिवार्य | ⬜ बनानी शेष। 4 घटक। |
| 13 | `assets/js/native/pcm-speech-to-singing-engine.js` | अनिवार्य | ⬜ बनानी शेष। 4 घटक। |
| 14 | `tests/native-audio-pipeline.test.mjs` | अनिवार्य | ⬜ बनानी शेष। 3 घटक। |
| 15 | `android/app/src/test/java/com/swarsadhika/ai/NativeAudioBridgeUnitTest.kt` | अनिवार्य | ⬜ बनानी शेष; local unit tests. |
| 16 | `android/app/src/androidTest/java/com/swarsadhika/ai/NativeBridgeInstrumentedTest.kt` | अनिवार्य | ⬜ बनानी शेष; Android instrumented tests. |
| 17 | `.github/workflows/native-android-validation.yml` | अनिवार्य | ✅ Main Branch में मौजूद; वर्तमान workflow Gradle help/projects configuration जाँचता है, APK assembleDebug नहीं. |
| 18 | `tools/native-bridge-project-generator.mjs` | वैकल्पिक | ⬜ वैकल्पिक Master Generator; 17 अनिवार्य फाइलों के बाद आवश्यकता होने पर. |

## 18-फाइल संरचना से अलग अतिरिक्त CI फाइल

`.github/workflows/native-android-build-validation.yml` 18-फाइल लॉक का हिस्सा नहीं है। इसे केवल वास्तविक Android APK Build validation के लिए अलग अनुमति पर जोड़ा गया है। इसकी PR #12 खुली है। 23 दिसंबर 2026 के Build प्रयास में Android SDK setup के दौरान `platforms;android-37` package उपलब्ध नहीं मिला; इसलिए `assembleDebug` चला ही नहीं। इस कारण वास्तविक APK build अभी प्रमाणित नहीं है।

## आगे स्थिति कैसे अपडेट होगी

1. हर नई निर्धारित फाइल के लिए पहले file-specific audit, risk report और कम-से-कम तीन प्रासंगिक परीक्षण होंगे।
2. प्रत्येक functional-file commit में केवल एक नई फाइल जोड़ी जाएगी; किसी अन्य मौजूदा project file को overwrite/replace/delete नहीं किया जाएगा।
3. किसी फाइल के commit होने के बाद इस रजिस्टर में उसी क्रमांक की स्थिति को ✅ किया जाएगा और साथ में branch/PR, commit SHA, CI/test परिणाम तथा integration स्थिति लिखी जाएगी।
4. इस रजिस्टर को स्थिति दर्ज करने के लिए अलग, स्पष्ट रूप से अनुमत tracking file माना गया है। **यह status-update अनुमति केवल इसी रजिस्टर तक सीमित है**; बाकी मौजूदा project files ADD-only/immutable रहेंगी।
5. ✅ की स्थिति केवल उपलब्ध GitHub और परीक्षण प्रमाण के आधार पर बदलेगी। Stub test, static check, Gradle configuration check और वास्तविक Android/APK/runtime test को एक-दूसरे के बराबर नहीं माना जाएगा।

## अगली निर्धारित फाइल

**क्रमांक 11 — `android/app/src/main/res/values/app-values.xml`**

- प्रकार: **ADD**
- लॉक विवरण: **5 घटकों का एकीकरण**
- क्रम: NativeAudioBridge.kt (#10) के बाद
- स्वीकृति शर्त: फाइल-विशिष्ट audit, risk report, XML/resource checks तथा उपलब्ध होने पर वास्तविक Android resource/build validation।

