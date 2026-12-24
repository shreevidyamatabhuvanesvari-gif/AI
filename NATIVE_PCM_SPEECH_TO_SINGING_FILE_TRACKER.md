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
| 10 | `android/app/src/main/java/com/swarsadhika/ai/NativeAudioBridge.kt` | अनिवार्य | 9 मूल फाइलें → 1 अंतिम फाइल | 🟡 PR #11 खुला, Main में merge नहीं। वर्तमान कोड MainActivity + origin-restricted WebMessage handshake तक सीमित है; nativeTts=false और pcmInput=false हैं। 30 stub-based checks रिपोर्ट किए गए; वास्तविक TTS/PCM, APK compile और device test बाकी। |
| 11 | `android/app/src/main/res/values/app-values.xml` | अनिवार्य | 5 मूल फाइलें → 1 अंतिम XML फाइल | ⬜ बनानी शेष। Locked inventory में रहेगा; स्क्रीनशॉट की मुख्य PCM pipeline के लिए प्रत्यक्ष runtime prerequisite अभी सिद्ध नहीं, क्योंकि Manifest फिलहाल Android system theme उपयोग करता है। वास्तविक App resource references के अनुसार बनाया जाएगा। |
| 12 | `assets/js/native/native-audio-bridge.js` | अनिवार्य | 4 मूल फाइलें → 1 अंतिम फाइल | ⬜ बनानी शेष; Kotlin WebMessage contract से वास्तविक request/response, voice listing, TTS synthesis और PCM chunk transfer जोड़ना होगा। |
| 13 | `assets/js/native/pcm-speech-to-singing-engine.js` | अनिवार्य | 4 मूल फाइलें → 1 अंतिम फाइल | ⬜ बनानी शेष; वास्तविक PCM पर Pitch, Duration/Time-Stretch, Formant और Output processing लागू करना होगा; केवल API/stub पर्याप्त नहीं। |
| 14 | `tests/native-audio-pipeline.test.mjs` | अनिवार्य | 3 मूल फाइलें → 1 अंतिम फाइल | ⬜ बनानी शेष; हर processing stage, PCM format, transfer, clipping, duration, pitch/formant और end-to-end contract के अलग tests. |
| 15 | `android/app/src/test/java/com/swarsadhika/ai/NativeAudioBridgeUnitTest.kt` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ⬜ बनानी शेष; validator, voice filtering, WAV/PCM decoding, chunking और lifecycle के unit tests। मौजूदा app Gradle file में अलग test dependency/runner घोषित नहीं; बिना पुराने build file बदले test execution का तरीका audit करना होगा। |
| 16 | `android/app/src/androidTest/java/com/swarsadhika/ai/NativeBridgeInstrumentedTest.kt` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ⬜ बनानी शेष; वास्तविक WebViewAssetLoader, local page/module imports, WebMessage security और Android TTS/PCM pipeline का device/emulator test। Runner/dependency पहले audit होगा। |
| 17 | `.github/workflows/native-android-validation.yml` | अनिवार्य | लॉक रिकॉर्ड में संख्या निर्दिष्ट नहीं | ✅ Main Branch में मौजूद; PR #11 पर successful run केवल Gradle help/projects configuration जाँचता है, APK assembleDebug नहीं। |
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
| P1 | android/app/src/main/assets/index.html | repository root के मौजूदा index.html की byte-equivalent packaged copy; WebView entry page. | ⬜ ADD शेष; अगली निर्धारित फाइल. |
| P2 | android/app/src/main/assets/assets/js/tts/sanskrit-tts-engine.js | मौजूदा root assets/js/tts/sanskrit-tts-engine.js की packaged copy; index की relative import path resolve करती है. | ⬜ ADD शेष. |
| P3 | android/app/src/main/assets/assets/js/native/native-audio-bridge.js | root assets/js/native/native-audio-bridge.js की packaged copy; Native Bridge client. | ⬜ ADD शेष; root source #12 बनने के बाद. |
| P4 | android/app/src/main/assets/assets/js/native/pcm-speech-to-singing-engine.js | root assets/js/native/pcm-speech-to-singing-engine.js की packaged copy; PCM processor. | ⬜ ADD शेष; root source #13 बनने के बाद. |

**Packaging contract:** Android package path की प्रत्येक copy अपने root source की byte-equivalent हो। Tests में hash/content parity जाँची जाए। WebViewAssetLoader का /assets/index.html URL और index की ./assets/js/tts/sanskrit-tts-engine.js import path वास्तविक APK में resolve हो। Native Kotlin Activity को trusted main frame पर Native JS module bootstrap करना होगा; native JS files का केवल मौजूद होना integration नहीं माना जाएगा।

