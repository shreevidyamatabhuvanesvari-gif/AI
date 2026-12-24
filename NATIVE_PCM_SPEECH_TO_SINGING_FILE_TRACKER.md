# Swar-Sadhika Native PCM Speech-to-Singing — File Tracker

**यह अनुस्मारक 17 अनिवार्य फाइलों और 1 वैकल्पिक Master Generator की लॉक की हुई संरचना का आधिकारिक स्थिति-रजिस्टर है।**

- कुल निर्धारित अंतिम फाइलें: **18**
- अनिवार्य अंतिम फाइलें: **17**
- वैकल्पिक अंतिम फाइलें: **1**
- स्थिति का आधार: `main` branch, commit `0c56c95d7082e70192a5725ad21d0dc7d56e792b`
- अंतिम स्थिति सत्यापन: **24 दिसंबर 2026**

## “घटक” का अर्थ — मूल स्रोत फाइलों का समूह

इस परियोजना में किसी अंतिम फाइल के सामने दी गई घटक संख्या का अर्थ है: **अलग-अलग मूल स्रोत फाइलें, जिन्हें एक साथ समेकित करके एक अंतिम फाइल तैयार की जाती है।** इसका अर्थ एक ही फाइल के भीतर Classes, Functions या Modules की संख्या बिल्कुल नहीं है।

लॉक किए गए समेकन समूह:
- `NativeAudioBridge.kt`: 9 मूल स्रोत फाइलें → 1 अंतिम Kotlin फाइल।
- `app-values.xml`: 5 मूल स्रोत फाइलें → 1 अंतिम XML फाइल।
- `native-audio-bridge.js`: 4 मूल स्रोत फाइलें → 1 अंतिम JavaScript फाइल।
- `pcm-speech-to-singing-engine.js`: 4 मूल स्रोत फाइलें → 1 अंतिम JavaScript फाइल।
- `native-audio-pipeline.test.mjs`: 3 मूल स्रोत फाइलें → 1 अंतिम test फाइल।

**GitHub पर फिर भी एक Commit में केवल एक अंतिम निर्धारित फाइल ADD होगी।** यानी कई मूल स्रोत फाइलों का समेकित कार्य एक अंतिम फाइल में आएगा; कई अंतिम repository फाइलें एक ही Commit में नहीं जोड़ी जाएँगी।

## मूल स्रोत फाइलों के लॉक किए गए पाँच समूह

इन समूहों के नाम उपयोगकर्ता द्वारा 24 दिसंबर 2026 को स्पष्ट किए गए हैं। ये अलग-अलग प्रस्तावित स्रोत फाइलें हैं; इन्हें repository में अलग-अलग 18 अंतिम deliverables के रूप में ADD नहीं करना है। हर समूह का परिणाम सूची में दिया गया एक अंतिम consolidated file होगा।

### समूह A — Android Kotlin Bridge
9 मूल Kotlin फाइलें → 1 अंतिम Kotlin फाइल:
1. `MainActivity.kt`
2. `NativeTtsBridge.kt`
3. `NativeTtsVoiceCatalog.kt`
4. `NativeTtsFileSynthesizer.kt`
5. `PcmFileValidator.kt`
6. `PcmFileDecoder.kt`
7. `PcmChunkStreamer.kt`
8. `NativeBridgeLifecycle.kt`
9. `NativeBridgeSecurity.kt`

अंतिम फाइल: `android/app/src/main/java/com/swarsadhika/ai/NativeAudioBridge.kt`

### समूह B — JavaScript Native Bridge
4 मूल JavaScript फाइलें → 1 अंतिम JavaScript फाइल:
1. `native-bridge-bootstrap.js`
2. `native-tts-client.js`
3. `pcm-transfer-client.js`
4. `pcm-chunk-validator.js`

अंतिम फाइल: `assets/js/native/native-audio-bridge.js`

### समूह C — PCM Singing Processing
4 मूल JavaScript फाइलें → 1 अंतिम JavaScript फाइल:
1. `pcm-pitch-processor.js`
2. `pcm-duration-processor.js`
3. `pcm-formant-processor.js`
4. `pcm-output-controller.js`

