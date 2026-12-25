# Swar-Sadhika Native PCM Speech-to-Singing — File Tracker

**यह अनुस्मारक 17 अनिवार्य फाइलों और 1 वैकल्पिक Master Generator की लॉक की हुई संरचना का आधिकारिक स्थिति-रजिस्टर है।**

- कुल निर्धारित अंतिम फाइलें: **18**
- अनिवार्य अंतिम फाइलें: **17**
- वैकल्पिक अंतिम फाइलें: **1**
- स्थिति का आधार: `main` branch, commit `f4580a4d60aacfe6d0592aaeae9934b091c10214`
- अंतिम स्थिति सत्यापन: **24 दिसंबर 2026, PR #13 Merge तथा APK Export Run #2 के बाद**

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
| 10 | `android/app/src/main/java/com/swarsadhika/ai/NativeAudioBridge.kt` | अनिवार्य | 9 मूल फाइलें → 1 अंतिम फाइल | ✅ Main में मौजूद; PR #11 का Kotlin Bridge `de27ce0...` पर merge हुआ और PR #13 ने उसी consolidated file में Android WebView File Chooser तथा Fullscreen callbacks जोड़े। PR #13 Merge Commit: `f4580a4d60aacfe6d0592aaeae9934b091c10214`; blob SHA: `3dcd954aec7c5382d1b7f5547e606068a604ed18`. Android Build Validation Run #18 PASS; configuration validation Run #29 PASS। APK Export Run #2 PASS। वास्तविक फ़ोन पर File Picker/Fullscreen, WebMessage round-trip, Native TTS और PCM परीक्षण अभी PENDING हैं; Bridge का JS UI integration अभी उपलब्ध नहीं। |
| 11 | `android/app/src/main/res/values/app-values.xml` | अनिवार्य | 5 मूल फाइलें → 1 अंतिम XML फाइल | ⬜ बनानी शेष। Locked inventory में रहेगा; स्क्रीनशॉट की मुख्य PCM pipeline के लिए प्रत्यक्ष runtime prerequisite अभी सिद्ध नहीं, क्योंकि Manifest फिलहाल Android system theme उपयोग करता है। वास्तविक App resource references के अनुसार बनाया जाएगा। |
| 12 | `assets/js/native/native-audio-bridge.js` | अनिवार्य | 4 मूल फाइलें → 1 अंतिम फाइल | ⬜ बनानी शेष; Kotlin WebMessage contract से वास्तविक request/response, voice listing, TTS synthesis और PCM chunk transfer जोड़ना होगा। |
| 13 | `assets/js/native/pcm-speech-to-singing-engine.js` | अनिवार्य | 4 मूल फाइलें → 1 अंतिम फाइल | ⬜ बनानी शेष; वास्तविक PCM पर Pitch, Duration/Time-Stretch, Formant और Output processing लागू करना होगा; केवल API/stub पर्याप्त नहीं। |
| 14 | `tests/native-audio-pipeline.test.mjs` | अनिवार्य | 3 मूल फाइलें → 1 अंतिम फाइल | ⬜ बनानी शेष; हर processing stage, PCM format, transfer, clipping, duration, pitch/formant और end-to-end contract के अलग tests. |
| 15 | `android/app/src/test/java/com/swarsadhika/ai/NativeAudioBridgeUnitTest.kt` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ⬜ बनानी शेष; validator, voice filtering, WAV/PCM decoding, chunking और lifecycle के unit tests। मौजूदा app Gradle file में अलग test dependency/runner घोषित नहीं; बिना पुराने build file बदले test execution का तरीका audit करना होगा। |
| 16 | `android/app/src/androidTest/java/com/swarsadhika/ai/NativeBridgeInstrumentedTest.kt` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ⬜ बनानी शेष; वास्तविक WebViewAssetLoader, local page/module imports, WebMessage security और Android TTS/PCM pipeline का device/emulator test। Runner/dependency पहले audit होगा। |
| 17 | `.github/workflows/native-android-validation.yml` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ✅ Main Branch में मौजूद; Merge के बाद Run #29 में Gradle settings और plugin-resolution validation PASS। यह APK assembly या Device Runtime का विकल्प नहीं है। |
| 18 | `tools/native-bridge-project-generator.mjs` | वैकल्पिक | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ⬜ वैकल्पिक Master Generator; 17 अनिवार्य फाइलों के बाद आवश्यकता होने पर. |

