# SWAR-SADHIKA — OFFICIAL CONSOLIDATED MASTER DEVELOPMENT LOCK
## Native PCM Speech-to-Singing Engine + Android App Completion + Safe Installation

**संस्करण:** 2.0 — Consolidated Governance Edition
**तारीख:** 25 दिसंबर 2026
**लक्ष्य Repository:** shreevidyamatabhuvanesvari-gif/AI
**प्रस्तावित आधिकारिक पथ:** NATIVE_PCM_SPEECH_TO_SINGING_OFFICIAL_MASTER_LOCK_V2.md
**स्थिति:** नया ADD-only Governance दस्तावेज़; Main में Merge होने के बाद सक्रिय आधिकारिक समेकित संदर्भ।

### इस संस्करण की स्थिति और प्राथमिकता

1. यह दस्तावेज़ वर्तमान Main के Master Development Lock के LOCK 1–25 को उनके मौजूदा शब्दार्थ और बाध्यकारी प्रभाव सहित आधार बनाता है। LOCK 7A का सीमित Instrumentation Test UPDATE अपवाद भी सुरक्षित रखा गया है।
2. इसके बाद जोड़ा गया LOCK 26, पहले से अलग शाखा में उपलब्ध LOCK 26 ड्राफ्ट और विस्तारित Speech-to-Singing/Android Release नियमों का समेकित संस्करण है।
3. यह संस्करण पुराने Master Lock को overwrite या delete नहीं करता। यह एक नई Governance File के रूप में ADD होगा, क्योंकि मौजूदा Governance/Lock Files के लिए ADD-only नीति लागू है।
4. इस नए दस्तावेज़ के Main में Merge होने के बाद, इसी को LOCK 1–26 के लिए canonical consolidated reference माना जाएगा। पुराना Master Lock और पुराना LOCK 26 draft ऐतिहासिक संदर्भ रहेंगे; उनकी अलग-अलग असंगत अगली-फाइल सूचनाएँ स्वतः सक्रिय नहीं होंगी।
5. पुराने LOCK 1–25, Protected Files Lock, LOCK 7A, LOCK 25 और अन्य कठोर सुरक्षा प्रतिबंधों को यह दस्तावेज़ कमजोर नहीं करता। यदि किसी सामान्य नए प्रावधान और पुराने अधिक कठोर संरक्षण नियम में टकराव हो, तो Protected Files Lock और अधिक कठोर मौजूदा प्रतिबंध लागू होंगे।
6. LOCK 26 सभी Functional ADD और केवल स्पष्ट रूप से अनुमत UPDATE पर लागू होगा। यह किसी संरक्षित फाइल में बदलाव की नई अनुमति नहीं देता।
7. कोई भी File, Engine, APK या App केवल दस्तावेज़ में नियम लिख देने से पूर्ण नहीं माना जाएगा। हर उपलब्धि के लिए संबंधित वास्तविक स्रोत, Test, CI, Runtime और Device Evidence आवश्यक है।

---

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

### LOCK 7A — केवल स्थायी Android Instrumentation Test File का सीमित UPDATE अपवाद

यह अपवाद केवल निम्न सटीक path पर लागू होगा:
`android/app/src/androidTest/java/com/swarsadhika/ai/NativeBridgeInstrumentedTest.kt`

1. इस फाइल को केवल तभी UPDATE किया जा सकता है जब वास्तविक Emulator/Device Runtime Report किसी reproducible test defect को प्रमाणित करे—जैसे asynchronous initialization race, stale snapshot assertion, test harness timing या गलत test expectation। केवल test fail होना production defect का प्रमाण नहीं माना जाएगा।
2. हर UPDATE से पहले exact failing assertion, संबंधित production contract, report/log evidence, न्यूनतम diff और regression risk का source audit किया जाएगा।
3. इस अपवाद से कोई production Functional File, Kotlin Native Bridge, HTML, TTS Engine, Gradle/Manifest या कोई दूसरी Test/Governance File UPDATE करने की अनुमति नहीं मिलती।
4. परीक्षण कमजोर करना, assertion हटाना, timeout को असीमित करना, test skip/assumption जोड़कर failure छिपाना या केवल CI green करने के लिए behavior बदलना निषिद्ध है।
5. संशोधित test को कम-से-कम तीन अलग सार्थक Runtime Tests सहित वास्तविक Android Emulator पर चलाया जाएगा; सभी आवश्यक tests PASS हों और XML/log evidence सुरक्षित हो।
6. UPDATE एक अलग Commit में केवल इसी एक Test File पर होगा। Post-commit CI/Emulator पुनः चलाकर स्थायी Repository File से PASS सत्यापित किए बिना इसे पूर्ण नहीं माना जाएगा।
7. यह अपवाद इस Test File के सीमित maintenance तक है; LOCK 25 के Native TTS/WebMessage/PCM gates, one-file-per-commit नियम और हर दूसरी Functional File की ADD-only सुरक्षा अपरिवर्तित रहेंगे।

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


# LOCK 26 — Safe Updates, Full Source Audit, DSP Correctness, App Integration and Android Completion