अंतिम फाइल: `assets/js/native/pcm-speech-to-singing-engine.js`

### समूह D — Android Resource XML
5 मूल Android Resource XML फाइलें → 1 अंतिम XML फाइल:
1. `strings.xml`
2. `colors.xml`
3. `themes.xml`
4. `dimens.xml`
5. `styles.xml`

अंतिम फाइल: `android/app/src/main/res/values/app-values.xml`

### समूह E — JavaScript परीक्षण
3 मूल JavaScript test फाइलें → 1 अंतिम test फाइल:
1. `native-bridge-contract.test.mjs`
2. `pcm-transfer.test.mjs`
3. `pcm-singing-engine.test.mjs`

अंतिम फाइल: `tests/native-audio-pipeline.test.mjs`

**महत्त्वपूर्ण:** स्रोत समूह की संख्या समेकन का आकार बताती है, गुणवत्ता/क्षमता का प्रमाण नहीं। प्रत्येक processing चरण का स्वतंत्र परीक्षण होगा। वास्तविक TTS PCM से singing conversion को केवल फाइलों के एकीकरण के आधार पर सफल नहीं माना जाएगा।

## स्थिति के निशान का अर्थ

- **✅ Main Branch में मौजूद** — अंतिम फाइल Main Branch के वर्तमान tree में सत्यापित है।
- **✅ PR में Commit** — अंतिम फाइल PR branch में commit है, लेकिन Main Branch में merge नहीं हुई है।
- **⬜ शेष** — अंतिम फाइल अभी निर्धारित repository path पर मौजूद नहीं है।
- **वैकल्पिक** — 18 में शामिल है, पर 17 अनिवार्य फाइलों की completion के लिए आवश्यक नहीं।

> ✅ का निशान अकेले Main Branch में merge होने का दावा नहीं करता। हर फाइल के आगे वास्तविक branch/PR और परीक्षण स्थिति लिखी जाएगी।

## लॉक की गई 18 अंतिम फाइलों की क्रमवार स्थिति

| क्रम | अंतिम फाइल पथ | वर्ग | एकीकरण का आकार (मूल फाइलें → अंतिम फाइल) | वर्तमान स्थिति |
|---:|---|---|---|---|
| 1 | `android/settings.gradle.kts` | अनिवार्य | 1 मूल फाइल | ✅ Main Branch में मौजूद; Android Gradle settings. |
| 2 | `android/build.gradle.kts` | अनिवार्य | 1 मूल फाइल | ✅ Main Branch में मौजूद; Android Gradle Plugin declaration. |
| 3 | `android/gradle.properties` | अनिवार्य | 1 मूल फाइल | ✅ Main Branch में मौजूद; Gradle build properties. |
| 4 | `android/gradle/wrapper/gradle-wrapper.properties` | अनिवार्य | 1 मूल फाइल | ✅ Main Branch में मौजूद; Gradle 9.9.3 wrapper configuration. |
| 5 | `android/gradle/wrapper/gradle-wrapper.jar` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ✅ Main Branch में मौजूद; Gradle wrapper binary. |
| 6 | `android/gradlew` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ✅ Main Branch में मौजूद; Unix wrapper script. |
| 7 | `android/gradlew.bat` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ✅ Main Branch में मौजूद; Windows wrapper script. |
| 8 | `android/app/build.gradle.kts` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ✅ Main Branch में मौजूद; Android app module build configuration. |
| 9 | `android/app/src/main/AndroidManifest.xml` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ✅ Main Branch में मौजूद; app manifest और MainActivity class declaration. |
| 10 | `android/app/src/main/java/com/swarsadhika/ai/NativeAudioBridge.kt` | अनिवार्य | 9 मूल फाइलें → 1 अंतिम फाइल | ✅ PR #11 की branch में commit; Main Branch merge लंबित। 30 stub-based checks पास; वास्तविक Android SDK compile/device test लंबित. |
| 11 | `android/app/src/main/res/values/app-values.xml` | अनिवार्य | 5 मूल फाइलें → 1 अंतिम XML फाइल | ⬜ बनानी शेष। अगली निर्धारित फाइल; प्रकार ADD. |
| 12 | `assets/js/native/native-audio-bridge.js` | अनिवार्य | 4 मूल फाइलें → 1 अंतिम फाइल | ⬜ बनानी शेष. |
| 13 | `assets/js/native/pcm-speech-to-singing-engine.js` | अनिवार्य | 4 मूल फाइलें → 1 अंतिम फाइल | ⬜ बनानी शेष. |
| 14 | `tests/native-audio-pipeline.test.mjs` | अनिवार्य | 3 मूल फाइलें → 1 अंतिम फाइल | ⬜ बनानी शेष. |
| 15 | `android/app/src/test/java/com/swarsadhika/ai/NativeAudioBridgeUnitTest.kt` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ⬜ बनानी शेष; local unit tests. |
| 16 | `android/app/src/androidTest/java/com/swarsadhika/ai/NativeBridgeInstrumentedTest.kt` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ⬜ बनानी शेष; Android instrumented tests. |
| 17 | `.github/workflows/native-android-validation.yml` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ✅ Main Branch में मौजूद; Gradle help/projects configuration जाँचता है, APK assembleDebug नहीं. |
| 18 | `tools/native-bridge-project-generator.mjs` | वैकल्पिक | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ⬜ वैकल्पिक Master Generator; 17 अनिवार्य फाइलों के बाद आवश्यकता होने पर. |

