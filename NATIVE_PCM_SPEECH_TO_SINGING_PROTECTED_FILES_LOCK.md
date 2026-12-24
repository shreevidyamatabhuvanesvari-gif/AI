# 🔐 Protected Existing Files Lock — Swar-Sadhika Native PCM Speech-to-Singing

**स्थिति: उपयोगकर्ता द्वारा स्पष्ट रूप से स्वीकृत संरक्षण-नियम।**
**नियम का उद्देश्य:** तीन मौजूदा मुख्य App फाइलों को अनधिकृत बदलाव, overwrite या deletion से सुरक्षित रखना और Speech-to-Singing integration को पहले स्वतंत्र रूप से पूरा एवं प्रमाणित करना।

## 1. संरक्षित फाइलें

| फाइल | वर्तमान Main SHA-256-जैसा Git Blob SHA (baseline) | नियम |
|---|---|---|
| `index.html` | `c0e71b579969a1dbe9eb2201ef436909d35fd29a` | Default रूप से immutable; केवल नीचे दिए गए सीमित अपवाद में। |
| `assets/js/tts/sanskrit-tts-engine.js` | `3215557b0277a57628203df0d42cec14fcddfced` | पूर्ण immutable: UPDATE, REPLACE, OVERWRITE या DELETE निषिद्ध। |
| `.github/workflows/ai-app-validation.yml` | `eceae08e55f37a237bf93fad8af3f193ac24186e` | पूर्ण immutable: UPDATE, REPLACE, OVERWRITE या DELETE निषिद्ध। |

ये SHA मान Git blob IDs हैं, SHA-256 checksum नहीं। इन्हें उस समय की Main Branch baseline पहचान के लिए दर्ज किया गया है।

## 2. पूर्ण संरक्षण नियम

1. `assets/js/tts/sanskrit-tts-engine.js` को न बदला जाएगा, न UPDATE किया जाएगा, न REPLACE/OVERWRITE किया जाएगा और न हटाया जाएगा।
2. `.github/workflows/ai-app-validation.yml` को न बदला जाएगा, न UPDATE किया जाएगा, न REPLACE/OVERWRITE किया जाएगा और न हटाया जाएगा।
3. दोनों फाइलें मौजूदा App के सुरक्षित आधार के रूप में रहेंगी। नई क्षमता इनके ऊपर अलग नई फाइलों और अनुमत integration paths से बनाई जाएगी।
4. इनके बदलाव की आवश्यकता प्रतीत होने पर भी इन्हें सीधे edit नहीं किया जाएगा। पहले अलग integration design, compatibility layer अथवा नया file path तलाशा जाएगा। इन संरक्षित फाइलों को बदलने का कोई स्वतः अपवाद नहीं है।

## 3. index.html के लिए विशेष, सीमित अपवाद

`index.html` भी default रूप से immutable है। सामान्य विकास, नई फाइल जोड़ने, परीक्षण, packaging या integration के दौरान इसे स्वतः UPDATE/REPLACE/DELETE नहीं किया जाएगा।

### 3A. प्राथमिक नियम — Speech-to-Singing पूर्ण होने के बाद
`index.html` पर विचार तभी किया जा सकता है जब पूरा Native PCM Speech-to-Singing समाधान:
- Android पर वास्तविक offline TTS output देता हो;
- वास्तविक PCM data सुरक्षित रूप से Bridge तक पहुँचाता हो;
- सभी Pitch, Duration/Time-Stretch, Formant और Output processing चरणों के स्वतंत्र tests पास कर चुका हो;
- वास्तविक processed singing audio उत्पन्न करता हो;
- Android emulator/device पर end-to-end playback में प्रमाणित हो चुका हो;
- कोई अनिवार्य cloud/remote inference या बाहरी paid service न माँगता हो।

इन प्रमाणों के बाद भी केवल वास्तविक integration आवश्यकता के लिए न्यूनतम आवश्यक बदलाव प्रस्तावित होंगे। बदलाव से पहले सटीक कारण, संबंधित code path, प्रस्तावित diff और regression risk उपयोगकर्ता को दिखाकर स्पष्ट अनुमति ली जाएगी। अनुमति के बिना `index.html` edit/commit नहीं होगा।