जहाँ मूल फाइलों की संख्या लॉक किए गए विवरण में उपलब्ध नहीं है, वहाँ कोई संख्या अनुमान से नहीं भरी गई है।


## स्क्रीनशॉट में दिखाए गए पूर्ण App प्रवाह का लक्ष्य

इस tracker का वास्तविक product-completion लक्ष्य पाँच चरणों की local pipeline है:

1. **संस्कृत मूल पाठ** — मूल पाठ और संयुक्ताक्षर अक्षरशः सुरक्षित रहें; कोई engine मूल पाठ में spaces, अक्षर या मात्रा न बदले।
2. **स्थानीय Native TTS** — Android device पर उपलब्ध offline TTS engine से चयनित स्त्री-स्वर में synthesis हो। Network-required voice स्वीकार न हो। यदि device पर सत्यापित offline female voice उपलब्ध न हो, तो engine अनुमान से उसे female बताने के बजाय स्पष्ट capability failure लौटाए।
3. **PCM Audio Bridge** — Native TTS से निकला वास्तविक audio file/PCM decode, validate और bounded chunks में JavaScript तक सुरक्षित origin-restricted bridge से पहुँचे। केवल capability handshake या demo PCM पर्याप्त नहीं।
4. **PCM Speech-to-Singing Engine** — उसी वास्तविक PCM पर Pitch, Duration/Time-Stretch और Formant processing हो; प्रत्येक चरण की अलग जाँच हो और output sample-rate/channel/format वैध रहे।
5. **अंतिम मधुर A Cappella आउटपुट** — processed PCM बिना accompaniment के playback हो; clipping, discontinuity और intelligibility जाँचे जाएँ। वास्तविक Android device पर सुनकर voice gender, स्वर-माधुर्य और उच्चारण का मूल्यांकन भी आवश्यक है।

**Completion rule:** पाँचों चरणों का code मौजूद होना completion नहीं है। ऐप तभी पूर्ण माना जाएगा जब Android APK build, offline launch, original-text preservation, वास्तविक offline female TTS, वास्तविक PCM transfer, हर DSP stage और अंतिम device playback के end-to-end प्रमाण उपलब्ध हों।

## Android में मूल Web App पैकेज करने की अतिरिक्त आवश्यक फाइलें

ये मूल 18-file inventory से अलग हैं, लेकिन वर्तमान Android launcher के URL और मूल index.html की relative import path के कारण APK में वास्तविक UI चलाने के लिए आवश्यक हैं। इन्हें अलग-अलग ADD किया जाएगा; किसी पुरानी functional file को overwrite या update नहीं करना है।

| क्रम | अतिरिक्त Android package path | स्रोत / उद्देश्य | स्थिति |
|---:|---|---|---|
| P1 | android/app/src/main/assets/index.html | repository root के मौजूदा index.html की byte-equivalent packaged copy; WebView entry page. | ✅ Main में मौजूद; APK में Git blob SHA `c0e71b579969a1dbe9eb2201ef436909d35fd29a` root index से मेल खाता है। |
| P2 | android/app/src/main/assets/assets/js/tts/sanskrit-tts-engine.js | मौजूदा root assets/js/tts/sanskrit-tts-engine.js की packaged copy; index की relative import path resolve करती है. | ✅ Main में मौजूद; APK में Git blob SHA `3215557b0277a57628203df0d42cec14fcddfced` root TTS source से मेल खाता है। |
| P3 | android/app/src/main/assets/assets/js/native/native-audio-bridge.js | root assets/js/native/native-audio-bridge.js की packaged copy; Native Bridge client. | ⬜ शेष; पहले root source #12 और LOCK 25 runtime gate पूरा होना चाहिए. |
| P4 | android/app/src/main/assets/assets/js/native/pcm-speech-to-singing-engine.js | root assets/js/native/pcm-speech-to-singing-engine.js की packaged copy; PCM processor. | ⬜ शेष; पहले root source #13. |

