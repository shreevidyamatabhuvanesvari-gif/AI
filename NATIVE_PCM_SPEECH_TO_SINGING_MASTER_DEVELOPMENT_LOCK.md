# 🔐 SWAR-SADHIKA — MASTER DEVELOPMENT LOCK
## Native PCM Speech-to-Singing App

**स्थिति:** उपयोगकर्ता की स्पष्ट अनुमति से Main Branch में जोड़ा गया समेकित बाध्यकारी विकास-लॉक।  
**उद्देश्य:** पहले से निर्धारित सभी तकनीकी, संरक्षण, ऑडिट, परीक्षण, जोखिम, क्रमिक Commit और App Completion नियमों को एक ही स्थान पर रखना।

---

# LOCK 1 — App का मुख्य उद्देश्य

Swar-Sadhika को एक वास्तविक Android आधारित Offline Sanskrit Speech-to-Singing App बनाना है।

मुख्य उपयोगकर्ता प्रवाह:

1. संस्कृत का मूल मंत्र, श्लोक, स्तोत्र या सूक्त लिखना/चुनना।
2. स्थानीय TTS से वास्तविक वाचन ऑडियो उत्पन्न करना।
3. TTS से वास्तविक PCM डेटा प्राप्त करना।
4. PCM Audio Bridge से उस डेटा को सुरक्षित रूप से Processing Engine तक पहुँचाना।
5. PCM Speech-to-Singing Engine में Pitch, Duration/Time-Stretch और Formant Processing करना।
6. अंतिम मधुर स्त्री-स्वर वाला A Cappella आउटपुट चलाना।

यह केवल Speech Reader, सामान्य TTS App, Voice Cloning App या Chatbot बनाने की परियोजना नहीं है। इसका केंद्रीय उद्देश्य वास्तविक Speech-to-Singing Conversion है।

किसी भी capability को केवल UI, file name, class, API या placeholder के आधार पर उपलब्ध घोषित नहीं किया जाएगा।

# LOCK 2 — Sanskrit Original Text Immutable

1. उपयोगकर्ता का मूल संस्कृत पाठ अक्षरशः सुरक्षित रहेगा।
2. मूल अक्षर, मात्रा, अनुस्वार, विसर्ग और संयुक्ताक्षर नहीं बदले जाएँगे।
3. मूल पाठ में अतिरिक्त spaces या separators नहीं जोड़े जाएँगे।
4. G2P, Compiler, TTS Adapter, PCM Bridge और Singing Engine मूल पाठ को अपनी सुविधा के अनुसार rewrite नहीं करेंगे।
5. सहायक pronunciation metadata या अलग processing representation केवल तभी बनाई जा सकती है जब मूल पाठ अलग और अपरिवर्तित सुरक्षित रहे।
6. Original Text और Speech/Audio timeline के बीच source-index mapping जहाँ आवश्यक हो, सुरक्षित रखी जाएगी।
7. मूल पाठ संरक्षण का स्वतंत्र परीक्षण अनिवार्य है।

# LOCK 3 — Offline Native TTS और Female Voice

1. मुख्य Audio Pipeline Android Device पर offline चलनी चाहिए।
2. वास्तविक स्थानीय TTS से ऑडियो उत्पन्न होना चाहिए।
3. लक्ष्य सत्यापित स्त्री-स्वर है।
4. Male Voice को Female Voice के रूप में प्रस्तुत नहीं करना है।
5. केवल Pitch बढ़ाकर Female Voice होने का दावा नहीं करना है।
6. localService=true केवल स्थानीय सेवा का संकेत है; यह अपने-आप स्त्री-स्वर होने का प्रमाण नहीं है।
7. Voice की पहचान, भाषा, स्थानीय उपलब्धता और Device पर वास्तविक व्यवहार जाँचा जाएगा।
8. Network-required Voice स्वीकार नहीं होगी।
9. यदि Device पर सत्यापित Offline Female Voice उपलब्ध न हो, तो Engine अनुमान लगाने के बजाय स्पष्ट Capability Failure देगा।
10. वास्तविक Voice Quality का Android Device पर श्रवण-परीक्षण आवश्यक होगा।

# LOCK 4 — वास्तविक PCM Audio Bridge

1. Native TTS से वास्तविक Audio File या PCM डेटा प्राप्त किया जाएगा।
2. PCM Format, Sample Rate, Channel Count, Bit Depth, Frame/Byte Length और Data Integrity सत्यापित होंगे।
3. Corrupt, truncated या format-mismatched PCM अस्वीकार होगा।
4. PCM Transfer bounded chunks और स्पष्ट sequencing/length contract के साथ होगा।
5. Native Kotlin Bridge और JavaScript Bridge के request/response contracts समान और परीक्षणित होंगे।
6. WebMessage Origin, Main Frame, payload type, size limits और lifecycle सुरक्षा जाँची जाएगी।
7. केवल capability handshake, mocked bytes, demo PCM या stub को वास्तविक PCM Integration नहीं माना जाएगा।
8. Transfer cancellation, timeout, backpressure और resource cleanup जहाँ लागू हों, परीक्षणित होंगे।

# LOCK 5 — PCM Speech-to-Singing Processing Engine

यह App का केंद्रीय नया Audio Processing Engine होगा।

इसमें कम-से-कम निम्न अलग Processing Stages होंगी:

1. PCM Input Validation और Format Normalization.
2. Pitch Processing.
3. Duration / Time-Stretch Processing.
4. Formant Processing.
5. Final PCM Output Controller.
6. Clipping, Peak और Distortion Control.
7. Audio Continuity तथा Boundary Validation.
8. Final Playback/Output.

प्रत्येक Stage का अलग Unit/Signal Test होगा। वास्तविक TTS PCM पर Processing परीक्षण अनिवार्य है।

Pitch, Duration और Formant modules को जोड़ देना प्राकृतिक गायन, महिला स्वर, शुद्ध उच्चारण या मधुरता का प्रमाण नहीं है। अंतिम परिणाम वास्तविक Audio Output और Device पर सुनकर सत्यापित होगा।