## 18-फाइल संरचना से अलग अतिरिक्त CI फाइल

.github/workflows/native-android-build-validation.yml 18-फाइल lock का हिस्सा नहीं है। PR #12 खुली है; इसमें एक changed file है। Workflow run 51451870801 में **Set up Android SDK** step विफल हुआ: sdkmanager ने platforms;android-37 package नहीं पाया। इसलिए **Compile debug APK** step skipped हुआ। इसे APK build failure के बजाय SDK setup blocker के रूप में दर्ज किया गया है; actual APK build अभी चला ही नहीं और प्रमाणित नहीं है।

PR #11 का run 51445812954 सफल है, लेकिन यह native-android-validation.yml का Gradle configuration/help/projects validation है; इसे APK compilation या Android device validation न माना जाए।

## अभी तक उपलब्ध वास्तविक फाइलों की स्थिति — स्क्रीनशॉट pipeline के संदर्भ में

- main में locked files #1–#9 और #17 मौजूद हैं।
- मूल Web App की root index.html और root assets/js/tts/sanskrit-tts-engine.js मौजूद हैं; लेकिन Android packaged copies P1/P2 अभी नहीं हैं।
- Kotlin final path #10 केवल PR #11 में है, Main में नहीं। उसका वर्तमान implementation Native TTS या PCM input नहीं देता (nativeTts=false, pcmInput=false)।
- root JS files #12/#13, test files #14/#15/#16 और Android package copies P1–P4 शेष हैं।
- #11 app-values.xml और #18 optional generator भी शेष हैं।
- किसी actual offline TTS audio file, PCM transfer या sung output का device proof अभी उपलब्ध नहीं है।

## फाइल क्रम और अगला कार्य

Locked inventory का मूल क्रम सुरक्षित रहेगा, लेकिन screenshot pipeline चालू करने के लिए Android asset packaging dependency पहले पूरी करनी होगी। Functional additions एक-एक करके ही होंगी।

**अगली निर्धारित फाइल:**
- Path: android/app/src/main/assets/index.html
- प्रकार: **नई फाइल (ADD)**
- स्रोत: repository root की मौजूदा index.html; उसे overwrite या edit नहीं करना है।
- उद्देश्य: Android WebView के APP_ENTRY_URL (https://appassets.androidplatform.net/assets/index.html) के लिए local entry page देना।
- न्यूनतम परीक्षण: (1) copied file और root file का byte/hash parity, (2) सभी relative imports/assets के target path की मौजूदगी/योजना जाँच, (3) WebViewAssetLoader URL-to-asset path contract test।
- जोखिम: केवल entry page जोड़ने से TTS module अभी resolve नहीं होगा; P2 भी जोड़ना होगा। इसे पूर्ण App launch का दावा नहीं माना जाएगा।
- अगली dependency: P2 packaged Sanskrit TTS engine; उसके बाद #10 का वास्तविक native bridge integration और P3/P4 copies, फिर end-to-end tests.



## आगे स्थिति कैसे अपडेट होगी

1. हर नई निर्धारित अंतिम फाइल के लिए पहले file-specific audit, risk report और कम-से-कम तीन प्रासंगिक परीक्षण होंगे।
2. प्रत्येक functional-file commit में केवल **एक अंतिम नई फाइल** ADD होगी। उस अंतिम फाइल के भीतर लॉक के अनुसार कई मूल फाइलों का समेकित कार्य हो सकता है।
3. किसी अंतिम फाइल के commit होने के बाद इस रजिस्टर में उसी क्रमांक की स्थिति ✅ की जाएगी और branch/PR, commit SHA, मूल फाइलों की निर्धारित संख्या, CI/test परिणाम तथा integration स्थिति लिखी जाएगी।
4. यह रजिस्टर स्थिति दर्ज करने के लिए अलग, स्पष्ट रूप से अनुमत tracking file है। **Status update की अनुमति केवल इसी रजिस्टर तक सीमित है**; बाकी मौजूदा project files ADD-only/immutable रहेंगी।
5. Static check, stub-based test, Gradle configuration check, वास्तविक Android compilation, APK assembly और device/runtime test अलग-अलग प्रमाण हैं; इन्हें एक-दूसरे के बराबर नहीं माना जाएगा।