**Packaging contract:** Android package path की प्रत्येक copy अपने root source की byte-equivalent हो। Tests में hash/content parity जाँची जाए। WebViewAssetLoader का /assets/index.html URL और index की ./assets/js/tts/sanskrit-tts-engine.js import path वास्तविक APK में resolve हो। Native Kotlin Activity को trusted main frame पर Native JS module bootstrap करना होगा; native JS files का केवल मौजूद होना integration नहीं माना जाएगा।

## 18-फाइल संरचना से अलग अतिरिक्त CI फाइलें

- `.github/workflows/native-android-build-validation.yml` अलग Android Build workflow है। Merge के बाद PR #13 Build Run #17 और main Push Run #18 में `assembleDebug` तथा APK file presence validation PASS हुए। Main Run #18: https://github.com/shreevidyamatabhuvanesvari-gif/AI/actions/runs/51617091598
- `.github/workflows/native-android-validation.yml` configuration-only workflow है; main Run #29 में Gradle settings/plugin resolution PASS हुआ। इसे APK compile या Device Runtime न माना जाए: https://github.com/shreevidyamatabhuvanesvari-gif/AI/actions/runs/51617091574
- `.github/workflows/native-android-apk-export.yml` फिलहाल केवल branch `add/native-android-apk-export-main-f4580a4d-20261224` पर मौजूद है, Main में merge नहीं। Run #2 ने current main commit से Debug APK बनाया और 14 दिनों के लिए Artifact प्रकाशित किया: https://github.com/shreevidyamatabhuvanesvari-gif/AI/actions/runs/51618119182
  - Artifact ID: `17782085017`
  - Expires: `2027-01-07T15:49:20Z` (14 दिन)
  - APK size: `1,493,988` bytes
  - APK SHA-256: `9330aa5de506b33ad68c841e1a9170813d6badc33fdf6999776d45d7641540e4`
  - Artifact ZIP SHA-256: `be5b9dce2efef60383e526b52432922196b4a51154618705ee8d5e4c5ecc503c`
  - APK के DEX में `onShowFileChooser`, `onShowCustomView`, `onHideCustomView` मौजूद पाए गए; packaged index और TTS assets के Git blob IDs root source के बराबर हैं।
  - APK अभी Debug certificate से signed है। इस build का SHA-256 certificate fingerprint `05:BF:63:AB:8D:9A:8A:E9:F0:E9:51:B5:D7:E7:22:8A:22:0A:70:9E:4A:D4:47:30:0F:08:EA:7D:6E:88:80:A0` है। पहले वितरित APK के fingerprint से यह अलग है; इसलिए यह मौजूदा Debug APK पर in-place update नहीं होगा। स्थायी Release Signing Key और one-time migration लंबित है।

## अभी तक उपलब्ध वास्तविक फाइलों की स्थिति — स्क्रीनशॉट pipeline के संदर्भ में

- Main में locked files #1–#10 और #17 मौजूद हैं; #10 में WebView File Chooser/Fullscreen Android callbacks भी शामिल हैं।
- Android package copies P1/P2 पहले से Main में हैं और APK के अंदर root sources की byte-equivalent पाई गईं।
- Root JS files #12/#13, #11 app-values.xml, test files #14/#15/#16 तथा P3/P4 package copies शेष हैं।
- #18 optional Master Generator बाद के लिए सुरक्षित है।
- Native Kotlin TTS/WAV implementation source में मौजूद है, लेकिन वास्तविक फोन पर TTS voice enumeration, WAV/PCM generation, PCM URL fetch और trusted WebMessage round-trip अभी सिद्ध नहीं हैं।
- इस समय कोई वास्तविक processed singing output या Android device listening evidence उपलब्ध नहीं है।