# LOCK 6 — तीन संरक्षित मौजूदा फाइलें

निम्नलिखित फाइलें संरक्षित हैं:

1. index.html
2. assets/js/tts/sanskrit-tts-engine.js
3. .github/workflows/ai-app-validation.yml

## 6A. assets/js/tts/sanskrit-tts-engine.js — पूर्ण Immutable

इसे:
- UPDATE नहीं किया जाएगा।
- REPLACE नहीं किया जाएगा।
- OVERWRITE नहीं किया जाएगा।
- DELETE नहीं किया जाएगा।

मौजूदा TTS Engine और उसके exports को सुरक्षित रखा जाएगा। नई Native/PCM/Singing क्षमता अलग नई फाइलों, package copies और नए integration adapters से बनाई जाएगी। इस फाइल के लिए कोई स्वतः अपवाद नहीं है।

## 6B. .github/workflows/ai-app-validation.yml — पूर्ण Immutable

इसे:
- UPDATE नहीं किया जाएगा।
- REPLACE नहीं किया जाएगा।
- OVERWRITE नहीं किया जाएगा।
- DELETE नहीं किया जाएगा।

मौजूदा validation workflow सुरक्षित रहेगा। नए Android build validation की आवश्यकता हो तो अलग नई workflow file बनाई जा सकती है।

## 6C. index.html — Default Immutable, सीमित अनुमति-आधारित अपवाद

index.html को सामान्य विकास, नई फाइल जोड़ने, testing, packaging, cleanup, refactor या integration के दौरान स्वतः UPDATE/REPLACE/DELETE नहीं किया जाएगा।

### प्राथमिक नियम — Speech-to-Singing पूर्ण प्रमाणित होने के बाद

index.html में बदलाव पर विचार तभी होगा जब:
1. वास्तविक Offline TTS Output प्रमाणित हो।
2. वास्तविक PCM Transfer प्रमाणित हो।
3. Pitch, Duration, Formant और Output के स्वतंत्र Tests पास हों।
4. वास्तविक Processed Singing Audio उत्पन्न हो।
5. Android Emulator/Device पर End-to-End Playback सफल हो।
6. Offline Runtime प्रमाणित हो।
7. कोई mandatory cloud inference या paid remote service आवश्यक न हो।

इसके बाद भी केवल वास्तविक Integration आवश्यकता के लिए न्यूनतम बदलाव प्रस्तावित होगा। उपयोगकर्ता को कारण, संबंधित code path, exact proposed diff और regression risk दिखाकर स्पष्ट पूर्व अनुमति ली जाएगी। अनुमति के बिना edit/commit नहीं होगा।

### सीमित अपवाद — Completion से पहले वास्तविक Blocker

यदि Speech-to-Singing पूर्ण होने से पहले कोई वास्तविक blocker आए और प्रमाणित हो कि केवल index.html का बदलाव उसे हल कर सकता है:
1. Reproducible evidence और blocker का विवरण देना होगा।
2. बताना होगा कि अलग नई file या adapter से समस्या क्यों हल नहीं हो सकती।
3. Exact proposed scope/diff और Risk Report देना होगा।
4. उपयोगकर्ता की स्पष्ट पूर्व अनुमति आवश्यक होगी।
5. अनुमति मिलने पर केवल न्यूनतम आवश्यक बदलाव होगा।
6. बदलाव के बाद कम-से-कम 3 सार्थक Tests और Regression Validation होंगे।

यह अपवाद सुविधा, शैली, refactor या अनुमान के लिए इस्तेमाल नहीं होगा।

# LOCK 7 — ADD-ONLY एवं मौजूदा फाइलों की सुरक्षा

1. सभी पहले से बनी Functional Files Immutable रहेंगी।
2. मौजूदा Functional Files को UPDATE, REPLACE, OVERWRITE या DELETE नहीं किया जाएगा।
3. नई Functional Files केवल ADD होंगी।
4. केवल अनुमत File Tracker को स्थिति दर्ज करने हेतु UPDATE किया जा सकता है।
5. नई Governance/Lock files भी नई फाइल के रूप में ADD होंगी; उन्हें एक Commit में एक ही फाइल के नियम का पालन करना होगा।
6. index.html का अपवाद केवल LOCK 6C के अनुसार होगा।
7. Sanskrit TTS Engine और ai-app-validation.yml पर कोई अपवाद नहीं होगा।
8. मौजूदा code में बदलाव की आवश्यकता दिखे तो पहले अलग integration design, compatibility layer या नया file path जाँचा जाएगा।

# LOCK 8 — हर नई फाइल का पूर्ववर्ती Source Audit

हर नई फाइल बनाने से पहले उससे संबंधित सभी पहले से बनी फाइलों और वास्तविक Source Code का Audit होगा।

Audit में कम-से-कम:
1. Exact File Path और Destination Availability.
2. Imports/Exports तथा Module Loading.
3. API और Message Contracts.
4. Input/Output Data Format.
5. Dependencies और Version Compatibility.
6. Android/Browser API Compatibility.
7. Lifecycle, Cancellation और Resource Cleanup.
8. PCM/Voice/Text Data Integrity.
9. Security, Origin और Payload Validation.
10. Offline Runtime Compatibility.
11. पुराने App व्यवहार पर संभावित प्रभाव.
12. वास्तविक App Integration Path.

सिर्फ अलग से सफल चलने वाली लेकिन App से असंबद्ध फाइल स्वीकार नहीं होगी।

# LOCK 9 — वास्तविक Integration Feasibility

Commit से पहले यह प्रमाणित करना होगा कि प्रस्तावित फाइल:

1. वास्तविक App में सही path से load/call होगी।
2. आवश्यक पूर्ववर्ती APIs और dependencies से मेल खाती है।
3. वास्तविक Input प्राप्त करेगी और सही Output देगी।
4. मौजूदा App के runtime behavior में उपयोगी योगदान देगी।
5. किसी आवश्यक पुराने कार्य को तोड़ेगी नहीं।
6. सिर्फ placeholder, unused module, mock implementation या disconnected code नहीं है।