यह LOCK 1–25, LOCK 7A, LOCK 25, Protected Existing Files Lock और वर्तमान File Tracker के अतिरिक्त बाध्यकारी है। यह सभी Functional Files के ADD तथा केवल अनुमत Functional Files के UPDATE पर लागू होगा।

## 26A. उपयोगकर्ता के मोबाइल पर अनावश्यक Reinstall रोकना और सुरक्षित Update System

1. विकास के दौरान उपयोगकर्ता से बार-बार APK डाउनलोड, Install या पुराने App को Uninstall करने का अनुरोध नहीं किया जाएगा।
2. सामान्य विकास और Regression के लिए पहले Source Audit, Automated Tests, GitHub CI, Android Emulator/Instrumentation और Developer-controlled validation का उपयोग किया जाएगा। वास्तविक Android Device Test उपलब्ध न होने पर Device Status PENDING रहेगा; उसे PASS नहीं लिखा जाएगा।
3. उपयोगकर्ता के लिए कोई Release/Update तभी प्रस्तावित होगा जब उस Release का उद्देश्य, बदलाव, Version, Signing Identity, Data Impact और Rollback योजना स्पष्ट हो।
4. Asset/Web Layer (HTML, CSS, JavaScript तथा अनुमत स्थानीय संसाधन) के Updates App के निजी Storage में Versioned Packages के रूप में Download, Verify और Activate किए जा सकें। Package में Manifest, Version Compatibility, Per-file SHA-256 और Whole-package SHA-256 अनिवार्य होंगे। Trust Model के अनुसार cryptographic signature भी Verify होगी; केवल स्वयं डाउनलोड किए गए Hash को Authenticity का प्रमाण नहीं माना जाएगा।
5. Asset Update Atomic होगा। नया Package पूर्ण और सत्यापित हुए बिना Active Version नहीं बदलेगा। Activation असफल होने पर पिछले Working Version पर Rollback होगा। App का सुरक्षित Local Fallback और Offline Launch बना रहेगा।
6. Update System को Network Failure, Timeout, Interrupted Download, Low Storage, Corrupt Archive, Invalid Signature, Hash Mismatch, Replay/Downgrade, Incompatible Version और अपर्याप्त Permissions के लिए सुरक्षित व्यवहार देना होगा।
7. Native Android/Kotlin Code बदलने पर समान Application ID और स्थायी Release Signing Identity के साथ नया Versioned APK/App Bundle तथा Android-supported update path आवश्यक होगा। Android Package Installer और OS की User Consent शर्तों को Bypass नहीं किया जाएगा; Silent Install का दावा निषिद्ध है।
8. वर्तमान Debug APK Signing Key को स्थायी Release Key नहीं माना जाएगा। Release Key, Certificate Continuity, versionCode, applicationId, Data Migration/Backup और Rollback Path की पुष्टि के बिना मौजूदा App को Uninstall या Replace करने का निर्देश नहीं दिया जाएगा।
9. पहली बार का Bootstrap/One-time Migration Install केवल तब प्रस्तावित होगा जब उपयोगकर्ता के लिए तैयार Release APK, उसका Signature/Hash, सुरक्षित Data Plan और अगला Update Path जाँचा गया हो। उसके बाद अनावश्यक बार-बार Reinstall नहीं कराया जाएगा।
10. Automatic/In-App Update System को पूर्ण तभी माना जाएगा जब signed/versioned asset update, आवश्यक native APK update flow, integrity checks, atomic activation, rollback, offline fallback, version compatibility और वास्तविक Android Device End-to-End Evidence उपलब्ध हों।
11. Updater File, GitHub Workflow, Release Artifact, Version Endpoint या UI Placeholder अपने-आप Update System का प्रमाण नहीं होंगे। Update सुविधा Main App में वास्तविक रूप से जुड़ी और उपयोगकर्ता के लिए कार्यशील होनी चाहिए।

## 26B. प्रत्येक ADD और अनुमत UPDATE से पहले सूक्ष्म Source Audit

हर नई Functional File ADD करने और हर अनुमत मौजूदा Functional File UPDATE करने से पहले उसी File तथा उसके प्रत्यक्ष/अप्रत्यक्ष Dependencies का वर्तमान Main Source पर आधारित Audit अनिवार्य होगा।

Audit में कम-से-कम:

1. Exact Repository Path, File Type, ADD/UPDATE Scope, वर्तमान Blob SHA और संबंधित Lock/Protected-file स्थिति।
2. पूरा मौजूदा Source Code, Imports/Exports, Callers, Load Order, Module Registration और वास्तविक Dependency Graph।
3. Public API, JSON/WebMessage Contracts, DOM Selectors/Events, Kotlin/Android APIs, Browser/WebView APIs तथा Input/Output Schemas।
4. Runtime, SDK, minSdk, targetSdk और Dependency-version Compatibility।
5. Initialization, Lifecycle, Concurrency, Cancellation, Timeout, Error Propagation, Resource Ownership और Cleanup।
6. Text, Sanskrit Original-text Immutability, Voice Identity, Audio/PCM Format, Byte Length, Sample Rate, Channels, Buffer/Chunk Sequencing और Data Integrity जहाँ लागू हों।
7. Security: Origin/Main-frame restrictions, URI/File Access, Payload Bounds, Path Traversal, Signature/Hash Verification, Storage Isolation, Permissions और Update Trust Chain जहाँ लागू हों।
8. Offline तथा Network-loss Behaviour; कोई Mandatory Cloud Inference, Paid Remote Model/Service या Remote Runtime Dependency तो नहीं आ रही।
9. Existing Main App के वास्तविक UI/Lifecycle से Integration Path तथा पुराने Behaviour पर Regression Impact।
10. सभी Confirmed Deficiencies/Errors की सूची, प्रत्येक का Correction Plan और Verification Method।

Audit केवल Syntax Scan, Filename Inspection, Grep, Stub, Mock या Class/API Presence नहीं होगा। संबंधित Source Code और वास्तविक Callers पढ़ना आवश्यक है। संरक्षित फाइलों को बदलने की अनुमति इस LOCK से नहीं मिलती; उनके लिए मौजूदा Protected Files Lock और लागू पूर्व-अनुमति प्रक्रिया ही मान्य होगी।

Unresolved Critical/High Risk, अज्ञात Dependency या अप्रमाणित Integration Path रहने पर Commit रोक दिया जाएगा।

## 26C. मौजूदा फाइलों की सुरक्षा और UPDATE की सीमित अनुमति

1. सभी मौजूदा Functional Files Default रूप से Immutable/ADD-only संरक्षित रहेंगी।
2. किसी मौजूदा Functional File को UPDATE, REPLACE, OVERWRITE या DELETE तभी किया जा सकता है जब उसका सटीक path पहले से लागू Lock में अनुमत हो या उस File के लिए अलग, स्पष्ट User Approval तथा आवश्यक Governance Approval दर्ज हो।
3. निम्न मौजूदा नियम अपरिवर्तित रहेंगे:
   - assets/js/tts/sanskrit-tts-engine.js पूर्ण Immutable है।
   - .github/workflows/ai-app-validation.yml पूर्ण Immutable है।
   - Root index.html Default Immutable है; LOCK 6C के वास्तविक Blocker/Completion Gate और User Approval के बिना UPDATE नहीं होगा।
   - NATIVE_PCM_SPEECH_TO_SINGING_FILE_TRACKER.md केवल प्रमाणित Status, SHA, Test, Commit और अगली File दर्ज करने के लिए UPDATE किया जा सकता है।
   - android/app/src/androidTest/java/com/swarsadhika/ai/NativeBridgeInstrumentedTest.kt पर केवल LOCK 7A का संकीर्ण Test-maintenance UPDATE अपवाद लागू होगा।
4. Android Packaged Entry HTML में कोई बदलाव भी स्वतः अनुमत नहीं है। लागू Protected Files/Packaging Lock, सटीक Blocker, न्यूनतम Diff, पूर्व-अनुमति और अलग Single-file Commit की सभी शर्तें लागू रहेंगी।
5. NativeAudioBridge.kt, AndroidManifest.xml, build.gradle.kts, Gradle Wrapper और अन्य मौजूदा Functional Files को इस LOCK से सामान्य UPDATE अनुमति नहीं मिलती।
6. यदि पुराने Functional Code में दोष मिले तो पहले Compatibility Layer, Adapter या नई ADD-only File की व्यवहार्यता जाँची जाएगी। UPDATE अपरिहार्य होने पर कारण, Reproduction Evidence, exact Diff, Test Plan और Risk Report के साथ अलग पूर्व-अनुमति ली जाएगी।
7. एक File के लिए मिली अनुमति दूसरी File या भविष्य के बदलावों की स्वतः अनुमति नहीं होगी।
8. Governance/Lock File भी नई होने पर ADD-only और One-file-per-commit नियम का पालन करेगी। पुराने Master Lock को इस Commit में Overwrite नहीं किया जाएगा।

## 26D. Commit से पहले न्यूनतम तीन अलग और सार्थक सफल Tests

हर Functional ADD या अनुमत UPDATE के बाद और Commit से पहले कम-से-कम तीन अलग उद्देश्य वाले संबंधित Tests वास्तविक परिणाम सहित PASS होने चाहिए:

**TEST 1 — Source / Syntax / Contract / Compatibility**
- Syntax और Parse।
- Imports/Exports तथा Module Loading।
- Exact File Path और अपेक्षित Exports।
- API, JSON/WebMessage और Data Contract।
- Dependency तथा Android/Browser Platform Compatibility।

**TEST 2 — Functional / Boundary / Security**
- उसी File का वास्तविक Behaviour।
- Valid/Invalid Inputs तथा Boundary Sizes।
- Error Paths, Timeout, Cancellation और Lifecycle।
- Security/Origin/Permission जहाँ लागू हो।
- PCM/Audio Correctness जहाँ लागू हो।