## फाइल क्रम और अगला कार्य

Locked inventory का मूल क्रम सुरक्षित रहेगा, लेकिन screenshot pipeline चालू करने के लिए Android asset packaging dependency पहले पूरी करनी होगी। Functional additions एक-एक करके ही होंगी।

**अगला निर्धारित कार्य — LOCK 25 Runtime Evidence Gate:**

- वर्तमान APK: Artifact `17782085017`, Run #2 — https://github.com/shreevidyamatabhuvanesvari-gif/AI/actions/runs/51618119182
- APK SHA-256: `9330aa5de506b33ad68c841e1a9170813d6badc33fdf6999776d45d7641540e4`
- पहले वास्तविक Android फोन पर File Picker (एकाधिक फोटो/वीडियो), चयन हटाना, Fullscreen Enter/Exit और Back behavior जाँचना है।
- इसके बाद Trusted Main Frame से `SwarSadhikaAndroid` के `bridge.capabilities`, `tts.listVoices`, `tts.synthesize` तथा `/native-pcm/` WAV resource का वास्तविक command/response/audio सत्यापन करना है। यदि डिवाइस पर offline Hindi/Sanskrit Voice उपलब्ध न हो तो उसे स्पष्ट रूप से PENDING/FAILURE दर्ज करना है; अनुमान से PASS नहीं।
- फोन पर यह Debug APK मौजूदा स्थापित Debug APK के ऊपर update नहीं होगा, क्योंकि Debug signing certificate fingerprint अलग है। किसी भी uninstall से पहले लोकल चैट/अन्य डेटा का संरक्षण सुनिश्चित करना होगा; स्थायी Signing Key के साथ one-time migration योजना आवश्यक है।
- **अगली Functional File (LOCK 25 पूरा होने के बाद ही):** `assets/js/native/native-audio-bridge.js` — प्रकार ADD; 4 मूल JavaScript स्रोतों का एक consolidated module। अभी इसे जोड़ना/Commit करना निषिद्ध है।
- न्यूनतम Gate: merged Kotlin source/contract re-audit; वास्तविक Android WebView Activity launch; WebMessage round-trip; वास्तविक offline TTS synthesis और PCM WAV/URL fetch; कम-से-कम तीन अलग tests व logs; unresolved critical/high risk बंद करना।

## आगे स्थिति कैसे अपडेट होगी

1. हर नई निर्धारित अंतिम फाइल के लिए पहले file-specific audit, risk report और कम-से-कम तीन प्रासंगिक परीक्षण होंगे।
2. प्रत्येक functional-file commit में केवल **एक अंतिम नई फाइल** ADD होगी। उस अंतिम फाइल के भीतर लॉक के अनुसार कई मूल फाइलों का समेकित कार्य हो सकता है।
3. किसी अंतिम फाइल के commit होने के बाद इस रजिस्टर में उसी क्रमांक की स्थिति ✅ की जाएगी और branch/PR, commit SHA, मूल फाइलों की निर्धारित संख्या, CI/test परिणाम तथा integration स्थिति लिखी जाएगी।
4. यह रजिस्टर स्थिति दर्ज करने के लिए अलग, स्पष्ट रूप से अनुमत tracking file है। **Status update की अनुमति केवल इसी रजिस्टर तक सीमित है**; बाकी मौजूदा project files ADD-only/immutable रहेंगी।
5. Static check, stub-based test, Gradle configuration check, वास्तविक Android compilation, APK assembly और device/runtime test अलग-अलग प्रमाण हैं; इन्हें एक-दूसरे के बराबर नहीं माना जाएगा।





## आधिकारिक समेकित Master Lock V2.0 — Governance Reference