यदि वास्तविक Integration सिद्ध नहीं होती तो Commit रोक दिया जाएगा।

# LOCK 10 — Risk Report

प्रत्येक नई फाइल के Commit से पहले Risk Report अनिवार्य है।

उसमें:
1. Risk का नाम.
2. Severity: Critical / High / Medium / Low.
3. तकनीकी कारण.
4. संभावित प्रभाव.
5. Mitigation.
6. Residual Risk.
7. Integration और regression पर प्रभाव.

अनसुलझे Critical/High Risk पर Commit नहीं होगा।

# LOCK 11 — न्यूनतम तीन सार्थक Tests

प्रत्येक नई फाइल को Commit करने से पहले कम-से-कम 3 अलग और संबंधित Tests चलेंगे।

जहाँ लागू हो:

TEST 1 — Syntax / File / Contract:
- Syntax और parse.
- Imports/Exports.
- Exact file path.
- API तथा data contract.

TEST 2 — Unit / Processing:
- वास्तविक function behavior.
- validation.
- processing logic.
- error और boundary behavior.

TEST 3 — Integration / Regression:
- पहले से बनी files के साथ integration.
- App द्वारा वास्तविक उपयोग.
- Android/WebView runtime या उपयुक्त integration behavior.

नियम:
1. तीनों Tests अलग उद्देश्य वाले होंगे।
2. वास्तविक Test Result/Log दर्ज होगा।
3. असफल Test को PASS नहीं लिखा जाएगा।
4. Mock/Stub Test को Real Device Test नहीं माना जाएगा।
5. जिस Test को चलाया नहीं गया, उसे लंबित लिखा जाएगा।
6. आवश्यक Tests पास न होने पर Commit नहीं होगा।

# LOCK 12 — एक समय में एक Functional File

1. एक समय में केवल एक नई Functional File सक्रिय होगी।
2. एक Commit में केवल एक नई अंतिम Repository File ADD होगी।
3. एक consolidated file में कई मूल स्रोत फाइलों का काम समाहित हो सकता है।
4. एक Commit में कई अंतिम Repository Files नहीं जोड़ी जाएँगी।
5. Audit, Risk और सभी आवश्यक Tests पास होने के बाद ही उस फाइल का Commit होगा।
6. Commit के बाद path, content और SHA सत्यापित होगा।
7. उसके बाद ही अगली फाइल शुरू होगी।

# LOCK 13 — हर Commit के बाद अनिवार्य रिपोर्ट

प्रत्येक सफल Commit के बाद रिपोर्ट में:
1. Commit की गई फाइल का पूरा Path.
2. प्रकार: ADD.
3. उद्देश्य और कार्य.
4. पूर्ववर्ती files के साथ Integration.
5. तीनों Tests के नाम और वास्तविक परिणाम.
6. Risk Report का निष्कर्ष.
7. Commit SHA.
8. CI status और logs.
9. Runtime/Device Test की अलग स्थिति.

हर रिपोर्ट के अंत में यह शीर्षक अनिवार्य है:

"अब आगे क्या करना है?"

इसके नीचे अगली Commit की जाने वाली फाइल का:
- पूरा Repository Path.
- ADD प्रकार.
- कार्य/उद्देश्य.
- Dependency का कारण.
- अगली Audit और Test शर्तें.

# LOCK 14 — प्रमाण के स्तर अलग-अलग रहेंगे

निम्नलिखित एक-दूसरे के विकल्प नहीं हैं:

1. Static Analysis.
2. Syntax Validation.
3. Unit Test.
4. Mock/Stub Test.
5. Gradle Configuration Test.
6. Android SDK Compilation.
7. assembleDebug APK Build.
8. Emulator Test.
9. वास्तविक Android Device Test.
10. वास्तविक Audio Quality Test.

जिस स्तर का परीक्षण नहीं हुआ, उसे सफल घोषित नहीं किया जाएगा।

# LOCK 15 — Offline और External Service प्रतिबंध

1. कोई Paid AI API नहीं।
2. कोई Cloud Inference नहीं।
3. कोई mandatory remote TTS service नहीं।
4. कोई mandatory remote backend नहीं।
5. कोई external paid voice-conversion service नहीं।
6. App के मुख्य Audio Pipeline को चलाने के लिए Internet आवश्यक नहीं होगा।
7. GitHub Actions/CI केवल Build और Test Validation के लिए हो सकता है; Runtime dependency नहीं।
8. Offline cold-start और network-disabled testing आवश्यक है।

# LOCK 16 — App पूर्णता के अंतिम प्रमाण

App तभी पूर्ण माना जाएगा जब सभी लागू शर्तें प्रमाणित हों:

1. Android APK सफल Build हो।
2. APK Device पर Install हो।
3. App Local Assets से Launch हो।
4. सभी आवश्यक Web Modules/Assets Load हों।
5. Sanskrit Original Text सुरक्षित रहे।
6. वास्तविक Offline TTS Audio उत्पन्न हो।
7. Female Voice की वास्तविक पहचान/उपलब्धता सत्यापित हो।
8. वास्तविक PCM प्राप्त हो।
9. PCM Bridge सफल Transfer करे।
10. Pitch Processing पास हो।
11. Duration/Time-Stretch Processing पास हो।
12. Formant Processing पास हो।
13. Final Output का format और continuity सही हो।
14. वास्तविक processed singing audio उत्पन्न हो।
15. A Cappella Playback सफल हो।
16. Play/Pause/Resume/Stop काम करें।
17. Clipping/Distortion/Discontinuity स्वीकार्य सीमा में हों।
18. वास्तविक Android Device पर End-to-End परीक्षण सफल हो।
19. Offline Runtime प्रमाणित हो।
20. अंतिम श्रवण-परीक्षण में उच्चारण और स्वर-माधुर्य का मूल्यांकन दर्ज हो।

सिर्फ फाइलों की सूची पूरी होना App Completion नहीं है।

# LOCK 17 — मूल 18 अंतिम फाइलों की सूची और वर्तमान सत्यापित स्थिति