जहाँ मूल फाइलों की संख्या लॉक किए गए विवरण में उपलब्ध नहीं है, वहाँ कोई संख्या अनुमान से नहीं भरी गई है।

## 18-फाइल संरचना से अलग अतिरिक्त CI फाइल

`.github/workflows/native-android-build-validation.yml` 18-फाइल लॉक का हिस्सा नहीं है। इसे Android APK Build validation के लिए अलग अनुमति पर जोड़ा गया है। इसकी PR #12 खुली है। 23 दिसंबर 2026 के Build प्रयास में Android SDK setup के दौरान `platforms;android-37` package उपलब्ध नहीं मिला; इसलिए `assembleDebug` चला ही नहीं। वास्तविक APK build अभी प्रमाणित नहीं है।

## आगे स्थिति कैसे अपडेट होगी

1. हर नई निर्धारित अंतिम फाइल के लिए पहले file-specific audit, risk report और कम-से-कम तीन प्रासंगिक परीक्षण होंगे।
2. प्रत्येक functional-file commit में केवल **एक अंतिम नई फाइल** ADD होगी। उस अंतिम फाइल के भीतर लॉक के अनुसार कई मूल फाइलों का समेकित कार्य हो सकता है।
3. किसी अंतिम फाइल के commit होने के बाद इस रजिस्टर में उसी क्रमांक की स्थिति ✅ की जाएगी और branch/PR, commit SHA, मूल फाइलों की निर्धारित संख्या, CI/test परिणाम तथा integration स्थिति लिखी जाएगी।
4. यह रजिस्टर स्थिति दर्ज करने के लिए अलग, स्पष्ट रूप से अनुमत tracking file है। **Status update की अनुमति केवल इसी रजिस्टर तक सीमित है**; बाकी मौजूदा project files ADD-only/immutable रहेंगी।
5. Static check, stub-based test, Gradle configuration check, वास्तविक Android compilation, APK assembly और device/runtime test अलग-अलग प्रमाण हैं; इन्हें एक-दूसरे के बराबर नहीं माना जाएगा।

## अगली निर्धारित फाइल

**क्रमांक 11 — `android/app/src/main/res/values/app-values.xml`**

- प्रकार: **ADD**
- एकीकरण: **5 अलग मूल स्रोत फाइलें → 1 अंतिम XML फाइल**
- क्रम: `NativeAudioBridge.kt` (#10) के बाद
- स्वीकृति शर्त: पाँच मूल स्रोत फाइलों की पहचान, सामग्री और परस्पर निर्भरता का audit; XML/resource contract और वास्तविक उपयोग की जाँच; कम-से-कम तीन प्रासंगिक परीक्षण; risk report। मूल पाँच फाइलों की पहचान/सामग्री उपलब्ध न हो तो अनुमान से निर्माण नहीं किया जाएगा।