- **स्थिति:** PR #21 सफलतापूर्वक Main में Merge; Official Consolidated Master Development Lock V2.0 अब सक्रिय canonical Governance Reference है।
- **आधिकारिक फाइल:** `NATIVE_PCM_SPEECH_TO_SINGING_OFFICIAL_MASTER_LOCK_V2.md`
- **Main Blob SHA:** `80d6465034464dc88bb2c551225e763c01622984`
- **Merge Commit SHA:** `5f3cda2cf1e38414431d53424a9b9b98a53284cf`
- **PR:** https://github.com/shreevidyamatabhuvanesvari-gif/AI/pull/21
- **नीति:** LOCK 1–25, LOCK 7A और LOCK 25 सुरक्षित हैं; LOCK 26A–26R पुराने LOCK 26 Draft और विस्तारित Android/Speech-to-Singing नियमों का समेकित रूप हैं।
- **संरक्षण:** यह Tracker Status/Reference Update है। इससे किसी Functional File, Root `index.html`, Root Sanskrit TTS या Protected Workflow को UPDATE अनुमति नहीं मिलती।
- **अगला Functional Gate:** LOCK 25 Runtime Evidence Gate अपरिवर्तित रहेगा। `assets/js/native/native-audio-bridge.js` केवल LOCK 25 के वास्तविक Android Runtime Evidence Gate के पूरा होने के बाद ADD किया जा सकता है।
- **पूर्णता स्थिति:** Master Lock का Governance Merge पूर्ण है; Speech-to-Singing Engine, APK Installation, Real Device Runtime और वास्तविक Singing Output अभी अलग-अलग Evidence Gates के अधीन हैं। इस Governance Commit को Engine/App Completion न माना जाए।

## स्क्रीनशॉट से प्राप्त GitHub Data Scope और One-time Authorization Record

- **कार्रवाई का प्रकार:** GitHub Repository में इस Tracker Markdown File का एक append-only Commit; परिवर्तन GitHub Repository में स्थायी रूप से दर्ज होगा।
- **उपयोगकर्ता की अनुमति:** 25 दिसंबर 2026 को चैट में उपयोगकर्ता ने स्पष्ट रूप से इस Tracker Update को करने की अनुमति दी। यह अनुमति केवल इस एक निर्दिष्ट Tracker append/Commit के लिए है; इसे भविष्य की सभी GitHub कार्रवाइयों की "Always allow" अनुमति न माना जाए।
- **Repository / GitHub Account पहचान:** GitHub Account/Owner `shreevidyamatabhuvanesvari-gif`; Repository `AI`; Full Name `shreevidyamatabhuvanesvari-gif/AI`; Repository URL https://github.com/shreevidyamatabhuvanesvari-gif/AI
- **Screenshot में बताए गए शामिल Data Fields:**
  1. Project Status / project-status.
  2. Repository Paths.
  3. Commit Identifiers और Blob Identifiers.
  4. Build/Release Artifact IDs तथा Artifact Hashes.
  5. GitHub Actions / Workflow URLs.
  6. Android Signing Certificate Fingerprint.