स्थिति संकेत:
✅ Main Branch में मौजूद.
🟡 PR Branch में Commit, Main में Merge शेष.
⬜ Repository में बनानी शेष.
⚪ वैकल्पिक.

1. android/settings.gradle.kts
   ✅ Main Branch में मौजूद।
   कार्य: Android Gradle settings.

2. android/build.gradle.kts
   ✅ Main Branch में मौजूद।
   कार्य: Android Gradle Plugin declaration.

3. android/gradle.properties
   ✅ Main Branch में मौजूद।
   कार्य: Gradle properties.

4. android/gradle/wrapper/gradle-wrapper.properties
   ✅ Main Branch में मौजूद।
   कार्य: Gradle Wrapper configuration.

5. android/gradle/wrapper/gradle-wrapper.jar
   ✅ Main Branch में मौजूद।
   कार्य: Gradle Wrapper binary.

6. android/gradlew
   ✅ Main Branch में मौजूद।
   कार्य: Unix Gradle Wrapper.

7. android/gradlew.bat
   ✅ Main Branch में मौजूद।
   कार्य: Windows Gradle Wrapper.

8. android/app/build.gradle.kts
   ✅ Main Branch में मौजूद।
   कार्य: Android app module build configuration.
   नोट: मौजूदा file में अलग Kotlin Unit/Instrumented Test
   dependencies या runner की उपस्थिति सिद्ध नहीं; इसका Audit
   आवश्यक है। इसे बिना अनुमति बदला नहीं जाएगा।

9. android/app/src/main/AndroidManifest.xml
   ✅ Main Branch में मौजूद।
   कार्य: Android Manifest और MainActivity declaration.

10. android/app/src/main/java/com/swarsadhika/ai/NativeAudioBridge.kt
    🟡 PR #11 में Commit; Main Branch में Merge शेष।
    प्रस्तावित समेकन: 9 मूल Kotlin source files → 1 file.
    वर्तमान कोड MainActivity और origin-restricted WebMessage
    capability handshake तक सीमित है।
    nativeTts=false और pcmInput=false.
    30 stub-based checks की रिपोर्ट है।
    वास्तविक Native TTS, PCM, APK और Device tests शेष।

11. android/app/src/main/res/values/app-values.xml
    ⬜ बनानी शेष।
    प्रस्तावित समेकन: 5 मूल Android Resource XML files → 1 file.
    स्रोत: strings.xml, colors.xml, themes.xml, dimens.xml,
    styles.xml.
    वास्तविक Android resource usage का Audit आवश्यक।

12. assets/js/native/native-audio-bridge.js
    ⬜ बनानी शेष।
    प्रस्तावित समेकन: 4 मूल JavaScript files → 1 file.
    स्रोत: native-bridge-bootstrap.js, native-tts-client.js,
    pcm-transfer-client.js, pcm-chunk-validator.js.
    कार्य: Native request/response, voice listing, TTS synthesis,
    PCM transfer और chunk validation.

13. assets/js/native/pcm-speech-to-singing-engine.js
    ⬜ बनानी शेष।
    प्रस्तावित समेकन: 4 मूल Processing files → 1 file.
    स्रोत: pcm-pitch-processor.js, pcm-duration-processor.js,
    pcm-formant-processor.js, pcm-output-controller.js.
    कार्य: वास्तविक PCM Pitch, Duration, Formant और Output.

14. tests/native-audio-pipeline.test.mjs
    ⬜ बनानी शेष।
    प्रस्तावित समेकन: 3 मूल Test files → 1 file.
    स्रोत: native-bridge-contract.test.mjs, pcm-transfer.test.mjs,
    pcm-singing-engine.test.mjs.
    कार्य: सभी Processing Stages और End-to-End contracts के Tests.

15. android/app/src/test/java/com/swarsadhika/ai/NativeAudioBridgeUnitTest.kt
    ⬜ बनानी शेष।
    कार्य: Kotlin Bridge, TTS, Voice Filtering, PCM Validation,
    Decoding, Chunking और Lifecycle के Unit Tests.

16. android/app/src/androidTest/java/com/swarsadhika/ai/NativeBridgeInstrumentedTest.kt
    ⬜ बनानी शेष।
    कार्य: WebViewAssetLoader, WebMessage Security,
    Native TTS/PCM और Android runtime के Instrumented Tests.

17. .github/workflows/native-android-validation.yml
    ✅ Main Branch में मौजूद।
    कार्य: Gradle help/projects configuration validation.
    नोट: यह APK assembleDebug सफलता का प्रमाण नहीं है।

18. tools/native-bridge-project-generator.mjs
    ⚪ वैकल्पिक Master Generator.
    17 अनिवार्य files के बाद आवश्यकता के अनुसार।

जहाँ मूल source file count निर्दिष्ट नहीं है वहाँ संख्या अनुमान से नहीं भरी जाएगी।

# LOCK 18 — पाँच मूल स्रोत फाइल समूह

इन नामों का अर्थ अलग-अलग प्रस्तावित source files है, internal classes/functions नहीं।

## Group A — Android Kotlin Bridge
9 source files → 1 final file:
1. MainActivity.kt
2. NativeTtsBridge.kt
3. NativeTtsVoiceCatalog.kt
4. NativeTtsFileSynthesizer.kt
5. PcmFileValidator.kt
6. PcmFileDecoder.kt
7. PcmChunkStreamer.kt
8. NativeBridgeLifecycle.kt
9. NativeBridgeSecurity.kt

Final:
android/app/src/main/java/com/swarsadhika/ai/NativeAudioBridge.kt

## Group B — JavaScript Native Bridge
4 source files → 1 final file:
1. native-bridge-bootstrap.js
2. native-tts-client.js
3. pcm-transfer-client.js
4. pcm-chunk-validator.js

Final:
assets/js/native/native-audio-bridge.js

## Group C — PCM Singing Processing
4 source files → 1 final file:
1. pcm-pitch-processor.js
2. pcm-duration-processor.js
3. pcm-formant-processor.js
4. pcm-output-controller.js