**TEST 3 — Main App Integration / Regression**
- मौजूदा Swar-Sadhika Main App के वास्तविक Call/Load Path से परीक्षण।
- वास्तविक Caller, Module Registration और Runtime Ownership।
- App-used Capability में प्रत्यक्ष योगदान।
- आवश्यक पुराने Behaviour का Regression Test।

अतिरिक्त बाध्यकारी शर्तें:

1. तीनों Tests अलग उद्देश्य वाले होंगे। एक ही Command के तीन लगभग समान Assertions को तीन स्वतंत्र Tests नहीं माना जाएगा।
2. वास्तविक Test Command, Output, CI Run/Log या Device/Emulator Evidence दर्ज होगा।
3. Mock/Stub-only Test को Native Runtime, वास्तविक TTS, PCM, WebView, Singing Output या Device Integration PASS नहीं माना जाएगा।
4. जिस Device Test को उपलब्ध साधनों से नहीं चलाया गया, वह PENDING रहेगा और उसकी अनुपस्थिति स्पष्ट होगी।
5. असफल Test छिपाना, Assertion हटाना, Test Skip/Assumption से आवश्यक Failure दबाना, Timeout असीमित करना या केवल CI Green करने के लिए Test कमजोर करना निषिद्ध है।
6. आवश्यक Tests, Audit और Risk Closure पूरे न हों तो Commit निषिद्ध है।

## 26E. Main App Integration और One-Functional-File Commit Gate

1. प्रत्येक ADD/UPDATE File वास्तविक Main App में Load/Call/Register हो और वास्तविक User Flow या App-used Capability में प्रत्यक्ष योगदान दे।
2. Dependency Path, Caller, Load Order, Runtime Ownership, Failure Handling, Cleanup और App Behaviour प्रमाणित होंगे।
3. Disconnected, Unused, Dead-code, Placeholder, Duplicate या केवल Compile होने वाली File स्वीकार नहीं होगी।
4. एक समय में केवल एक Functional File सक्रिय होगी। एक Functional Commit में केवल वही एक अंतिम Repository File ADD या अनुमत UPDATE होगी।
5. Tracker/Governance Status Update अलग Commit में होगा; उसे Functional File Commit के साथ नहीं मिलाया जाएगा।
6. हर Commit से पहले Audit Report, Risk Report, तीनों Tests और Integration Evidence दर्ज होंगे।
7. Commit के बाद Exact Path, Content, Blob SHA, Commit SHA, CI और Regression Status पुनः Verify होंगे।
8. PR में Commit होना Main में Merge होना नहीं है। PR Open/Mergeable या CI Green होना Runtime/Device PASS नहीं है।
9. वर्तमान File या उसके Required Evidence अधूरे हों तो अगली Functional File सक्रिय/Commit नहीं होगी।
10. LOCK 25 का Native Kotlin Bridge Merge और Evidence Gate अपरिवर्तित रहेगा। JavaScript Native Bridge उस Gate के पूर्ण होने के बाद ही जोड़ी जा सकेगी।
11. File Tracker में Pending/Blocked/Failed को PASS/Complete में परिवर्तित करना निषिद्ध है।

## 26F. वास्तविक Speech-to-Singing Architecture और Data Flow

अंतिम Audio Pipeline वास्तविक Audio Data पर निम्न क्रम में कार्य करेगी:

Sanskrit Original Text
→ Sanskrit Pronunciation Analysis
→ Local Offline TTS
→ Real Audio / PCM Generation
→ PCM Audio Bridge
→ PCM Input Validation
→ Audio Format Normalization
→ Pitch Processing
→ Duration / Time-Stretch Processing
→ Formant Processing
→ Final PCM Output Controller
→ A Cappella Playback

1. यह परियोजना वास्तविक Speech-to-Singing Conversion है; केवल Speech Reader, सामान्य TTS Player, Pitch Changer, Voice Cloner या UI Demo बनाना लक्ष्य पूरा नहीं करता।
2. प्रत्येक Stage का स्पष्ट Input, Output, Contract, Failure Behaviour और स्वतंत्र Test होगा।
3. कोई Stage केवल नाम, Class, API, Placeholder, Mock Data या Demo PCM के आधार पर पूर्ण नहीं होगी।
4. Final Engine का नियोजित Path:
   assets/js/native/pcm-speech-to-singing-engine.js
5. इसमें चार मूल Processing Modules का कार्य समेकित होगा:
   - pcm-pitch-processor.js
   - pcm-duration-processor.js
   - pcm-formant-processor.js
   - pcm-output-controller.js
6. Modules का समेकन वास्तविक Functionality और Integration का प्रमाण होने पर ही स्वीकार होगा।
7. यदि कोई प्रस्तावित DSP तकनीक लक्ष्य Audio Quality नहीं दे पाती, तो उस कमी को स्पष्ट किया जाएगा; केवल Module जोड़कर पूर्णता घोषित नहीं होगी।

## 26G. Pitch, Duration और Formant की वास्तविक DSP शुद्धता