### 3B. अपवाद — पूर्णता से पहले अत्यावश्यक आवश्यकता
यदि Speech-to-Singing पूर्ण होने से पहले कोई वास्तविक blocker सामने आता है और वह केवल `index.html` में बदलाव से हल हो सकता है:
- पहले reproducible evidence और blocker का विवरण देना होगा;
- बताना होगा कि नई अलग फाइल या सुरक्षित adapter से समस्या क्यों हल नहीं हो सकती;
- प्रस्तावित बदलाव का सटीक scope/diff और जोखिम बताना होगा;
- उपयोगकर्ता की स्पष्ट पूर्व अनुमति लेना अनिवार्य होगा;
- अनुमति मिलने पर भी केवल आवश्यक न्यूनतम बदलाव किया जाएगा;
- बदलाव के बाद कम-से-कम तीन सार्थक परीक्षण और regression validation होंगे।

इस अपवाद का उपयोग केवल वास्तविक आवश्यकता पर होगा; सुविधा, सफाई, refactor, शैली या अनुमान के आधार पर नहीं।

## 4. फाइल-निर्माण एवं कमिट लॉक के साथ संबंध

हर नई फाइल पर लागू मुख्य क्रम अपरिवर्तित रहेगा:

**पूर्ववर्ती फाइलों का ऑडिट → वास्तविक Integration-योग्यता की पुष्टि → Risk Report → कम-से-कम 3 सार्थक PASS परीक्षण → केवल एक नई फाइल का Commit → Commit/CI सत्यापन → अगली फाइल का path और उद्देश्य घोषित।**

- हर नई फाइल से पहले उसके imports/exports, APIs, lifecycle, contracts, data format, security और existing dependencies का source-level audit होगा।
- न्यूनतम तीन परीक्षण अलग और कार्य-संबंधित होंगे; उनके वास्तविक परिणाम दर्ज होंगे।
- परीक्षण विफल होने या integration सिद्ध न होने पर commit रोक दिया जाएगा।
- एक commit में केवल एक नई अंतिम repository फाइल जोड़ी जाएगी।
- इस lock file सहित नई governance files भी ADD-only प्रक्रिया से जुड़ेंगी; स्थिति-रजिस्टर को छोड़कर पहले से बनी Functional Files immutable रहेंगी।

## 5. Baseline सत्यापन रिकॉर्ड

यह lock लिखने से ठीक पहले `main` branch commit `00938f30fabf7d085a99f3038889ef729eb682cf` पर निम्न पाँच checks PASS हुए:

1. तीनों संरक्षित फाइलें Main Branch में मौजूद थीं।
2. `index.html` में `./assets/js/tts/sanskrit-tts-engine.js` का dynamic import मौजूद था।
3. Sanskrit TTS module के `mountIndexTts`, `SanskritTtsBundle` और `runSanskritTtsSelfTests` exports मौजूद थे।
4. `ai-app-validation.yml` मौजूदा TTS module और Index HTML integration को validate करता था।
5. यह अलग lock-file path पहले मौजूद नहीं था।

**ध्यान दें:** ये पाँच baseline/document-contract checks हैं; ये Android device पर Speech-to-Singing पूर्ण होने का प्रमाण नहीं हैं।

## 6. बाध्यकारी अंतिम घोषणा

- `index.html`: default immutable; केवल Section 3A या 3B की शर्तें और उपयोगकर्ता की स्पष्ट अनुमति पूरी होने पर न्यूनतम update पर विचार।
- `assets/js/tts/sanskrit-tts-engine.js`: बिना अपवाद immutable।
- `.github/workflows/ai-app-validation.yml`: बिना अपवाद immutable।

इस नियम को Swar-Sadhika Native PCM Speech-to-Singing project के सभी आगे के file audits, integration decisions और commits में लागू किया जाएगा।