Final:
assets/js/native/pcm-speech-to-singing-engine.js

## Group D — Android Resource XML
5 source files → 1 final file:
1. strings.xml
2. colors.xml
3. themes.xml
4. dimens.xml
5. styles.xml

Final:
android/app/src/main/res/values/app-values.xml

## Group E — JavaScript Tests
3 source files → 1 final file:
1. native-bridge-contract.test.mjs
2. pcm-transfer.test.mjs
3. pcm-singing-engine.test.mjs

Final:
tests/native-audio-pipeline.test.mjs

स्रोत files का समेकन Quality या Capability का प्रमाण नहीं है। हर Stage का अलग परीक्षण होगा।

# LOCK 19 — Android App Packaging की अतिरिक्त आवश्यक फाइलें

ये मूल 18 final files के अतिरिक्त आवश्यक packaged copies हैं। इन्हें अलग-अलग ADD किया जाएगा।

P1. android/app/src/main/assets/index.html
    ⬜ शेष।
    कार्य: Android WebView का Local Entry Page.
    स्रोत: Root index.html की byte-equivalent copy.
    संरक्षित Root index.html को बदला नहीं जाएगा।

P2. android/app/src/main/assets/assets/js/tts/sanskrit-tts-engine.js
    ⬜ शेष।
    कार्य: मौजूदा संरक्षित Root Sanskrit TTS module की
    byte-equivalent Android packaged copy.
    स्रोत: assets/js/tts/sanskrit-tts-engine.js.
    Root source immutable रहेगा।

P3. android/app/src/main/assets/assets/js/native/native-audio-bridge.js
    ⬜ शेष।
    कार्य: Root native-audio-bridge.js की packaged copy.

P4. android/app/src/main/assets/assets/js/native/pcm-speech-to-singing-engine.js
    ⬜ शेष।
    कार्य: Root PCM Singing Engine की packaged copy.

Packaging नियम:
1. प्रत्येक package copy अपने Root Source के byte/content के समान होगी।
2. SHA-256 parity test होगा।
3. Relative Import paths जाँचे जाएँगे।
4. WebViewAssetLoader URL mapping जाँची जाएगी।
5. Packaged copy का मौजूद होना Integration का प्रमाण नहीं है।

Dependency-first क्रम:
- P2 पहले, क्योंकि मौजूदा index.html इसी module को
  ./assets/js/tts/sanskrit-tts-engine.js से import करता है।
- P1 उसके बाद, Android WebView का local entry page.
- P3 और P4 संबंधित Root source modules बनने के बाद।
- हर package copy अलग Commit होगी।

# LOCK 20 — अतिरिक्त Android APK Build Validation

.github/workflows/native-android-build-validation.yml

🟡 PR #12 में Commit; Main Branch में Merge शेष।

यह मूल 18 files के बाहर अतिरिक्त CI workflow है।

अंतिम सत्यापित PR #12 run:
- Android SDK Setup step विफल हुआ।
- sdkmanager platforms;android-37 package नहीं खोज सका।
- Compile Debug APK step skipped हुआ।
- इसलिए वास्तविक APK Build अभी प्रमाणित नहीं है।

PR #11 का successful workflow run Gradle help/projects configuration जाँचता है; उसे APK compilation या Device validation न माना जाए।

# LOCK 21 — Governance और Tracker Files

1. NATIVE_PCM_SPEECH_TO_SINGING_FILE_TRACKER.md
   ✅ Main Branch में मौजूद।
   कार्य: file status, commit SHA, Tests, CI और अगली file दर्ज करना।
   इसे स्थिति दर्ज करने के लिए UPDATE किया जा सकता है।

2. NATIVE_PCM_SPEECH_TO_SINGING_PROTECTED_FILES_LOCK.md
   ✅ Main Branch में मौजूद।
   कार्य: तीन protected existing files के नियम।

3. NATIVE_PCM_SPEECH_TO_SINGING_MASTER_DEVELOPMENT_LOCK.md
   वर्तमान फाइल — इस Commit में ADD की जा रही है।
   कार्य: सभी विकास, संरक्षण, Audit, Test और Commit locks का
   समेकित Master Reference.

पहले से बनी Functional Files immutable रहेंगी।
Tracker status update का अपवाद केवल Tracker तक सीमित है।
नई Governance Files भी एक file per commit नियम का पालन करेंगी।

# LOCK 22 — अगली फाइल घोषित करने का नियम

हर Commit के बाद अगली फाइल का नाम और कार्य बताना अनिवार्य है।

रिपोर्ट के अंत में "अब आगे क्या करना है?" शीर्षक होगा।

अगली फाइल के लिए:
1. पूरा path.
2. ADD प्रकार.
3. उद्देश्य.
4. पूर्ववर्ती files से dependency.
5. Audit scope.
6. तीन Tests की योजना.
7. Risk report.

अगली फाइल का चुनाव केवल क्रम संख्या देखकर नहीं, वास्तविक dependency और integration आवश्यकता देखकर होगा।

# LOCK 23 — Dependency-first अगला कार्य

अगला निर्धारित Functional File:

P2:
android/app/src/main/assets/assets/js/tts/sanskrit-tts-engine.js

प्रकार: ADD.

उद्देश्य:
मौजूदा संरक्षित Sanskrit TTS Engine की Android local
Assets में byte-equivalent copy रखना, ताकि packaged
index.html की relative import dependency resolve हो सके।

पूर्व-Commit परीक्षण:
1. Root और packaged copy का SHA-256/content parity.
2. Node ES Module Syntax/Import validation.
3. मौजूदा TTS bundle के चार internal self-test suites
   और integration self-test का वास्तविक PASS.

जोखिम/सीमा:
यह केवल packaged Web Speech API TTS bundle है।
इससे Android Native TextToSpeech PCM synthesis या PCM access
अपने-आप उपलब्ध नहीं होगा। वास्तविक WebView/Android voice
availability का परीक्षण अलग से होगा।

P2 के सफल परीक्षण और Commit के बाद अगली फाइल:

P1:
android/app/src/main/assets/index.html

कार्य:
Android WebView का Local Entry Page.
इसके imports और WebViewAssetLoader path का परीक्षण होगा।

इसके बाद P3/P4 तथा Root Native/PCM modules को
उनकी वास्तविक dependencies के अनुसार क्रमशः जोड़ा जाएगा।

# LOCK 24 — Master Lock की प्राथमिकता

यह Master Lock सभी संबंधित tracker और protection rules
का एकीकृत संदर्भ है।

विशिष्ट नियमों में:
- index.html का सीमित अपवाद LOCK 6C से नियंत्रित होगा।
- Sanskrit TTS और AI validation workflow पूर्ण immutable रहेंगे।
- प्रत्येक Functional File का क्रम LOCK 8 से LOCK 14
  के अनुसार चलेगा।
- मूल 18 files की inventory LOCK 17 और source groups LOCK 18
  के अनुसार होंगे।
- Android packaging LOCK 19 के अनुसार होगा।
- अगली फाइल का dependency-first क्रम LOCK 23 के अनुसार होगा।

यदि किसी पुराने tracker में अगली file का क्रम इस Master Lock
से अलग हो, तो वास्तविक execution से पहले dependency audit होगा;
मौजूदा file को बिना अनुमति बदले नहीं जाएगा और Tracker status
अपडेट केवल अनुमत Tracker file में किया जाएगा।


# LOCK 25 — Merge और Evidence Gate (Native Bridge → JavaScript Bridge)

यह लॉक LOCK 8 से LOCK 14 तथा LOCK 9 के Integration नियमों के अतिरिक्त बाध्यकारी है।

## 25A. पहली फाइल की Merge शर्त

पहली prerequisite Functional File:
`android/app/src/main/java/com/swarsadhika/ai/NativeAudioBridge.kt`

अगली Functional File:
`assets/js/native/native-audio-bridge.js`

अगली JavaScript Bridge फाइल पर कोई ADD Commit तब तक निषिद्ध है जब तक Kotlin फाइल:

1. अपने Pull Request से सफलतापूर्वक `main` Branch में Merge न हो जाए।
2. Merge के बाद `main` से उसी exact path पर पुनः Fetch करके content और commit SHA सत्यापित न हो जाए।
3. वर्तमान `AndroidManifest.xml` के `MainActivity` entry और Android packaged local entry page से उसका वास्तविक संबंध प्रमाणित न हो जाए।
4. वास्तविक Android APK Build तथा Android WebView Runtime में Activity launch प्रमाणित न हो जाए।
5. Trusted Main Frame से `SwarSadhikaAndroid` तक वास्तविक WebMessage command/response round-trip सफल न हो जाए।
6. स्थानीय TTS synthesis, generated WAV की PCM संरचना और WebView के स्थानीय PCM resource path का प्रमाणित परीक्षण सफल न हो जाए। यदि डिवाइस पर कोई offline Hindi/Sanskrit Voice उपलब्ध न हो, तो संबंधित परीक्षण को लंबित माना जाएगा; अनुमान से PASS या capability घोषित नहीं होगी।
7. कम-से-कम तीन अलग उद्देश्य वाले सार्थक परीक्षण वास्तविक logs/results सहित PASS न हों और पहले से पहचानी गई गंभीर त्रुटियाँ ठीक न हो जाएँ।

केवल PR में Commit होना, PR का Open/Mergeable होना, Static Checks पास होना या Gradle `help/projects` सफल होना Merge एवं Runtime Integration का प्रमाण नहीं है। APK Build, Emulator/Device Runtime, Bridge Round-trip और PCM Audio परिणाम अलग-अलग दर्ज होंगे।

## 25B. अगली फाइल का Commit Gate

`assets/js/native/native-audio-bridge.js` को ऊपर के सभी प्रमाण पूरे होने और Kotlin PR के `main` में Merge होने के बाद ही सक्रिय किया जा सकता है।

उसके ADD Commit से पहले:

1. Kotlin Bridge के वास्तविक JSON command/response contract को merged `main` content से पुनः पढ़ा और सत्यापित किया जाएगा।
2. JavaScript module की API, imports/exports, error handling, request lifecycle, timeout/cancellation, message validation, PCM URL handling तथा Android WebView compatibility का source-level Audit पूरा होगा।
3. Android packaged entry page में उसकी वास्तविक loading/integration dependency उपलब्ध और सत्यापित होगी। यदि इसके लिए `android/app/src/main/assets/index.html` का स्वीकृत सीमित UPDATE आवश्यक हो, तो वह अलग single-file Commit होगा और P3 से पहले सफलतापूर्वक सत्यापित होगा। Root `index.html`, root Sanskrit TTS Engine और immutable workflow को नहीं बदला जाएगा।
4. कम-से-कम तीन सार्थक Tests वास्तविक परिणाम सहित PASS होंगे।
5. Integration, Security और Risk Report पूरी होगी।
6. उसके बाद ही केवल यही एक JavaScript Functional File ADD होगी; एक Commit में कोई दूसरी Functional File नहीं होगी।

## 25C. File Completion Gate — हर फाइल पर लागू

1. प्रत्येक सक्रिय फाइल का Audit, implementation, tests, risk closure, single-file Commit और post-Commit verification पूर्ण किए बिना अगली फाइल पर काम/Commit नहीं होगा।
2. किसी अधूरी फाइल को बाद की फाइल जोड़कर पूर्ण दिखाना निषिद्ध है।
3. अनुमान, कथित क्षमता, code presence, mock output या अप्रमाणित success को evidence नहीं माना जाएगा।
4. हर PASS के साथ वास्तविक Test command/result/log या सत्यापित GitHub evidence दर्ज होगा। जो परीक्षण चलाया नहीं गया, वह PENDING रहेगा।
5. Merge, CI, APK Build, App Runtime, Bridge Integration और वास्तविक Audio/PCM प्रमाण अलग-अलग दर्ज होंगे।
6. कोई आवश्यक Gate असफल या लंबित होने पर अगली Functional File का Commit रोक दिया जाएगा।