- **इस Tracker में पहले से दर्ज तकनीकी उदाहरण/मूल्य:** PR #21 Merge Commit SHA `5f3cda2cf1e38414431d53424a9b9b98a53284cf`; Master Lock V2 Blob SHA `80d6465034464dc88bb2c551225e763c01622984`; APK Artifact ID `17782085017`; APK SHA-256 `9330aa5de506b33ad68c841e1a9170813d6badc33fdf6999776d45d7641540e4`; Artifact ZIP SHA-256 `be5b9dce2efef60383e526b52432922196b4a51154618705ee8d5e4c5ecc503c`; Workflow Run URLs पहले से ऊपर दर्ज हैं।
- **Android Signing Certificate Fingerprint:** `05:BF:63:AB:8D:9A:8A:E9:F0:E9:51:B5:D7:E7:22:8A:22:0A:70:9E:4A:D4:47:30:0F:08:EA:7D:6E:88:80:A0`. यह Debug signing certificate का SHA-256 fingerprint है; यह private signing key नहीं है। स्थायी Release Signing Key और one-time migration अभी भी लंबित हैं।
- **Data Classification:** Screenshot के GitHub permission notice में साझा किए जा रहे डेटा को **High-risk PII — GitHub Account/Repository** के रूप में चिह्नित किया गया है। इसलिए इस Tracker में Account/Repository पहचान और संबंधित Operational Identifiers को संवेदनशील Repository Metadata मानकर सीमित उद्देश्य के लिए ही रखा जाएगा।
- **Classifier / Prompt-injection निरीक्षण:** Screenshot के permission notice के अनुसार सामग्री में classifier को निर्देश देने का कोई स्पष्ट प्रयास दिखाई नहीं देता। यह केवल उस permission screen पर प्रदर्शित आकलन का रिकॉर्ड है; इसे किसी भविष्य की file/content का स्वतः सुरक्षा प्रमाण न माना जाए।
- **अपरिवर्तनीयता सीमा:** इस परिशिष्ट के जोड़ने से पहले Tracker में मौजूद किसी भी पंक्ति, Status, Path, SHA, Hash, URL, Test Result या तकनीकी विवरण को हटाया, प्रतिस्थापित या पुनर्लेखित नहीं किया जाएगा। केवल इस नए परिशिष्ट को अंत में जोड़ा जाएगा।
- **सुरक्षा सीमा:** इस रिकॉर्ड में कोई Private Signing Key, Password, Token, Recovery Code या अन्य Authentication Secret शामिल नहीं किया जाएगा। केवल पहले से उपलब्ध तकनीकी Identifier/Fingerprint दर्ज हैं।
- **सम्बद्ध Change:** PR #21 ने केवल Official Master Lock V2.0 जोड़ा था और पहले ही Merge हो चुका है। यह Tracker परिशिष्ट उसके बाद का अलग Governance/Tracking Commit है; इसे PR #21 के भीतर retroactively जोड़ा हुआ न माना जाए।


## DSP Engine Audit Lock — 25 December 2026

- **Audit Lock:** `NATIVE_PCM_SPEECH_TO_SINGING_DSP_ENGINE_AUDIT_LOCK.md`
- **Audit result:** PR #24 is NOT ACCEPTED AS-IS. Do not merge the existing 359-line implementation without a corrected source and the required evidence.
- **Audited Main base:** `7e81ddb1c6c5b015109f4dee262f657fc1a32da9`
- **Audited PR #24 head:** `3523db8cfdab4b53bc152ad4fc84e45342a0f6b8`
- **Current PR #24 status at audit:** Open; one added file; compare against PR #23 merge base is diverged (one commit ahead and one behind). Rebase/rebuild from current Main before proposing any replacement.
- **Confirmed current Main correction:** `assets/js/native/native-audio-bridge.js` already exists in Main after PR #23. Do not create a duplicate Root Bridge. Its Android packaged copy `android/app/src/main/assets/assets/js/native/native-audio-bridge.js` is absent.
- **Existing Android Instrumented Test:** `android/app/src/androidTest/java/com/swarsadhika/ai/NativeBridgeInstrumentedTest.kt` already exists. It is not a missing file. Its offline TTS test uses `assumeTrue`; if no offline voice exists, that test is skipped/PENDING, never PASS.
- **Android test execution blocker:** Current `android/app/build.gradle.kts` declares only `androidx.webkit:webkit:1.15.0`; no AndroidX test runner/JUnit dependencies are declared. That protected existing file cannot be updated without separate explicit approval. The current Native Android Validation workflow performs Gradle configuration checks, not `connectedAndroidTest`. Existing test source therefore does not prove that emulator instrumentation tests were compiled or executed.
- **LOCK 25:** Kotlin NativeAudioBridge has been merged and Main source exists, but required real APK/WebView launch, trusted WebMessage round-trip, local TTS WAV generation/PCM fetch, and three meaningful runtime tests must be evidenced before the Root JS Bridge may be treated as activated and its Android packaged copy added. No assumption/skip counts as a PASS.
- **Current Main App UI integration:** Root `index.html` has no explicit Singing/DSP/Native Bridge integration references in the audited source snapshot. Root `index.html` is protected. The exact Main App integration route must be established through an allowed dependency/loader path; do not add unreferenced dead code.