1. Pitch Processing वास्तविक Audio Samples पर कार्य करेगा।
2. केवल पूरे Audio का Pitch ऊपर/नीचे करना Singing Conversion नहीं माना जाएगा।
3. Singing के लिए स्पष्ट Pitch Contour, Note/Chant Pattern, Syllable Timing और आवश्यक Pitch Transitions का Processing Model होना चाहिए।
4. Pitch और Duration Processing के प्रभाव अलग-अलग मापे जाएँगे।
5. Duration/Time-Stretch करते समय अनपेक्षित Pitch Change स्वीकार्य नहीं होगा।
6. केवल Playback Sample Rate बदलकर Time-Stretch का दावा निषिद्ध है।
7. Formant Processing वास्तविक Spectral/Vocal Resonance Behaviour पर कार्य करेगा; केवल Equalizer या Pitch Shift को Formant Processing नहीं कहा जाएगा।
8. Pitch, Duration और Formant परस्पर अनपेक्षित नुकसान न पहुँचाएँ; Combined Pipeline Test भी होगा।
9. हर DSP Stage के लिए अलग Input/Output Signal Tests और Boundary Tests होंगे।
10. वास्तविक Native TTS PCM पर सभी Processing Stages चलेंगी।
11. Audio Processing अनावश्यक रूप से UI/Main Thread को Block नहीं करेगी। यदि Worker/AudioWorklet/Native Processing चुना जाए तो उपलब्ध Platform Support और वास्तविक Compatibility पहले प्रमाणित होगी।
12. कोई भी तकनीकी विधि Natural Singing, Female Voice या उच्चारण-शुद्धता का दावा केवल Algorithm Name से नहीं कर सकती; अंतिम Audio Measurement और Device Listening आवश्यक हैं।

## 26H. PCM Format, Transfer और Audio Data Integrity

1. PCM का Sample Rate, Channel Count, Bit Depth, Encoding, Frame Count और Byte Length स्पष्ट होंगे।
2. Input में Empty, NaN, Infinity, Corrupt, Truncated, Invalid Header या Format-mismatched Data अस्वीकार होगा।
3. WAV/PCM Header, Chunk Boundaries, Declared RIFF Size और वास्तविक File Length का पूर्ण मिलान होगा; Byte Rate, Block Align, Data Chunk और Frame Alignment जहाँ लागू हों Verify होंगे।
4. Processing के लिए Canonical Internal Format परिभाषित होगा; Conversion/Resampling होने पर उसकी Method और Quality Test दर्ज होंगे।
5. किसी Stage में Samples की गलत व्याख्या, Clipping या अनावश्यक Data Loss नहीं होगा।
6. PCM Transfer में Bounded Chunks, Sequence Number, Total Length, Format Metadata और Integrity Verification अनिवार्य होंगे।
7. Missing, Duplicate, Out-of-order, Oversized या Corrupt Chunk मिलने पर Transfer सफल घोषित नहीं होगा।
8. Cancellation, Timeout, Backpressure, Cache Limits और Resource Cleanup का वास्तविक परीक्षण होगा।
9. Processed PCM Output वैध Format में होगा और Playback Controller उसी Format को सही ढंग से समझेगा।
10. Demo PCM या Mocked Bytes से वास्तविक PCM Integration प्रमाणित नहीं होगी।

## 26I. Sanskrit Original Text और Pronunciation Preservation

1. उपयोगकर्ता का Original Sanskrit Text Immutable रहेगा।
2. अक्षर, मात्रा, अनुस्वार, विसर्ग, चंद्रबिंदु और संयुक्ताक्षर नहीं बदलेंगे।
3. मूल पाठ में अतिरिक्त Spaces, Separators या Artificial Splits नहीं जोड़े जाएँगे।
4. G2P, Compiler, TTS Adapter, PCM Bridge और Singing Engine मूल पाठ को अपनी सुविधा के अनुसार Rewrite/Normalize नहीं करेंगे।
5. Pronunciation Metadata या अलग Processing Representation केवल तभी बनेगी जब मूल पाठ अलग और अक्षरशः सुरक्षित रहे।
6. जहाँ आवश्यक हो, Original Text और Audio Timeline के बीच Source Index Mapping सुरक्षित होगी।
7. Original Text Preservation का स्वतंत्र Test होगा।
8. संयुक्ताक्षरों/व्यंजन-समूहों का कोई अक्षर लुप्त, बदला या गलत क्रम में उच्चरित नहीं होना चाहिए।
9. Engine सभी संस्कृत मंत्र, स्तोत्र, सूक्त, श्लोक और वैदिक/लौकिक पाठों के लिए सामान्यीकृत नियम अपनाएगा।
10. किसी एक Stotra के लिए Hard-coded Exceptions पर Universal Engine निर्भर नहीं होगा।
11. अशुद्ध उच्चारण की शिकायत को संबंधित सक्रिय Sanskrit Audio Pipeline का Defect माना जाएगा और पूर्ण संबंधित Audit कराया जाएगा।
12. श्रवण-परीक्षण में शब्द-बोध और संयुक्ताक्षर की स्पष्टता दर्ज होगी।

## 26J. केवल सत्यापित Offline Female Voice