यह LOCK 25 इस क्रम के लिए स्पष्ट रोक-शर्त है: **पहले Kotlin Native Bridge का सफल Merge और प्रमाणित App Integration; उसके बाद ही JavaScript Native Audio Bridge का ADD Commit।**


---

# LOCK 26 — स्वचालित अपडेट, पूर्ण File Audit और वास्तविक App Integration Gate

यह LOCK 1–25, Protected Existing Files Lock, File Tracker तथा एक-Functional-File-per-Commit नियमों के अतिरिक्त बाध्यकारी है। यह सभी Functional Files के ADD और सभी अनुमत UPDATE पर लागू होगा।

## 26A. उपयोगकर्ता के फोन पर पुनः इंस्टॉल का रोक-नियम

1. उपयोगकर्ता को नया APK इंस्टॉल/पुराना App हटाकर पुनः इंस्टॉल करने के लिए तब तक नहीं कहा जाएगा जब तक सुरक्षित Automatic/In-App Update System विकसित, एकीकृत और वास्तविक Android Device पर परीक्षणित न हो जाए।
2. इस Gate के पूरा होने से पहले सामान्य विकास के लिए उपयोगकर्ता से बार-बार APK इंस्टॉल कराने का अनुरोध निषिद्ध है। आवश्यक परीक्षण उपलब्ध CI, emulator/instrumentation, source-level और developer-controlled validation से किए जाएँ; वास्तविक Device प्रमाण के बिना Device PASS नहीं लिखा जाएगा।
3. Update System को वास्तविक Main App में जुड़ा और उपयोगकर्ता के लिए उपलब्ध होना चाहिए। केवल updater file, GitHub workflow, release artifact, version endpoint या UI placeholder बनाना पर्याप्त नहीं है।
4. Asset/Web layer (HTML, CSS, JavaScript और स्वीकृत स्थानीय संसाधन) के updates ऐप के निजी storage में versioned packages के रूप में डाउनलोड, verify और activate किए जा सकें। लागू करने से पहले manifest, version compatibility, per-file/whole-package SHA-256 तथा cryptographic signature सत्यापित हों।
5. Update application atomic हो: नया package पूर्ण और सत्यापित होने से पहले active version न बदले। Activation असफल होने पर पिछले working version पर rollback हो। वर्तमान working assets का सुरक्षित fallback और offline launch बना रहे।
6. Update checker में network failure, timeout, interrupted download, low storage, corrupt archive, replay/downgrade attempt, incompatible version और signature/hash mismatch के लिए स्पष्ट, सुरक्षित behavior तथा उपयोगकर्ता को समझ आने वाला status हो।
7. Native Android/Kotlin code बदलने पर समान Application ID और स्थायी रूप से सुरक्षित release signing identity वाले versioned APK/App Bundle का Android-supported update path हो। Android के package-installer/user-consent नियमों को bypass नहीं किया जाएगा। इसे बिना उपयोगकर्ता की स्वीकृति के silent install का दावा नहीं किया जाएगा।
8. वर्तमान Debug APK signing key को स्थायी signing identity न माना जाए। स्थायी key migration की योजना, certificate continuity, versionCode, data backup/restore प्रभाव और rollback path जाँचे बिना मौजूदा App को uninstall करने या नए APK से बदलने का निर्देश नहीं दिया जाएगा।
9. Automatic/In-App Update System तभी **पूर्ण** माना जाएगा जब signed asset update, same-app native APK update route जहाँ आवश्यक हो, integrity checks, rollback, offline fallback, version compatibility और वास्तविक Device end-to-end परिणाम logs सहित सफल हों।
10. उपरोक्त सभी प्रमाण और डेटा-संरक्षण योजना के दस्तावेज़ीकृत होने के बाद ही उपयोगकर्ता को आवश्यक one-time bootstrap/migration install के लिए कहा जा सकता है। उसके बाद हर स्वीकृत update को उसी installed App तक पहुँचाने की व्यवस्था बनी रहनी चाहिए; अनावश्यक uninstall/reinstall नहीं कराया जाएगा।

## 26B. प्रत्येक ADD और UPDATE से पहले अनिवार्य सूक्ष्म Source Audit

हर नई Functional File ADD करने और हर अनुमत मौजूदा Functional File UPDATE करने से पहले उसी सक्रिय File तथा उसके प्रत्यक्ष/अप्रत्यक्ष dependencies का वर्तमान `main` source पर आधारित audit अनिवार्य होगा। कम-से-कम:

1. Exact path, file type, current blob SHA, ADD/UPDATE scope और संबंधित lock/protected-file स्थिति।
2. मौजूदा code, imports/exports, callers, load order, module registration और वास्तविक dependency graph।
3. Public API, JSON/WebMessage contracts, DOM selectors/events, Kotlin/Android APIs, browser/WebView APIs तथा input/output schemas।
4. Runtime/SDK/minSdk/targetSdk और dependency-version compatibility।
5. Initialization, lifecycle, concurrency, cancellation, timeout, error propagation, resource ownership और cleanup।
6. Text, Sanskrit original-text immutability, voice identity, audio/PCM format, byte length, sample rate, channel, buffer/chunk sequencing और data integrity जहाँ लागू हों।
7. Security: origin/main-frame restrictions, URI/file access, payload bounds, path traversal, signature/hash checks, storage isolation, permissions और update trust chain जहाँ लागू हो।
8. Offline behavior, network loss behavior और यह कि कोई mandatory cloud inference, paid remote model/service या remote runtime dependency तो नहीं आ रही।
9. Existing Main App के वास्तविक UI/lifecycle से integration path तथा पुराने behavior पर regression impact।
10. हर confirmed deficiency/error का correction plan; unresolved Critical/High risk पर commit रोकना।

Audit केवल syntax scan, file-name inspection, grep, stub या class presence नहीं होगा। संबंधित source code और वास्तविक callers पढ़ना अनिवार्य है। संरक्षित फाइलों को बदलने की अनुमति इस LOCK से नहीं मिलती; उनके लिए मौजूदा Protected Files Lock और अलग पूर्व अनुमति लागू रहेगी।