### Remaining locked inventory (not counting files already present)

The audit found **5 definitely missing functional/package/test files plus 1 conditional Android resource file**. This is the remaining locked inventory at the audit snapshot, not a claim that no further UI/controller integration file will ever be needed.

1. `assets/js/native/pcm-speech-to-singing-engine.js` — **ADD**. Next DSP implementation candidate after the file-specific source audit and three pre-commit test groups. Do not merge PR #24 as-is; implement/review against current Main. This file must provide a real pitch/time/formant pipeline and preserve duration and source text as required.
2. `tests/native-audio-pipeline.test.mjs` — **ADD**. Permanent JS module, PCM/WAV validation, DSP boundary, cancellation and integration-contract tests. Its actual invocation must be wired into an existing allowed test path; test file presence alone is not completion.
3. `android/app/src/test/java/com/swarsadhika/ai/NativeAudioBridgeUnitTest.kt` — **ADD, conditional on test-runner feasibility**. First prove how this compiles/runs with the currently locked Gradle configuration. If a dependency or protected build-file change is required, stop and request a separate exact approval; do not silently modify Gradle files.
4. `android/app/src/main/res/values/app-values.xml` — **CONDITIONAL ADD**. Audit real resource references first. Add only if a required app resource is actually referenced; otherwise do not add dead resource inventory.
5. `android/app/src/main/assets/assets/js/native/native-audio-bridge.js` — **ADD, LOCK 25 BLOCKED**. Byte-equivalent copy of the already existing Root Bridge. Do not add until the real Android runtime evidence gate and packaged-entry integration dependency are satisfied.
6. `android/app/src/main/assets/assets/js/native/pcm-speech-to-singing-engine.js` — **ADD**. Byte-equivalent copy of the accepted Root DSP module, only after item 1 has passed its acceptance gate.

### Execution order and stop conditions

- First active candidate after this Governance Lock is merged: item 1, Root DSP Engine, ADD. PR #24 is reference/audit evidence only and is not accepted code.
- Then item 2, permanent JS test file, ADD; then item 3 only if test-runner feasibility is proven. Each file requires its own audit, at least three separate meaningful tests, one-file commit and post-commit verification.
- LOCK 25 remains a hard independent gate. Item 5 cannot be brought forward merely because it appears earlier in the runtime dependency chain. It remains blocked until the Android runtime evidence is available.
- Item 6 cannot be added before item 1 is accepted and Root/packaged byte parity is testable.
- Item 4 is conditional and must not be counted as definitely required.
- Existing files that must not be recreated: Kotlin NativeAudioBridge, Root JS NativeAudioBridge, Android packaged entry `android/app/src/main/assets/index.html`, and Android Instrumented Test source.
- Do not start the next functional file until the active file's audit, tests, risk closure, commit and post-commit verification are complete.


## LOCK 25 Runtime Evidence Audit — 25 December 2026

### Verified GitHub Actions Emulator Run

- **Workflow:** `.github/workflows/native-bridge-runtime-validation.yml`
- **Run:** #17 — [GitHub Actions Run 51672630562](https://github.com/shreevidyamatabhuvanesvari-gif/AI/actions/runs/51672630562)
- **Run conclusion:** SUCCESS; job `MainActivity, WebMessage, Offline TTS and PCM runtime` completed.
- **Run head:** `main` at `0a16c9889b467293dcb53ad75146f2de70a2de8f`.
- **Runtime device:** GitHub-hosted Android Emulator `emulator-5554`; this is emulator evidence, not a physical handset test.
- **Instrumented report:** 3 tests, 0 failures, 0 errors, 0 skipped; duration 23.452 seconds; XML timestamp 2026-12-24T21:50:59.
- **Artifact:** `native-bridge-emulator-runtime-reports`, ID `17803641760`, SHA-256 `898a6dae920193b7acd8a94def06844f6f2d6358bcd560bfc7627d4dcce4fc16`; expires 2027-01-07T21:51:03Z.
- **Temporary test configuration:** workflow added AndroidX instrumentation runner/dependencies only in the ephemeral CI workspace; committed `android/app/build.gradle.kts` was not changed.