1. लक्ष्य वास्तविक, मधुर और श्रवण-परीक्षित स्त्री-स्वर है।
2. Male Voice को Female Voice घोषित करना निषिद्ध है।
3. केवल Pitch बढ़ाकर Female Voice होने का दावा निषिद्ध है।
4. localService=true या Network Required=false अपने-आप Female Voice का प्रमाण नहीं है।
5. Voice की वास्तविक पहचान, भाषा, Device पर उपलब्धता, स्थानीय/Offline स्थिति और Output Behaviour जाँचे जाएँगे।
6. Android Device पर Voice का वास्तविक श्रवण-परीक्षण आवश्यक है।
7. Voice Provider/Gender अज्ञात हो तो Engine अनुमान से Female घोषित नहीं करेगा।
8. Device पर सत्यापित Offline Female Voice उपलब्ध न हो तो स्पष्ट Capability Failure/PENDING देगा; Male या Unknown Voice से चुपचाप प्रतिस्थापन नहीं होगा।
9. Network-required Voice और Mandatory Remote TTS स्वीकार नहीं होंगे।
10. Voice Identity, Language, Offline Availability और Perceived Audio Quality अलग-अलग दर्ज होंगे।
11. किसी मित्र/अन्य व्यक्ति की Voice Recording का उपयोग आवश्यक अनुमति, Provenance और Scope के अनुरूप होगा; उपयोगकर्ता की अनुमति के बिना नई Voice Sample Collection/Sharing नहीं होगी।
12. Buzzer-जैसी ध्वनि, अस्वाभाविक स्वर या अत्यधिक Distortion को अंतिम Voice Quality नहीं माना जाएगा।

## 26K. Audio Quality और Playback Acceptance

हर Processed Output पर कम-से-कम:

1. PCM Format और Valid Sample Rate/Channel Layout।
2. Pitch Contour तथा Pitch Transition।
3. Duration/Timing और Syllable Alignment।
4. Formant/Spectral Behaviour।
5. Peak Level और Clipping।
6. Distortion और Noise।
7. Audio Continuity तथा Boundary Discontinuity।
8. Silence, Dropouts और Buffer Underrun।
9. Sanskrit Intelligibility और संयुक्ताक्षर स्पष्टता।
10. Voice Naturalness और मधुरता।
11. A Cappella Output—बिना अनचाहे Accompaniment।
12. Play/Pause/Resume/Stop और Resource Cleanup।

स्वीकृति से पहले प्रत्येक Quantitative Metric के लिए Test Method, Threshold और तकनीकी कारण लिखे जाएँगे। Threshold बिना कारण मनमाने ढंग से नहीं चुना जाएगा। श्रवण-परीक्षण का परिणाम भी अलग दर्ज होगा। असफल Audio को केवल “चल रहा है” कहकर PASS नहीं किया जाएगा।

## 26L. Android / Browser / WebView Integration और Security

1. सभी आवश्यक JavaScript Modules वास्तविक Main App द्वारा Load/Call/Register होंगे।
2. Module Registration, Initialization Order और Lifecycle स्पष्ट होंगे।
3. Kotlin Native Bridge और JavaScript Bridge के JSON/WebMessage Contracts समान तथा Versioned होंगे।
4. WebMessage केवल स्वीकृत Trusted Origin और Main Frame से स्वीकार होगा।
5. Message Type, Request ID, Payload Size, Schema और Response Correlation Verify होंगे।
6. Timeout, Duplicate Request, Unknown Command, Stale Reply और WebView Destroyed अवस्था सुरक्षित रूप से Handle होंगी।
7. File/Content Access अनावश्यक रूप से सक्षम नहीं होंगे; External Navigation तथा Untrusted URI नियंत्रित होंगे।
8. Cleartext Traffic, अनावश्यक Permissions और External Runtime Dependencies सक्षम नहीं की जाएँगी।
9. Android WebView और Android Chrome के उपलब्ध APIs की वास्तविक Compatibility जाँची जाएगी; दोनों को स्वतः समान नहीं माना जाएगा।
10. Pause, Resume, Background, Stop, Activity Recreation और Destruction के दौरान Audio/TTS/PCM Resources सही ढंग से बंद होंगे।
11. Browser-only और Android Native Modes में unsupported capability का स्पष्ट और non-breaking व्यवहार होगा।
12. कोई Mandatory External AI API, Cloud Inference, Paid Voice Conversion या Mandatory Remote Backend नहीं होगा।
13. Debug Logs में निजी Sanskrit Text, Voice Data या संवेदनशील User Data अनावश्यक रूप से नहीं रखा जाएगा।

## 26M. Android Package और Root/Packaged Asset Parity