## 26C. Commit से पहले न्यूनतम तीन सार्थक सफल Tests

हर ADD/UPDATE के बाद और Commit से पहले कम-से-कम तीन अलग उद्देश्यों वाले संबंधित Tests वास्तविक परिणामों सहित PASS होने चाहिए:

1. **TEST 1 — Source/Contract/Compatibility:** syntax/parse, imports/exports, exact path, API/message contract, data schema, dependency और platform compatibility।
2. **TEST 2 — Functional/Boundary/Security:** उसी file की वास्तविक behavior testing—valid/invalid input, boundary sizes, error paths, cancellation/lifecycle, origin/permission/security अथवा audio/PCM correctness जहाँ लागू हो।
3. **TEST 3 — Main App Integration/Regression:** मौजूदा Swar-Sadhika Main App के वास्तविक call/load path से परीक्षण; यह साबित हो कि बदलाव वास्तविक App behavior या App-used capability देता है और पुराने आवश्यक कार्यों को नहीं तोड़ता।

अतिरिक्त नियम:

- तीनों Tests अलग उद्देश्य वाले हों; एक ही command के तीन समान assertions को तीन Tests नहीं गिना जाएगा।
- वास्तविक command, output, CI run/log या device/emulator evidence दर्ज होगा।
- Mock/stub-only test को native runtime, वास्तविक TTS, PCM, WebView, singing output या Device Integration PASS नहीं माना जाएगा।
- जिस device test को उपलब्ध साधनों से चलाया नहीं जा सकता, वह PENDING रहेगा; उसे सफल परीक्षण की जगह नहीं गिना जाएगा।
- Integration Test में वास्तविक Main App dependency/caller और runtime behavior का प्रमाण आवश्यक है। Disconnected, unused, dead-code, placeholder या केवल compile होने वाली file स्वीकार नहीं होगी।
- तीन आवश्यक Tests, audit और risk closure पूरे न हों तो Commit निषिद्ध है। सुविधा के लिए पहले Commit करके बाद में integration जोड़ना मना है।

## 26D. पूर्ण App Integration और एक-फाइल Commit Gate

1. हर ADD/UPDATE फाइल वास्तविक Main App में load/call/register हो और वास्तविक उपयोगकर्ता प्रवाह या App-used capability में प्रत्यक्ष योगदान करे।
2. किसी नई file को complete तभी माना जाएगा जब dependency path, caller, runtime ownership, failure handling, cleanup और App behavior tests प्रमाणित हों।
3. केवल build success, APK assembly, syntax success, mock output, documentation, UI label या GitHub Commit से integration/completion घोषित नहीं होगी।
4. एक समय में केवल एक Functional File सक्रिय होगी। एक Functional Commit में केवल वही एक अंतिम Repository File ADD या UPDATE होगी; tracker/governance जैसी अलग अनुमति-प्राप्त दस्तावेज़ी कार्रवाई को Functional File के Commit में नहीं मिलाया जाएगा।
5. हर Commit से पहले Audit Report, Risk Report, तीनों Tests के परिणाम और Integration Evidence दर्ज होंगे।
6. Commit के बाद exact Main/PR path, blob SHA, commit SHA, CI और regression status पुनः सत्यापित होंगे। PR में होना Main Merge नहीं है; CI PASS होना Device PASS नहीं है।
7. वर्तमान file या उसके required evidence अधूरे हों तो अगली Functional File पर न बढ़ा जाए। LOCK 25 के Native Kotlin → JavaScript Bridge runtime evidence gate तथा सभी पुराने locks यथावत लागू रहेंगे।
8. File Tracker में केवल प्रमाणित अवस्था लिखी जाएगी; Pending/Blocked/Failed परिणाम को PASS या complete में नहीं बदला जाएगा।

## 26E. अनिवार्य समापन मानदंड

किसी भी Functional File की रिपोर्ट में स्पष्ट रूप से ये परिणाम दिए जाएँ: exact path और ADD/UPDATE, source audit, dependencies, risk closure, TEST 1/2/3 वास्तविक परिणाम, Main App integration path, CI/commit evidence, device test स्थिति और अगली निर्धारित फाइल का path/type/purpose/entry condition।

Swar-Sadhika को पूर्ण तभी माना जाएगा जब मूल Sanskrit Text → वास्तविक स्थानीय Offline TTS → सुरक्षित वास्तविक PCM Transfer → सभी आवश्यक Speech-to-Singing DSP stages → अंतिम A Cappella Playback तथा सुरक्षित installed-App update workflow वास्तविक Android Device पर end-to-end प्रमाणित हों।

# अंतिम बाध्यकारी घोषणा

Swar-Sadhika की सफलता का मापदंड केवल 18 files, 4 package copies,
CI workflows या source groups पूरा करना नहीं है।

अंतिम लक्ष्य वास्तविक Android Device पर यह पूरी प्रक्रिया
सफलतापूर्वक चलाना है:

संस्कृत मूल पाठ
→ Offline Female TTS
→ वास्तविक PCM
→ Secure PCM Bridge
→ Pitch/Duration/Formant Processing
→ मधुर A Cappella Singing Output.

हर नई file का पूर्ववर्ती files के साथ Audit होगा।
LOCK 25 का Merge और Evidence Gate तथा LOCK 26 का Automatic Update, Full Audit, Three-Test और Main App Integration Gate अनिवार्य रहेगा।
वास्तविक Integration प्रमाणित होगा।
Risk Report बनेगी।
कम-से-कम 3 सार्थक Tests PASS होंगे।
एक Commit में केवल एक नई file ADD होगी।
प्रत्येक Commit के बाद अगली file का पूरा path और कार्य बताया जाएगा।

बिना प्रमाण किसी file, Engine, Processing Stage,
APK या पूरे App को पूर्ण घोषित नहीं किया जाएगा।

🔐 END OF MASTER DEVELOPMENT LOCK