### Test Results — Partial PASS

1. `mainActivityLoadsTrustedPackagedPageAndInjectedBridge` — PASS. Packaged MainActivity opened the trusted WebView URL and exposed `window.SwarSadhikaAndroid`.
2. `trustedMainFrameWebMessageRoundTripAndOfflineVoiceCatalog` — PASS. Trusted-frame WebMessage request/response, capability snapshot and voice catalogue succeeded; 255 voices were reported and each returned catalogue entry declared `networkRequired=false`.
3. `offlineTtsProducesFetchablePcmWavThroughWebViewAssetLoader` — PASS for Native TTS WAV generation and local PCM resource retrieval. Runtime log: `NATIVE_TTS_WAV=PASS; PCM_ASSET_FETCH=PASS; voice=ar-language; gender=unknown; bytes=151100`.

Additional runtime log: `WEBMESSAGE_ROUND_TRIP=PASS; OFFLINE_VOICE_CATALOG=PASS; TTS_READY_CAPABILITIES=PASS; voiceCount=255`.

### Material Limitations / Gate Still Pending

- The TTS test selects `voices[0]` without checking Hindi/Sanskrit locale. The actual tested voice was `ar-language` (Android log locale `ara-`), not a verified Hindi/Sanskrit voice. The source Sanskrit string was submitted and WAV/PCM generated, but Sanskrit pronunciation is not established.
- Gender is explicitly `unknown`; no female-voice inference or listening evidence exists.
- Emulator logcat shows Google TTS downloading the `ar-xa` voice pack during this run. The test checks the catalogue's `networkRequired=false` property, but it does not run the synthesis with networking disabled/airplane mode. A no-network execution proof remains PENDING.
- The packaged APK's asset loading repeatedly logs `FileNotFoundException: assets/js/native/native-audio-bridge.js`. The APK lacks the P3 packaged JavaScript Bridge asset. Consequently the app's JavaScript wrapper `mountNativeAudioBridge` was not verified by this test; the instrumented tests call the injected Kotlin `window.SwarSadhikaAndroid` WebMessage object directly.
- No Singing DSP invocation, processed PCM playback, female-voice quality check, Sanskrit pronunciation listening check, or A Cappella output is covered by this run.
- Physical Android handset File Picker, Fullscreen and Back-navigation checks remain PENDING.

### Current LOCK 25 Decision

**Status: PARTIAL PASS — NOT COMPLETE.** The emulator establishes Android MainActivity launch, native WebMessage round-trip, a non-empty offline-flagged voice catalogue, Native TTS WAV creation and PCM resource fetch for the tested Arabic voice. It does not establish the required Hindi/Sanskrit offline voice behavior or JavaScript Bridge module activation in the packaged app. Do not mark LOCK 25 complete and do not treat Singing/DSP as active in the App.

### Next Required Evidence

- Verify the presence and actual behavior of an offline Hindi/Sanskrit voice; require a locale-appropriate test rather than selecting the first arbitrary voice.
- Run the relevant synthesis/PCM fetch with network access disabled to prove offline operation.
- Resolve the missing packaged JS Bridge asset through the locked P3 packaging sequence and prove `mountNativeAudioBridge` actually becomes ready in the packaged WebView.
- Preserve emulator logs/results and separately complete the physical handset checks. No Singing Engine activation or A Cappella completion claim until its own end-to-end processing and playback evidence passes.