1. Root Source और Android Packaged Copies के Content/Bytes समान होंगे, जब तक किसी स्पष्ट रूप से अनुमत Packaging Transformation का दस्तावेजीकृत कारण न हो।
2. प्रत्येक Packaged Copy के लिए SHA-256/Byte-parity Test होगा।
3. सभी Relative Import Paths वास्तविक APK में Resolve होंगे।
4. WebViewAssetLoader के Entry URL और Resource URL की वास्तविक जाँच होगी।
5. आवश्यक Local Assets APK में उपस्थित होंगे।
6. Packaged Copy का केवल मौजूद होना Integration का प्रमाण नहीं होगा।
7. Root Sanskrit TTS Source Immutable रहेगा।
8. Android Packaged TTS Copy संरक्षित Root Source की Byte-equivalent Copy होगी।
9. Root Native Bridge और Singing Engine बनने के बाद उनकी Android Packaged Copies अलग-अलग ADD होंगी।
10. हर Package Copy का अपना Source Audit, Parity Test, Integration Test और Single-file Commit होगा।
11. किसी Root File या Packaged File को चुपचाप अलग-अलग संस्करणों पर नहीं रखा जाएगा; Version/Hash Mismatch पर Build/Release रोक दिया जाएगा।

## 26N. Android APK Build, Signature, Installation और Release

उपयोगकर्ता के लिए APK Release तभी तैयार माना जाएगा जब सभी लागू शर्तें प्रमाणित हों:

1. Android SDK Compilation सफल हो।
2. assembleDebug या Release Build सफल हो।
3. APK File वास्तव में बने और non-empty हो।
4. APK Signature और Certificate Details Verify हों।
5. Application ID सही हो।
6. Version Code/Name और Minimum SDK Compatibility सही हों।
7. Release Signing Identity स्थायी और सुरक्षित हो।
8. APK SHA-256 दर्ज हो।
9. APK वास्तविक Android Emulator में Install/Launch हो।
10. APK वास्तविक Android Device पर Install/Launch हो; वास्तविक Device Test अनुपलब्ध हो तो Device Status PENDING रहेगा।
11. OS Package Installer की आवश्यक User Consent प्रक्रिया सफल हो।
12. App Local Assets से Launch हो और बिना Internet के Cold Start करे।
13. आवश्यक Modules/Assets सफलतापूर्वक Load हों।
14. वास्तविक TTS, Female Voice Availability और PCM Bridge के प्रमाण हों।
15. सभी DSP Stages वास्तविक PCM पर कार्य करें।
16. Final A Cappella Playback सफल हो।
17. Play/Pause/Resume/Stop और App Background/Foreground व्यवहार सफल हो।
18. App बंद करके पुनः खोलने पर आवश्यक Data और Runtime सुरक्षित रहें।
19. Update/Upgrade पर उपयोगकर्ता का आवश्यक Data सुरक्षित रहे।
20. पुराने Version से नए Version में Upgrade और Rollback जाँचे जाएँ।
21. Release APK/Artifact का Hash, Signature, Version और Build Evidence सुरक्षित हो।
22. Installation, Launch और वास्तविक Singing Playback की रिपोर्ट दर्ज हो।

GitHub Actions Green होने से APK Installed या वास्तविक फोन पर Working घोषित नहीं होगा।

## 26O. Evidence की अलग-अलग श्रेणियाँ

निम्न प्रमाण एक-दूसरे के विकल्प नहीं होंगे और रिपोर्ट में अलग दर्ज होंगे:

1. Static Analysis।
2. Syntax Validation।
3. Unit Test।
4. Mock/Stub Test।
5. API/Contract Test।
6. DSP Signal Test।
7. Gradle Configuration Test।
8. Android SDK Compilation।
9. APK Assembly।
10. APK Signature Validation।
11. APK Installation।
12. Emulator Runtime।
13. Real Android Device Runtime।
14. Offline/Network-disabled Runtime।
15. Real Native TTS और PCM Test।
16. Processed Singing Audio Test।
17. Sanskrit Pronunciation/Intelligibility Test।
18. Female Voice Listening Test।
19. A Cappella Playback Test।
20. In-App Asset Update Test।
21. Native APK Upgrade Test।
22. Rollback/Data Preservation Test।

जिस स्तर का परीक्षण नहीं हुआ, वह PENDING रहेगा। किसी निचले स्तर का PASS ऊपरी स्तर का प्रमाण नहीं बनेगा।

## 26P. Risk Report और Commit Stop Rule

प्रत्येक Functional File के लिए Commit से पहले Risk Report अनिवार्य होगी। हर Risk में:

- Risk Name।
- Severity: Critical / High / Medium / Low।
- Technical Cause।
- Potential Impact।
- Mitigation।
- Residual Risk।
- Integration Effect।
- Regression Effect।

Unresolved Critical/High Risk पर Commit/Next-file progression रोक दी जाएगी। Medium/Low Risk को भी बिना दर्ज किए छोड़ा नहीं जाएगा; उसका स्वीकार/निवारण कारण स्पष्ट होगा।

## 26Q. Commit के बाद रिपोर्ट, Tracker और अगली File

हर Functional Commit के बाद रिपोर्ट में:

1. Exact File Path।
2. ADD या अनुमत UPDATE।
3. उद्देश्य और Scope।
4. Source Audit Summary।
5. Imports/Exports और Dependencies।
6. वास्तविक Main App Integration Path।
7. TEST 1 का Command और Result।
8. TEST 2 का Command और Result।
9. TEST 3 का Command और Result।
10. Risk Report और Closure।
11. Commit SHA।
12. File Blob SHA।
13. PR/Main स्थिति।
14. CI Run और Logs।
15. Runtime/Emulator Test Status।
16. Real Device Test Status।
17. वास्तविक Audio/Voice Evidence जहाँ लागू हो।
18. Pending Defects और सीमाएँ।
19. अगली File का Exact Repository Path।

File Tracker में केवल सत्यापित जानकारी दर्ज होगी। PR Branch, Main Merge, CI, APK Build, Emulator और Device की स्थिति अलग-अलग रखी जाएगी।

हर रिपोर्ट के अंत में यह शीर्षक अनिवार्य होगा:

"अब आगे क्या करना है?"

इसके नीचे अगली File का पूरा Path, ADD/UPDATE प्रकार, उद्देश्य, Dependencies, Audit Scope, तीन Tests और अगली कार्रवाई की Entry Conditions बताई जाएँगी।

## 26R. अंतिम App Completion Gate

Swar-Sadhika को पूर्ण तभी घोषित किया जाएगा जब सभी लागू शर्तें वास्तविक प्रमाण सहित पूरी हों:

A. Sanskrit Original Text अक्षरशः सुरक्षित हो।

B. वास्तविक Local Offline TTS कार्य करे।

C. सत्यापित Offline Female Voice उपलब्ध हो; अन्यथा स्पष्ट Device-specific limitation दर्ज हो और Female-voice acceptance अधूरी मानी जाए।

D. वास्तविक PCM प्राप्त हो।

E. Native और JavaScript Bridge Integration सफल हो।

F. PCM Validation/Transfer सफल हो।

G. Pitch Processing पास हो।

H. Duration/Time-Stretch Processing पास हो।

I. Formant Processing पास हो।

J. Final PCM Output Validation और Continuity पास हो।

K. वास्तविक Processed Singing Audio बने।

L. मधुर A Cappella Playback सफल हो।

M. Play/Pause/Resume/Stop कार्य करें।

N. सभी आवश्यक App Modules वास्तविक Main App से जुड़े हों।

O. Offline Cold Start और Network-disabled Runtime सफल हो।

P. APK Build, Signature और Hash Verification सफल हो।

Q. APK मोबाइल पर Install और Launch हो।

R. वास्तविक Android Device पर End-to-End Audio Test सफल हो।

S. User Data, Release Signing Identity और Update/Rollback प्रक्रिया सुरक्षित हो।

T. सभी आवश्यक Reports, Test Results और Evidence उपलब्ध हों।

किसी Device पर आवश्यक Offline Female Voice उपलब्ध न होने की स्थिति में App को उस Device पर पूर्ण Female-voice-capable घोषित नहीं किया जाएगा। Capability Failure स्पष्ट दिखाई जाएगी।

सिर्फ File Count, Code Presence, UI, Mock Output, Successful Commit, CI Green या APK Assembly से Engine/App Complete घोषित करना निषिद्ध है।

### LOCK 26 का अंतिम तकनीकी लक्ष्य

Sanskrit Original Text
→ Pronunciation Preservation
→ Local Offline Female TTS
→ Real PCM
→ Secure PCM Bridge
→ Pitch / Duration / Formant Processing
→ Validated Processed Female Vocal PCM
→ A Cappella Playback
→ Installed Android App
→ Safe Versioned Updates and Rollback

हर File का Source Audit होगा।
हर अनुमत UPDATE का पूर्ण Audit होगा।
हर नई Functional File वास्तविक Main App से जुड़ेगी।
हर Functional Commit में केवल एक अंतिम File होगी।
हर File के कम-से-कम तीन सार्थक Tests PASS होंगे।
हर Critical/High Risk बंद होगा।
हर Integration का वास्तविक प्रमाण होगा।
APK Installation और वास्तविक Device Behaviour अलग से प्रमाणित होंगे।
बिना प्रमाण कोई File, Engine, Processing Stage, APK या App Complete घोषित नहीं होगा।

---

# अंतिम आधिकारिक घोषणा

यह Official Consolidated Master Lock Version 2.0, वर्तमान LOCK 1–25
और अलग शाखा में उपलब्ध LOCK 26 Draft का समेकित Governance Reference है।

यह किसी मौजूदा Protected Functional File को बदलने की अनुमति नहीं देता।
यह ADD-only Governance प्रक्रिया के अंतर्गत एक नई File के रूप में
जोड़ा जाएगा।

Main में सफल Merge और आवश्यक Tracker Reference के बाद यही
Swar-Sadhika Native PCM Speech-to-Singing परियोजना का
आधिकारिक LOCK 1–26 संदर्भ होगा।

बिना वास्तविक Source, Test, Integration, Runtime और Device Evidence
कोई तकनीकी क्षमता या App Completion घोषित नहीं होगी।

🔐 END OF OFFICIAL CONSOLIDATED MASTER DEVELOPMENT LOCK V2.0

