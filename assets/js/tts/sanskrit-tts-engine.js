/* AI App — Consolidated Sanskrit TTS Module
 * One-file implementation of the five planned feature areas:
 *   1. Vedic/Sanskrit pronunciation knowledge base
 *   2. Sanskrit G2P analysis
 *   3. Pronunciation Compiler
 *   4. Local Native TTS Engine
 *   5. Index Panel integration adapter
 *
 * Source lineage: audited Swar-Sadhika modules; adapted to one ES module.
 * No external AI API, model download, remote inference or mandatory backend.
 * The optional Nano Server Knowledge Adapter is intentionally not auto-loaded.
 * Without an explicit adapter, only bundled compiler rules may transform speech text;
 * original display text is always preserved.
 */
/* ===== 1 · VEDIC PRONUNCIATION KNOWLEDGE BASE ===== */
const Vedic = (() => {
/* Swar-Sadhika — Vedic Sanskrit Pronunciation Knowledge Base
 * Version 1.1.0. Model-independent, non-destructive structured orthographic analysis.
 * No audio synthesis, network access, external model, Worker or text rewriting.
 */

const VEDIC_PRONUNCIATION_VERSION = "1.1.0";
const UNICODE_REFERENCE_VERSION = "18.0.0";
const cp = hex => String.fromCodePoint(parseInt(hex, 16));
const codePointOf = character => "U+" + character.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
const freezeList = list => Object.freeze(list.map(item => Object.freeze(item)));

const SCRIPT_BLOCKS = freezeList([
  { id: "devanagari", name: "Devanagari", start: 0x0900, end: 0x097f, purpose: "Core Devanagari script" },
  { id: "devanagari-extended", name: "Devanagari Extended", start: 0xa8e0, end: 0xa8ff, purpose: "Samaveda cantillation, nasalization and editorial signs" },
  { id: "devanagari-extended-a", name: "Devanagari Extended-A", start: 0x11b00, end: 0x11b5f, purpose: "Manuscript signs and additional script characters" },
  { id: "vedic-extensions", name: "Vedic Extensions", start: 0x1cd0, end: 0x1cff, purpose: "Vedic tone, nasalization, visarga and chant signs" }
]);

const VOWEL_ROWS = [
  ["अ","short-a","ह्रस्व अ",1],["आ","long-aa","दीर्घ आ",2],["इ","short-i","ह्रस्व इ",1],["ई","long-ii","दीर्घ ई",2],
  ["उ","short-u","ह्रस्व उ",1],["ऊ","long-uu","दीर्घ ऊ",2],["ऋ","vocalic-r","ऋ स्वर",1],["ॠ","long-vocalic-r","दीर्घ ॠ स्वर",2],
  ["ऌ","vocalic-l","ऌ स्वर",1],["ॡ","long-vocalic-l","दीर्घ ॡ स्वर",2],["ए","e","ए स्वर",2],["ऐ","ai","ऐ स्वर",2],
  ["ओ","o","ओ स्वर",2],["औ","au","औ स्वर",2]
];
const VOWELS = freezeList(VOWEL_ROWS.map(([character,id,label,teachingMatras]) => ({
  character,id,label,codePoint:codePointOf(character),category:"vowel",teachingMatras,
  inherent:character==="अ",pronunciationStatus:"script-identified; branch-specific realization may vary"
})));

const CONSONANT_GROUPS = [
  {place:"कण्ठ्य",id:"velar",characters:["क","ख","ग","घ","ङ"]},
  {place:"तालव्य",id:"palatal",characters:["च","छ","ज","झ","ञ"]},
  {place:"मूर्धन्य",id:"retroflex",characters:["ट","ठ","ड","ढ","ण"]},
  {place:"दन्त्य",id:"dental",characters:["त","थ","द","ध","न"]},
  {place:"ओष्ठ्य",id:"labial",characters:["प","फ","ब","भ","म"]},
  {place:"अन्तःस्थ",id:"approximant",characters:["य","र","ल","व"]},
  {place:"ऊष्म",id:"fricative",characters:["श","ष","स","ह"]}
];
const CONSONANT_GROUPS_DATA = freezeList(CONSONANT_GROUPS.map(group=>({...group,characters:Object.freeze(group.characters.slice())})));
const CONSONANTS = freezeList(CONSONANT_GROUPS.flatMap(group=>group.characters.map(character=>({
  character,codePoint:codePointOf(character),category:"consonant",place:group.place,placeId:group.id,
  aspiration:["ख","घ","छ","झ","ठ","ढ","थ","ध","फ","भ"].includes(character)?"महाप्राण":"अल्पप्राण/अन्य",
  pronunciationStatus:"basic articulation class; exact phonetic realization depends on context"
}))));
const VEDIC_ADDITIONAL_CONSONANTS = freezeList([{
  character:"ळ",codePoint:"U+0933",label:"मूर्धन्य पार्श्विक वर्ण",category:"vedic-additional-consonant",
  note:"शाखा और पाठ-स्रोत से सत्यापन आवश्यक; इसे हर वैदिक पाठ में स्वतः लागू न करें।",pronunciationStatus:"branch-specific"
}]);

const VOWEL_SIGN_ROWS = [
  ["ा","आ की मात्रा","U+093E","आ"],["ि","इ की मात्रा","U+093F","इ"],["ी","ई की मात्रा","U+0940","ई"],
  ["ु","उ की मात्रा","U+0941","उ"],["ू","ऊ की मात्रा","U+0942","ऊ"],["ृ","ऋ की मात्रा","U+0943","ऋ"],
  ["ॄ","ॠ की मात्रा","U+0944","ॠ"],["ॢ","ऌ की मात्रा","U+0962","ऌ"],["ॣ","ॡ की मात्रा","U+0963","ॡ"],
  ["े","ए की मात्रा","U+0947","ए"],["ै","ऐ की मात्रा","U+0948","ऐ"],["ो","ओ की मात्रा","U+094B","ओ"],["ौ","औ की मात्रा","U+094C","औ"]
];
const VOWEL_SIGNS = freezeList(VOWEL_SIGN_ROWS.map(([character,label,codePoint,vowel])=>({character,label,codePoint,vowel,category:"vowel-sign"})));

const CORE_SCRIPT_SIGNS = freezeList([
  {character:"ँ",codePoint:"U+0901",name:"DEVANAGARI SIGN CANDRABINDU",category:"nasalization",note:"अनुनासिकता का चिह्न; अनुस्वार से अलग रखें।"},
  {character:"ं",codePoint:"U+0902",name:"DEVANAGARI SIGN ANUSVARA",category:"nasalization",note:"अनुस्वार; ध्वनि-संदर्भ को बिना प्रमाण एक निश्चित नासिक्य में न बदलें।"},
  {character:"ः",codePoint:"U+0903",name:"DEVANAGARI SIGN VISARGA",category:"visarga",note:"विसर्ग; संदर्भ और पाठ-परंपरा आवश्यक।"},
  {character:"ऀ",codePoint:"U+0900",name:"DEVANAGARI SIGN INVERTED CANDRABINDU",category:"special-nasalization",note:"विशिष्ट लिपि-चिह्न; वैदिक उपयोग का संदर्भ जाँचें।"},
  {character:"़",codePoint:"U+093C",name:"DEVANAGARI SIGN NUKTA",category:"orthographic-mark",note:"विस्तारित वर्ण-लेखन; स्वयं कोई सामान्य संस्कृत स्वर नहीं।"},
  {character:"्",codePoint:"U+094D",name:"DEVANAGARI SIGN VIRAMA",category:"virama",note:"व्यंजन का अंतर्निहित अ हटाता है; संयुक्ताक्षर में महत्त्वपूर्ण।"},
  {character:"ॐ",codePoint:"U+0950",name:"DEVANAGARI OM",category:"sacred-sign",note:"ओंकार का लिपि-चिह्न; सामान्य वर्ण-सूची से अलग।"},
  {character:"॑",codePoint:"U+0951",name:"DEVANAGARI STRESS SIGN UDATTA",category:"vedic-accent",accent:"udatta-name; contextual-reading-required",note:"Unicode नाम उदात्त है; वास्तविक उपयोग-पाठ और शाखा से सत्यापित करें।"},
  {character:"॒",codePoint:"U+0952",name:"DEVANAGARI STRESS SIGN ANUDATTA",category:"vedic-accent",accent:"anudatta",note:"अनुदात्त चिह्न; परंपरा-विशिष्ट व्यवहार सुरक्षित रखें।"},
  {character:"॓",codePoint:"U+0953",name:"DEVANAGARI GRAVE ACCENT",category:"accent-or-transliteration-mark",note:"Unicode चिह्न; हर स्थिति में वैदिक स्वराघात न मानें।"},
  {character:"॔",codePoint:"U+0954",name:"DEVANAGARI ACUTE ACCENT",category:"accent-or-transliteration-mark",note:"Unicode चिह्न; हर स्थिति में वैदिक स्वराघात न मानें।"},
  {character:"ऽ",codePoint:"U+093D",name:"DEVANAGARI SIGN AVAGRAHA",category:"avagraha",note:"संधि/स्वर-लोप का लेखन-संकेत; इसका नाम बोलकर न पढ़ें।"},
  {character:"।",codePoint:"U+0964",name:"DEVANAGARI DANDA",category:"punctuation",note:"पाठ-विराम; वाचन-अवधि संदर्भ पर निर्भर।"},
  {character:"॥",codePoint:"U+0965",name:"DEVANAGARI DOUBLE DANDA",category:"punctuation",note:"श्लोक/पाठ-खंड का विराम; स्वतः कोई संख्या नहीं।"},
  {character:"॰",codePoint:"U+0970",name:"DEVANAGARI ABBREVIATION SIGN",category:"editorial-mark",note:"संक्षेप-संकेत; सामान्य उच्चारण नहीं।"}
]);
const DEVANAGARI_DIGITS = freezeList(Array.from({length:10},(_,number)=>({
  character:String.fromCodePoint(0x0966+number),value:number,codePoint:codePointOf(String.fromCodePoint(0x0966+number)),category:"digit"
})));

const VEDIC_ROWS = [
 ["1CD0","VEDIC TONE KARSHANA","samaveda-tone","samaveda","विशिष्ट सामवेदीय स्वर-चिह्न; सामान्य अक्षर नहीं।"],
 ["1CD1","VEDIC TONE SHARA","samaveda-tone","samaveda","सामवेदीय स्वरित-संबंधी चिह्न।"],
 ["1CD2","VEDIC TONE PRENKHA","samaveda-vibrato","samaveda","गायन में vibrato-संबंधी संकेत; इसे अक्षर की तरह न पढ़ें।"],
 ["1CD3","VEDIC SIGN NIHSHVASA","samaveda-breathing","samaveda","सामवेदीय पाठ-विभाजन संकेत; इसके बीच pause निषिद्ध हो सकता है।"],
 ["1CD4","VEDIC SIGN YAJURVEDIC MIDLINE SVARITA","yajurveda-accent","yajurveda","मध्यरेखा स्वरित; शाखा/पाण्डुलिपि से सत्यापन आवश्यक।"],
 ["1CD5","VEDIC TONE YAJURVEDIC AGGRAVATED INDEPENDENT SVARITA","yajurveda-accent","yajurveda","स्वतन्त्र स्वरित का विशेष रूप।"],
 ["1CD6","VEDIC TONE YAJURVEDIC INDEPENDENT SVARITA","yajurveda-accent","yajurveda","यजुर्वेदीय स्वतन्त्र स्वरित।"],
 ["1CD7","VEDIC TONE YAJURVEDIC KATHAKA INDEPENDENT SVARITA","yajurveda-accent","kathaka","काठक शाखा का स्वतन्त्र स्वरित।"],
 ["1CD8","VEDIC TONE CANDRA BELOW","vedic-tone-mark","branch-specific","स्वर-चिह्न; संदर्भ आवश्यक।"],
 ["1CD9","VEDIC TONE YAJURVEDIC KATHAKA INDEPENDENT SVARITA SCHROEDER","yajurveda-accent","kathaka","काठक पाठ का विशेष स्वरित चिह्न।"],
 ["1CDA","VEDIC TONE DOUBLE SVARITA","vedic-accent","branch-specific","द्वि-स्वरित; शाखा-विशिष्ट नियम आवश्यक।"],
 ["1CDB","VEDIC TONE TRIPLE SVARITA","vedic-accent","branch-specific","त्रि-स्वरित; शाखा-विशिष्ट नियम आवश्यक।"],
 ["1CDC","VEDIC TONE KATHAKA ANUDATTA","yajurveda-accent","kathaka","काठक अनुदात्त चिह्न।"],
 ["1CDD","VEDIC TONE DOT BELOW","vedic-tone-mark","branch-specific","स्वर-चिह्न; संदर्भ आवश्यक।"],
 ["1CDE","VEDIC TONE TWO DOTS BELOW","vedic-tone-mark","branch-specific","स्वर-चिह्न; संदर्भ आवश्यक।"],
 ["1CDF","VEDIC TONE THREE DOTS BELOW","vedic-tone-mark","branch-specific","स्वर-चिह्न; संदर्भ आवश्यक।"],
 ["1CE0","VEDIC TONE RIGVEDIC KASHMIRI INDEPENDENT SVARITA","rigveda-accent","rigveda-kashmiri","ऋग्वेदीय कश्मीरी स्वतन्त्र स्वरित।"],
 ["1CE1","VEDIC TONE ATHARVAVEDIC INDEPENDENT SVARITA","atharvaveda-accent","atharvaveda","अथर्ववेदीय स्वतन्त्र स्वरित।"],
 ["1CE2","VEDIC SIGN VISARGA SVARITA","visarga-accent","branch-specific","विसर्ग पर स्वराघात चिह्न।"],
 ["1CE3","VEDIC SIGN VISARGA UDATTA","visarga-accent","branch-specific","विसर्ग उदात्त।"],
 ["1CE4","VEDIC SIGN REVERSED VISARGA UDATTA","visarga-accent","branch-specific","विसर्ग उदात्त का उलटा रूप।"],
 ["1CE5","VEDIC SIGN VISARGA ANUDATTA","visarga-accent","branch-specific","विसर्ग अनुदात्त।"],
 ["1CE6","VEDIC SIGN REVERSED VISARGA ANUDATTA","visarga-accent","branch-specific","विसर्ग अनुदात्त का उलटा रूप।"],
 ["1CE7","VEDIC SIGN VISARGA UDATTA WITH TAIL","visarga-accent","branch-specific","पूँछ सहित विसर्ग उदात्त।"],
 ["1CE8","VEDIC SIGN VISARGA ANUDATTA WITH TAIL","visarga-accent","branch-specific","पूँछ सहित विसर्ग अनुदात्त।"],
 ["1CE9","VEDIC SIGN ANUSVARA ANTARGOMUKHA","vedic-nasalization","branch-specific","विशिष्ट वैदिक अनुस्वार।"],
 ["1CEA","VEDIC SIGN ANUSVARA BAHIRGOMUKHA","vedic-nasalization","branch-specific","विशिष्ट वैदिक अनुस्वार।"],
 ["1CEB","VEDIC SIGN ANUSVARA VAMAGOMUKHA","vedic-nasalization","branch-specific","विशिष्ट वैदिक अनुस्वार।"],
 ["1CEC","VEDIC SIGN ANUSVARA VAMAGOMUKHA WITH TAIL","vedic-nasalization","branch-specific","पूँछ सहित विशिष्ट वैदिक अनुस्वार।"],
 ["1CED","VEDIC SIGN TIRYAK","vedic-nasalization-mark","branch-specific","अनुस्वार-संबंधी तिर्यक् चिह्न।"],
 ["1CEE","VEDIC SIGN HEXIFORM LONG ANUSVARA","vedic-nasalization","branch-specific","दीर्घ अनुस्वार का विशेष रूप।"],
 ["1CEF","VEDIC SIGN LONG ANUSVARA","vedic-nasalization","branch-specific","दीर्घ अनुस्वार।"],
 ["1CF0","VEDIC SIGN RTHANG LONG ANUSVARA","vedic-nasalization","branch-specific","विशिष्ट दीर्घ अनुस्वार।"],
 ["1CF1","VEDIC SIGN ANUSVARA UBHAYATO MUKHA","vedic-nasalization","branch-specific","उभयतोमुख अनुस्वार।"],
 ["1CF2","VEDIC SIGN ARDHAVISARGA","visarga-mark","branch-specific","अर्धविसर्ग; संदर्भ से पहचानें।"],
 ["1CF3","VEDIC SIGN ROTATED ARDHAVISARGA","visarga-mark","branch-specific","परिवर्तित अर्धविसर्ग।"],
 ["1CF4","VEDIC SIGN CANDRA ABOVE","vedic-tone-mark","branch-specific","चन्द्र ऊपर स्वर-चिह्न।"],
 ["1CF5","VEDIC SIGN JIHVAMULIYA","visarga-allophone","branch-specific","जिह्वामूलीय; क-वर्ग के उपयुक्त संदर्भ में ही।"],
 ["1CF6","VEDIC SIGN UPADHMANIYA","visarga-allophone","branch-specific","उपध्मानीय; प-वर्ग के उपयुक्त संदर्भ में ही।"],
 ["1CF7","VEDIC SIGN ATIKRAMA","vedic-recitation-mark","branch-specific","विशिष्ट पाठ-चिह्न; सामान्य शब्द/विराम न मानें।"],
 ["1CF8","VEDIC TONE RING ABOVE","jaiminiya-accent","samaveda-jaiminiya","जैमिनीय सामवेद का स्वर-चिह्न।"],
 ["1CF9","VEDIC TONE DOUBLE RING ABOVE","jaiminiya-accent","samaveda-jaiminiya","जैमिनीय सामवेद का द्वि-वृत्त स्वर-चिह्न।"],
 ["1CFA","VEDIC SIGN DOUBLE ANUSVARA ANTARGOMUKHA","vedic-nasalization","branch-specific","द्वि-अन्तर्मुख अनुस्वार।"]
];
const VEDIC_EXTENSIONS = freezeList(VEDIC_ROWS.map(([hex,name,category,tradition,note])=>({
  character:cp(hex),codePoint:"U+"+hex,name,category,tradition,note,
  pronunciationStatus:category.includes("accent")||category.includes("tone")?"requires-branch-context":"recognition-only-unless-source-verified"
})));

const DEVANAGARI_EXTENDED_ROWS = [
 ["A8E0","COMBINING DEVANAGARI DIGIT ZERO","samaveda-cantillation","सामवेदीय संयुक्त अंक; साधारण संख्या नहीं।"],
 ["A8E1","COMBINING DEVANAGARI DIGIT ONE","samaveda-cantillation","सामवेदीय संयुक्त अंक/स्वर-संकेत।"],
 ["A8E2","COMBINING DEVANAGARI DIGIT TWO","samaveda-cantillation","सामवेदीय संयुक्त अंक/स्वर-संकेत।"],
 ["A8E3","COMBINING DEVANAGARI DIGIT THREE","samaveda-cantillation","सामवेदीय संयुक्त अंक/स्वर-संकेत।"],
 ["A8E4","COMBINING DEVANAGARI DIGIT FOUR","samaveda-cantillation","सामवेदीय संयुक्त अंक।"],
 ["A8E5","COMBINING DEVANAGARI DIGIT FIVE","samaveda-cantillation","सामवेदीय संयुक्त अंक।"],
 ["A8E6","COMBINING DEVANAGARI DIGIT SIX","samaveda-cantillation","सामवेदीय संयुक्त अंक।"],
 ["A8E7","COMBINING DEVANAGARI DIGIT SEVEN","samaveda-cantillation","सामवेदीय संयुक्त अंक।"],
 ["A8E8","COMBINING DEVANAGARI DIGIT EIGHT","samaveda-cantillation","सामवेदीय संयुक्त अंक।"],
 ["A8E9","COMBINING DEVANAGARI DIGIT NINE","samaveda-cantillation","सामवेदीय संयुक्त अंक।"],
 ["A8EA","COMBINING DEVANAGARI LETTER A","samaveda-cantillation","सामवेदीय अक्षर-संकेत।"],
 ["A8EB","COMBINING DEVANAGARI LETTER U","samaveda-cantillation","सामवेदीय अक्षर-संकेत।"],
 ["A8EC","COMBINING DEVANAGARI LETTER KA","samaveda-cantillation","सामवेदीय अक्षर-संकेत।"],
 ["A8ED","COMBINING DEVANAGARI LETTER NA","samaveda-cantillation","सामवेदीय अक्षर-संकेत।"],
 ["A8EE","COMBINING DEVANAGARI LETTER PA","samaveda-cantillation","सामवेदीय अक्षर-संकेत।"],
 ["A8EF","COMBINING DEVANAGARI LETTER RA","samaveda-cantillation","सामवेदीय अक्षर-संकेत।"],
 ["A8F0","COMBINING DEVANAGARI LETTER VI","samaveda-cantillation","सामवेदीय अक्षर-संकेत।"],
 ["A8F1","COMBINING DEVANAGARI SIGN AVAGRAHA","samaveda-cantillation","सामवेदीय दीर्घीभाव/अवग्रह-संबंधी संकेत।"],
 ["A8F2","DEVANAGARI SIGN SPACING CANDRABINDU","nasalization","वैदिक चन्द्रबिन्दु का spacing रूप।"],
 ["A8F3","DEVANAGARI SIGN CANDRABINDU VIRAMA","nasalization","विशिष्ट वैदिक अनुनासिक चिह्न।"],
 ["A8F4","DEVANAGARI SIGN DOUBLE CANDRABINDU VIRAMA","nasalization","द्वि-चन्द्रबिन्दु वैदिक चिह्न।"],
 ["A8F5","DEVANAGARI SIGN CANDRABINDU TWO","nasalization","विशिष्ट वैदिक अनुनासिक चिह्न।"],
 ["A8F6","DEVANAGARI SIGN CANDRABINDU THREE","nasalization","विशिष्ट वैदिक अनुनासिक चिह्न।"],
 ["A8F7","DEVANAGARI SIGN CANDRABINDU AVAGRAHA","nasalization","अनुनासिक-अवग्रह संयुक्त संकेत।"],
 ["A8F8","DEVANAGARI SIGN PUSHPIKA","editorial-mark","पुष्पिका/पाण्डुलिपि placeholder; सामान्य ध्वनि नहीं।"],
 ["A8F9","DEVANAGARI GAP FILLER","editorial-mark","पाण्डुलिपि रिक्ति-भराव; सामान्य ध्वनि नहीं।"],
 ["A8FA","DEVANAGARI CARET","editorial-mark","पाठ-संपादन insertion संकेत।"],
 ["A8FB","DEVANAGARI HEADSTROKE","editorial-mark","पाण्डुलिपि-पाठ अनिश्चितता का संकेत।"],
 ["A8FC","DEVANAGARI SIGN SIDDHAM","invocation-sign","सिद्धम् मंगल-चिह्न; सामान्य अक्षर नहीं।"],
 ["A8FD","DEVANAGARI JAIN OM","religious-sign","जैन ओम् चिह्न; सामान्य ॐ से अलग।"],
 ["A8FE","DEVANAGARI LETTER AY","extended-vowel-letter","विस्तारित स्वर-वर्ण; सामान्य संस्कृत स्वर-सूची से अलग।"],
 ["A8FF","DEVANAGARI VOWEL SIGN AY","extended-vowel-sign","विस्तारित स्वर-मात्रा; सामान्य संस्कृत मात्रा-सूची से अलग।"]
];
const DEVANAGARI_EXTENDED = freezeList(DEVANAGARI_EXTENDED_ROWS.map(([hex,name,category,note])=>({
  character:cp(hex),codePoint:"U+"+hex,name,category,note,
  pronunciationStatus:category==="editorial-mark"||category==="invocation-sign"||category==="religious-sign"?"not-spoken-as-a-letter":"requires-context"
})));

const DEVANAGARI_EXTENDED_A_ROWS = [
 ["11B00","DEVANAGARI HEAD MARK","manuscript-head-mark","पाण्डुलिपि का शीर्ष-चिह्न; ध्वनि नहीं।"],
 ["11B01","DEVANAGARI HEAD MARK WITH HEADSTROKE","manuscript-head-mark","शीर्ष-चिह्न का विस्तारित रूप; ध्वनि नहीं।"],
 ["11B02","DEVANAGARI SIGN BHALE","jain-manuscript-auspicious-sign","जैन पाण्डुलिपि का मंगल-चिह्न; वैदिक स्वराघात नहीं।"],
 ["11B03","DEVANAGARI SIGN BHALE WITH HOOK","jain-manuscript-auspicious-sign","जैन पाण्डुलिपि का मंगल-चिह्न; वैदिक स्वराघात नहीं।"],
 ["11B04","DEVANAGARI SIGN EXTENDED BHALE","jain-manuscript-auspicious-sign","जैन पाण्डुलिपि का मंगल-चिह्न; वैदिक स्वराघात नहीं।"],
 ["11B05","DEVANAGARI SIGN EXTENDED BHALE WITH HOOK","jain-manuscript-auspicious-sign","जैन पाण्डुलिपि का मंगल-चिह्न; वैदिक स्वराघात नहीं।"],
 ["11B06","DEVANAGARI SIGN WESTERN FIVE-LIKE BHALE","jain-manuscript-auspicious-sign","जैन पाण्डुलिपि का मंगल-चिह्न; वैदिक स्वराघात नहीं।"],
 ["11B07","DEVANAGARI SIGN WESTERN NINE-LIKE BHALE","jain-manuscript-auspicious-sign","जैन पाण्डुलिपि का मंगल-चिह्न; वैदिक स्वराघात नहीं।"],
 ["11B08","DEVANAGARI SIGN REVERSED NINE-LIKE BHALE","jain-manuscript-auspicious-sign","जैन पाण्डुलिपि का मंगल-चिह्न; वैदिक स्वराघात नहीं।"],
 ["11B09","DEVANAGARI SIGN MINDU","jain-manuscript-auspicious-sign","जैन पाण्डुलिपि का समाप्ति/मंगल-संकेत; संदर्भ से जाँचें।"],
 ["11B0A","DEVANAGARI LETTER ALTERNATE DDDA","sindhi-implosive-letter","सिंधी digitization का वैकल्पिक वर्ण; इसे वैदिक वर्ण न मानें।"]
];
const DEVANAGARI_EXTENDED_A = freezeList(DEVANAGARI_EXTENDED_A_ROWS.map(([hex,name,category,note])=>({
  character:cp(hex),codePoint:"U+"+hex,name,category,note,
  pronunciationStatus:category==="sindhi-implosive-letter"?"non-sanskrit-extension":"recognition-only"
})));

const PUNCTUATION_AND_NUMBERS = freezeList([
  {characters:["।","॥"],category:"danda-punctuation",note:"पाठ-विराम; अवधि संदर्भ/छन्द पर निर्भर।"},
  {characters:["०","१","२","३","४","५","६","७","८","९"],category:"devanagari-digits",note:"सामान्य देवनागरी अंक; मंत्र-पाठ में संख्या/प्लुत संदर्भ अलग जाँचें।"},
  {characters:["।","॥","॰","ऽ"],category:"sanskrit-editorial-signs",note:"विराम, अवग्रह और संपादकीय संकेत; इन्हें शब्द की तरह न बोलें।"},
  {characters:[",",";",":",".","?","!","(",")","[","]","{","}","—","–","“","”","‘","’","'","\""],category:"general-punctuation",note:"विराम/संपादन चिह्न; पाठ-तैयारी में सुरक्षित रखें।"}
]);
const AKSHARA_RULES = freezeList([
  {id:"inherent-a",description:"व्यंजन में अंतर्निहित अ होता है, जब तक हलन्त या अन्य स्वर-मात्रा उसे बदल न दे।",status:"orthographic-rule"},
  {id:"virama-conjunct",description:"व्यंजन + हलन्त + व्यंजन को संयुक्ताक्षर-संयोग के रूप में पहचाना जाए।",status:"orthographic-rule"},
  {id:"nukta-consonant",description:"नुक्ता को उसके मूल व्यंजन से जुड़ा रखा जाए।",status:"orthographic-rule"},
  {id:"vowel-sign",description:"स्वर-मात्रा को उससे पहले के व्यंजन-अक्षर से जोड़ा जाए।",status:"orthographic-rule"},
  {id:"vedic-combining-mark",description:"वैदिक combining mark को उसके आधार अक्षर से अलग न किया जाए।",status:"orthographic-rule"},
  {id:"unknown-preservation",description:"अज्ञात/असमर्थित चिह्न को हटाया, बदला या उच्चारण-अनुमान से प्रतिस्थापित न किया जाए।",status:"safety-rule"}
]);

const WORD_SEEDS = [
 {text:"अग्निमीळे",category:"vedic-word",difficulty:["ळ","दीर्घ स्वर"],iast:"agnimīḷe",source:{work:"ऋग्वेद",mandala:1,sukta:1,mantra:1,edition:"शाकल पाठ; स्रोत-पुष्टि आवश्यक"},spellingStatus:"source-attested",pronunciationStatus:"requires-review",shakha:"rigveda-shakala"},
 {text:"दधिक्राव्णः",category:"vedic-word",difficulty:["व्यंजन-समूह","विसर्ग"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"ऋत्विजम्",category:"vedic-word",difficulty:["ऋ","त्व","व्यंजन-समूह"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"त्वष्टा",category:"vedic-word",difficulty:["त्व","ष्ट"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"बृहस्पतिः",category:"vedic-word",difficulty:["बृ","हस्","स्प"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"ब्रह्मणस्पतिः",category:"vedic-word",difficulty:["ब्रह्म","णस्","स्प"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"अङ्गिरसः",category:"vedic-word",difficulty:["ङ्ग","विसर्ग"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"हिरण्यगर्भः",category:"vedic-word",difficulty:["ण्य","र्भ","विसर्ग"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"वृत्रहन्",category:"vedic-word",difficulty:["ऋ","वृ","त्र"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"यज्ञेन",category:"vedic-word",difficulty:["ज्ञ"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"विश्वेदेवाः",category:"vedic-word",difficulty:["श्व","विसर्ग"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"त्रिष्टुप्",category:"vedic-metre",difficulty:["त्र","ष्ट","हलन्त"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"अनुष्टुप्",category:"vedic-metre",difficulty:["ष्ट","हलन्त"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"उष्णिक्",category:"vedic-metre",difficulty:["ष्ण","हलन्त"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"स्वधा",category:"vedic-word",difficulty:["स्व"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"नासत्यौ",category:"vedic-word",difficulty:["संयुक्त स्वर"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"पुरोहितम्",category:"vedic-word",difficulty:["स्वर-मात्रा","हलन्त-संदर्भ"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"रत्नधातमम्",category:"vedic-word",difficulty:["त्न","ध"],source:null,spellingStatus:"seed-for-review",pronunciationStatus:"requires-review"},
 {text:"गलेऽवलम्ब्य",category:"classical-stotra-word",difficulty:["अवग्रह","म्ब्य"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"भुजङ्गतुङ्गमालिकाम्",category:"classical-stotra-word",difficulty:["ङ्ग","तुङ्ग","हलन्त"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"डमड्डमड्डमन्निनाद",category:"classical-stotra-word",difficulty:["ड्ड","न्न"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"चण्डताण्डवम्",category:"classical-stotra-word",difficulty:["ण्ड","ण्डव"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"जटाकटाहसम्भ्रम",category:"classical-stotra-word",difficulty:["ट","टाह","म्भ्र"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"निलिम्पनिर्झरी",category:"classical-stotra-word",difficulty:["म्प","निर्झ"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"विलोलवीचिवल्लरी",category:"classical-stotra-word",difficulty:["वीचि","ल्ल"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"धगद्धगद्धगज्ज्वलल्ललाटपट्टपावके",category:"classical-stotra-word",difficulty:["द्ध","ज्ज्व","ल्ल","ट्ट"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"किशोरचन्द्रशेखरे",category:"classical-stotra-word",difficulty:["चन्द्र","शेख"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"धराधरेन्द्रनन्दिनी",category:"classical-stotra-word",difficulty:["द्रेन्द्र","न्द"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"स्फुरद्दिगन्त",category:"classical-stotra-word",difficulty:["स्फ","द्दि"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"कृपाकटाक्षधोरणी",category:"classical-stotra-word",difficulty:["कृ","क्ष"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"निरुद्धदुर्धरापदि",category:"classical-stotra-word",difficulty:["रुद्ध","र्ध"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"जटाभुजङ्गपिङ्गल",category:"classical-stotra-word",difficulty:["ङ्ग","ङ्गपिङ्ग"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"स्फुरत्फणामणिप्रभा",category:"classical-stotra-word",difficulty:["त्फ","णामणि"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"कदम्बकुङ्कुमद्रव",category:"classical-stotra-word",difficulty:["म्ब","ङ्कु","द्र"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"दिग्वधूमुखे",category:"classical-stotra-word",difficulty:["ग्व","धू"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"सिन्धुरस्फुरत्त्वगुत्तरीय",category:"classical-stotra-word",difficulty:["न्धु","स्फु","त्त्व"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"करालभालपट्टिका",category:"classical-stotra-word",difficulty:["भाल","ट्टि"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"धनञ्जयाहुतीकृत",category:"classical-stotra-word",difficulty:["ञ्ज","हू","कृत"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"प्रचण्डपञ्चसायके",category:"classical-stotra-word",difficulty:["ण्ड","ञ्च"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"},
 {text:"कुचाग्रचित्रपत्रकप्रकल्पनैकशिल्पिनि",category:"classical-stotra-word",difficulty:["ग्र","त्र","प्र","ल्प"],source:{work:"शिवताण्डव स्तोत्र",recension:"अभी निर्धारित नहीं",verse:null},spellingStatus:"variant-review-required",pronunciationStatus:"requires-review",shakha:"classical-sanskrit"}
];

const PRONUNCIATION_DICTIONARY = freezeList(WORD_SEEDS.map((entry,index)=>({
  id:"pronunciation-"+String(index+1).padStart(4,"0"),
  text:entry.text,lookupKey:entry.text.normalize("NFC"),category:entry.category,
  difficulty:Object.freeze(entry.difficulty.slice()),iast:entry.iast||null,
  phonemeSequence:null,nativeSpeechText:null,accentPattern:null,shakha:entry.shakha||null,
  source:entry.source?Object.freeze({...entry.source}):null,
  verification:Object.freeze({spelling:entry.spellingStatus,pronunciation:entry.pronunciationStatus,accent:"not-verified"}),
  note:"शब्द-बीज/समीक्षा रिकॉर्ड; phonemeSequence और nativeSpeechText अनुमान से नहीं भरे गए।"
})));

const CHARACTER_INFO = new Map();
const VEDIC_INFO = new Map();
const WORD_INFO = new Map(PRONUNCIATION_DICTIONARY.map(entry=>[entry.lookupKey,entry]));
function addCharacter(character,info){CHARACTER_INFO.set(character,Object.freeze({character,codePoint:codePointOf(character),...info}));}
VOWELS.forEach(item=>addCharacter(item.character,{category:"vowel",label:item.label,teachingMatras:item.teachingMatras,pronunciationStatus:item.pronunciationStatus}));
CONSONANTS.forEach(item=>addCharacter(item.character,{category:"consonant",place:item.place,placeId:item.placeId,aspiration:item.aspiration,pronunciationStatus:item.pronunciationStatus}));
VEDIC_ADDITIONAL_CONSONANTS.forEach(item=>addCharacter(item.character,{category:item.category,label:item.label,note:item.note,pronunciationStatus:item.pronunciationStatus}));
VOWEL_SIGNS.forEach(item=>addCharacter(item.character,{category:"vowel-sign",label:item.label,vowel:item.vowel}));
CORE_SCRIPT_SIGNS.forEach(item=>addCharacter(item.character,{category:item.category,name:item.name,note:item.note,accent:item.accent||null}));
DEVANAGARI_DIGITS.forEach(item=>addCharacter(item.character,{category:"digit",value:item.value}));
VEDIC_EXTENSIONS.forEach(item=>{
  addCharacter(item.character,{category:item.category,name:item.name,tradition:item.tradition,note:item.note,pronunciationStatus:item.pronunciationStatus});
  VEDIC_INFO.set(item.character,item);
});
DEVANAGARI_EXTENDED.forEach(item=>{
  addCharacter(item.character,{category:item.category,name:item.name,note:item.note,pronunciationStatus:item.pronunciationStatus});
  if(item.category.includes("cantillation")||item.category==="nasalization") VEDIC_INFO.set(item.character,item);
});
DEVANAGARI_EXTENDED_A.forEach(item=>addCharacter(item.character,{category:item.category,name:item.name,note:item.note,pronunciationStatus:item.pronunciationStatus}));

function blockForCodePoint(codePoint){return SCRIPT_BLOCKS.find(block=>codePoint>=block.start&&codePoint<=block.end)||null;}
const CONSONANT_SET = new Set(CONSONANTS.map(item=>item.character).concat(VEDIC_ADDITIONAL_CONSONANTS.map(item=>item.character)));
const VOWEL_SET = new Set(VOWELS.map(item=>item.character));
const VOWEL_SIGN_SET = new Set(VOWEL_SIGNS.map(item=>item.character));
const VIRAMA = "्", NUKTA = "़";
const JOINERS = new Set(["‍","‌"]);
const MARK_SET = new Set([
  ...VOWEL_SIGN_SET,
  ...CORE_SCRIPT_SIGNS.filter(item=>["nasalization","special-nasalization","visarga","orthographic-mark","virama","vedic-accent","accent-or-transliteration-mark"].includes(item.category)).map(item=>item.character),
  ...VEDIC_EXTENSIONS.filter(item=>item.category.includes("accent")||item.category.includes("tone")||item.category.includes("nasalization")||item.category.includes("visarga")).map(item=>item.character),
  ...DEVANAGARI_EXTENDED.filter(item=>item.category.includes("cantillation")||item.category==="nasalization").map(item=>item.character),
  NUKTA
]);


const VEDIC_PRONUNCIATION_CONTRACT_VERSION = "1.1.0";

const CONSONANT_FEATURE_BY_CHARACTER = new Map();
CONSONANT_GROUPS.forEach((group, groupIndex) => {
  group.characters.forEach((character, characterIndex) => {
    let feature;
    if (groupIndex <= 4) {
      if (characterIndex === 4) {
        feature = {placeId:group.id,place:group.place,manner:"nasal",voicing:"voiced",aspiration:"unaspirated",series:"fifth-nasal",evidenceLevel:"traditional-articulation-class"};
      } else {
        const series=[
          {voicing:"voiceless",aspiration:"unaspirated"},
          {voicing:"voiceless",aspiration:"aspirated"},
          {voicing:"voiced",aspiration:"unaspirated"},
          {voicing:"voiced",aspiration:"aspirated"}
        ][characterIndex];
        feature={placeId:group.id,place:group.place,manner:"stop",voicing:series.voicing,aspiration:series.aspiration,series:["first","second","third","fourth"][characterIndex],evidenceLevel:"traditional-articulation-class"};
      }
    } else if (groupIndex===5) {
      const places={"य":"palatal","र":"retroflex","ल":"dental","व":"labiodental-or-labial"};
      feature={placeId:places[character],manner:"approximant",voicing:"voiced",aspiration:"not-applicable",evidenceLevel:"traditional-articulation-class"};
    } else {
      const places={"श":"palatal","ष":"retroflex","स":"dental","ह":"glottal-or-context-dependent"};
      feature={placeId:places[character],manner:"fricative",voicing:character==="ह"?"context-dependent":"voiceless",aspiration:"not-applicable",evidenceLevel:character==="ह"?"requires-context-review":"traditional-articulation-class"};
    }
    CONSONANT_FEATURE_BY_CHARACTER.set(character,Object.freeze(feature));
  });
});
const VOWEL_INFO_BY_CHARACTER=new Map(VOWELS.map(item=>[item.character,item]));
const VOWEL_SIGN_INFO_BY_CHARACTER=new Map(VOWEL_SIGNS.map(item=>[item.character,item]));
const POSTPOSED_SIGN_CATEGORIES=new Set(["nasalization","special-nasalization","visarga","vedic-accent","accent-or-transliteration-mark"]);
const SHAKHA_ALIASES=Object.freeze({"shaakala":"rigveda-shakala","shakala":"rigveda-shakala","rigveda-shakala":"rigveda-shakala"});
function normalizeShakhaIdentifier(value){
  if(typeof value!=="string"||!value.trim())return null;
  const normalized=value.trim().toLowerCase();
  return SHAKHA_ALIASES[normalized]||normalized;
}
function getVowelFeature(character,source){
  const independent=VOWEL_INFO_BY_CHARACTER.get(character);
  if(independent)return Object.freeze({character,vowelId:independent.id,label:independent.label,length:independent.teachingMatras===1?"short":"long",teachingMatras:independent.teachingMatras,source,evidenceLevel:"orthographic-vowel-identity"});
  const sign=VOWEL_SIGN_INFO_BY_CHARACTER.get(character);
  if(sign){
    const vowel=VOWEL_INFO_BY_CHARACTER.get(sign.vowel);
    return Object.freeze({character,vowel:sign.vowel,vowelId:vowel?vowel.id:null,label:sign.label,length:vowel&&vowel.teachingMatras===1?"short":"long",teachingMatras:vowel?vowel.teachingMatras:null,source,evidenceLevel:"orthographic-vowel-sign"});
  }
  return null;
}
function analyzeOrthographicUnit(unit,unitIndex){
  const characters=Array.from(unit.text),consonants=[],signs=[],vowelSigns=[];
  let independentVowel=null;
  characters.forEach((character,localIndex)=>{
    const consonant=CONSONANT_FEATURE_BY_CHARACTER.get(character);
    if(consonant)consonants.push(Object.freeze({character,localCodePointIndex:localIndex,codePoint:codePointOf(character),...consonant}));
    const info=CHARACTER_INFO.get(character);
    if(info&&POSTPOSED_SIGN_CATEGORIES.has(info.category))signs.push(Object.freeze({character,codePoint:codePointOf(character),category:info.category,name:info.name||null,localCodePointIndex:localIndex}));
    const vowelSign=getVowelFeature(character,"vowel-sign");
    if(vowelSign&&VOWEL_SIGN_INFO_BY_CHARACTER.has(character))vowelSigns.push(vowelSign);
    if(localIndex===0&&VOWEL_INFO_BY_CHARACTER.has(character))independentVowel=getVowelFeature(character,"independent-vowel");
  });
  let vowelNucleus=null;
  if(vowelSigns.length)vowelNucleus=vowelSigns[vowelSigns.length-1];
  else if(independentVowel)vowelNucleus=independentVowel;
  else if(consonants.length&&characters[characters.length-1]!==VIRAMA){
    const inherent=VOWEL_INFO_BY_CHARACTER.get("अ");
    vowelNucleus=Object.freeze({character:null,vowel:"अ",vowelId:inherent.id,label:inherent.label,length:"short",teachingMatras:1,source:"inherent-vowel",evidenceLevel:"orthographic-inherent-vowel"});
  }
  return Object.freeze({
    index:unitIndex,text:unit.text,startCodePointIndex:unit.startCodePointIndex,endCodePointIndex:unit.endCodePointIndex,codePointLength:unit.codePointLength,
    consonants:Object.freeze(consonants),vowelNucleus,vowelSigns:Object.freeze(vowelSigns),postposedSigns:Object.freeze(signs),
    endsInVirama:characters[characters.length-1]===VIRAMA,
    phonemeSequence:null,phonemeSequenceStatus:"not-inferred",syllableBoundary:null,syllableBoundaryStatus:"not-inferred",
    analysisLevel:"orthographic-feature-analysis"
  });
}
function analyzeAksharaPhonetics(text,options={}){
  if(typeof text!=="string")throw new TypeError("analyzeAksharaPhonetics() में text string आवश्यक है।");
  if(!options||typeof options!=="object"||Array.isArray(options))throw new TypeError("analyzeAksharaPhonetics() के options Object होने चाहिए।");
  const segmented=segmentDevanagariAksharas(text);
  const orthographicUnits=Object.freeze(segmented.map(analyzeOrthographicUnit));
  return Object.freeze({
    originalText:text,originalTextPreserved:true,analysisLevel:"orthographic-feature-analysis",orthographicUnits,
    aksharaCount:orthographicUnits.length,
    consonantFeatureCount:orthographicUnits.reduce((n,u)=>n+u.consonants.length,0),
    vowelNucleusCount:orthographicUnits.filter(u=>u.vowelNucleus).length,
    postposedSignCount:orthographicUnits.reduce((n,u)=>n+u.postposedSigns.length,0),
    phonemeSequence:null,phonemeSequenceStatus:"not-inferred",
    syllableBoundaries:Object.freeze([]),syllableBoundaryStatus:"not-inferred",
    ipa:null,ipaStatus:"not-inferred",shakha:normalizeShakhaIdentifier(options.shakha),
    note:"यह देवनागरी orthography से निकला structured feature analysis है; यह पूर्ण phonetic transcription, IPA या श्रव्य उच्चारण का प्रमाण नहीं है।"
  });
}
function tokenizePronunciationWords(text){
  const matcher=/[\u0900-\u097F\uA8E0-\uA8FF\u{11B00}-\u{11B0A}\u{1CD0}-\u{1CFA}]+/gu;
  return Array.from(text.matchAll(matcher),match=>{
    const startCodePointIndex=Array.from(text.slice(0,match.index)).length;
    const endUtf16Index=match.index+match[0].length;
    return Object.freeze({text:match[0],normalized:match[0].normalize("NFC"),startUtf16Index:match.index,endUtf16Index,startCodePointIndex,endCodePointIndex:startCodePointIndex+Array.from(match[0]).length});
  });
}
function candidateSequence(entry){
  const raw=entry&&entry.context&&entry.context.requiredSequence;
  if(!Array.isArray(raw)||!raw.length||raw.some(item=>typeof item!=="string"||!item.trim()))return [];
  return raw.map(item=>item.normalize("NFC").trim());
}
function findCandidateOccurrences(tokens,entry){
  const term=String(entry.term||"").normalize("NFC").trim();
  if(!term)return [];
  const matchType=entry.matchType||"exact";
  if(matchType==="exact")return tokens.filter(token=>token.normalized===term).map(token=>({first:token,last:token,termToken:token,sequence:[term]}));
  if(matchType!=="contextual-exact")return [];
  const sequence=candidateSequence(entry);
  if(!sequence.length||sequence.filter(item=>item===term).length!==1)return [];
  const matches=[];
  for(let start=0;start<=tokens.length-sequence.length;start++){
    let valid=true;
    for(let offset=0;offset<sequence.length;offset++){
      if(tokens[start+offset].normalized!==sequence[offset]){valid=false;break;}
    }
    if(valid){
      const termOffset=sequence.indexOf(term);
      matches.push({first:tokens[start],last:tokens[start+sequence.length-1],termToken:tokens[start+termOffset],sequence});
    }
  }
  return matches;
}
function analyzePronunciationCandidates(text,candidates,options={}){
  if(typeof text!=="string")throw new TypeError("analyzePronunciationCandidates() में text string आवश्यक है।");
  if(!Array.isArray(candidates))throw new TypeError("Pronunciation candidates Array होना चाहिए।");
  if(!options||typeof options!=="object"||Array.isArray(options))throw new TypeError("analyzePronunciationCandidates() के options Object होने चाहिए।");
  const tokens=tokenizePronunciationWords(text),requestedShakha=normalizeShakhaIdentifier(options.shakha);
  const matches=[],contextRequired=[],rejected=[],conflicts=[],inactive=[],seenIds=new Set(),seenIdentities=new Set();
  candidates.forEach((entry,candidateIndex)=>{
    if(!entry||typeof entry!=="object"||Array.isArray(entry)||typeof entry.id!=="string"||!entry.id.trim()||typeof entry.term!=="string"||!entry.term.trim()){
      rejected.push(Object.freeze({candidateIndex,reason:"invalid-candidate-shape"}));return;
    }
    if(seenIds.has(entry.id)){conflicts.push(Object.freeze({id:entry.id,reason:"duplicate-candidate-id"}));return;}
    seenIds.add(entry.id);
    if(!entry.activation||entry.activation.enabled!==true||entry.activation.lookupEnabled!==true){
      inactive.push(Object.freeze({id:entry.id,reason:"candidate-lookup-disabled"}));return;
    }
    const scope=entry.scope||(entry.context&&entry.context.scope)||"general";
    const shakha=normalizeShakhaIdentifier(entry.context&&entry.context.shakha);
    if(!["general","shakha-specific"].includes(scope)||(scope==="shakha-specific"&&!shakha)||(scope==="general"&&shakha)){
      rejected.push(Object.freeze({id:entry.id,reason:"invalid-scope-or-shakha"}));return;
    }
    const identity=[
      entry.term.normalize("NFC"),entry.matchType||"exact",scope,shakha||"",
      candidateSequence(entry).join("|"),
      Array.isArray(entry.voiceLocales)?entry.voiceLocales.join("|"):"",
      entry.voiceProfile&&entry.voiceProfile.engine||"",
      entry.voiceProfile&&entry.voiceProfile.voiceURI||"",
      entry.voiceProfile&&entry.voiceProfile.locale||""
    ].join("\u0000");
    if(seenIdentities.has(identity)){conflicts.push(Object.freeze({id:entry.id,reason:"duplicate-candidate-identity"}));return;}
    seenIdentities.add(identity);
    const occurrences=findCandidateOccurrences(tokens,entry);
    if(!occurrences.length)return;
    if(scope==="shakha-specific"&&!requestedShakha){
      contextRequired.push(Object.freeze({id:entry.id,term:entry.term,requiredShakha:shakha,reason:"explicit-shakha-required",
        occurrences:Object.freeze(occurrences.map(item=>Object.freeze({startCodePointIndex:item.termToken.startCodePointIndex,endCodePointIndex:item.termToken.endCodePointIndex})))}));
      return;
    }
    if(scope==="shakha-specific"&&requestedShakha!==shakha){
      rejected.push(Object.freeze({id:entry.id,term:entry.term,reason:"shakha-mismatch",requiredShakha:shakha,requestedShakha}));return;
    }
    occurrences.forEach(item=>matches.push(Object.freeze({
      id:entry.id,term:entry.term,matchType:entry.matchType||"exact",scope,shakha,sequence:Object.freeze(item.sequence.slice()),
      startUtf16Index:item.first.startUtf16Index,endUtf16Index:item.last.endUtf16Index,
      startCodePointIndex:item.first.startCodePointIndex,endCodePointIndex:item.last.endCodePointIndex,
      termStartCodePointIndex:item.termToken.startCodePointIndex,termEndCodePointIndex:item.termToken.endCodePointIndex,
      candidateOnly:true,speechApplicationEnabled:Boolean(entry.speechApplication&&entry.speechApplication.enabled===true)
    })));
  });
  const ranges=new Map();
  matches.forEach(match=>{
    const key=String(match.startCodePointIndex)+":"+String(match.endCodePointIndex);
    const values=ranges.get(key)||[];values.push(match);ranges.set(key,values);
  });
  const conflictedIds=new Set();
  ranges.forEach((values,range)=>{
    if(values.length>1){
      values.forEach(item=>conflictedIds.add(item.id));
      conflicts.push(Object.freeze({range,reason:"overlapping-candidate-matches",candidateIds:Object.freeze(values.map(item=>item.id))}));
    }
  });
  const safeMatches=matches.filter(item=>!conflictedIds.has(item.id));
  return Object.freeze({
    originalText:text,originalTextPreserved:true,candidateCount:candidates.length,matchedCount:safeMatches.length,
    matches:Object.freeze(safeMatches),contextRequired:Object.freeze(contextRequired),rejected:Object.freeze(rejected),
    inactive:Object.freeze(inactive),conflicts:Object.freeze(conflicts),
    unmatchedCandidateCount:Math.max(0,candidates.length-safeMatches.length-contextRequired.length-rejected.length-inactive.length-conflicts.filter(item=>item.id).length),
    speechText:text,speechTextModified:false,
    note:"Candidate matching केवल lookup और analysis है; इससे Native TTS output बदलने की अनुमति नहीं मिलती।"
  });
}

function getCharacterInfo(character){
  if(typeof character!=="string"||Array.from(character).length!==1) return Object.freeze({found:false,error:"एक Unicode code point वाला character दें।"});
  const known=CHARACTER_INFO.get(character);
  if(known) return Object.freeze({found:true,...known});
  const codePoint=character.codePointAt(0), block=blockForCodePoint(codePoint);
  if(block) return Object.freeze({found:false,character,codePoint:codePointOf(character),block:block.name,category:"unmapped-or-unassigned-block-codepoint",pronunciationStatus:"unknown-preserve-original"});
  if(/\p{M}/u.test(character)) return Object.freeze({found:false,character,codePoint:codePointOf(character),category:"unknown-combining-mark",pronunciationStatus:"unknown-preserve-original"});
  return Object.freeze({found:false,character,codePoint:codePointOf(character),category:"outside-pronunciation-inventory",pronunciationStatus:"not-analyzed"});
}

function getVedicAccentInfo(mark){
  if(typeof mark!=="string"||Array.from(mark).length!==1) return null;
  const entry=VEDIC_INFO.get(mark);
  if(entry) return Object.freeze({character:entry.character,codePoint:entry.codePoint,name:entry.name,category:entry.category,tradition:entry.tradition||null,description:entry.note,readingPolicy:"context-and-shakha-required"});
  const core=CHARACTER_INFO.get(mark);
  if(core&&(core.category==="vedic-accent"||core.category==="accent-or-transliteration-mark")) return Object.freeze({...core,readingPolicy:"context-and-shakha-required"});
  return null;
}

function findPronunciation(word,options={}){
  if(typeof word!=="string"||!word.trim()) return null;
  const entry=WORD_INFO.get(word.normalize("NFC"));
  if(!entry) return null;
  if(options&&options.shakha&&entry.shakha&&options.shakha!==entry.shakha) return null;
  return entry;
}

function segmentDevanagariAksharas(text){
  if(typeof text!=="string") throw new TypeError("segmentDevanagariAksharas() में string आवश्यक है।");
  const characters=Array.from(text),output=[];
  let index=0;
  while(index<characters.length){
    const start=index;
    let current=characters[index++];
    if(CONSONANT_SET.has(current)){
      if(characters[index]===NUKTA) current+=characters[index++];
      while(characters[index]===VIRAMA){
        current+=characters[index++];
        while(JOINERS.has(characters[index])) current+=characters[index++];
        if(CONSONANT_SET.has(characters[index])){
          current+=characters[index++];
          if(characters[index]===NUKTA) current+=characters[index++];
        }else break;
      }
      while(index<characters.length&&MARK_SET.has(characters[index])&&characters[index]!==VIRAMA) current+=characters[index++];
    }else if(VOWEL_SET.has(current)){
      while(index<characters.length&&MARK_SET.has(characters[index])&&characters[index]!==VIRAMA) current+=characters[index++];
    }else if(MARK_SET.has(current)){
      while(index<characters.length&&MARK_SET.has(characters[index])) current+=characters[index++];
    }
    output.push(Object.freeze({text:current,startCodePointIndex:start,endCodePointIndex:index,codePointLength:index-start}));
  }
  return Object.freeze(output);
}

function analyzeConjuncts(text){
  if(typeof text!=="string") throw new TypeError("analyzeConjuncts() में string आवश्यक है।");
  const characters=Array.from(text),found=[];
  for(let index=0;index<characters.length;index++){
    if(!CONSONANT_SET.has(characters[index])) continue;
    let cursor=index+1,cluster=characters[index];
    if(characters[cursor]===NUKTA) cluster+=characters[cursor++];
    while(characters[cursor]===VIRAMA){
      cluster+=characters[cursor++];
      while(JOINERS.has(characters[cursor])) cluster+=characters[cursor++];
      if(!CONSONANT_SET.has(characters[cursor])) break;
      cluster+=characters[cursor++];
      if(characters[cursor]===NUKTA) cluster+=characters[cursor++];
      found.push(Object.freeze({text:cluster,startCodePointIndex:index,endCodePointIndex:cursor,type:"consonant-conjunct"}));
      index=cursor-1;
    }
  }
  return Object.freeze(found);
}

function analyzeMatras(text){
  if(typeof text!=="string") throw new TypeError("analyzeMatras() में string आवश्यक है।");
  const counts=Object.create(null),occurrences=[];
  for(const character of Array.from(text)){
    if(!VOWEL_SIGN_SET.has(character)) continue;
    counts[character]=(counts[character]||0)+1;
    occurrences.push(Object.freeze({character,info:CHARACTER_INFO.get(character)||null}));
  }
  return Object.freeze({total:occurrences.length,counts:Object.freeze({...counts}),occurrences:Object.freeze(occurrences)});
}

function analyzeAccentMarks(text,options={}){
  if(typeof text!=="string") throw new TypeError("analyzeAccentMarks() में string आवश्यक है।");
  const characters=Array.from(text),occurrences=[];
  characters.forEach((character,codePointIndex)=>{
    const info=getVedicAccentInfo(character);
    if(info) occurrences.push(Object.freeze({...info,codePointIndex,previousCharacter:codePointIndex>0?characters[codePointIndex-1]:null,shakha:options.shakha||null,verifiedForShakha:Boolean(options.shakha&&info.tradition&&info.tradition===options.shakha)}));
  });
  return Object.freeze(occurrences);
}

function findWords(text){
  const matcher=/[\u0900-\u097F\uA8E0-\uA8FF\u{11B00}-\u{11B0A}\u{1CD0}-\u{1CFA}]+/gu;
  return Array.from(text.matchAll(matcher),match=>Object.freeze({text:match[0],start:match.index,dictionaryEntry:findPronunciation(match[0])}));
}

function analyzeVedicText(text,options={}){
  if(typeof text!=="string") throw new TypeError("analyzeVedicText() में पाठ string होना चाहिए।");
  const characters=Array.from(text),characterCounts=Object.create(null),unclassifiedMarks=[],codePoints=[],vedicMarks=[],blockCounts=Object.create(null);
  characters.forEach((character,index)=>{
    const info=getCharacterInfo(character),key=info.category||"unknown";
    characterCounts[key]=(characterCounts[key]||0)+1;
    const record=Object.freeze({character,codePoint:codePointOf(character),index,category:key,known:info.found});
    codePoints.push(record);
    if(info.block) blockCounts[info.block]=(blockCounts[info.block]||0)+1;
    if(!info.found&&(info.category==="unknown-combining-mark"||info.category==="unmapped-or-unassigned-block-codepoint")) unclassifiedMarks.push(record);
    const accent=getVedicAccentInfo(character);
    if(accent) vedicMarks.push(Object.freeze({...accent,index}));
  });
  const words=findWords(text),knownWords=words.filter(item=>item.dictionaryEntry);
  const conjuncts=analyzeConjuncts(text),matras=analyzeMatras(text),accents=analyzeAccentMarks(text,options);
  const phoneticStructure=analyzeAksharaPhonetics(text,options);
  const hasVedicExtensions=characters.some(character=>{const point=character.codePointAt(0);return point>=0x1cd0&&point<=0x1cfa;});
  const hasSamavedaExtended=characters.some(character=>{const point=character.codePointAt(0);return point>=0xa8e0&&point<=0xa8f7;});
  return Object.freeze({
    originalText:text,originalCodePoints:Object.freeze(codePoints),codePointCount:characters.length,
    characterCounts:Object.freeze({...characterCounts}),blockCounts:Object.freeze({...blockCounts}),
    aksharas:phoneticStructure.orthographicUnits,phoneticStructure,
    phoneticStructureStatus:phoneticStructure.analysisLevel,
    vowels:Object.freeze(codePoints.filter(item=>item.category==="vowel")),
    consonants:Object.freeze(codePoints.filter(item=>item.category==="consonant"||item.category==="vedic-additional-consonant")),
    words:Object.freeze(words),knownDifficultWords:Object.freeze(knownWords),
    unlistedWords:Object.freeze(words.filter(item=>!item.dictionaryEntry)),
    conjuncts,matras,accentMarks:accents,vedicMarks:Object.freeze(vedicMarks),
    unclassifiedMarks:Object.freeze(unclassifiedMarks),hasVedicExtensions,hasSamavedaExtended,
    needsBranchContext:hasVedicExtensions||hasSamavedaExtended||accents.length>0,originalTextPreserved:true
  });
}

function prepareVedicSpeech(text,options={}){
  if(typeof text!=="string") throw new TypeError("prepareVedicSpeech() में पाठ string होना चाहिए।");
  const analysis=analyzeVedicText(text,options);
  const hasAccentData=analysis.accentMarks.length>0||analysis.hasVedicExtensions||analysis.hasSamavedaExtended;
  const unresolvedMarks=analysis.unclassifiedMarks.length>0,blockedReasons=[];
  if(hasAccentData) blockedReasons.push("वैदिक/सामवेदीय चिह्न मौजूद हैं; चुने हुए Backend पर उनका ध्वनि-व्यवहार प्रमाणित नहीं है।");
  if(unresolvedMarks) blockedReasons.push("अज्ञात या unmapped combining/script marks मौजूद हैं; इन्हें हटाना या बदलना सुरक्षित नहीं है।");
  return Object.freeze({
    originalText:text,speechText:text,modified:false,safeToTransform:false,analysis,
    nativeTtsRecommendation:hasAccentData||unresolvedMarks?"not-certified-for-special-marks":"plain-text-still-requires-voice-review",
    requiresBranchContext:analysis.needsBranchContext,requiresAccentAwareBackend:hasAccentData,
    blockedReasons:Object.freeze(blockedReasons),
    policy:"मूल पाठ अक्षरशः सुरक्षित है। कोई उच्चारण-अनुमान, स्वर-चिह्न हटाना, मात्रा बदलना या शब्द प्रतिस्थापन नहीं किया गया।"
  });
}

function getPronunciationDiagnostics(text,options={}){
  const analysis=analyzeVedicText(text,options);
  return Object.freeze({
    version:VEDIC_PRONUNCIATION_VERSION,unicodeVersion:UNICODE_REFERENCE_VERSION,generatedAt:new Date().toISOString(),
    codePointCount:analysis.codePointCount,wordCount:analysis.words.length,aksharaCount:analysis.aksharas.length,
    phoneticStructureStatus:analysis.phoneticStructureStatus,phonemeSequenceInferred:false,syllableBoundariesInferred:false,
    knownDifficultWordCount:analysis.knownDifficultWords.length,
    unlistedWordCount:analysis.unlistedWords.length,conjunctCount:analysis.conjuncts.length,matraCount:analysis.matras.total,
    accentMarkCount:analysis.accentMarks.length,unclassifiedMarkCount:analysis.unclassifiedMarks.length,
    requiresBranchContext:analysis.needsBranchContext,originalTextPreserved:analysis.originalTextPreserved,
    note:"यह लिपि/पाठ विश्लेषण है; यह ऑडियो गुणवत्ता या शुद्ध वैदिक उच्चारण का प्रमाण नहीं है।"
  });
}

function getKnowledgeBaseCoverage(){
  return Object.freeze({
    unicodeVersion:UNICODE_REFERENCE_VERSION,scriptBlocks:SCRIPT_BLOCKS.length,coreVowels:VOWELS.length,
    coreConsonants:CONSONANTS.length,vedicAdditionalConsonants:VEDIC_ADDITIONAL_CONSONANTS.length,
    vowelSigns:VOWEL_SIGNS.length,coreScriptSigns:CORE_SCRIPT_SIGNS.length,devanagariDigits:DEVANAGARI_DIGITS.length,
    vedicExtensions:VEDIC_EXTENSIONS.length,devanagariExtended:DEVANAGARI_EXTENDED.length,
    devanagariExtendedAAssignedEntries:DEVANAGARI_EXTENDED_A.length,
    pronunciationDictionaryEntries:PRONUNCIATION_DICTIONARY.length,aksharaRules:AKSHARA_RULES.length,
    coverageNote:"सूचीबद्ध Unicode records पूर्ण हैं; शब्दकोश प्रारंभिक/विस्तारशील है, सभी वैदिक शब्दों की बंद या पूर्ण सूची नहीं।"
  });
}

function selfTest(){
  const results=[],add=(id,passed,detail)=>results.push(Object.freeze({id,passed:Boolean(passed),detail:String(detail||"")}));
  add("CHAR-001-A-DETECTED",getCharacterInfo("अ").found&&getCharacterInfo("अ").category==="vowel"&&getCharacterInfo("अ").codePoint==="U+0905","वर्ण अ और उसका Unicode code point।");
  add("CHAR-002-FOURTEEN-VOWELS",VOWELS.length===14,"14 मूल स्वर-वर्ण।");
  add("CHAR-003-THIRTY-THREE-CONSONANTS",CONSONANTS.length===33,"33 मूल व्यंजन।");
  add("CHAR-004-VEDIC-LA",getCharacterInfo("ळ").category==="vedic-additional-consonant","ळ शाखा-सापेक्ष अतिरिक्त वर्ण के रूप में।");
  add("MAT-001-THIRTEEN-VOWEL-SIGNS",VOWEL_SIGNS.length===13,"13 स्वर-मात्राएँ; अ की पृथक मात्रा नहीं।");
  add("MAT-002-VIRAMA",getCharacterInfo("्").category==="virama","हलन्त/विराम की पहचान।");
  add("MAT-003-NASAL-DIFFERENCE",getCharacterInfo("ँ").character!==getCharacterInfo("ं").character,"चन्द्रबिन्दु और अनुस्वार अलग code points।");
  add("VED-001-43-VEDIC-EXTENSIONS",VEDIC_EXTENSIONS.length===43,"U+1CD0–U+1CFA के सभी 43 assigned चिह्न।");
  add("VED-002-32-DEVANAGARI-EXTENDED",DEVANAGARI_EXTENDED.length===32,"U+A8E0–U+A8FF के 32 code points।");
  add("VED-003-11-EXTENDED-A-ENTRIES",DEVANAGARI_EXTENDED_A.length===11,"U+11B00–U+11B0A के 11 assigned entries।");
  add("VED-004-PRENKHA",getVedicAccentInfo(cp("1CD2"))?.category==="samaveda-vibrato","Prenkha को vibrato-संबंधी Samaveda संकेत के रूप में।");
  add("VED-005-NIHSHVASA",getCharacterInfo(cp("1CD3")).category==="samaveda-breathing","Nihshvasa को breathing/passage sign के रूप में, अक्षर नहीं।");
  add("VED-006-JIHVAMULIYA",getVedicAccentInfo(cp("1CF5"))?.category==="visarga-allophone","जिह्वामूलीय का अलग रिकॉर्ड।");
  add("VED-007-UPADHMANIYA",getVedicAccentInfo(cp("1CF6"))?.category==="visarga-allophone","उपध्मानीय का अलग रिकॉर्ड।");
  add("VED-008-JAIN-MARK-NOT-VEDIC-TONE",getCharacterInfo(cp("11B02")).category==="jain-manuscript-auspicious-sign","Extended-A के जैन पाण्डुलिपि चिह्न को वैदिक स्वराघात न मानना।");
  add("VED-009-SINDHI-LETTER-NOT-VEDIC",getCharacterInfo(cp("11B0A")).category==="sindhi-implosive-letter","Alternate DDDA को सिंधी script extension के रूप में।");
  add("ACC-001-UDATTA",getVedicAccentInfo("॑")!==null,"U+0951 स्वर-चिह्न की पहचान।");
  add("ACC-002-ANUDATTA",getVedicAccentInfo("॒")!==null,"U+0952 स्वर-चिह्न की पहचान।");
  add("CONJ-001-NGA-GA",analyzeConjuncts("भुजङ्ग").some(item=>item.text.includes("ङ्ग")),"ङ्ग संयुक्ताक्षर पहचान।");
  add("CONJ-002-JJVA",analyzeConjuncts("जज्ज्वल").some(item=>item.text.includes("ज्ज")),"ज् + ज संयुक्ताक्षर पहचान।");
  add("WORD-001-AGNI-MILE",Boolean(findPronunciation("अग्निमीळे")),"ज्ञानकोश में वैदिक परीक्षण शब्द।");
  add("WORD-002-SHIVA-STOTRA",Boolean(findPronunciation("गलेऽवलम्ब्य")),"शिवताण्डव स्तोत्र परीक्षण शब्द।");
  add("TEXT-001-AVAGRAHA",analyzeVedicText("गलेऽवलम्ब्य").characterCounts.avagraha===1,"अवग्रह सुरक्षित पहचाना गया।");
  const pluta=analyzeVedicText("अ३");
  add("TEXT-002-PLUTA-DIGIT-PRESERVED",pluta.originalText==="अ३"&&pluta.originalCodePoints.length===2,"प्लुत-संदर्भ का अंक बिना अनुमान से हटाए सुरक्षित।");
  const source="अ॑ग्निमीळे भुजङ्ग॥ १२ ॥",prepared=prepareVedicSpeech(source);
  add("SAFE-001-ORIGINAL-PRESERVED",prepared.speechText===source&&prepared.modified===false,"वाचन-तैयारी में मूल पाठ अक्षरशः सुरक्षित।");
  add("SAFE-002-VEDIC-MARK-BLOCKED-FROM-CLAIM",prepared.requiresAccentAwareBackend===true&&prepared.nativeTtsRecommendation==="not-certified-for-special-marks","विशेष स्वर-चिह्न को प्रमाणित Native pronunciation घोषित नहीं किया।");
  const unknownMark="अ"+cp("1CFB"),unknownPrepared=prepareVedicSpeech(unknownMark);
  add("SAFE-003-UNMAPPED-CHAR-PRESERVED",unknownPrepared.speechText===unknownMark&&unknownPrepared.analysis.unclassifiedMarks.length===1,"Unmapped/reserved code point सुरक्षित और flagged।");
  const originalCodePoints=Array.from(source,codePointOf).join("|");
  const preparedCodePoints=Array.from(prepared.speechText,codePointOf).join("|");
  add("SAFE-004-CODEPOINT-SEQUENCE",originalCodePoints===preparedCodePoints,"मूल और तैयार पाठ की code-point sequence समान।");
  add("PUNCT-001-DANDA",getCharacterInfo("।").category==="punctuation","दण्ड की पहचान।");
  add("PUNCT-002-DOUBLE-DANDA",getCharacterInfo("॥").category==="punctuation","द्विदण्ड की पहचान।");
  add("DIAG-001-COVERAGE",getKnowledgeBaseCoverage().vedicExtensions===43&&getKnowledgeBaseCoverage().devanagariExtended===32,"कवरेज मेटाडेटा सूची से मेल खाता है।");

  const candidateFixtures=[
    {id:"bhujanga-conjunct",term:"भुजङ्ग",matchType:"exact",scope:"general",context:{scope:"general",shakha:null,requiredSequence:null},activation:{enabled:true,lookupEnabled:true},speechApplication:{enabled:false}},
    {id:"vijrimbhana-long-form",term:"विजृम्भणामधुव्रतम्",matchType:"exact",scope:"general",context:{scope:"general",shakha:null,requiredSequence:null},activation:{enabled:true,lookupEnabled:true},speechApplication:{enabled:false}},
    {id:"sadashivam-context",term:"सदाशिवं",matchType:"contextual-exact",scope:"general",context:{scope:"general",shakha:null,requiredSequence:["सदाशिवं","भजे"]},activation:{enabled:true,lookupEnabled:true},speechApplication:{enabled:false}},
    {id:"agnih-visarga",term:"अग्निः",matchType:"exact",scope:"shakha-specific",context:{scope:"shakha-specific",shakha:"shaakala",requiredSequence:null},activation:{enabled:true,lookupEnabled:true},speechApplication:{enabled:false}},
    {id:"devaam-anunasika",term:"देवाँ",matchType:"exact",scope:"shakha-specific",context:{scope:"shakha-specific",shakha:"shaakala",requiredSequence:null},activation:{enabled:true,lookupEnabled:true},speechApplication:{enabled:false}},
    {id:"nutanairuta-vowel-sequence",term:"नूतनैरुत",matchType:"exact",scope:"shakha-specific",context:{scope:"shakha-specific",shakha:"shaakala",requiredSequence:null},activation:{enabled:true,lookupEnabled:true},speechApplication:{enabled:false}}
  ];
  const sixAnalyses=candidateFixtures.map(candidate=>({candidate,result:analyzeAksharaPhonetics(candidate.term,{shakha:candidate.context.shakha||null})}));
  sixAnalyses.forEach(({candidate,result})=>{
    add("LEX-"+candidate.id.toUpperCase()+"-AKSHARA-ANALYSIS",
      result.originalTextPreserved&&result.orthographicUnits.length>0&&result.phonemeSequence===null,
      "Candidate का orthographic feature analysis; phoneme sequence अनुमानित नहीं।");
  });
  const candidateInputs=[["भुजङ्ग",{}],["विजृम्भणामधुव्रतम्",{}],["सदाशिवं भजे",{}],["अग्निः",{shakha:"shaakala"}],["देवाँ",{shakha:"rigveda-shakala"}],["नूतनैरुत",{shakha:"shaakala"}]];
  candidateInputs.forEach(([text,options],index)=>{
    const result=analyzePronunciationCandidates(text,[candidateFixtures[index]],options);
    add("LEX-CANDIDATE-"+String(index+1).padStart(2,"0")+"-MATCH",
      result.matches.length===1&&result.matches[0].candidateOnly&&result.speechText===text&&result.speechTextModified===false,
      "सटीक candidate mapping; speech text अपरिवर्तित।");
  });
  const missingShakha=analyzePronunciationCandidates("अग्निः",[candidateFixtures[3]],{});
  add("LEX-SHAKHA-REQUIRED",missingShakha.matches.length===0&&missingShakha.contextRequired.length===1,"शाखा-विशिष्ट candidate बिना स्पष्ट शाखा सक्रिय match नहीं होता।");
  const mismatchedShakha=analyzePronunciationCandidates("अग्निः",[candidateFixtures[3]],{shakha:"kathaka"});
  add("LEX-SHAKHA-MISMATCH",mismatchedShakha.matches.length===0&&mismatchedShakha.rejected.some(item=>item.reason==="shakha-mismatch"),"गलत शाखा पर candidate अस्वीकार।");
  const substringOnly=analyzePronunciationCandidates("भुजङ्गतुङ्ग",[candidateFixtures[0]],{});
  add("LEX-EXACT-TOKEN-ONLY",substringOnly.matches.length===0,"बड़े शब्द के भीतर substring match स्वीकार नहीं।");
  const contextualMismatch=analyzePronunciationCandidates("सदाशिवं नमः",[candidateFixtures[2]],{});
  add("LEX-CONTEXT-REQUIRED-SEQUENCE",contextualMismatch.matches.length===0,"Contextual candidate में निर्धारित पूरा शब्द-क्रम आवश्यक।");
  const visargaSegments=segmentDevanagariAksharas("अग्निः").map(item=>item.text);
  add("AKSHARA-VISARGA-ATTACHED",visargaSegments.includes("ग्निः")&&!visargaSegments.includes("ः"),"विसर्ग को पूर्ववर्ती अक्षर-खंड के साथ रखा गया।");
  const phoneticBhujanga=analyzeAksharaPhonetics("भुजङ्ग");
  const ngaFeature=phoneticBhujanga.orthographicUnits.flatMap(item=>item.consonants).find(item=>item.character==="ङ");
  add("PHONETIC-VELAR-NASAL",Boolean(ngaFeature&&ngaFeature.placeId==="velar"&&ngaFeature.manner==="nasal"),"ङ को कण्ठ्य अनुनासिक feature के रूप में पहचाना।");
  const phoneticRitva=analyzeAksharaPhonetics("विजृम्भणामधुव्रतम्");
  add("PHONETIC-R-VOWEL",phoneticRitva.orthographicUnits.some(item=>item.vowelNucleus&&item.vowelNucleus.vowelId==="vocalic-r"),"ऋ-मात्रा को vocalic-r vowel identity से पहचाना।");
  const nasalCompare=analyzeAksharaPhonetics("देवाँ");
  add("PHONETIC-CANDRABINDU",nasalCompare.orthographicUnits.some(item=>item.postposedSigns.some(mark=>mark.character==="ँ"&&mark.category==="nasalization")),"चन्द्रबिन्दु को अलग postposed nasalization sign के रूप में पहचाना।");
  const immutable=analyzeAksharaPhonetics("अ॑ग्निमीळे");
  add("PHONETIC-ORIGINAL-PRESERVED",immutable.originalText==="अ॑ग्निमीळे"&&immutable.phonemeSequence===null&&immutable.ipa===null,"विशेष चिह्नों सहित मूल पाठ सुरक्षित; IPA/phoneme अनुमान नहीं।");

  const failed=results.filter(item=>!item.passed);
  return Object.freeze({
    module:"vedic-sanskrit-pronunciation",version:VEDIC_PRONUNCIATION_VERSION,
    status:failed.length?"FAILED":"PASSED",total:results.length,passed:results.length-failed.length,failed:failed.length,
    tests:Object.freeze(results),failures:Object.freeze(failed),coverage:getKnowledgeBaseCoverage()
  });
}

const VEDIC_PRONUNCIATION_API = Object.freeze({
  version:VEDIC_PRONUNCIATION_VERSION,unicodeVersion:UNICODE_REFERENCE_VERSION,
  getCharacterInfo,getVedicAccentInfo,findPronunciation,segmentDevanagariAksharas,
  analyzeConjuncts,analyzeMatras,analyzeAccentMarks,analyzeVedicText,prepareVedicSpeech,
  getPronunciationDiagnostics,getKnowledgeBaseCoverage,analyzeAksharaPhonetics,
  analyzePronunciationCandidates,selfTest
});

return Object.freeze({VEDIC_PRONUNCIATION_VERSION,UNICODE_REFERENCE_VERSION,SCRIPT_BLOCKS,VOWELS,CONSONANT_GROUPS_DATA,CONSONANTS,VEDIC_ADDITIONAL_CONSONANTS,VOWEL_SIGNS,CORE_SCRIPT_SIGNS,DEVANAGARI_DIGITS,VEDIC_EXTENSIONS,DEVANAGARI_EXTENDED,DEVANAGARI_EXTENDED_A,PUNCTUATION_AND_NUMBERS,AKSHARA_RULES,PRONUNCIATION_DICTIONARY,VEDIC_PRONUNCIATION_CONTRACT_VERSION,analyzeAksharaPhonetics,analyzePronunciationCandidates,getCharacterInfo,getVedicAccentInfo,findPronunciation,segmentDevanagariAksharas,analyzeConjuncts,analyzeMatras,analyzeAccentMarks,analyzeVedicText,prepareVedicSpeech,getPronunciationDiagnostics,getKnowledgeBaseCoverage,selfTest,VEDIC_PRONUNCIATION_API});
})();

/* ===== 2 · SANSKRIT GRAPHEME-TO-PHONEME ENGINE ===== */
const G2P = (() => {
const {
 VEDIC_PRONUNCIATION_VERSION,VOWELS,CONSONANTS,VEDIC_ADDITIONAL_CONSONANTS,VOWEL_SIGNS,
 analyzeAksharaPhonetics,analyzeVedicText,getCharacterInfo,segmentDevanagariAksharas
} = Vedic;
/* Swar-Sadhika — Sanskrit Grapheme-to-Phoneme (G2P) Engine.
 * Version 1.0.0 — deterministic, local, model-independent broad phonemic analysis.
 *
 * This module:
 * - reuses the existing Vedic Analyzer's character inventory and akshara segmentation;
 * - maps supported Devanagari vowels/consonants to a conservative IAST-like phoneme alphabet;
 * - models inherent अ, virama suppression, dependent vowel signs and consonant clusters;
 * - preserves anusvara/visarga distinctions and refuses unsupported/branch-specific guesses.
 *
 * It does NOT:
 * - produce IPA, acoustic audio, a Native-TTS replacement string, melody or singing;
 * - perform Sanskrit sandhi resolution, morphology-based schwa deletion, anusvara assimilation,
 *   visarga allophones, Vedic accent realization or shakha-specific recitation;
 * - claim orthographic aksharas are identical to phonetic syllables.
 *
 * Devanagari encoding rules follow the Unicode Standard's Devanagari chapter:
 * consonants carry an inherent vowel; virama suppresses it; dependent signs replace it.
 * Source: https://unicode.org/versions/Unicode18.0.0/core-spec/chapter-12/
 */

const SANSKRIT_G2P_ENGINE_VERSION = "1.0.0";
const SANSKRIT_G2P_CONTRACT_VERSION = "1.0.0";
const SANSKRIT_G2P_ALPHABET = "SwarSadhika-IAST-broad-v1";

const MAX_INPUT_CODE_POINTS = 20000;
const VIRAMA = "्";
const NUKTA = "़";
const JOINERS = new Set(["‍", "‌"]);
const VEDIC_CONTEXT_CATEGORIES = new Set([
  "vedic-accent",
  "accent-or-transliteration-mark",
  "special-nasalization"
]);
const NASALIZATION_MARKS = new Set(["ँ", "ं"]);
const VISARGA_MARKS = new Set(["ः"]);
const DANDA_MARKS = new Set(["।", "॥"]);
const PUNCTUATION_PATTERN = /^[\s\p{P}\p{Z}]+$/u;

const VOWEL_SYMBOLS = Object.freeze({
  अ: "a", आ: "ā", इ: "i", ई: "ī", उ: "u", ऊ: "ū",
  ऋ: "r̥", ॠ: "r̥̄", ऌ: "l̥", ॡ: "l̥̄",
  ए: "e", ऐ: "ai", ओ: "o", औ: "au"
});
const CONSONANT_SYMBOLS = Object.freeze({
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "ṅ",
  च: "c", छ: "ch", ज: "j", झ: "jh", ञ: "ñ",
  ट: "ṭ", ठ: "ṭh", ड: "ḍ", ढ: "ḍh", ण: "ṇ",
  त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m",
  य: "y", र: "r", ल: "l", व: "v",
  श: "ś", ष: "ṣ", स: "s", ह: "h"
});

const VOWEL_BY_ID = new Map(VOWELS.map(item => [item.id, item]));
const VOWEL_BY_CHARACTER = new Map(VOWELS.map(item => [item.character, item]));
const VOWEL_SIGN_BY_CHARACTER = new Map(VOWEL_SIGNS.map(item => [item.character, item]));
const CONSONANT_BY_CHARACTER = new Map(CONSONANTS.map(item => [item.character, item]));
const VEDIC_CONSONANT_CHARACTERS = new Set(VEDIC_ADDITIONAL_CONSONANTS.map(item => item.character));

class SanskritG2PError extends Error {
  constructor(message, code = "SANSKRIT_G2P_ERROR", details = null) {
    super(message);
    this.name = "SanskritG2PError";
    this.code = code;
    this.details = details;
  }
}

function isObject(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function freezeRecord(value) {
  if (Array.isArray(value)) return Object.freeze(value.map(freezeRecord));
  if (!isObject(value)) return value;
  const result = {};
  Object.keys(value).forEach(key => { result[key] = freezeRecord(value[key]); });
  return Object.freeze(result);
}

function codePointLength(value) {
  return Array.from(value).length;
}

function getCharacterCategory(character) {
  const info = getCharacterInfo(character);
  return info && info.found ? info.category : (info && info.category) || "unknown";
}

function makeToken({
  symbol,
  type,
  grapheme,
  startCodePointIndex,
  endCodePointIndex,
  orthographicUnitIndex,
  features = {},
  durationUnits = 0,
  contextSensitive = false
}) {
  return Object.freeze({
    symbol: symbol === undefined ? null : symbol,
    type,
    grapheme,
    startCodePointIndex,
    endCodePointIndex,
    orthographicUnitIndex,
    features: freezeRecord(features),
    durationUnits,
    contextSensitive
  });
}

function makeIssue(code, message, severity = "warning", details = null) {
  return freezeRecord({ code, message, severity, details });
}

function findVowelSymbol(vowelNucleus) {
  if (!vowelNucleus) return null;
  const vowel = vowelNucleus.vowel || (vowelNucleus.vowelId && VOWEL_BY_ID.get(vowelNucleus.vowelId)?.character);
  return vowel ? (VOWEL_SYMBOLS[vowel] || null) : null;
}

function findVowelGrapheme(unit, vowelNucleus, unitFeatures) {
  if (!vowelNucleus) return null;
  if (vowelNucleus.source === "independent-vowel") {
    return { character: vowelNucleus.character, localIndex: 0 };
  }
  if (vowelNucleus.source === "vowel-sign") {
    const sign = unitFeatures.vowelSigns[unitFeatures.vowelSigns.length - 1];
    if (!sign) return null;
    const characters = Array.from(unit.text);
    return { character: sign.character, localIndex: characters.lastIndexOf(sign.character) };
  }
  if (vowelNucleus.source === "inherent-vowel") {
    const consonant = unitFeatures.consonants[unitFeatures.consonants.length - 1];
    if (!consonant) return null;
    return { character: "अ", localIndex: consonant.localCodePointIndex };
  }
  return null;
}

function isOnlyWhitespace(text) {
  return /^\s+$/u.test(text);
}

function isOnlyPunctuation(text) {
  return PUNCTUATION_PATTERN.test(text);
}

function addBaseVowel({
  symbol,
  vowel,
  unit,
  unitIndex,
  localIndex,
  unitFeatures,
  tokens,
  nuclei
}) {
  const info = VOWEL_BY_CHARACTER.get(vowel);
  if (!info || !symbol) return false;
  const start = unit.startCodePointIndex + Math.max(0, localIndex);
  const token = makeToken({
    symbol,
    type: "vowel",
    grapheme: vowel,
    startCodePointIndex: start,
    endCodePointIndex: start + 1,
    orthographicUnitIndex: unitIndex,
    features: {
      vowelId: info.id,
      length: info.teachingMatras === 1 ? "short" : "long",
      teachingMatras: info.teachingMatras,
      source: unitFeatures.vowelNucleus?.source || "orthographic"
    },
    durationUnits: info.teachingMatras
  });
  tokens.push(token);
  nuclei.push(Object.freeze({
    index: nuclei.length,
    symbol,
    vowel,
    length: token.features.length,
    teachingMatras: token.durationUnits,
    startCodePointIndex: token.startCodePointIndex,
    endCodePointIndex: token.endCodePointIndex,
    orthographicUnitIndex: unitIndex,
    unitKind: "orthographic-akshara-nucleus"
  }));
  return true;
}

function analyzeOneUnit(unit, unitFeatures, unitIndex, state) {
  const characters = Array.from(unit.text);
  const tokens = [];
  const issues = [];
  const segmentKind = "akshara";
  const localConsonantIndexes = new Map(
    unitFeatures.consonants.map(item => [item.localCodePointIndex, item])
  );
  const vowelGrapheme = findVowelGrapheme(unit, unitFeatures.vowelNucleus, unitFeatures);
  const vowelLocalIndex = vowelGrapheme ? vowelGrapheme.localIndex : -1;
  const processed = new Set();
  let unitRequiresContext = false;

  if (unit.text === "ॐ") {
    tokens.push(makeToken({
      symbol: "oṃ",
      type: "sacred-syllable",
      grapheme: "ॐ",
      startCodePointIndex: unit.startCodePointIndex,
      endCodePointIndex: unit.endCodePointIndex,
      orthographicUnitIndex: unitIndex,
      features: { conventionalReading: "oṃ", note: "ओंकार का पारंपरिक लिपि-पाठ; यह वैदिक स्वराघात का विश्लेषण नहीं है।" }
    }));
    return { kind: "sacred-syllable", text: unit.text, tokens, issues, transliteration: "oṃ" };
  }

  if (unit.text === "ऽ") {
    tokens.push(makeToken({
      symbol: "’",
      type: "elision-marker",
      grapheme: "ऽ",
      startCodePointIndex: unit.startCodePointIndex,
      endCodePointIndex: unit.endCodePointIndex,
      orthographicUnitIndex: unitIndex,
      features: { phoneticSegment: false, note: "अवग्रह लेखन-संकेत है; इसे स्वतंत्र ध्वनि न मानें।" }
    }));
    return { kind: "editorial-marker", text: unit.text, tokens, issues, transliteration: "’" };
  }

  if (DANDA_MARKS.has(unit.text)) {
    return {
      kind: "punctuation",
      text: unit.text,
      tokens,
      issues,
      transliteration: unit.text,
      pauseHint: unit.text === "॥" ? "verse-boundary" : "text-boundary"
    };
  }

  if (isOnlyWhitespace(unit.text) || isOnlyPunctuation(unit.text)) {
    return { kind: isOnlyWhitespace(unit.text) ? "separator" : "punctuation", text: unit.text, tokens, issues, transliteration: unit.text };
  }

  if (characters.length === 1) {
    const category = getCharacterCategory(characters[0]);
    if (category === "digit") {
      issues.push(makeIssue(
        "NUMERIC_READING_REQUIRED",
        "अंक पहचाना गया है, लेकिन संख्या/श्लोक-संख्या को शब्दों में पढ़ने का नियम इस G2P संस्करण में शामिल नहीं है।",
        "context"
      ));
      state.contextRequired = true;
      return { kind: "editorial-number", text: unit.text, tokens, issues, transliteration: null };
    }
  }

  for (const character of characters) {
    if (!VEDIC_CONSONANT_CHARACTERS.has(character)) continue;
    issues.push(makeIssue(
      "BRANCH_SPECIFIC_CONSONANT",
      "यह अतिरिक्त व्यंजन शाखा/पाठ-सापेक्ष है; स्रोत-सत्यापन के बिना इसका ध्वनि-मान लागू नहीं किया गया।",
      "unsupported",
      { character, orthographicUnit: unit.text }
    ));
    state.unsupported = true;
  }

  for (const consonant of unitFeatures.consonants) {
    const symbol = CONSONANT_SYMBOLS[consonant.character];
    const start = unit.startCodePointIndex + consonant.localCodePointIndex;
    if (!symbol) {
      const isBranchConsonant = VEDIC_CONSONANT_CHARACTERS.has(consonant.character);
      issues.push(makeIssue(
        isBranchConsonant ? "BRANCH_SPECIFIC_CONSONANT" : "UNMAPPED_CONSONANT",
        isBranchConsonant
          ? "यह अतिरिक्त व्यंजन शाखा/पाठ-सापेक्ष है; स्रोत-सत्यापन के बिना इसका ध्वनि-मान लागू नहीं किया गया।"
          : "इस व्यंजन के लिए स्वीकृत G2P mapping उपलब्ध नहीं है।",
        "unsupported",
        { character: consonant.character, orthographicUnit: unit.text }
      ));
      state.unsupported = true;
      continue;
    }
    const consonantInfo = CONSONANT_BY_CHARACTER.get(consonant.character);
    tokens.push(makeToken({
      symbol,
      type: "consonant",
      grapheme: consonant.character,
      startCodePointIndex: start,
      endCodePointIndex: start + 1,
      orthographicUnitIndex: unitIndex,
      features: {
        placeId: consonant.placeId || (consonantInfo && consonantInfo.placeId) || null,
        place: consonant.place || (consonantInfo && consonantInfo.place) || null,
        manner: consonant.manner || "not-further-classified",
        voicing: consonant.voicing || "not-further-classified",
        aspiration: consonant.aspiration || (consonantInfo && consonantInfo.aspiration) || "not-further-classified",
        evidenceLevel: consonant.evidenceLevel || "existing-vedic-analyzer-inventory"
      }
    }));
    processed.add(consonant.localCodePointIndex);
  }

  if (unitFeatures.vowelNucleus) {
    const symbol = findVowelSymbol(unitFeatures.vowelNucleus);
    const vowel = unitFeatures.vowelNucleus.vowel ||
      (unitFeatures.vowelNucleus.vowelId && VOWEL_BY_ID.get(unitFeatures.vowelNucleus.vowelId)?.character);
    if (!symbol || !vowel || vowelLocalIndex < 0) {
      issues.push(makeIssue(
        "VOWEL_NUCLEUS_UNRESOLVED",
        "अक्षर का स्वर-केंद्र पहचाना गया, लेकिन उसका G2P मान निश्चित नहीं हुआ।",
        "unsupported",
        { orthographicUnit: unit.text, vowelNucleus: unitFeatures.vowelNucleus }
      ));
      state.unsupported = true;
    } else {
      addBaseVowel({
        symbol,
        vowel,
        unit,
        unitIndex,
        localIndex: vowelLocalIndex,
        unitFeatures,
        tokens,
        nuclei: state.nuclei
      });
      processed.add(vowelLocalIndex);
      if (unitFeatures.vowelNucleus.source === "inherent-vowel") {
        state.rulesApplied.add("inherent-short-a");
      } else if (unitFeatures.vowelNucleus.source === "vowel-sign") {
        state.rulesApplied.add("dependent-vowel-sign");
      } else if (unitFeatures.vowelNucleus.source === "independent-vowel") {
        state.rulesApplied.add("independent-vowel");
      }
    }
  } else if (!unitFeatures.endsInVirama && unitFeatures.consonants.length) {
    issues.push(makeIssue(
      "CONSONANT_WITHOUT_RESOLVED_NUCLEUS",
      "व्यंजन-अक्षर में अंतर्निहित स्वर अपेक्षित था, लेकिन Analyzer ने स्वर-केंद्र नहीं दिया; सुरक्षित रूप से रोक दिया गया।",
      "unsupported",
      { orthographicUnit: unit.text }
    ));
    state.unsupported = true;
  }

  if (unitFeatures.consonants.length > 1) state.rulesApplied.add("virama-consonant-cluster");
  if (unitFeatures.endsInVirama) state.rulesApplied.add("virama-suppresses-inherent-a");

  let transliteration = tokens.map(token => token.symbol || "").join("");
  let lastVowelTokenIndex = -1;
  for (let i = tokens.length - 1; i >= 0; i--) {
    if (tokens[i].type === "vowel") { lastVowelTokenIndex = i; break; }
  }

  for (let localIndex = 0; localIndex < characters.length; localIndex++) {
    if (processed.has(localIndex)) continue;
    const character = characters[localIndex];
    if (JOINERS.has(character) || character === VIRAMA) continue;
    if (character === NUKTA) {
      issues.push(makeIssue(
        "NUKTA_CONSONANT_REQUIRES_REVIEW",
        "नुक्तायुक्त व्यंजन को इस संस्करण में सामान्य संस्कृत व्यंजन के बराबर मानकर transliterate नहीं किया गया।",
        "unsupported",
        { orthographicUnit: unit.text, localCodePointIndex: localIndex }
      ));
      state.unsupported = true;
      continue;
    }

    const category = getCharacterCategory(character);
    const characterInfo = getCharacterInfo(character);
    const absoluteStart = unit.startCodePointIndex + localIndex;
    if (!characterInfo.found && /\p{M}/u.test(character)) {
      issues.push(makeIssue(
        "UNSUPPORTED_COMBINING_MARK",
        "अज्ञात combining mark सुरक्षित रखा गया; उसका phonemic मान अनुमानित नहीं किया गया।",
        "unsupported",
        { character, codePoint: characterInfo.codePoint || null }
      ));
      state.unsupported = true;
      continue;
    }
    if (category === "nasalization" && character === "ं") {
      tokens.push(makeToken({
        symbol: "ṃ",
        type: "anusvara",
        grapheme: character,
        startCodePointIndex: absoluteStart,
        endCodePointIndex: absoluteStart + 1,
        orthographicUnitIndex: unitIndex,
        features: { realization: "preserved; homorganic assimilation not inferred" },
        contextSensitive: true
      }));
      transliteration += "ṃ";
      issues.push(makeIssue(
        "ANUSVARA_REALIZATION_CONTEXTUAL",
        "अनुस्वार को ṃ के रूप में सुरक्षित रखा गया है; अगले वर्ण/पाठ-परंपरा के अनुसार नासिक्य रूप अपने-आप नहीं बदला गया।",
        "context"
      ));
      state.contextSensitive = true;
      state.rulesApplied.add("anusvara-preserved");
      continue;
    }
    if (category === "nasalization" && character === "ँ") {
      if (lastVowelTokenIndex < 0) {
        issues.push(makeIssue(
          "CANDRABINDU_WITHOUT_LOCAL_VOWEL",
          "चन्द्रबिन्दु मिला, लेकिन उसी अक्षर-खंड में स्वर-केंद्र नहीं मिला; नासिक्यकरण का लक्ष्य अनुमानित नहीं किया गया।",
          "unsupported",
          { orthographicUnit: unit.text }
        ));
        state.unsupported = true;
      } else {
        tokens.push(makeToken({
          symbol: null,
          type: "vowel-nasalization",
          grapheme: character,
          startCodePointIndex: absoluteStart,
          endCodePointIndex: absoluteStart + 1,
          orthographicUnitIndex: unitIndex,
          features: { attachesToTokenIndex: lastVowelTokenIndex, renderingMark: "\u0303" },
          contextSensitive: true
        }));
        transliteration += "\u0303";
        state.rulesApplied.add("chandrabindu-nasalizes-vowel");
      }
      continue;
    }
    if (category === "visarga" && VISARGA_MARKS.has(character)) {
      tokens.push(makeToken({
        symbol: "ḥ",
        type: "visarga",
        grapheme: character,
        startCodePointIndex: absoluteStart,
        endCodePointIndex: absoluteStart + 1,
        orthographicUnitIndex: unitIndex,
        features: { realization: "preserved; jihvamuliya/upadhmaniya not inferred" },
        contextSensitive: true
      }));
      transliteration += "ḥ";
      issues.push(makeIssue(
        "VISARGA_REALIZATION_CONTEXTUAL",
        "विसर्ग को ḥ के रूप में सुरक्षित रखा गया है; जिह्वामूलीय/उपध्मानीय या अन्य रूप संदर्भ के बिना नहीं चुना गया।",
        "context"
      ));
      state.contextSensitive = true;
      state.rulesApplied.add("visarga-preserved");
      continue;
    }
    if (category === "vedic-accent" || category === "accent-or-transliteration-mark" ||
        category === "special-nasalization" || getCharacterInfo(character).pronunciationStatus === "unknown-preserve-original") {
      issues.push(makeIssue(
        "VEDIC_OR_SPECIAL_MARK_REQUIRES_CONTEXT",
        "वैदिक/विशेष चिह्न पहचाना गया है, लेकिन उसकी शाखा-विशिष्ट ध्वनि-प्राप्ति इस G2P संस्करण में लागू नहीं है। मूल चिह्न सुरक्षित है।",
        "context",
        { character, codePoint: getCharacterInfo(character).codePoint || null }
      ));
      state.contextRequired = true;
      unitRequiresContext = true;
      continue;
    }
    if (category === "avagraha") {
      tokens.push(makeToken({
        symbol: "’",
        type: "elision-marker",
        grapheme: character,
        startCodePointIndex: absoluteStart,
        endCodePointIndex: absoluteStart + 1,
        orthographicUnitIndex: unitIndex,
        features: { phoneticSegment: false }
      }));
      transliteration += "’";
      continue;
    }
    if (category === "punctuation" || category === "editorial-mark") continue;
    if (category === "digit") {
      issues.push(makeIssue(
        "NUMERIC_READING_REQUIRED",
        "संख्या को संस्कृत शब्दों में बदलने की नीति इस G2P संस्करण में लागू नहीं है।",
        "context",
        { character }
      ));
      state.contextRequired = true;
      continue;
    }
    if (category === "vowel-sign" || category === "consonant" || category === "vowel") continue;
    if (category === "orthographic-mark") {
      issues.push(makeIssue(
        "ORTHOGRAPHIC_MARK_REQUIRES_REVIEW",
        "यह लिप्यात्मक चिह्न पहचाना गया, लेकिन इसके phonemic व्यवहार का नियम निर्धारित नहीं है।",
        "unsupported",
        { character, orthographicUnit: unit.text }
      ));
      state.unsupported = true;
      continue;
    }
    if (category === "unknown" || category === "outside-pronunciation-inventory" ||
        category === "unmapped-or-unassigned-block-codepoint" || category === "unknown-combining-mark") {
      issues.push(makeIssue(
        "UNSUPPORTED_GRAPHEME",
        "असमर्थित अक्षर/चिह्न मिला; उसे हटाया या अनुमान से बदला नहीं गया।",
        "unsupported",
        { character, codePoint: getCharacterInfo(character).codePoint || null }
      ));
      state.unsupported = true;
    }
  }

  if (unitFeatures.vowelSigns.length > 1) {
    issues.push(makeIssue(
      "MULTIPLE_VOWEL_SIGNS_IN_UNIT",
      "एक अक्षर-खंड में एक से अधिक स्वर-मात्राएँ मिलीं; अंतिम मात्रा को स्वतः सही मानकर पूरा G2P प्रमाणित नहीं किया गया।",
      "unsupported",
      { orthographicUnit: unit.text, vowelSigns: unitFeatures.vowelSigns.map(item => item.character) }
    ));
    state.unsupported = true;
  }

  return {
    kind: segmentKind,
    text: unit.text,
    tokens,
    issues,
    transliteration: (state.unsupported && issues.some(item => item.severity === "unsupported")) || unitRequiresContext
      ? null
      : transliteration
  };
}

function resolveStatus(state) {
  if (state.unsupported) return "partial";
  if (state.contextRequired) return "needs-context";
  if (state.contextSensitive) return "context-sensitive";
  return "complete";
}

function analyzeSanskritG2P(text, options = {}) {
  if (typeof text !== "string") {
    throw new SanskritG2PError("G2P input string होना चाहिए।", "INVALID_G2P_INPUT");
  }
  if (!isObject(options)) {
    throw new SanskritG2PError("G2P options एक plain Object होना चाहिए।", "INVALID_G2P_OPTIONS");
  }
  const inputLength = codePointLength(text);
  if (inputLength > MAX_INPUT_CODE_POINTS) {
    throw new SanskritG2PError(
      "G2P input अधिकतम " + MAX_INPUT_CODE_POINTS + " Unicode code points का हो सकता है।",
      "G2P_INPUT_TOO_LONG",
      { inputLength, maxInputCodePoints: MAX_INPUT_CODE_POINTS }
    );
  }

  const analyzerOptions = {};
  if (typeof options.shakha === "string" && options.shakha.trim()) analyzerOptions.shakha = options.shakha;
  const orthographicAnalysis = analyzeAksharaPhonetics(text, analyzerOptions);
  const vedicAnalysis = analyzeVedicText(text, analyzerOptions);
  const aksharas = segmentDevanagariAksharas(text);
  if (orthographicAnalysis.orthographicUnits.length !== aksharas.length ||
      orthographicAnalysis.orthographicUnits.some((item, index) =>
        item.text !== aksharas[index].text ||
        item.startCodePointIndex !== aksharas[index].startCodePointIndex
      )) {
    throw new SanskritG2PError(
      "मौजूदा Vedic Analyzer और Akshara Segmenter के परिणामों में असंगति मिली।",
      "ANALYZER_SEGMENTATION_MISMATCH"
    );
  }

  const state = {
    unsupported: false,
    contextRequired: false,
    contextSensitive: false,
    rulesApplied: new Set(),
    nuclei: []
  };
  const segments = [];
  const issues = [];
  const phonemeSequence = [];

  aksharas.forEach((unit, unitIndex) => {
    const feature = orthographicAnalysis.orthographicUnits[unitIndex];
    const result = analyzeOneUnit(unit, feature, unitIndex, state);
    result.tokens.forEach(token => phonemeSequence.push(token));
    result.issues.forEach(item => issues.push(item));
    segments.push(freezeRecord({
      index: unitIndex,
      kind: result.kind,
      text: result.text,
      startCodePointIndex: unit.startCodePointIndex,
      endCodePointIndex: unit.endCodePointIndex,
      transliteration: result.transliteration,
      tokens: result.tokens,
      issues: result.issues,
      pauseHint: result.pauseHint || null
    }));
  });

  if (vedicAnalysis.needsBranchContext || vedicAnalysis.vedicMarks.length) {
    state.contextRequired = true;
    if (!issues.some(item => item.code === "VEDIC_OR_SPECIAL_MARK_REQUIRES_CONTEXT")) {
      issues.push(makeIssue(
        "VEDIC_BRANCH_CONTEXT_REQUIRED",
        "पाठ में वैदिक/शाखा-सापेक्ष संकेत हैं। केवल लिपि-पहचान से उनका स्वराघात या गायन-रूप निर्धारित नहीं किया जाएगा।",
        "context",
        { shakha: orthographicAnalysis.shakha || null, vedicMarkCount: vedicAnalysis.vedicMarks.length }
      ));
    }
  }
  if (vedicAnalysis.unclassifiedMarks.length) {
    state.unsupported = true;
    vedicAnalysis.unclassifiedMarks.forEach(item => {
      issues.push(makeIssue(
        "UNCLASSIFIED_COMBINING_MARK",
        "अज्ञात combining mark सुरक्षित रखा गया; उसका phonemic मान अनुमानित नहीं किया गया।",
        "unsupported",
        { character: item.character, codePoint: item.codePoint, index: item.index }
      ));
    });
  }

  const status = resolveStatus(state);
  const transliterationComplete = !state.contextRequired &&
    segments.every(segment => segment.transliteration !== null);
  const phonemicTransliteration = transliterationComplete ? segments.map(segment => segment.transliteration).join("") : null;
  const wordCount = (text.match(/[^\s]+/gu) || []).length;
  const output = {
    schema: "swar-sadhika.sanskrit-g2p",
    schemaVersion: 1,
    engineVersion: SANSKRIT_G2P_ENGINE_VERSION,
    contractVersion: SANSKRIT_G2P_CONTRACT_VERSION,
    sourceAnalyzerVersion: VEDIC_PRONUNCIATION_VERSION,
    alphabet: SANSKRIT_G2P_ALPHABET,
    originalText: text,
    originalTextPreserved: true,
    inputCodePointCount: inputLength,
    wordCount,
    status,
    complete: status === "complete",
    contextSensitive: status === "context-sensitive",
    requiresContext: status === "needs-context",
    hasUnsupportedGraphemes: status === "partial",
    phonemicTransliteration,
    phonemeSequence: Object.freeze(phonemeSequence),
    phonemeCount: phonemeSequence.filter(item => item.type !== "elision-marker").length,
    vowelNuclei: Object.freeze(state.nuclei),
    orthographicUnits: Object.freeze(segments),
    rulesApplied: Object.freeze(Array.from(state.rulesApplied).sort()),
    warnings: Object.freeze(issues),
    analysis: orthographicAnalysis,
    vedicAnalysis: freezeRecord({
      needsBranchContext: vedicAnalysis.needsBranchContext,
      vedicMarkCount: vedicAnalysis.vedicMarks.length,
      unclassifiedMarkCount: vedicAnalysis.unclassifiedMarks.length,
      originalTextPreserved: vedicAnalysis.originalTextPreserved
    }),
    outputContract: freezeRecord({
      ipa: null,
      nativeSpeechText: null,
      phoneticSyllablesInferred: false,
      melodyGenerated: false,
      audioGenerated: false,
      note: "यह broad phonemic G2P analysis है; IPA, syllable timing, Native TTS rendering या singing audio नहीं।"
    }),
    policy: "मूल पाठ अक्षरशः सुरक्षित है। केवल स्पष्ट orthographic mappings लागू हैं; संदिग्ध नियम अनुमान से लागू नहीं होते।"
  };
  return freezeRecord(output);
}

function transliterateSanskritG2P(text, options = {}) {
  const result = analyzeSanskritG2P(text, options);
  return result.phonemicTransliteration;
}

function getSanskritG2PDiagnostics(text, options = {}) {
  const result = analyzeSanskritG2P(text, options);
  return freezeRecord({
    engineVersion: result.engineVersion,
    status: result.status,
    complete: result.complete,
    inputCodePointCount: result.inputCodePointCount,
    wordCount: result.wordCount,
    orthographicUnitCount: result.orthographicUnits.length,
    phonemeCount: result.phonemeCount,
    vowelNucleusCount: result.vowelNuclei.length,
    ruleCount: result.rulesApplied.length,
    rulesApplied: result.rulesApplied,
    warningCount: result.warnings.length,
    warningCodes: result.warnings.map(item => item.code),
    originalTextPreserved: result.originalTextPreserved,
    nativeSpeechTextProduced: false,
    ipaProduced: false,
    note: result.outputContract.note
  });
}

function selfTest() {
  const checks = [];
  const check = (id, passed, details = "") => checks.push(Object.freeze({
    id, passed: Boolean(passed), details: String(details || "")
  }));
  const run = (text, options = {}) => analyzeSanskritG2P(text, options);
  const basic = run("ॐ नमः शिवाय");

  check("API-VERSION", SANSKRIT_G2P_ENGINE_VERSION === "1.0.0");
  check("EXISTING-VEDIC-ANALYZER-REUSED", typeof analyzeAksharaPhonetics === "function" &&
    typeof analyzeVedicText === "function" && typeof segmentDevanagariAksharas === "function");
  check("OM-NAMAH-SHIVAYA-TRANSLITERATION",
    basic.phonemicTransliteration === "oṃ namaḥ śivāya",
    basic.phonemicTransliteration || "null");
  check("OM-NAMAH-SHIVAYA-STATUS", basic.status === "context-sensitive",
    basic.status);
  check("ORIGINAL-TEXT-IMMUTABLE", basic.originalText === "ॐ नमः शिवाय" && basic.originalTextPreserved);

  const inherent = run("क");
  check("INHERENT-A", inherent.phonemicTransliteration === "ka" &&
    inherent.phonemeSequence.length === 2 && inherent.phonemeSequence[1].features.source === "inherent-vowel");

  const virama = run("क्");
  check("VIRAMA-SUPPRESSES-INHERENT-A", virama.phonemicTransliteration === "k" &&
    virama.phonemeSequence.length === 1 && virama.rulesApplied.includes("virama-suppresses-inherent-a"));

  const conjunct = run("क्ष");
  check("CONJUNCT-CLUSTER", conjunct.phonemicTransliteration === "kṣa" &&
    conjunct.phonemeSequence.filter(item => item.type === "consonant").length === 2);

  const aspirate = run("ख");
  check("ASPIRATED-STOP-IS-ONE-PHONEME", aspirate.phonemicTransliteration === "kha" &&
    aspirate.phonemeSequence[0].symbol === "kh" &&
    aspirate.phonemeSequence[0].features.aspiration === "aspirated");

  const retroflex = run("ट");
  const dental = run("त");
  check("RETROFLEX-DENTAL-DISTINCTION", retroflex.phonemicTransliteration === "ṭa" &&
    dental.phonemicTransliteration === "ta");

  const shortLong = run("अआ");
  check("SHORT-LONG-VOWEL-QUANTITY", shortLong.phonemicTransliteration === "aā" &&
    shortLong.vowelNuclei.map(item => item.teachingMatras).join(",") === "1,2");

  const allVowels = run("अआइईउऊऋॠऌॡएऐओऔ");
  check("ALL-FOURTEEN-VOWELS", allVowels.phonemicTransliteration === "aāiīuūr̥r̥̄l̥l̥̄eaioau" &&
    allVowels.vowelNuclei.length === 14);

  const dependentVowel = run("कि");
  check("DEPENDENT-VOWEL-SIGN", dependentVowel.phonemicTransliteration === "ki" &&
    dependentVowel.phonemeSequence[1].features.source === "vowel-sign");

  const anusvara = run("अं");
  const candrabindu = run("अँ");
  check("ANUSVARA-AND-CANDRABINDU-DIFFER", anusvara.phonemicTransliteration === "aṃ" &&
    candrabindu.phonemicTransliteration === "ã" &&
    anusvara.phonemeSequence.some(item => item.type === "anusvara") &&
    candrabindu.phonemeSequence.some(item => item.type === "vowel-nasalization"));

  const visarga = run("अः");
  check("VISARGA-PRESERVED-NOT-ALLOPHONIZED", visarga.phonemicTransliteration === "aḥ" &&
    visarga.warnings.some(item => item.code === "VISARGA_REALIZATION_CONTEXTUAL"));

  const avagraha = run("सोऽहम्");
  check("AVAGRAHA-ELISION-MARKER", avagraha.phonemicTransliteration === "so’ham" &&
    avagraha.phonemeSequence.some(item => item.type === "elision-marker"));

  const danda = run("रामः।");
  check("DANDA-PAUSE-PRESERVED", danda.phonemicTransliteration === "rāmaḥ।" &&
    danda.orthographicUnits.some(item => item.pauseHint === "text-boundary"));

  const doubleDanda = run("रामः॥");
  check("DOUBLE-DANDA-VERSE-BOUNDARY", doubleDanda.orthographicUnits.some(item => item.pauseHint === "verse-boundary"));

  const separated = run("क ख");
  check("WHITESPACE-PRESERVED", separated.phonemicTransliteration === "ka kha");

  const unknownCombining = run("अ\u{1CFB}");
  check("UNKNOWN-COMBINING-MARK-SAFE-PARTIAL", unknownCombining.status === "partial" &&
    unknownCombining.phonemicTransliteration === null &&
    unknownCombining.warnings.some(item => item.code === "UNCLASSIFIED_COMBINING_MARK"));

  const accent = run("अ॑ग्नि");
  check("VEDIC-ACCENT-REQUIRES-CONTEXT", accent.status === "needs-context" &&
    accent.phonemicTransliteration === null &&
    accent.warnings.some(item => item.code === "VEDIC_OR_SPECIAL_MARK_REQUIRES_CONTEXT"));

  const branchConsonant = run("ळ");
  check("BRANCH-CONSONANT-NOT-GUESSED", branchConsonant.status === "partial" &&
    branchConsonant.warnings.some(item => item.code === "BRANCH_SPECIFIC_CONSONANT"));

  const nukta = run("क़");
  check("NUKTA-CHARACTER-NOT-ASSUMED", nukta.status === "partial" &&
    nukta.warnings.some(item => item.code === "NUKTA_CONSONANT_REQUIRES_REVIEW"));

  const digit = run("१२");
  check("DIGITS-REQUIRE-READING-POLICY", digit.status === "needs-context" &&
    digit.phonemicTransliteration === null);

  const mixed = run("ॐ, नमः!");
  check("PUNCTUATION-PRESERVED", mixed.phonemicTransliteration === "oṃ, namaḥ!");

  const noMutation = run("क् ष");
  check("NO-SOURCE-MUTATION", noMutation.originalText === "क् ष" &&
    noMutation.orthographicUnits.map(item => item.text).join("") === "क् ष");

  let invalidInput = false;
  try { run(12); } catch (error) { invalidInput = error.code === "INVALID_G2P_INPUT"; }
  check("INVALID-INPUT-REJECTED", invalidInput);

  let invalidOptions = false;
  try { run("क", []); } catch (error) { invalidOptions = error.code === "INVALID_G2P_OPTIONS"; }
  check("INVALID-OPTIONS-REJECTED", invalidOptions);

  let oversized = false;
  try { run("क".repeat(MAX_INPUT_CODE_POINTS + 1)); }
  catch (error) { oversized = error.code === "G2P_INPUT_TOO_LONG"; }
  check("INPUT-LENGTH-LIMIT", oversized);

  check("OUTPUT-DEEPLY-FROZEN", Object.isFrozen(basic) &&
    Object.isFrozen(basic.phonemeSequence) && Object.isFrozen(basic.phonemeSequence[0]) &&
    Object.isFrozen(basic.warnings));

  check("NO-IPA-OR-AUDIO-CLAIM", basic.outputContract.ipa === null &&
    basic.outputContract.nativeSpeechText === null &&
    basic.outputContract.audioGenerated === false &&
    basic.outputContract.melodyGenerated === false);

  const failed = checks.filter(item => !item.passed);
  return Object.freeze({
    module: "sanskrit-g2p-engine",
    version: SANSKRIT_G2P_ENGINE_VERSION,
    sourceAnalyzerVersion: VEDIC_PRONUNCIATION_VERSION,
    status: failed.length ? "FAILED" : "PASSED",
    total: checks.length,
    passed: checks.length - failed.length,
    failed: failed.length,
    checks: Object.freeze(checks),
    failures: Object.freeze(failed)
  });
}

const SANSKRIT_G2P_API = Object.freeze({
  version: SANSKRIT_G2P_ENGINE_VERSION,
  contractVersion: SANSKRIT_G2P_CONTRACT_VERSION,
  alphabet: SANSKRIT_G2P_ALPHABET,
  analyze: analyzeSanskritG2P,
  transliterate: transliterateSanskritG2P,
  getDiagnostics: getSanskritG2PDiagnostics,
  selfTest
});

return Object.freeze({SANSKRIT_G2P_ENGINE_VERSION,SANSKRIT_G2P_CONTRACT_VERSION,SANSKRIT_G2P_ALPHABET,SanskritG2PError,analyzeSanskritG2P,transliterateSanskritG2P,getSanskritG2PDiagnostics,selfTest,SANSKRIT_G2P_API});
})();

/* ===== 3 · SANSKRIT PRONUNCIATION COMPILER ===== */
const Compiler = (() => {
const {analyzeVedicText,analyzePronunciationCandidates} = Vedic;
/* Swar-Sadhika — Sanskrit Pronunciation Compiler.
 * SWR-TTS-COMPILER-07 — exact-token Hindi Native TTS phonetic-spelling trial.
 * No DOM, network, storage, dynamic imports, code execution, or global browser access.
 * Original Sanskrit text changes only for exact/contextual-exact Lexicon matches whose
 * speech application is explicitly enabled and whose nativeSpeechText is valid, or for
 * the narrowly scoped, exact Hindi-voice compatibility forms declared below.
 * Review, primary-source verification, phonetic review, and voice-test status are not
 * speech-application gates; declared voice restrictions and structural safety checks remain.
 */

const SANSKRIT_PRONUNCIATION_COMPILER_VERSION = "1.4.3";
const SWR_TTS_COMPILER_IMPROVEMENT_ID = "SWR-TTS-COMPILER-07";

const NATIVE_TTS_ENGINE = "Web Speech API SpeechSynthesis";
const MAX_TEXT_LENGTH = 100000;
const DEVANAGARI_TOKEN = /^[\u0900-\u097F\uA8E0-\uA8FF\u{11B00}-\u{11B0A}\u{1CD0}-\u{1CFA}]+$/u;
const WORD_PATTERN_SOURCE = "[\\u0900-\\u097F\\uA8E0-\\uA8FF\\u{11B00}-\\u{11B0A}\\u{1CD0}-\\u{1CFA}]+";
const CONFIDENCE_STATES = new Set(["verified", "fallback", "ambiguous", "orthographic-boundary-only"]);

/*
 * These exact-token aliases are a temporary Native Hindi TTS compatibility layer.
 * They affect only speechText for hi-IN local voices. The original Sanskrit, on-screen
 * text, and G2P source remain unchanged. These are not grammar/orthography corrections,
 * IPA, voice-cloning, or a claim of verified recitation; they require device listening.
 */
const NATIVE_HI_TTS_COMPATIBILITY_RULES = Object.freeze([
  Object.freeze({ id: "shiv-tandava-compound-01", term: "जटाटवीगलज्जलप्रवाहपावितस्थले", nativeSpeechText: "जटाटवी गलज्जल प्रवाह पावित स्थले" }),
  Object.freeze({ id: "shiv-tandava-compound-02", term: "तुङ्गमालिकाम्", nativeSpeechText: "तुङ्ग मालिकाम्" }),
  Object.freeze({ id: "shiv-tandava-compound-03", term: "चण्डताण्डवं", nativeSpeechText: "चण्ड ताण्डवं" }),
  Object.freeze({ id: "shiv-tandava-compound-04", term: "जटाकटाहसम्भ्रमभ्रमन्निलिम्पनिर्झरी", nativeSpeechText: "जटा कटाह सम्भ्रम भ्रमन् निलिम्प निर्झरी" }),
  Object.freeze({ id: "shiv-tandava-compound-05", term: "विलोलवीचिवल्लरीविराजमानमूर्धनि", nativeSpeechText: "विलोल वीचि वल्लरी विराजमान मूर्धनि" }),
  Object.freeze({ id: "shiv-tandava-compound-06", term: "किशोरचन्द्रशेखरे", nativeSpeechText: "किशोर चन्द्र शेखरे" }),
  Object.freeze({ id: "shiv-tandava-compound-07", term: "धराधरेन्द्रनन्दिनीविलासबन्धुबन्धुर", nativeSpeechText: "धराधरेन्द्र नन्दिनी विलास बन्धु बन्धुर" }),
  Object.freeze({ id: "shiv-tandava-compound-08", term: "स्फुरद्दिगन्तसन्ततिप्रमोदमानमानसे", nativeSpeechText: "स्फुरद् दिगन्त सन्तति प्रमोदमान मानसे" }),
  Object.freeze({ id: "shiv-tandava-compound-09", term: "कृपाकटाक्षधोरणीनिरुद्धदुर्धरापदि", nativeSpeechText: "कृपा कटाक्ष धोरणी निरुद्ध दुर्धरापदि" }),
  Object.freeze({ id: "shiv-tandava-compound-10", term: "क्वचिद्दिगम्बरे", nativeSpeechText: "क्वचिद् दिगम्बरे" }),
  Object.freeze({ id: "shiv-tandava-compound-11", term: "पिङ्गलस्फुरत्फणा", nativeSpeechText: "पिङ्गल स्फुरत् फणा" }),
  Object.freeze({ id: "shiv-tandava-compound-12", term: "कदम्बकुङ्कुमद्रवप्रलिप्तदिग्वधूमुखे", nativeSpeechText: "कदम्ब कुङ्कुम द्रव प्रलिप्त दिग्वधू मुखे" }),
  Object.freeze({ id: "shiv-tandava-compound-13", term: "मदान्धसिन्धुरस्फुरत्त्वगुत्तरीयमेदुरे", nativeSpeechText: "मदान्ध सिन्धुर स्फुरत् त्वगुत्तरीय मेदुरे" }),
  Object.freeze({ id: "shiv-tandava-compound-14", term: "विनोदमद्भुतं", nativeSpeechText: "विनोद मद्भुतम्" }),
  Object.freeze({ id: "shiv-tandava-compound-15", term: "सहस्रलोचनप्रभृत्यशेषलेखशेखर", nativeSpeechText: "सहस्र लोचन प्रभृत्यशेष लेख शेखर" }),
  Object.freeze({ id: "shiv-tandava-compound-16", term: "प्रसूनधूलिधोरणीविधूसराङ्घ्रिपीठभूः", nativeSpeechText: "प्रसून धूलि धोरणी विधूसराङ्घ्रि पीठ भूः" }),
  Object.freeze({ id: "shiv-tandava-compound-17", term: "चकोरबन्धुशेखरः", nativeSpeechText: "चकोर बन्धु शेखरः" }),
  Object.freeze({ id: "shiv-tandava-compound-18", term: "ललाटचत्वरज्वलद्धनञ्जयस्फुलिङ्गभा", nativeSpeechText: "ललाट चत्वर ज्वलद् धनञ्जय स्फुलिङ्ग भा" }),
  Object.freeze({ id: "shiv-tandava-compound-19", term: "निपीतपञ्चसायकं", nativeSpeechText: "निपीत पञ्च सायकं" }),
  Object.freeze({ id: "shiv-tandava-compound-20", term: "नमन्निलिम्पनायकम्", nativeSpeechText: "नमन् निलिम्प नायकम्" }),
  Object.freeze({ id: "shiv-tandava-compound-21", term: "सुधामयूखलेखया", nativeSpeechText: "सुधा मयूख लेखया" }),
  Object.freeze({ id: "shiv-tandava-compound-22", term: "विराजमानशेखरं", nativeSpeechText: "विराजमान शेखरं" }),
  Object.freeze({ id: "shiv-tandava-compound-23", term: "महाकपालिसम्पदे", nativeSpeechText: "महाकपालि सम्पदे" }),
  Object.freeze({ id: "shiv-tandava-compound-24", term: "नवीनमेघमण्डलीनिरुद्धदुर्धरस्फुरत्", nativeSpeechText: "नवीन मेघ मण्डली निरुद्ध दुर्धर स्फुरत्" }),
  Object.freeze({ id: "shiv-tandava-compound-25", term: "कुहूनिशीथिनीतमःप्रबन्धबद्धकन्धरः", nativeSpeechText: "कुहू निशीथिनी तमः प्रबन्ध बद्ध कन्धरः" }),
  Object.freeze({ id: "shiv-tandava-compound-26", term: "कृत्तिसिन्धुरः", nativeSpeechText: "कृत्ति सिन्धुरः" }),
  Object.freeze({ id: "shiv-tandava-compound-27", term: "कलानिधानबन्धुरः", nativeSpeechText: "कला निधान बन्धुरः" }),
  Object.freeze({ id: "shiv-tandava-compound-28", term: "जगद्धुरन्धरः", nativeSpeechText: "जगद् धुरन्धरः" }),
  Object.freeze({ id: "shiv-tandava-compound-29", term: "प्रफुल्लनीलपङ्कजप्रपञ्चकालिमप्रभावलम्बिकण्ठकन्दलीरुचिप्रबद्धकन्धरम्", nativeSpeechText: "प्रफुल्ल नील पङ्कज प्रपञ्च कालिम प्रभा वलम्बि कण्ठ कन्दली रुचि प्रबद्ध कन्धरम्" }),
  Object.freeze({ id: "shiv-tandava-compound-30", term: "अखर्वसर्वमङ्गलाकलाकदम्बमञ्जरी", nativeSpeechText: "अखर्व सर्वमङ्गला कला कदम्ब मञ्जरी" }),
  Object.freeze({ id: "shiv-tandava-compound-31", term: "रसप्रवाहमाधुरीविजृम्भणामधुव्रतम्", nativeSpeechText: "रस प्रवाह माधुरी विजृम्भणा मधुव्रतम्" }),
  Object.freeze({ id: "shiv-tandava-compound-32", term: "विनिर्गमत्क्रमस्फुरत्करालभालहव्यवाट्", nativeSpeechText: "विनिर्गमत् क्रम स्फुरत् कराल भाल हव्यवाट्" }),
  Object.freeze({ id: "shiv-tandava-compound-33", term: "ध्वनिक्रमप्रवर्तितप्रचण्डताण्डवः", nativeSpeechText: "ध्वनि क्रम प्रवर्तित प्रचण्ड ताण्डवः" }),
  Object.freeze({ id: "shiv-tandava-compound-34", term: "गरिष्ठरत्नलोष्ठयोः", nativeSpeechText: "गरिष्ठ रत्न लोष्ठयोः" }),
  Object.freeze({ id: "shiv-tandava-compound-35", term: "सुहृद्विपक्षपक्षयोः", nativeSpeechText: "सुहृद् विपक्ष पक्षयोः" }),
  Object.freeze({ id: "shiv-tandava-compound-36", term: "तृणारविन्दचक्षुषोः", nativeSpeechText: "तृणारविन्द चक्षुषोः" }),
  Object.freeze({ id: "shiv-tandava-compound-37", term: "प्रजामहीमहेन्द्रयोः", nativeSpeechText: "प्रजा मही महेन्द्रयोः" }),
  Object.freeze({ id: "shiv-tandava-compound-38", term: "समप्रवृत्तिकः", nativeSpeechText: "सम प्रवृत्तिकः" }),
  Object.freeze({ id: "shiv-tandava-compound-39", term: "निलिम्पनिर्झरीनिकुञ्जकोटरे", nativeSpeechText: "निलिम्प निर्झरी निकुञ्ज कोटरे" }),
  Object.freeze({ id: "shiv-tandava-compound-40", term: "विमुक्तदुर्मतिः", nativeSpeechText: "विमुक्त दुर्मतिः" }),
  Object.freeze({ id: "shiv-tandava-compound-41", term: "विमुक्तलोललोचनो", nativeSpeechText: "विमुक्त लोल लोचनो" }),
  Object.freeze({ id: "shiv-tandava-compound-42", term: "ललामभाललग्नकः", nativeSpeechText: "ललाम भाल लग्नकः" }),
  Object.freeze({ id: "shiv-tandava-compound-43", term: "दशवक्त्रगीतं", nativeSpeechText: "दश वक्त्र गीतं" }),
  Object.freeze({ id: "shiv-tandava-compound-44", term: "शम्भुपूजनपरं", nativeSpeechText: "शम्भु पूजन परं" }),
  Object.freeze({ id: "shiv-tandava-compound-45", term: "रथगजेन्द्रतुरङ्गयुक्तां", nativeSpeechText: "रथ गजेन्द्र तुरङ्ग युक्तां" }),
  Object.freeze({ id: "shiv-tandava-final-anusvara-02", term: "प्रचण्डताण्डवं", nativeSpeechText: "प्रचण्डताण्डवम्" }),
  Object.freeze({ id: "shiv-tandava-final-anusvara-03", term: "अञ्जलिं", nativeSpeechText: "अञ्जलिम्" }),
  Object.freeze({ id: "shiv-tandava-final-anusvara-04", term: "इमं", nativeSpeechText: "इमम्" }),
  Object.freeze({ id: "shiv-tandava-final-anusvara-05", term: "उत्तमोत्तमं", nativeSpeechText: "उत्तमोत्तमम्" }),
  Object.freeze({ id: "shiv-tandava-final-anusvara-06", term: "स्तवं", nativeSpeechText: "स्तवम्" }),

  Object.freeze({ id: "rudrashtaka-final-anusvara-nirvanarupam", term: "निर्वाणरूपं", nativeSpeechText: "निर्वाणरूपम्" }),
  Object.freeze({ id: "rudrashtaka-final-anusvara-nijam", term: "निजं", nativeSpeechText: "निजम्" }),
  Object.freeze({ id: "rudrashtaka-final-anusvara-niriham", term: "निरीहं", nativeSpeechText: "निरीहम्" }),
  Object.freeze({ id: "rudrashtaka-final-anusvara-gotitamisham", term: "गोतीतमीशं", nativeSpeechText: "गोतीतमीशम्" }),
  Object.freeze({ id: "rudrashtaka-janga-short-hi-tts", term: "भुजङ्ग", nativeSpeechText: "भुजन्ग" }),
  Object.freeze({ id: "rudrashtaka-janga-hi-tts", term: "भुजङ्गा", nativeSpeechText: "भुजन्गा" }),
  Object.freeze({ id: "rudrashtaka-avagraha-bajeham", term: "भजेऽहं", nativeSpeechText: "भजेहम्" }),
  Object.freeze({ id: "rudrashtaka-avagraha-natoham", term: "नतोऽहम्", nativeSpeechText: "नतोहम्" }),
  Object.freeze({ id: "rudrashtaka-avagraha-bajeham-halant-variant", term: "भजेऽहम्", nativeSpeechText: "भजेहम्" }),
  Object.freeze({ id: "rudrashtaka-avagraha-bajeham-explicit-a-m", term: "भजेअहम्", nativeSpeechText: "भजेहम्" }),
  Object.freeze({ id: "rudrashtaka-avagraha-bajeham-explicit-a-anusvara", term: "भजेअहं", nativeSpeechText: "भजेहम्" }),
  Object.freeze({ id: "rudrashtaka-avagraha-natoham-explicit-a-m", term: "नतोअहम्", nativeSpeechText: "नतोहम्" }),
  Object.freeze({ id: "rudrashtaka-avagraha-natoham-explicit-a-anusvara", term: "नतोअहं", nativeSpeechText: "नतोहम्" }),
  Object.freeze({ id: "rudrashtaka-avagraha-natoham-anusvara-variant", term: "नतोऽहं", nativeSpeechText: "नतोहम्" })
]);



const SANSKRIT_TTS_RECITATION_CHUNKING_RULES = Object.freeze([
  ...NATIVE_HI_TTS_COMPATIBILITY_RULES
    .filter(rule =>
      rule.id.startsWith("shiv-tandava-compound-") &&
      rule.term.replace(/\s+/gu, "") === rule.nativeSpeechText.replace(/\s+/gu, "")
    )
    .map(rule => Object.freeze({
      id: rule.id, term: rule.term, nativeSpeechText: rule.nativeSpeechText,
      ruleType: "orthographic-recitation-boundary"
    })),
  Object.freeze({
    id: "shiv-tandava-bhujanga-tunga-malikam-full-compound",
    term: "भुजङ्गतुङ्गमालिकाम्",
    nativeSpeechText: "भुजङ्ग तुङ्ग मालिकाम्",
    ruleType: "orthographic-recitation-boundary"
  })
]);

class SanskritPronunciationCompilerError extends Error {
  constructor(message, code = "SANSKRIT_COMPILER_ERROR", details = null) {
    super(message);
    this.name = "SanskritPronunciationCompilerError";
    this.code = code;
    this.details = details;
  }
}

function isObject(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function deepFreeze(value) {
  if (Array.isArray(value)) return Object.freeze(value.map(deepFreeze));
  if (!isObject(value)) return value;
  const copy = {};
  Object.keys(value).forEach(key => { copy[key] = deepFreeze(value[key]); });
  return Object.freeze(copy);
}

function makeWarning(code, message, severity = "warning", details = null) {
  return deepFreeze({ code, message, severity, details });
}

function normalizeTextToken(value) {
  return String(value || "").normalize("NFC").trim();
}

function normalizeLocale(value) {
  return typeof value === "string" ? value.trim().replace(/_/g, "-").toLowerCase() : "";
}

function normalizeBcp47Locale(value) {
  if (!isNonEmptyString(value)) return "";
  const candidate = value.trim().replace(/_/g, "-");
  if (!isValidLocale(candidate)) return "";
  return candidate.split("-").map((part, index) => {
    if (index === 0) return part.toLowerCase();
    if (/^[a-z]{4}$/i.test(part)) {
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    }
    if (/^(?:[a-z]{2}|[0-9]{3})$/i.test(part)) return part.toUpperCase();
    return part.toLowerCase();
  }).join("-");
}

function isValidLocale(value) {
  return typeof value === "string" && /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(value.trim());
}


function createNativeHiTtsCompatibilityEntries(selectedVoiceProfile, existingEntries = []) {
  if (!selectedVoiceProfile || normalizeLocale(selectedVoiceProfile.locale) !== "hi-in") return [];
  const existingTerms = new Set(existingEntries
    .filter(entry => isObject(entry) && isNonEmptyString(entry.term))
    .map(entry => normalizeTextToken(entry.term)));
  const documentId = "native-hi-tts-compatibility-rules";
  const documentVersion = "1.0.0";
  return NATIVE_HI_TTS_COMPATIBILITY_RULES
    .filter(rule => !existingTerms.has(normalizeTextToken(rule.term)))
    .map(rule => ({
      id: "native-compatibility:" + rule.id,
      term: rule.term,
      matchType: "exact",
      phoneticStructure: {
        status: "pending-review",
        orthographicUnits: [],
        phonemeSequence: [],
        syllableBoundaries: [],
        analysisSource: "explicit-user-reported-native-tts-compatibility-hint",
        reviewedBy: null,
        reviewedAt: null
      },
      phonemeReference: { system: "IPA", value: null, status: "pending-review", source: null },
      ipa: null,
      nativeSpeechText: rule.nativeSpeechText,
      voiceLocales: ["hi-IN"],
      voiceProfile: {
        engine: NATIVE_TTS_ENGINE,
        platform: null,
        voiceName: null,
        voiceURI: null,
        locale: null,
        testStatus: "not-tested",
        testEvidence: null,
        testedAt: null
      },
      context: {
        scope: "general",
        shakha: null,
        patha: null,
        requiredSequence: null,
        precedingWords: [],
        followingWords: [],
        notes: "सीमित exact-token Hindi Native TTS compatibility hint; मूल संस्कृत पाठ और G2P अपरिवर्तित। वास्तविक Voice परीक्षण लंबित।"
      },
      scope: "general",
      source: {
        type: "user-reported-native-tts-compatibility-trial",
        documentId,
        documentVersion,
        entryId: rule.id,
        reportedReference: null,
        primarySourceVerified: false,
        sourceReviewStatus: "needs-review",
        sourceNote: "यह रूप केवल उपयोगकर्ता द्वारा बताई गई Native TTS उच्चारण समस्या के लिए परीक्षणार्थ है; इसे संस्कृत वर्तनी या शास्त्रीय पाठ का संशोधन न मानें।",
        primarySource: null
      },
      documentVersion,
      documentSource: {
        id: documentId,
        title: "Swar-Sadhika Native Hindi TTS compatibility rules",
        documentVersion,
        sha256: null,
        catalogVersion: "built-in"
      },
      reviewStatus: "needs-review",
      activation: {
        enabled: true,
        lookupEnabled: true,
        analysisEnabled: true,
        reviewEnabled: true,
        reason: "केवल घोषित hi-IN Voice और पूर्ण exact-token match पर सीमित speech-only परीक्षण।"
      },
      speechApplication: {
        enabled: true,
        status: "experimental-device-listening-required",
        reason: "मूल पाठ/विश्लेषण सुरक्षित रखते हुए केवल स्थानीय Hindi TTS के लिए परीक्षणार्थ वाचन-रूप।"
      }
    }));
}

function normalizeShakha(value) {
  if (!isNonEmptyString(value)) return "";
  const normalized = value.trim().toLowerCase();
  if (normalized === "shaakala" || normalized === "shakala" || normalized === "rigveda-shakala") {
    return "rigveda-shakala";
  }
  return normalized;
}

function countCodePoints(text) {
  return Array.from(text).length;
}

function codePointOffset(text, utf16Offset) {
  return countCodePoints(text.slice(0, utf16Offset));
}

function utf16OffsetFromCodePoint(text, codePointIndex) {
  if (!Number.isInteger(codePointIndex) || codePointIndex < 0) return null;
  let utf16Offset = 0;
  let remaining = codePointIndex;
  for (const character of text) {
    if (remaining === 0) return utf16Offset;
    utf16Offset += character.length;
    remaining -= 1;
  }
  return remaining === 0 ? utf16Offset : null;
}

function tokenizeWithOffsets(text) {
  const regex = new RegExp(WORD_PATTERN_SOURCE, "gu");
  return Array.from(text.matchAll(regex), match => ({
    text: match[0],
    normalized: normalizeTextToken(match[0]),
    startUtf16Index: match.index,
    endUtf16Index: match.index + match[0].length
  }));
}

function resolveVoiceProfile(voice, suppliedProfile = {}) {
  if (!isObject(voice)) {
    return { valid: false, code: "NATIVE_VOICE_MISSING", message: "चयनित Native Speech Voice उपलब्ध नहीं है।" };
  }
  if (voice.localService !== true) {
    return {
      valid: false,
      code: voice.localService === false ? "NATIVE_VOICE_NOT_LOCAL" : "NATIVE_VOICE_LOCALITY_UNVERIFIED",
      message: "केवल localService=true वाली सत्यापित स्थानीय Native Voice स्वीकार है।"
    };
  }

  const name = isNonEmptyString(voice.name) ? voice.name.trim() : "";
  const voiceURI = isNonEmptyString(voice.voiceURI) ? voice.voiceURI.trim() : "";
  const rawLocale = isNonEmptyString(voice.lang) ? voice.lang.trim() : "";
  const normalizedVoiceLocale = normalizeBcp47Locale(rawLocale);
  const suppliedNormalizedLocale = normalizeBcp47Locale(
    suppliedProfile.normalizedLocale || suppliedProfile.locale || rawLocale
  );
  const locale = normalizedVoiceLocale;
  const engine = isNonEmptyString(suppliedProfile.engine) ? suppliedProfile.engine.trim() : NATIVE_TTS_ENGINE;
  const platform = isNonEmptyString(suppliedProfile.platform) ? suppliedProfile.platform.trim() : "";

  if (!name || !voiceURI || !rawLocale || !normalizedVoiceLocale) {
    return { valid: false, code: "NATIVE_VOICE_PROFILE_INCOMPLETE", message: "चयनित Native Voice का नाम, voiceURI और मान्य BCP-47 locale आवश्यक हैं।" };
  }
  if (!suppliedNormalizedLocale || normalizeLocale(suppliedNormalizedLocale) !== normalizeLocale(normalizedVoiceLocale)) {
    return {
      valid: false,
      code: "SELECTED_VOICE_PROFILE_MISMATCH",
      message: "Raw locale और supplied normalizedLocale एक ही भाषा पहचान नहीं बताते।",
      details: { rawLocale, normalizedLocale: normalizedVoiceLocale, suppliedNormalizedLocale }
    };
  }
  if (suppliedProfile.rawLocale && String(suppliedProfile.rawLocale).trim() !== rawLocale) {
    return {
      valid: false,
      code: "SELECTED_VOICE_PROFILE_MISMATCH",
      message: "दिए गए Raw locale और वास्तविक Native Voice.lang में अंतर है।",
      details: { rawLocale, suppliedRawLocale: suppliedProfile.rawLocale }
    };
  }
  if (engine !== NATIVE_TTS_ENGINE) {
    return { valid: false, code: "NATIVE_TTS_ENGINE_UNSUPPORTED", message: "केवल Web Speech API SpeechSynthesis Voice Profile समर्थित है।" };
  }

  const mismatches = [];
  if (suppliedProfile.voiceName && suppliedProfile.voiceName !== name) mismatches.push("voiceName");
  if (suppliedProfile.name && suppliedProfile.name !== name) mismatches.push("name");
  if (suppliedProfile.voiceURI && suppliedProfile.voiceURI !== voiceURI) mismatches.push("voiceURI");
  if (suppliedProfile.locale && normalizeLocale(suppliedProfile.locale) !== normalizeLocale(locale)) mismatches.push("locale");
  if (mismatches.length) {
    return {
      valid: false,
      code: "SELECTED_VOICE_PROFILE_MISMATCH",
      message: "दिए गए Voice Profile और वास्तव में चयनित Native Voice में अंतर है।",
      details: { mismatches }
    };
  }

  return {
    valid: true,
    profile: deepFreeze({
      engine,
      platform,
      platformVerified: Boolean(platform),
      runtimeBrowser: isNonEmptyString(suppliedProfile.runtimeBrowser) ? suppliedProfile.runtimeBrowser : "",
      platformEvidence: isNonEmptyString(suppliedProfile.platformEvidence) ? suppliedProfile.platformEvidence : "",
      voiceName: name,
      voiceURI,
      rawLocale,
      locale,
      normalizedLocale: locale,
      localService: true
    })
  };
}

function validateLexiconEntryForSpeech(entry, selectedVoiceProfile, allowExperimental = false) {
  const reasons = [];
  if (!isObject(entry)) return { ready: false, reasons: ["entry-not-an-object"] };

  // Unverified pronunciation changes are blocked in normal App operation.
  if (!allowExperimental) {
    if (entry.reviewStatus !== "reviewed" || !isObject(entry.source) ||
        entry.source.primarySourceVerified !== true ||
        !["reviewed","verified"].includes(entry.source.sourceReviewStatus)) {
      reasons.push("primary-source-or-review-not-verified");
    }
    if (!isObject(entry.phoneticStructure) || entry.phoneticStructure.status !== "verified") {
      reasons.push("phonetic-structure-not-verified");
    }
    if (!isObject(entry.phonemeReference) || entry.phonemeReference.status !== "verified") {
      reasons.push("phoneme-reference-not-verified");
    }
    if (!isObject(entry.voiceProfile) || entry.voiceProfile.testStatus !== "passed" ||
        !isObject(entry.voiceProfile.testEvidence)) {
      reasons.push("voice-profile-not-device-verified");
    }
    if (!isObject(entry.speechApplication) || entry.speechApplication.status !== "verified") {
      reasons.push("speech-application-not-verified");
    }
  }
  if (!isObject(entry.source)) reasons.push("source-metadata-missing");
  if (!isObject(entry.phoneticStructure)) reasons.push("phonetic-structure-missing");
  else if (entry.phoneticStructure.status === "invalid") reasons.push("phonetic-structure-marked-invalid");
  if (!isObject(entry.phonemeReference)) reasons.push("phoneme-reference-missing");
  else if (entry.phonemeReference.status === "invalid") reasons.push("phoneme-reference-marked-invalid");

  const nativeSpeechText = isNonEmptyString(entry.nativeSpeechText)
    ? entry.nativeSpeechText.trim()
    : "";
  if (!nativeSpeechText ||
      !nativeSpeechText.split(/\s+/u).every(part => DEVANAGARI_TOKEN.test(part))) {
    reasons.push("native-speech-text-invalid");
  }

  if (!Array.isArray(entry.voiceLocales) ||
      entry.voiceLocales.some(locale => !isValidLocale(locale))) {
    reasons.push("voice-locales-invalid");
  } else if (entry.voiceLocales.length &&
      !entry.voiceLocales.some(locale => normalizeLocale(locale) === normalizeLocale(selectedVoiceProfile.locale))) {
    reasons.push("voice-locale-mismatch");
  }

  if (!isObject(entry.voiceProfile)) {
    reasons.push("voice-profile-missing");
  } else {
    const profile = entry.voiceProfile;
    const declaredVoiceName = profile.voiceName || profile.name;
    const declaredLocale = profile.locale;
    if (isNonEmptyString(profile.engine) && profile.engine !== selectedVoiceProfile.engine) {
      reasons.push("voice-engine-mismatch");
    }
    if (isNonEmptyString(profile.platform)) {
      if (!isNonEmptyString(selectedVoiceProfile.platform)) {
        reasons.push("voice-platform-unverified");
      } else if (profile.platform !== selectedVoiceProfile.platform) {
        reasons.push("voice-platform-mismatch");
      }
    }
    if (isNonEmptyString(declaredVoiceName) && declaredVoiceName !== selectedVoiceProfile.voiceName) {
      reasons.push("voice-name-mismatch");
    }
    if (isNonEmptyString(profile.voiceURI) && profile.voiceURI !== selectedVoiceProfile.voiceURI) {
      reasons.push("voice-uri-mismatch");
    }
    if (isNonEmptyString(declaredLocale) &&
        (!isValidLocale(declaredLocale) ||
         normalizeLocale(declaredLocale) !== normalizeLocale(selectedVoiceProfile.locale))) {
      reasons.push("voice-profile-locale-mismatch");
    }
  }

  if (!isObject(entry.activation) ||
      entry.activation.enabled !== true ||
      entry.activation.lookupEnabled !== true) {
    reasons.push("lexicon-lookup-not-enabled");
  }
  if (!isObject(entry.speechApplication) || entry.speechApplication.enabled !== true) {
    reasons.push("speech-application-not-authorized");
  }
  if (!["exact", "contextual-exact"].includes(entry.matchType)) reasons.push("unsupported-match-type");
  if (!isNonEmptyString(entry.id) || !isNonEmptyString(entry.term) ||
      !DEVANAGARI_TOKEN.test(normalizeTextToken(entry.term))) {
    reasons.push("invalid-entry-identity");
  }
  if (!isObject(entry.documentSource) ||
      !isNonEmptyString(entry.documentSource.id) ||
      !isNonEmptyString(entry.documentSource.documentVersion) ||
      !isNonEmptyString(entry.documentVersion)) {
    reasons.push("document-source-or-version-missing");
  }
  if (!["general", "shakha-specific"].includes(entry.scope) ||
      !isObject(entry.context) || entry.context.scope !== entry.scope) {
    reasons.push("invalid-context-scope");
  }
  if (entry.scope === "general" && entry.context && entry.context.shakha !== null) {
    reasons.push("general-entry-has-shakha");
  }
  if (entry.scope === "shakha-specific" && !isNonEmptyString(entry.context && entry.context.shakha)) {
    reasons.push("shakha-specific-entry-missing-shakha");
  }
  if (isObject(entry.context)) {
    if (entry.context.patha !== null && entry.context.patha !== undefined &&
        !isNonEmptyString(entry.context.patha)) reasons.push("invalid-context-patha");
    if (!Array.isArray(entry.context.precedingWords) || !Array.isArray(entry.context.followingWords)) {
      reasons.push("invalid-context-word-arrays");
    }
    if (entry.matchType === "contextual-exact" &&
        (!Array.isArray(entry.context.requiredSequence) || !entry.context.requiredSequence.length)) {
      reasons.push("contextual-sequence-missing");
    }
  }
  return { ready: reasons.length === 0, reasons };
}

function sequenceMatches(tokens, sequence, startIndex) {
  if (!Array.isArray(sequence) || !sequence.length ||
      startIndex < 0 || startIndex + sequence.length > tokens.length) return false;
  return sequence.every((word, offset) =>
    tokens[startIndex + offset].normalized === normalizeTextToken(word)
  );
}

function contextMatches(entry, match, originalText, options) {
  const context = entry.context || {};
  const tokens = tokenizeWithOffsets(originalText);
  const startIndex = tokens.findIndex(token => token.startUtf16Index === match.startUtf16Index);
  const endIndex = tokens.findIndex(token => token.endUtf16Index === match.endUtf16Index);
  if (startIndex < 0 || endIndex < startIndex) return false;

  const sequence = entry.matchType === "contextual-exact" ? context.requiredSequence : [entry.term];
  if (!Array.isArray(sequence) || !sequence.length ||
      endIndex - startIndex + 1 !== sequence.length ||
      !sequenceMatches(tokens, sequence, startIndex)) return false;

  const termIndex = tokens.findIndex(token =>
    token.startUtf16Index === match.termStartUtf16Index &&
    token.endUtf16Index === match.termEndUtf16Index
  );
  if (termIndex < startIndex || termIndex > endIndex ||
      tokens[termIndex].normalized !== normalizeTextToken(entry.term)) return false;

  if (entry.matchType === "exact" && (startIndex !== termIndex || endIndex !== termIndex)) return false;
  if (entry.matchType === "contextual-exact") {
    if (!Array.isArray(context.requiredSequence) ||
        context.requiredSequence.filter(word => normalizeTextToken(word) === normalizeTextToken(entry.term)).length !== 1 ||
        termIndex !== startIndex + context.requiredSequence.findIndex(word => normalizeTextToken(word) === normalizeTextToken(entry.term))) {
      return false;
    }
  }

  const selectedContext = isObject(options.context) ? options.context : {};
  const requestedShakha = normalizeShakha(options.shakha || selectedContext.shakha);
  const requiredShakha = normalizeShakha(context.shakha);
  if (entry.scope === "shakha-specific" && (!requestedShakha || requestedShakha !== requiredShakha)) return false;

  const requestedPatha = options.patha || selectedContext.patha || "";
  if (context.patha && requestedPatha !== context.patha) return false;

  const preceding = Array.isArray(context.precedingWords) ? context.precedingWords : [];
  const following = Array.isArray(context.followingWords) ? context.followingWords : [];
  if (preceding.length && !sequenceMatches(tokens, preceding, startIndex - preceding.length)) return false;
  if (following.length && !sequenceMatches(tokens, following, endIndex + 1)) return false;

  const requestedSequence = selectedContext.requiredSequence || options.requiredSequence;
  if (Array.isArray(requestedSequence) &&
      JSON.stringify(requestedSequence.map(normalizeTextToken)) !== JSON.stringify(sequence.map(normalizeTextToken))) return false;

  return true;
}

function buildSourceMap(originalText, replacements) {
  const sourceMap = [];
  let sourceCursor = 0;
  let outputCursor = 0;
  let speechText = "";

  function appendCopy(start, end) {
    if (end <= start) return;
    const text = originalText.slice(start, end);
    const outputStartCodePoint = countCodePoints(speechText);
    sourceMap.push({
      kind: "copy",
      sourceStartUtf16: start,
      sourceEndUtf16: end,
      sourceStartCodePoint: codePointOffset(originalText, start),
      sourceEndCodePoint: codePointOffset(originalText, end),
      outputStartUtf16: outputCursor,
      outputEndUtf16: outputCursor + text.length,
      outputStartCodePoint,
      outputEndCodePoint: outputStartCodePoint + countCodePoints(text),
      sourceText: text,
      outputText: text
    });
    speechText += text;
    outputCursor += text.length;
  }

  for (const replacement of replacements) {
    appendCopy(sourceCursor, replacement.startUtf16);
    const outputText = replacement.entry.nativeSpeechText.trim();
    const sourceText = originalText.slice(replacement.startUtf16, replacement.endUtf16);
    const outputStartCodePoint = countCodePoints(speechText);
    sourceMap.push({
      kind: "replace",
      ruleId: replacement.ruleId,
      entryId: replacement.entry.id,
      sourceStartUtf16: replacement.startUtf16,
      sourceEndUtf16: replacement.endUtf16,
      sourceStartCodePoint: codePointOffset(originalText, replacement.startUtf16),
      sourceEndCodePoint: codePointOffset(originalText, replacement.endUtf16),
      outputStartUtf16: outputCursor,
      outputEndUtf16: outputCursor + outputText.length,
      outputStartCodePoint,
      outputEndCodePoint: outputStartCodePoint + countCodePoints(outputText),
      sourceText,
      outputText,
      source: replacement.entry.source,
      documentSource: replacement.entry.documentSource,
      documentVersion: replacement.entry.documentVersion
    });
    speechText += outputText;
    outputCursor += outputText.length;
    sourceCursor = replacement.endUtf16;
  }
  appendCopy(sourceCursor, originalText.length);
  return { speechText, sourceMap: deepFreeze(sourceMap) };
}


function compileSanskritRecitationChunking(originalText, selectedVoiceProfile, analysis = null) {
  const locale = normalizeLocale(selectedVoiceProfile && selectedVoiceProfile.locale);
  if (!selectedVoiceProfile || selectedVoiceProfile.localService !== true ||
      !["hi-in", "sa-in"].includes(locale)) return null;

  const rulesByTerm = new Map(SANSKRIT_TTS_RECITATION_CHUNKING_RULES.map(rule => [
    normalizeTextToken(rule.term), rule
  ]));
  const replacements = [];

  for (const token of tokenizeWithOffsets(originalText)) {
    let startUtf16 = token.startUtf16Index;
    let endUtf16 = token.endUtf16Index;
    let candidate = token.text;
    const suffix = candidate.match(/[।॥][०-९]*[।॥]*$/u);
    if (suffix) {
      candidate = candidate.slice(0, -suffix[0].length);
      endUtf16 -= suffix[0].length;
    }
    const prefix = candidate.match(/^[।॥]+/u);
    if (prefix) {
      candidate = candidate.slice(prefix[0].length);
      startUtf16 += prefix[0].length;
    }
    const rule = rulesByTerm.get(normalizeTextToken(candidate));
    if (!rule) continue;

    const sourceText = originalText.slice(startUtf16, endUtf16);
    if (sourceText.replace(/\s+/gu, "") !== rule.nativeSpeechText.replace(/\s+/gu, "")) continue;
    const entryId = "recitation-boundary:" + rule.id;
    const source = {
      type: "orthographic-recitation-boundary",
      documentId: "bundled-sanskrit-recitation-boundaries",
      documentVersion: "1.0.0",
      entryId,
      reportedReference: null,
      primarySourceVerified: false,
      sourceReviewStatus: "boundary-only-not-a-pronunciation-claim",
      sourceNote: "केवल पठनीय समास-खंड जोड़े गए हैं। मूल देवनागरी अक्षर, मात्रा, अनुस्वार, विसर्ग और अवग्रह अपरिवर्तित हैं। वास्तविक ध्वनि की पुष्टि चयनित डिवाइस Voice पर श्रवण से ही होगी।",
      primarySource: null
    };
    const documentSource = {
      id: "bundled-sanskrit-recitation-boundaries",
      title: "Exact-token Sanskrit recitation boundary hints",
      documentVersion: "1.0.0",
      sha256: null,
      catalogVersion: "single-file-bundled"
    };
    const voiceProfile = {
      engine: selectedVoiceProfile.engine,
      platform: selectedVoiceProfile.platform || null,
      voiceName: selectedVoiceProfile.voiceName || null,
      voiceURI: selectedVoiceProfile.voiceURI || null,
      locale: selectedVoiceProfile.locale,
      localService: true,
      testStatus: "not-tested",
      testEvidence: null,
      testedAt: null
    };
    const entry = {
      id: entryId, term: rule.term, nativeSpeechText: rule.nativeSpeechText,
      source, documentSource, documentVersion: "1.0.0", voiceProfile
    };
    replacements.push({
      entry,
      ruleId: "recitation-boundary:" + rule.id + ":" + startUtf16,
      ruleType: "orthographic-recitation-boundary",
      startUtf16, endUtf16
    });
  }
  if (!replacements.length) return null;

  const mapped = buildSourceMap(originalText, replacements);
  if (mapped.speechText.replace(/\s+/gu, "") !== originalText.replace(/\s+/gu, "")) return null;
  const appliedRules = replacements.map(item => deepFreeze({
    ruleId: item.ruleId,
    entryId: item.entry.id,
    ruleType: item.ruleType,
    term: item.entry.term,
    matchType: "exact-token",
    originalForm: originalText.slice(item.startUtf16, item.endUtf16),
    nativeSpeechText: item.entry.nativeSpeechText,
    source: item.entry.source,
    documentSource: item.entry.documentSource,
    documentVersion: item.entry.documentVersion,
    voiceProfile: item.entry.voiceProfile,
    sourceStartUtf16: item.startUtf16,
    sourceEndUtf16: item.endUtf16
  }));
  const compiled = deepFreeze({
    originalText,
    speechText: mapped.speechText,
    modified: mapped.speechText !== originalText,
    confidence: "orthographic-boundary-only",
    matchedLexiconEntries: [],
    appliedRules,
    warnings: [
      makeWarning(
        "ORTHOGRAPHIC_RECITATION_BOUNDARIES_ONLY",
        "केवल exact-token समास-खंड जोड़े गए हैं। यह IPA, स्वराघात या सही ऑडियो उच्चारण का प्रमाण नहीं है; मूल अक्षर सुरक्षित हैं।",
        "warning",
        { locale, sourceCharactersPreserved: true }
      )
    ],
    sourceMap: mapped.sourceMap,
    compilerVersion: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
    improvementId: SWR_TTS_COMPILER_IMPROVEMENT_ID,
    analysisSummary: {
      originalTextPreserved: true,
      orthographicUnitCount: analysis && analysis.phoneticStructure &&
        Array.isArray(analysis.phoneticStructure.orthographicUnits)
        ? analysis.phoneticStructure.orthographicUnits.length : 0,
      phonemeSequenceInferredByAnalyzer: false,
      phonemeSubstitutionApplied: false,
      orthographicBoundaryHintsApplied: true,
      sourceCharactersPreserved: true
    }
  });
  return validateCompiledSpeech(compiled).valid ? compiled : null;
}

function compileNativeHiTtsCompatibility(originalText, selectedVoiceProfile, analysis = null) {
  const locale = normalizeLocale(selectedVoiceProfile && selectedVoiceProfile.locale);
  if (!selectedVoiceProfile ||
      !["hi-in", "sa-in"].includes(locale) ||
      selectedVoiceProfile.localService !== true) return null;

  const tokens = tokenizeWithOffsets(originalText);
  const applicableRules = NATIVE_HI_TTS_COMPATIBILITY_RULES.filter(rule =>
    rule.id.startsWith("shiv-tandava-compound-") || locale === "hi-in"
  );
  const rulesByTerm = new Map(applicableRules.map(rule => [
    normalizeTextToken(rule.term), rule
  ]));
  const documentId = "native-hi-tts-compatibility-rules";
  const documentVersion = "1.0.1";
  const source = {
    type: "user-reported-native-tts-compatibility-trial",
    documentId,
    documentVersion,
    entryId: "exact-token-hindi-voice-compatibility",
    reportedReference: null,
    primarySourceVerified: false,
    sourceReviewStatus: "needs-review",
    sourceNote: "यह सीमित स्थानीय Native TTS वाचन-सहायता है; यह संस्कृत वर्तनी/मूल पाठ का संशोधन या प्रमाणित IPA नहीं है।",
    primarySource: null
  };
  const documentSource = {
    id: documentId,
    title: "Swar-Sadhika Native Hindi TTS compatibility rules",
    documentVersion,
    sha256: null,
    catalogVersion: "built-in"
  };
  const voiceProfile = {
    engine: selectedVoiceProfile.engine,
    platform: selectedVoiceProfile.platform || null,
    voiceName: selectedVoiceProfile.voiceName || null,
    voiceURI: selectedVoiceProfile.voiceURI || null,
    locale: selectedVoiceProfile.locale,
    testStatus: "not-tested",
    testEvidence: null,
    testedAt: null
  };
  const replacements = [];

  tokens.forEach(token => {
    const rule = rulesByTerm.get(token.normalized);
    if (!rule || rule.nativeSpeechText === token.text) return;
    const entry = {
      id: "native-compatibility:" + rule.id,
      term: rule.term,
      matchType: "exact",
      nativeSpeechText: rule.nativeSpeechText,
      source,
      documentSource,
      documentVersion,
      voiceProfile
    };
    replacements.push({
      entry,
      ruleId: "native-compatibility:" + rule.id + ":" + token.startUtf16Index,
      startUtf16: token.startUtf16Index,
      endUtf16: token.endUtf16Index
    });
  });

  if (!replacements.length) return null;
  const mapped = buildSourceMap(originalText, replacements);
  const matchedLexiconEntries = replacements.map(item => deepFreeze({
    id: item.entry.id,
    term: item.entry.term,
    matchType: "exact",
    source,
    documentSource,
    documentVersion,
    voiceProfile,
    sourceStartUtf16: item.startUtf16,
    sourceEndUtf16: item.endUtf16,
    applied: true
  }));
  const appliedRules = replacements.map(item => deepFreeze({
    ruleId: item.ruleId,
    entryId: item.entry.id,
    term: item.entry.term,
    matchType: "exact",
    originalForm: originalText.slice(item.startUtf16, item.endUtf16),
    nativeSpeechText: item.entry.nativeSpeechText,
    source,
    documentSource,
    documentVersion,
    voiceProfile,
    sourceStartUtf16: item.startUtf16,
    sourceEndUtf16: item.endUtf16
  }));
  const compiled = deepFreeze({
    originalText,
    speechText: mapped.speechText,
    modified: mapped.speechText !== originalText,
    confidence: "verified",
    matchedLexiconEntries,
    appliedRules,
    warnings: [
      makeWarning(
        "NATIVE_HI_TTS_COMPATIBILITY_TRIAL",
        "स्थानीय हिन्दी/संस्कृत Voice के लिए exact शब्द-मिलान और सुरक्षित समास-खंडन का परीक्षणार्थ वाचन-रूप लागू हुआ। वास्तविक ध्वनि की पुष्टि डिवाइस पर श्रवण से ही होगी।",
        "warning",
        { locale: selectedVoiceProfile.locale, voiceURI: selectedVoiceProfile.voiceURI || null }
      )
    ],
    sourceMap: mapped.sourceMap,
    compilerVersion: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
    improvementId: SWR_TTS_COMPILER_IMPROVEMENT_ID,
    analysisSummary: {
      originalTextPreserved: true,
      orthographicUnitCount: analysis && analysis.phoneticStructure &&
        Array.isArray(analysis.phoneticStructure.orthographicUnits)
        ? analysis.phoneticStructure.orthographicUnits.length : 0,
      phonemeSequenceInferredByAnalyzer: false,
      lexiconPhoneticsRequired: false,
      speechApplicationRequiresExplicitAuthorization: true,
      sourceEvidenceReviewRequiredForSpeech: false
    }
  });
  const validation = validateCompiledSpeech(compiled);
  return validation.valid ? compiled : null;
}

function fallbackResult(originalText, warnings, analysis = null) {
  const mapped = buildSourceMap(originalText, []);
  return deepFreeze({
    originalText,
    speechText: originalText,
    modified: false,
    confidence: warnings.some(item => item.severity === "ambiguous") ? "ambiguous" : "fallback",
    matchedLexiconEntries: [],
    appliedRules: [],
    warnings,
    sourceMap: mapped.sourceMap,
    compilerVersion: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
    improvementId: SWR_TTS_COMPILER_IMPROVEMENT_ID,
    analysisSummary: analysis ? {
      originalTextPreserved: analysis.originalTextPreserved === true,
      orthographicUnitCount: analysis.phoneticStructure && Array.isArray(analysis.phoneticStructure.orthographicUnits)
        ? analysis.phoneticStructure.orthographicUnits.length : 0
    } : null
  });
}

function normalizeCompileRequest(input, options) {
  if (typeof input === "string") {
    if (!isObject(options)) throw new SanskritPronunciationCompilerError("Compiler options object होना चाहिए।", "INVALID_COMPILER_OPTIONS");
    return { ...options, originalText: input };
  }
  if (!isObject(input)) throw new SanskritPronunciationCompilerError("Compiler input object या मूल text string होना चाहिए।", "INVALID_COMPILER_INPUT");
  return input;
}

function validateCompiledSpeech(compiled) {
  const errors = [];
  if (!isObject(compiled)) return deepFreeze({ valid: false, errors: ["compiled-result-must-be-an-object"] });
  if (typeof compiled.originalText !== "string" || typeof compiled.speechText !== "string") {
    errors.push("originalText-and-speechText-must-be-strings");
  }
  if (typeof compiled.modified !== "boolean") errors.push("modified-must-be-boolean");
  if (!CONFIDENCE_STATES.has(compiled.confidence)) errors.push("invalid-confidence-state");
  if (!Array.isArray(compiled.matchedLexiconEntries)) errors.push("matchedLexiconEntries-must-be-an-array");
  if (!Array.isArray(compiled.appliedRules)) errors.push("appliedRules-must-be-an-array");
  if (!Array.isArray(compiled.warnings)) errors.push("warnings-must-be-an-array");
  if (!Array.isArray(compiled.sourceMap)) errors.push("sourceMap-must-be-an-array");
  if (compiled.compilerVersion !== SANSKRIT_PRONUNCIATION_COMPILER_VERSION) errors.push("compiler-version-mismatch");

  if (typeof compiled.originalText === "string" && typeof compiled.speechText === "string" &&
      Array.isArray(compiled.sourceMap)) {
    if (compiled.modified !== (compiled.originalText !== compiled.speechText)) errors.push("modified-flag-does-not-match-text");
    if (compiled.confidence === "fallback" && compiled.modified) errors.push("fallback-must-preserve-original-text");
    let sourceCursor = 0;
    let outputCursor = 0;
    let outputCodePointCursor = 0;
    let replacementCount = 0;

    for (const segment of compiled.sourceMap) {
      if (!isObject(segment)) {
        errors.push("source-map-segment-must-be-an-object");
        break;
      }
      if (!["copy", "replace"].includes(segment.kind)) errors.push("source-map-segment-kind-invalid");
      if (segment.sourceStartUtf16 !== sourceCursor ||
          !Number.isInteger(segment.sourceEndUtf16) ||
          segment.sourceEndUtf16 < segment.sourceStartUtf16) errors.push("source-map-source-range-not-contiguous");
      if (segment.outputStartUtf16 !== outputCursor ||
          !Number.isInteger(segment.outputEndUtf16) ||
          segment.outputEndUtf16 < segment.outputStartUtf16) errors.push("source-map-output-range-not-contiguous");

      const sourceText = compiled.originalText.slice(segment.sourceStartUtf16, segment.sourceEndUtf16);
      const outputText = compiled.speechText.slice(segment.outputStartUtf16, segment.outputEndUtf16);
      if (sourceText !== segment.sourceText || outputText !== segment.outputText) errors.push("source-map-text-does-not-match-ranges");
      if (segment.kind === "copy" && sourceText !== outputText) errors.push("copy-segment-changed-source-text");
      if (segment.outputStartCodePoint !== outputCodePointCursor ||
          segment.outputEndCodePoint !== outputCodePointCursor + countCodePoints(outputText)) {
        errors.push("source-map-code-point-output-offset-invalid");
      }

      if (segment.kind === "replace") {
        replacementCount += 1;
        if (!isNonEmptyString(segment.ruleId) || !isNonEmptyString(segment.entryId) ||
            !isObject(segment.source) || !isObject(segment.documentSource) ||
            !isNonEmptyString(segment.documentVersion)) errors.push("replacement-provenance-incomplete");
        if (!outputText.split(/\s+/u).every(part => DEVANAGARI_TOKEN.test(part))) errors.push("replacement-output-is-not-devanagari-word-sequence");
      }

      sourceCursor = segment.sourceEndUtf16;
      outputCursor = segment.outputEndUtf16;
      outputCodePointCursor += countCodePoints(outputText);
    }
    if (sourceCursor !== compiled.originalText.length) errors.push("source-map-does-not-cover-original-text");
    if (outputCursor !== compiled.speechText.length) errors.push("source-map-does-not-cover-speech-text");
    if (replacementCount !== compiled.appliedRules.length) errors.push("applied-rules-and-source-map-count-mismatch");
    if (compiled.confidence === "fallback" && compiled.modified) errors.push("modified-text-cannot-have-fallback-confidence");
  }

  return deepFreeze({ valid: errors.length === 0, errors });
}

function compileSanskritSpeech(input, options = {}) {
  const request = normalizeCompileRequest(input, options);
  const originalText = request.originalText;
  if (typeof originalText !== "string") {
    throw new SanskritPronunciationCompilerError("originalText string आवश्यक है।", "ORIGINAL_TEXT_REQUIRED");
  }
  if (originalText.length > MAX_TEXT_LENGTH) {
    return fallbackResult(originalText, [
      makeWarning("TEXT_LENGTH_LIMIT_EXCEEDED", "मूल पाठ निर्धारित Compiler सीमा से बड़ा है; मूल पाठ सुरक्षित रखा गया।", "warning")
    ]);
  }

  const warnings = [];
  try {
    const shakha = request.shakha || (isObject(request.context) ? request.context.shakha : null) || null;
    const analyzer = isObject(request.analyzer) ? request.analyzer : {};
    const runAnalysis = typeof analyzer.analyzeVedicText === "function" ? analyzer.analyzeVedicText : analyzeVedicText;
    const runCandidateAnalysis = typeof analyzer.analyzePronunciationCandidates === "function"
      ? analyzer.analyzePronunciationCandidates : analyzePronunciationCandidates;

    const analysis = request.analysis || runAnalysis(originalText, { shakha });
    if (!isObject(analysis) || analysis.originalText !== originalText ||
        analysis.originalTextPreserved !== true || !isObject(analysis.phoneticStructure) ||
        analysis.phoneticStructure.originalText !== originalText ||
        !Array.isArray(analysis.phoneticStructure.orthographicUnits)) {
      return fallbackResult(originalText, [
        makeWarning("ANALYZER_RESULT_INVALID", "Analyzer का Structured Phonetic Result मूल पाठ से मेल नहीं खाता; कोई परिवर्तन लागू नहीं किया गया।", "warning")
      ], analysis);
    }

    if (Array.isArray(analysis.unclassifiedMarks) && analysis.unclassifiedMarks.length) {
      warnings.push(makeWarning("UNCLASSIFIED_MARKS_PRESERVED", "अज्ञात लिपि/संयोजन चिह्न यथावत रखे गए; उनसे जुड़े शब्दों पर अनुमानित परिवर्तन लागू नहीं होगा।", "ambiguous", {
        count: analysis.unclassifiedMarks.length
      }));
    }
    if ((Array.isArray(analysis.accentMarks) && analysis.accentMarks.length) ||
        (Array.isArray(analysis.vedicMarks) && analysis.vedicMarks.length) ||
        analysis.hasVedicExtensions === true || analysis.hasSamavedaExtended === true) {
      warnings.push(makeWarning("VEDIC_MARKS_PRESERVED", "वैदिक स्वराघात/विशेष चिह्न यथावत रखे गए; Compiler उनके लिए स्वराघात उत्पन्न या परिवर्तित नहीं करता।", "ambiguous"));
    }

    const voiceResult = resolveVoiceProfile(request.voice || request.selectedVoice, request.voiceProfile || {});
    if (!voiceResult.valid) {
      warnings.push(makeWarning(voiceResult.code, voiceResult.message, "warning", voiceResult.details || null));
      return fallbackResult(originalText, warnings, analysis);
    }
    const selectedVoiceProfile = voiceResult.profile;
    if (!selectedVoiceProfile.platformVerified) {
      warnings.push(makeWarning(
        "NATIVE_VOICE_PLATFORM_UNVERIFIED",
        "Chrome ब्राउज़र की पहचान उपलब्ध है, लेकिन Android OS/platform की पुष्टि browser metadata से नहीं हुई। Android Chrome-विशिष्ट Lexicon नियम तब तक लागू नहीं होंगे जब तक platform सत्यापित न हो।",
        "warning",
        { browser: selectedVoiceProfile.runtimeBrowser || null, evidence: selectedVoiceProfile.platformEvidence || null }
      ));
    }

    const recitationChunkingOutput = compileSanskritRecitationChunking(
      originalText, selectedVoiceProfile, analysis
    );
    if (recitationChunkingOutput) return recitationChunkingOutput;

    // User-reported compatibility transformations are opt-in for diagnostics only.
    // Production Index/TTS requests never enable this flag, so unverified rules cannot
    // rewrite mantras or Sanskrit source text by default.
    if (request.allowExperimentalCompatibilityTrial === true) {
      const compatibilityOutput = compileNativeHiTtsCompatibility(originalText, selectedVoiceProfile, analysis);
      if (compatibilityOutput) return compatibilityOutput;
    }

    const adapter = request.adapter || request.knowledgeAdapter;
    if (!isObject(adapter) || typeof adapter.getPronunciationEntries !== "function") {
      warnings.push(makeWarning("PRONUNCIATION_ADAPTER_UNAVAILABLE", "सत्यापित Pronunciation Lexicon उपलब्ध नहीं है; Native TTS को मूल पाठ दिया जाएगा।", "warning"));
      return fallbackResult(originalText, warnings, analysis);
    }
    const pronunciationOptions = {
      voiceLocale: selectedVoiceProfile.locale,
      voiceProfile: {
        engine: selectedVoiceProfile.engine,
        platform: selectedVoiceProfile.platform,
        voiceName: selectedVoiceProfile.voiceName,
        voiceURI: selectedVoiceProfile.voiceURI
      },
      shakha,
      patha: request.patha || (isObject(request.context) ? request.context.patha : null) || null,
      context: request.context || {}
    };

    const requestedShakha = pronunciationOptions.shakha;
    const shakhaQueries = requestedShakha
      ? Array.from(new Set([
          requestedShakha,
          normalizeShakha(requestedShakha),
          normalizeShakha(requestedShakha) === "rigveda-shakala" ? "shaakala" : requestedShakha,
          normalizeShakha(requestedShakha) === "rigveda-shakala" ? "shakala" : requestedShakha
        ]))
      : [null];
    const candidateMap = new Map();
    for (const queryShakha of shakhaQueries) {
      const queryOptions = { ...pronunciationOptions, shakha: queryShakha || undefined };
      const batch = adapter.getPronunciationEntries(originalText, queryOptions);
      if (!Array.isArray(batch)) {
        warnings.push(makeWarning("LEXICON_RESULT_INVALID", "Adapter ने वैध Pronunciation Entry सूची नहीं दी; मूल पाठ सुरक्षित रखा गया।", "warning"));
        return fallbackResult(originalText, warnings, analysis);
      }
      for (const entry of batch) {
        if (isObject(entry) && isNonEmptyString(entry.id) && !candidateMap.has(entry.id)) {
          candidateMap.set(entry.id, entry);
        }
      }
    }
    const existingCandidates = Array.from(candidateMap.values());
    for (const entry of createNativeHiTtsCompatibilityEntries(selectedVoiceProfile, existingCandidates)) {
      candidateMap.set(entry.id, entry);
    }
    const candidates = Array.from(candidateMap.values());
    if (!candidates.length) {
      warnings.push(makeWarning("NO_ACTIVE_LEXICON_MATCH", "चयनित Voice और Context के लिए कोई सक्रिय तथा उपयोग योग्य Pronunciation Entry उपलब्ध नहीं है; Native TTS Fallback लागू है।", "warning"));
      return fallbackResult(originalText, warnings, analysis);
    }

    const candidateAnalysis = runCandidateAnalysis(originalText, candidates, { shakha });
    if (!isObject(candidateAnalysis) || candidateAnalysis.originalText !== originalText ||
        candidateAnalysis.speechText !== originalText || candidateAnalysis.speechTextModified !== false ||
        !Array.isArray(candidateAnalysis.matches)) {
      warnings.push(makeWarning("CANDIDATE_ANALYSIS_INVALID", "Pronunciation Analyzer का candidate result अमान्य है; मूल पाठ सुरक्षित रखा गया।", "warning"));
      return fallbackResult(originalText, warnings, analysis);
    }

    const adapterDiagnostics = typeof adapter.getDiagnostics === "function" ? adapter.getDiagnostics() : null;
    const tokens = tokenizeWithOffsets(originalText);
    const tokenSet = new Set(tokens.map(token => token.normalized));
    const blockedTerms = new Set();
    if (isObject(adapterDiagnostics) && isObject(adapterDiagnostics.indexDiagnostics)) {
      const groups = [
        ...(Array.isArray(adapterDiagnostics.indexDiagnostics.pronunciationConflictGroups)
          ? adapterDiagnostics.indexDiagnostics.pronunciationConflictGroups : []),
        ...(Array.isArray(adapterDiagnostics.indexDiagnostics.pronunciationDuplicateGroups)
          ? adapterDiagnostics.indexDiagnostics.pronunciationDuplicateGroups : [])
      ];
      for (const group of groups) {
        if (isObject(group) && isNonEmptyString(group.term) && tokenSet.has(normalizeTextToken(group.term))) {
          blockedTerms.add(normalizeTextToken(group.term));
          warnings.push(makeWarning(
            group.kind === "conflict" ? "LEXICON_PRONUNCIATION_CONFLICT" : "LEXICON_DUPLICATE_IDENTITY",
            "इस शब्द की Lexicon Entries में duplicate या परस्पर-विरोधी उच्चारण मिले; इस शब्द पर परिवर्तन रोक दिया गया।",
            "ambiguous",
            { term: group.term, entryIds: group.entryIds || [] }
          ));
        }
      }
    }

    if (candidateAnalysis.conflicts && candidateAnalysis.conflicts.length) {
      warnings.push(makeWarning("CANDIDATE_MATCH_CONFLICT", "एक से अधिक Lexicon matches एक ही पाठ-क्षेत्र पर लागू हो रहे हैं; अस्पष्टता दूर होने तक कोई candidate परिवर्तन लागू नहीं होगा।", "ambiguous", {
        conflicts: candidateAnalysis.conflicts
      }));
    }
    if (candidateAnalysis.contextRequired && candidateAnalysis.contextRequired.length) {
      warnings.push(makeWarning("EXPLICIT_SHAKHA_REQUIRED", "शाखा-विशिष्ट उच्चारण के लिए स्पष्ट Shakha Context आवश्यक है।", "ambiguous", {
        entries: candidateAnalysis.contextRequired
      }));
    }
    if (candidateAnalysis.rejected && candidateAnalysis.rejected.length) {
      warnings.push(makeWarning("CANDIDATE_REJECTED", "एक या अधिक Pronunciation candidates की पहचान/Context अमान्य होने से उन्हें निष्क्रिय रखा गया।", "ambiguous", {
        entries: candidateAnalysis.rejected
      }));
    }
    if (candidateAnalysis.inactive && candidateAnalysis.inactive.length) {
      warnings.push(makeWarning("CANDIDATE_INACTIVE", "एक या अधिक Pronunciation candidates सक्रिय समीक्षा/lookup स्थिति में नहीं हैं।", "warning", {
        entries: candidateAnalysis.inactive
      }));
    }

    const candidateById = new Map();
    candidates.forEach(entry => {
      if (isObject(entry) && isNonEmptyString(entry.id) && !candidateById.has(entry.id)) candidateById.set(entry.id, entry);
    });

    const eligibleMatches = [];
    const matchedLexiconEntries = [];
    for (const match of candidateAnalysis.matches) {
      const entry = candidateById.get(match.id);
      if (!entry) {
        warnings.push(makeWarning("MATCHED_ENTRY_NOT_FOUND", "Analyzer का matched entry Adapter सूची में नहीं मिला।", "ambiguous", { entryId: match.id || null }));
        continue;
      }
      if (blockedTerms.has(normalizeTextToken(entry.term))) continue;

      const readiness = validateLexiconEntryForSpeech(entry, selectedVoiceProfile, request.allowExperimentalLexiconEntries === true);
      if (!readiness.ready) {
        warnings.push(makeWarning("LEXICON_ENTRY_NOT_COMPILER_READY", "Lexicon Entry की संरचना, स्पष्ट Speech Authorization, Native Speech Text या घोषित Voice प्रतिबंध अमान्य हैं; मूल शब्द सुरक्षित रखा गया।", "warning", {
          entryId: entry.id,
          reasons: readiness.reasons
        }));
        continue;
      }
      const normalizedMatch = {
        ...match,
        termStartUtf16Index: Number.isInteger(match.termStartUtf16Index)
          ? match.termStartUtf16Index
          : utf16OffsetFromCodePoint(originalText, match.termStartCodePointIndex),
        termEndUtf16Index: Number.isInteger(match.termEndUtf16Index)
          ? match.termEndUtf16Index
          : utf16OffsetFromCodePoint(originalText, match.termEndCodePointIndex)
      };
      if (!contextMatches(entry, normalizedMatch, originalText, request)) {
        warnings.push(makeWarning("LEXICON_CONTEXT_MISMATCH", "Exact Word, Context, Shakha या Patha का पूरा मिलान नहीं हुआ; संबंधित शब्द अपरिवर्तित रखा गया।", "ambiguous", {
          entryId: entry.id,
          term: entry.term
        }));
        continue;
      }
      if (!Number.isInteger(normalizedMatch.termStartUtf16Index) || !Number.isInteger(normalizedMatch.termEndUtf16Index) ||
          normalizedMatch.termStartUtf16Index < 0 || normalizedMatch.termEndUtf16Index <= normalizedMatch.termStartUtf16Index ||
          normalizedMatch.termEndUtf16Index > originalText.length) {
        warnings.push(makeWarning("MATCH_OFFSETS_INVALID", "Analyzer ने सुरक्षित source offsets नहीं दिए; संबंधित परिवर्तन अस्वीकार किया गया।", "ambiguous", {
          entryId: entry.id
        }));
        continue;
      }
      const sourceTerm = originalText.slice(normalizedMatch.termStartUtf16Index, normalizedMatch.termEndUtf16Index);
      if (normalizeTextToken(sourceTerm) !== normalizeTextToken(entry.term)) {
        warnings.push(makeWarning("SOURCE_TERM_MISMATCH", "Analyzer का exact source term Lexicon term से मेल नहीं खाता; परिवर्तन अस्वीकार किया गया।", "ambiguous", {
          entryId: entry.id
        }));
        continue;
      }

      const ruleId = "lexicon:" + entry.id + ":" + normalizedMatch.termStartUtf16Index;
      const record = {
        entry,
        match: normalizedMatch,
        ruleId,
        startUtf16: normalizedMatch.termStartUtf16Index,
        endUtf16: normalizedMatch.termEndUtf16Index
      };
      eligibleMatches.push(record);
      matchedLexiconEntries.push(deepFreeze({
        id: entry.id,
        term: entry.term,
        matchType: entry.matchType,
        source: entry.source,
        documentSource: entry.documentSource,
        documentVersion: entry.documentVersion,
        voiceProfile: entry.voiceProfile,
        sourceStartUtf16: record.startUtf16,
        sourceEndUtf16: record.endUtf16,
        applied: entry.nativeSpeechText.trim() !== sourceTerm
      }));
    }

    if (candidateAnalysis.conflicts && candidateAnalysis.conflicts.length) {
      eligibleMatches.length = 0;
      matchedLexiconEntries.length = 0;
    }

    eligibleMatches.sort((left, right) => left.startUtf16 - right.startUtf16);
    const nonOverlapping = [];
    let previousEnd = -1;
    for (const item of eligibleMatches) {
      if (item.startUtf16 < previousEnd) {
        warnings.push(makeWarning("OVERLAPPING_REPLACEMENT_BLOCKED", "परस्पर overlapping replacement रोक दिया गया।", "ambiguous", {
          entryId: item.entry.id,
          sourceStartUtf16: item.startUtf16
        }));
        continue;
      }
      previousEnd = item.endUtf16;
      nonOverlapping.push(item);
    }

    const replacements = nonOverlapping.filter(item =>
      item.entry.nativeSpeechText.trim() !== originalText.slice(item.startUtf16, item.endUtf16)
    );
    const mapped = buildSourceMap(originalText, replacements);
    const appliedRules = replacements.map(item => deepFreeze({
      ruleId: item.ruleId,
      entryId: item.entry.id,
      term: item.entry.term,
      matchType: item.entry.matchType,
      originalForm: originalText.slice(item.startUtf16, item.endUtf16),
      nativeSpeechText: item.entry.nativeSpeechText.trim(),
      source: item.entry.source,
      documentSource: item.entry.documentSource,
      documentVersion: item.entry.documentVersion,
      voiceProfile: item.entry.voiceProfile,
      sourceStartUtf16: item.startUtf16,
      sourceEndUtf16: item.endUtf16
    }));

    if (!matchedLexiconEntries.length && !warnings.length) {
      warnings.push(makeWarning("NO_APPLICABLE_PRONUNCIATION_RULE", "इस पाठ के लिए कोई लागू और स्पष्ट रूप से अधिकृत Pronunciation Rule नहीं मिला; Native TTS Fallback लागू है।", "warning"));
    }
    if (!matchedLexiconEntries.length && candidateAnalysis.matches.length) {
      warnings.push(makeWarning("ALL_MATCHES_REJECTED", "सभी matched entries Compiler की संरचनात्मक, Authorization, Native Speech Text या declared-Voice जाँच में अस्वीकृत हुईं; मूल पाठ सुरक्षित है।", "warning"));
    }

    const ambiguous = warnings.some(item => item.severity === "ambiguous");
    const confidence = ambiguous ? "ambiguous" : (matchedLexiconEntries.length ? "verified" : "fallback");
    const compiled = deepFreeze({
      originalText,
      speechText: mapped.speechText,
      modified: mapped.speechText !== originalText,
      confidence,
      matchedLexiconEntries,
      appliedRules,
      warnings,
      sourceMap: mapped.sourceMap,
      compilerVersion: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
      improvementId: SWR_TTS_COMPILER_IMPROVEMENT_ID,
      analysisSummary: {
        originalTextPreserved: analysis.originalTextPreserved,
        orthographicUnitCount: analysis.phoneticStructure.orthographicUnits.length,
        phonemeSequenceInferredByAnalyzer: false,
        lexiconPhoneticsRequired: false,
        speechApplicationRequiresExplicitAuthorization: true,
        sourceEvidenceReviewRequiredForSpeech: false
      }
    });

    const validation = validateCompiledSpeech(compiled);
    if (!validation.valid) {
      return fallbackResult(originalText, [
        ...warnings,
        makeWarning("COMPILED_OUTPUT_VALIDATION_FAILED", "अंतिम Speech Text या Source Mapping validation विफल हुई; मूल पाठ वापस किया गया।", "warning", {
          errors: validation.errors
        })
      ], analysis);
    }
    return compiled;
  } catch (error) {
    return fallbackResult(originalText, [
      ...warnings,
      makeWarning(
        error && error.code ? error.code : "COMPILER_INTERNAL_ERROR",
        error && error.message ? error.message : "Compiler त्रुटि हुई; मूल पाठ सुरक्षित रखा गया।",
        "warning"
      )
    ]);
  }
}

function getCompilerDiagnostics(compiledSpeech = null) {
  const validation = compiledSpeech === null ? null : validateCompiledSpeech(compiledSpeech);
  return deepFreeze({
    compiler: "sanskrit-pronunciation-compiler",
    version: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
    improvementId: SWR_TTS_COMPILER_IMPROVEMENT_ID,
    analyzer: "vedic-sanskrit-pronunciation",
    adapterContract: "getPronunciationEntries(text, options)",
    confidenceStates: ["verified", "fallback", "ambiguous"],
    policy: {
      originalTextPreservedOnError: true,
      onlyReviewedEntries: false,
      primarySourceRequired: false,
      verifiedPhoneticStructureRequired: false,
      testedNativeVoiceRequired: false,
      explicitSpeechAuthorizationRequired: true,
      nonEmptyNativeSpeechTextRequired: true,
      declaredVoiceRestrictionsEnforced: true,
      invalidPhoneticMetadataRejected: true,
      exactAndContextualMatchingOnly: true,
      guidanceParagraphToSpeech: false,
      ipaToNativeSpeech: false,
      preservePunctuation: true,
      preserveWordBoundaries: true,
      preserveUnmatchedConjuncts: true,
      networkAccess: false,
      indexedDbAccess: false,
      domAccess: false,
      dynamicCodeExecution: false
    },
    outputValidation: validation
  });
}

function fixtureEntry(overrides = {}) {
  return {
    id: "agni-verified",
    term: "अग्निः",
    matchType: "exact",
    phoneticStructure: {
      status: "verified",
      orthographicUnits: ["अ", "ग्नि", "ः"],
      phonemeSequence: ["a", "g", "n", "i", "h"],
      syllableBoundaries: [0, 1, 2]
    },
    phonemeReference: { system: "IPA", value: "ˈɐɡ.nɪ", status: "verified", source: "test reference" },
    ipa: "ˈɐɡ.nɪ",
    nativeSpeechText: "अग्नि",
    voiceLocales: ["hi-IN"],
    voiceProfile: {
      engine: NATIVE_TTS_ENGINE,
      platform: "Android Chrome",
      voiceName: "Test Female",
      voiceURI: "test://hi-IN/female",
      locale: "hi-IN",
      testStatus: "passed",
      testEvidence: {
        testDate: "2026-11-08",
        testPhrase: "अग्निः",
        observedResult: "accepted",
        reviewer: "compiler-self-test"
      },
      testedAt: "2026-11-08"
    },
    context: {
      scope: "general",
      shakha: null,
      patha: null,
      requiredSequence: null,
      precedingWords: [],
      followingWords: [],
      notes: "self-test"
    },
    scope: "general",
    source: {
      type: "primary-source",
      documentId: "fixture-source",
      documentVersion: "1.0.0",
      entryId: "agni-source",
      reportedReference: null,
      primarySourceVerified: true,
      sourceReviewStatus: "reviewed",
      primarySource: {
        textName: "Test Veda",
        section: "1.1",
        verse: "1",
        citation: "Test Veda 1.1.1"
      }
    },
    documentVersion: "1.0.1",
    documentSource: {
      id: "fixture-lexicon",
      title: "Fixture Lexicon",
      documentVersion: "1.0.1",
      sha256: "a".repeat(64),
      catalogVersion: "test"
    },
    documentPolicy: {
      requiredEngine: NATIVE_TTS_ENGINE,
      targetPlatform: "Android Chrome"
    },
    reviewStatus: "reviewed",
    activation: {
      enabled: true,
      lookupEnabled: true,
      analysisEnabled: true,
      reviewEnabled: true
    },
    speechApplication: { enabled: true, status: "verified" },
    ...overrides
  };
}

function createFixtureAdapter(entries) {
  return {
    getPronunciationEntries() {
      return entries;
    },
    getDiagnostics() {
      return { indexDiagnostics: { pronunciationConflictGroups: [], pronunciationDuplicateGroups: [] } };
    }
  };
}

function selfTest() {
  const checks = [];
  const check = (id, passed) => checks.push(Object.freeze({ id, passed: Boolean(passed) }));
  const voice = {
    name: "Test Female",
    voiceURI: "test://hi-IN/female",
    lang: "hi-IN",
    localService: true
  };
  const voiceProfile = { engine: NATIVE_TTS_ENGINE, platform: "Android Chrome" };
  const compile = (text, entries, extra = {}) => compileSanskritSpeech({
    originalText: text,
    adapter: createFixtureAdapter(entries),
    voice,
    voiceProfile,
    allowExperimentalLexiconEntries: true,
    allowExperimentalCompatibilityTrial: true,
    ...extra
  });

  try {
    const exact = compile("ॐ अग्निः, नमः!", [fixtureEntry()]);
    check("exact-word-replacement", exact.speechText === "ॐ अग्नि, नमः!" && exact.modified);
    check("punctuation-preserved", exact.speechText.endsWith(", नमः!") && exact.sourceMap.some(segment => segment.kind === "copy" && segment.sourceText.includes(", नमः!")));
    check("reviewed-entry-confidence", exact.confidence === "verified");
    check("source-provenance-retained", exact.appliedRules.length === 1 && exact.appliedRules[0].source.primarySourceVerified === true && exact.appliedRules[0].documentVersion === "1.0.1");
    check("source-map-valid", validateCompiledSpeech(exact).valid);

    const substring = compile("भुजङ्गतुङ्ग", [fixtureEntry({ term: "भुजङ्ग", nativeSpeechText: "भुजङ्गः" })]);
    check("exact-token-does-not-match-substring", substring.speechText === "भुजङ्गतुङ्ग" && !substring.modified);
    const targetInput = "गलेऽवलम्ब्य लम्बितां भुजङ्गतुङ्गमालिकाम्।";
    const target = compile(targetInput, [], { allowExperimentalCompatibilityTrial: false });
    check("shiva-tandava-full-bhujanga-tunga-malika-chunked",
      target.speechText === "गलेऽवलम्ब्य लम्बितां भुजङ्ग तुङ्ग मालिकाम्।" &&
      target.modified && target.confidence === "orthographic-boundary-only");
    check("shiva-tandava-target-source-safe",
      target.originalText === targetInput &&
      target.appliedRules.length === 1 &&
      target.appliedRules[0].ruleType === "orthographic-recitation-boundary" &&
      target.speechText.replace(/\s+/gu, "") === targetInput.replace(/\s+/gu, "") &&
      validateCompiledSpeech(target).valid);
    const near = compile("अभुजङ्गतुङ्गमालिकाम्", [], { allowExperimentalCompatibilityTrial: false });
    check("shiva-tandava-target-exact-token-only",
      near.speechText === "अभुजङ्गतुङ्गमालिकाम्" && !near.modified);
    const suffix = compile("तुङ्गमालिकाम्", [], { allowExperimentalCompatibilityTrial: false });
    check("shiva-tandava-existing-suffix-chunk",
      suffix.speechText === "तुङ्ग मालिकाम्" &&
      suffix.confidence === "orthographic-boundary-only" &&
      validateCompiledSpeech(suffix).valid);


    const unreviewedDirectEntry = fixtureEntry({
      reviewStatus: "needs-review",
      source: {
        type: "existing-knowledge-document",
        documentId: "secondary-reference",
        documentVersion: "1.0.0",
        entryId: "unreviewed-agni",
        reportedReference: null,
        primarySourceVerified: false,
        sourceReviewStatus: "needs-review",
        primarySource: null
      },
      phoneticStructure: { status: "pending-review", orthographicUnits: [], phonemeSequence: [] },
      phonemeReference: { system: "IPA", value: null, status: "pending-review", source: null },
      voiceLocales: [],
      voiceProfile: {
        engine: NATIVE_TTS_ENGINE,
        platform: "Android Chrome",
        voiceName: null,
        voiceURI: null,
        locale: null,
        testStatus: "not-tested",
        testEvidence: null
      },
      speechApplication: { enabled: true, status: "enabled-awaiting-native-speech-text" }
    });
    const unreviewed = compile("अग्निः", [unreviewedDirectEntry], { allowExperimentalLexiconEntries: false });
    check("unreviewed-unverified-unprofiled-entry-is-blocked", unreviewed.speechText === "अग्निः" && !unreviewed.modified);
    check("unreviewed-entry-emits-review-warning", unreviewed.warnings.some(item =>
      item.code === "LEXICON_ENTRY_NOT_COMPILER_READY" &&
      item.details && item.details.reasons.includes("primary-source-or-review-not-verified")));
    check("explicit-authorization-diagnostics", getCompilerDiagnostics(unreviewed).policy.onlyReviewedEntries === false &&
      getCompilerDiagnostics(unreviewed).policy.primarySourceRequired === false &&
      getCompilerDiagnostics(unreviewed).policy.explicitSpeechAuthorizationRequired === true);

    const underscoreLocale = compile("अग्निः", [fixtureEntry()], {
      voice: { ...voice, lang: "hi_IN" },
      voiceProfile: {
        ...voiceProfile,
        rawLocale: "hi_IN",
        locale: "hi-IN",
        normalizedLocale: "hi-IN"
      }
    });
    check("underscore-native-locale-normalized-to-bcp47", underscoreLocale.speechText === "अग्नि" &&
      underscoreLocale.modified && !underscoreLocale.warnings.some(item => item.code === "NATIVE_VOICE_PROFILE_INCOMPLETE"));

    const normalizedLocaleMismatch = compile("अग्निः", [fixtureEntry()], {
      voice: { ...voice, lang: "hi_IN" },
      voiceProfile: { ...voiceProfile, normalizedLocale: "en-US", locale: "en-US" }
    });
    check("normalized-locale-mismatch-safe-fallback", normalizedLocaleMismatch.speechText === "अग्निः" &&
      normalizedLocaleMismatch.warnings.some(item => item.code === "SELECTED_VOICE_PROFILE_MISMATCH"));

    const unverifiedPlatform = compile("अग्निः", [fixtureEntry()], {
      voice: { ...voice, lang: "hi_IN" },
      voiceProfile: {
        engine: NATIVE_TTS_ENGINE,
        platform: "",
        rawLocale: "hi_IN",
        locale: "hi-IN",
        normalizedLocale: "hi-IN",
        runtimeBrowser: "Chrome"
      }
    });
    check("unverified-platform-does-not-authorize-platform-specific-lexicon", unverifiedPlatform.speechText === "अग्निः" &&
      !unverifiedPlatform.modified &&
      unverifiedPlatform.warnings.some(item => item.code === "NATIVE_VOICE_PLATFORM_UNVERIFIED") &&
      unverifiedPlatform.warnings.some(item => item.details && Array.isArray(item.details.reasons) &&
        item.details.reasons.includes("voice-platform-unverified")));

    const unsupportedVoice = compile("अग्निः", [fixtureEntry()], { voice: null });
    check("missing-voice-safe-fallback", unsupportedVoice.speechText === "अग्निः" && unsupportedVoice.warnings.some(item => item.code === "NATIVE_VOICE_MISSING"));

    const voiceMismatch = compile("अग्निः", [fixtureEntry({ voiceProfile: { ...fixtureEntry().voiceProfile, voiceURI: "test://another-voice" } })]);
    check("voice-profile-mismatch-rejected", voiceMismatch.speechText === "अग्निः" && !voiceMismatch.modified);

    const contextualEntry = fixtureEntry({
      id: "sadashivam-context",
      term: "सदाशिवं",
      matchType: "contextual-exact",
      nativeSpeechText: "सदाशिवम्",
      context: {
        scope: "general",
        shakha: null,
        patha: null,
        requiredSequence: ["सदाशिवं", "भजे"],
        precedingWords: [],
        followingWords: [],
        notes: "contextual self-test"
      }
    });
    const contextual = compile("सदाशिवं भजे", [contextualEntry]);
    check("contextual-sequence-replaces-term-only", contextual.speechText === "सदाशिवम् भजे" && contextual.modified);

    const wrongContext = compile("सदाशिवं नमः", [contextualEntry]);
    check("contextual-mismatch-fallback", wrongContext.speechText === "सदाशिवं नमः" && !wrongContext.modified);

    const branchEntry = fixtureEntry({
      id: "shakha-entry",
      scope: "shakha-specific",
      context: {
        scope: "shakha-specific",
        shakha: "shaakala",
        patha: null,
        requiredSequence: null,
        precedingWords: [],
        followingWords: [],
        notes: "branch self-test"
      }
    });
    const missingShakha = compile("अग्निः", [branchEntry]);
    check("shakha-requires-explicit-context", missingShakha.speechText === "अग्निः" && !missingShakha.modified);
    const selectedShakha = compile("अग्निः", [branchEntry], { shakha: "rigveda-shakala" });
    check("shakha-alias-matches-explicitly", selectedShakha.speechText === "अग्नि" && selectedShakha.modified);

    const conflict = compile("अग्निः", [
      fixtureEntry(),
      fixtureEntry({ id: "agni-alternative", nativeSpeechText: "अग्निः" })
    ]);
    check("ambiguous-overlap-blocked", conflict.speechText === "अग्निः" && !conflict.modified && conflict.confidence === "ambiguous");

    const invalidAnalysis = compile("अग्निः", [fixtureEntry()], {
      analysis: { originalText: "भिन्न", originalTextPreserved: true, phoneticStructure: { originalText: "भिन्न", orthographicUnits: [] } }
    });
    check("analysis-source-mismatch-fallback", invalidAnalysis.speechText === "अग्निः" && !invalidAnalysis.modified);

    const ipaResult = compile("अग्निः", [fixtureEntry({ ipa: "ˈɐɡ.nɪ", nativeSpeechText: "अग्नि" })]);
    check("ipa-is-not-native-speech-output", ipaResult.speechText === "अग्नि" && ipaResult.speechText !== "ˈɐɡ.nɪ");

    const malformedSource = compile("अग्निः", [fixtureEntry({ source: null })]);
    check("missing-source-metadata-rejected", malformedSource.speechText === "अग्निः" && !malformedSource.modified);

    const missingSpeechText = compile("अग्निः", [fixtureEntry({ nativeSpeechText: null })]);
    check("missing-native-speech-text-rejected", missingSpeechText.speechText === "अग्निः" && !missingSpeechText.modified);

    const invalidPhonetics = compile("अग्निः", [fixtureEntry({
      phoneticStructure: { status: "invalid", orthographicUnits: [], phonemeSequence: [] }
    })]);
    check("explicitly-invalid-phonetics-rejected", invalidPhonetics.speechText === "अग्निः" && !invalidPhonetics.modified);

    const unauthorizedSpeech = compile("अग्निः", [fixtureEntry({ speechApplication: { enabled: false } })]);
    check("speech-application-authorization-required", unauthorizedSpeech.speechText === "अग्निः" && !unauthorizedSpeech.modified);

    const outputCorruption = validateCompiledSpeech({
      ...exact,
      sourceMap: [{ kind: "replace", sourceStartUtf16: 0, sourceEndUtf16: 1, outputStartUtf16: 0, outputEndUtf16: 1,
        sourceText: "X", outputText: "Y" }]
    });
    check("invalid-source-map-rejected", outputCorruption.valid === false);

    const identity = compile("अग्निः", [fixtureEntry({ nativeSpeechText: "अग्निः" })]);
    check("identity-reading-preserves-original", identity.speechText === "अग्निः" && !identity.modified && identity.confidence === "verified");

    const noLexicon = compile("अग्निः", []);
    check("missing-lexicon-fallback", noLexicon.speechText === "अग्निः" && noLexicon.confidence === "fallback");

    const exactUserWords = compile("भुजङ्ग, भजेऽहं", [
      fixtureEntry({ id: "inactive-bhujanga", term: "भुजङ्ग", nativeSpeechText: null,
        voiceProfile: { ...fixtureEntry().voiceProfile, platform: "Android Chrome" } })
    ]);
    check("reported-bhujanga-bhajeham-forms-applied-before-inactive-lexicon",
      exactUserWords.speechText === "भुजन्ग, भजेहम्" &&
      exactUserWords.appliedRules.length === 2 &&
      exactUserWords.appliedRules[0].originalForm === "भुजङ्ग" &&
      exactUserWords.appliedRules[1].originalForm === "भजेऽहं");
    check("reported-bhujanga-bhajeham-source-map-valid",
      exactUserWords.originalText === "भुजङ्ग, भजेऽहं" &&
      validateCompiledSpeech(exactUserWords).valid &&
      exactUserWords.appliedRules.every(rule => rule.source.primarySourceVerified === false &&
        rule.voiceProfile.testStatus === "not-tested"));
    const phoneticBhujanga = compile("भुजङ्ग", []);
    check("bhujanga-phonetic-hint-uses-halant-na",
      phoneticBhujanga.speechText === "भुजन्ग" &&
      phoneticBhujanga.appliedRules.length === 1 &&
      validateCompiledSpeech(phoneticBhujanga).valid);
    const phoneticBhujangaLong = compile("भुजङ्गा", []);
    check("bhujanga-long-form-phonetic-hint-uses-halant-na",
      phoneticBhujangaLong.speechText === "भुजन्गा" &&
      phoneticBhujangaLong.appliedRules.length === 1 &&
      validateCompiledSpeech(phoneticBhujangaLong).valid);
    const avagrahaOnly = compile("भजेऽहं", []);
    check("avagraha-word-exact-match", avagrahaOnly.speechText === "भजेहम्" &&
      avagrahaOnly.appliedRules.length === 1);
    const rudrashtakaAvagrahaVariants = compile("भजेअहम् नतोअहम् भजेअहं नतोअहं भजेऽहम् नतोऽहं", []);
    check("rudrashtaka-avagraha-variants-native-hindi-speech",
      rudrashtakaAvagrahaVariants.speechText === "भजेहम् नतोहम् भजेहम् नतोहम् भजेहम् नतोहम्" &&
      rudrashtakaAvagrahaVariants.appliedRules.length === 6 &&
      validateCompiledSpeech(rudrashtakaAvagrahaVariants).valid);
    check("rudrashtaka-avagraha-variants-preserve-source-text",
      rudrashtakaAvagrahaVariants.originalText === "भजेअहम् नतोअहम् भजेअहं नतोअहं भजेऽहम् नतोऽहं" &&
      rudrashtakaAvagrahaVariants.appliedRules.every(rule => rule.source.primarySourceVerified === false &&
        rule.voiceProfile.testStatus === "not-tested"));
    const bhujangaSubstring = compile("भुजङ्गाधिप", []);
    check("bhujanga-compatibility-does-not-rewrite-compound-substring",
      bhujangaSubstring.speechText === "भुजङ्गाधिप" && !bhujangaSubstring.modified);

    const compatibilityInput = "निर्वाणरूपं निजं निरीहं गोतीतमीशं भुजङ्गा भजेऽहं नतोऽहम्";
    const compatibilityExpected = "निर्वाणरूपम् निजम् निरीहम् गोतीतमीशम् भुजन्गा भजेहम् नतोहम्";
    const compatibility = compile(compatibilityInput, []);
    check("hi-in-compatibility-exact-forms", compatibility.speechText === compatibilityExpected &&
      compatibility.modified && compatibility.appliedRules.length === 7);
    check("compatibility-preserves-original-and-source-map", compatibility.originalText === compatibilityInput &&
      validateCompiledSpeech(compatibility).valid &&
      compatibility.appliedRules.every(rule => rule.source.primarySourceVerified === false &&
        rule.voiceProfile.testStatus === "not-tested"));
    const compatibilityNearMatch = compile("निर्वाणरूपंकार", []);
    check("compatibility-does-not-rewrite-substrings", compatibilityNearMatch.speechText === "निर्वाणरूपंकार" &&
      !compatibilityNearMatch.modified);
    const sanskritCompoundInput = "जटाटवीगलज्जलप्रवाहपावितस्थले";
    const sanskritCompound = compile(sanskritCompoundInput, [], {
      voice: { ...voice, lang: "sa-IN" }
    });
    check("sanskrit-local-voice-gets-compound-chunking",
      sanskritCompound.speechText === "जटाटवी गलज्जल प्रवाह पावित स्थले" &&
      sanskritCompound.modified &&
      validateCompiledSpeech(sanskritCompound).valid);
    const sanskritLocaleCompatibility = compile(compatibilityInput, [], {
      voice: { ...voice, lang: "sa-IN" }
    });
    check("compatibility-is-limited-to-hi-in-voice", sanskritLocaleCompatibility.speechText === compatibilityInput &&
      !sanskritLocaleCompatibility.modified);

    const shivaCompoundInput = "जटाटवीगलज्जलप्रवाहपावितस्थले विलोलवीचिवल्लरीविराजमानमूर्धनि"; 
    const shivaCompound = compile(shivaCompoundInput, []);
    check("shiv-tandava-long-compounds-get-recitation-chunks",
      shivaCompound.speechText === "जटाटवी गलज्जल प्रवाह पावित स्थले विलोल वीचि वल्लरी विराजमान मूर्धनि" &&
      shivaCompound.appliedRules.length === 2);
    check("shiv-tandava-chunking-preserves-original-text",
      shivaCompound.originalText === shivaCompoundInput &&
      shivaCompound.modified &&
      validateCompiledSpeech(shivaCompound).valid &&
      shivaCompound.appliedRules.every(rule =>
        [...rule.originalForm].join("") === [...rule.nativeSpeechText.replace(/\s+/gu, "")].join("")));
    const shivaDamaru = compile("डमड्डमड्डमड्डमन्निनादवड्डमर्वयं", []);
    check("shiv-tandava-damaru-onomatopoeia-remains-unchanged",
      shivaDamaru.speechText === "डमड्डमड्डमड्डमन्निनादवड्डमर्वयं" && !shivaDamaru.modified);
    const finalAnusvara = compile("विनोदमद्भुतं प्रचण्डताण्डवं अञ्जलिं इमं उत्तमोत्तमं स्तवं", []);
    check("shiv-tandava-final-anusvara-is-audible",
      finalAnusvara.speechText === "विनोद मद्भुतम् प्रचण्डताण्डवम् अञ्जलिम् इमम् उत्तमोत्तमम् स्तवम्" &&
      finalAnusvara.appliedRules.length === 6 &&
      validateCompiledSpeech(finalAnusvara).valid);
    check("diagnostics-contract", getCompilerDiagnostics(exact).outputValidation.valid === true);
  } catch (_) {
    check("self-test-unexpected-exception", false);
  }

  const failed = checks.filter(item => !item.passed);
  return deepFreeze({
    module: "sanskrit-pronunciation-compiler",
    improvementId: SWR_TTS_COMPILER_IMPROVEMENT_ID,
    version: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
    status: failed.length ? "FAILED" : "PASSED",
    total: checks.length,
    passed: checks.length - failed.length,
    failed: failed.length,
    checks
  });
}

return Object.freeze({SANSKRIT_PRONUNCIATION_COMPILER_VERSION,SWR_TTS_COMPILER_IMPROVEMENT_ID,SanskritPronunciationCompilerError,validateCompiledSpeech,compileSanskritSpeech,getCompilerDiagnostics,selfTest});
})();

/* ===== 4 · LOCAL NATIVE TTS ENGINE ===== */
const TtsEngine = (() => {
const {
 VEDIC_PRONUNCIATION_VERSION,
 analyzeVedicText: analyzeVedicPronunciationText,
 prepareVedicSpeech: prepareVedicSpeechText,
 findPronunciation: findVedicPronunciation,
 getPronunciationDiagnostics: getVedicPronunciationDiagnostics,
 getKnowledgeBaseCoverage: getVedicKnowledgeBaseCoverage,
 selfTest: runVedicPronunciationSelfTest
} = Vedic;
const {
 SANSKRIT_G2P_ENGINE_VERSION,analyzeSanskritG2P,
 getSanskritG2PDiagnostics,selfTest:runSanskritG2PSelfTest
} = G2P;
const {
 SANSKRIT_PRONUNCIATION_COMPILER_VERSION,SWR_TTS_COMPILER_IMPROVEMENT_ID,
 compileSanskritSpeech,validateCompiledSpeech,
 getCompilerDiagnostics:getSanskritCompilerDiagnostics,
 selfTest:runSanskritCompilerSelfTest
} = Compiler;





/* Swar-Sadhika Local TTS Engine Manager
 * Model-independent engine. Native Speech Synthesis is spoken output only:
 * it does not create a melody, sing, or guarantee a feminine voice.
 * No network request or model download is performed by this engine.
 */

const TTS_ENGINE_VERSION = "1.6.2";
const SWR_TTS_ENGINE_IMPROVEMENT_ID = "SWR-TTS-ENGINE-12";

class TtsEngineError extends Error {
  constructor(message, code = "TTS_ENGINE_ERROR", details = null) {
    super(message);
    this.name = "TtsEngineError";
    this.code = code;
    this.details = details;
  }
}
const TTS_LANGUAGE_OPTIONS = Object.freeze([
  Object.freeze({ id: "sa", label: "संस्कृत", locale: "sa-IN" }),
  Object.freeze({ id: "hi", label: "हिंदी", locale: "hi-IN" })
]);
const TTS_LANGUAGE_BY_ID = new Map(TTS_LANGUAGE_OPTIONS.map(item => [item.id, item]));
function normalizeTtsLanguage(value) {
  const raw = typeof value === "string" ? value : value && typeof value.id === "string" ? value.id : "";
  const base = raw.trim().toLowerCase().replace(/_/g, "-").split("-")[0];
  const language = TTS_LANGUAGE_BY_ID.get(base);
  if (!language) throw new TtsEngineError(
    "केवल संस्कृत और हिंदी TTS भाषाएँ समर्थित हैं।",
    "UNSUPPORTED_TTS_LANGUAGE",
    { requested: raw, supported: TTS_LANGUAGE_OPTIONS.map(item => item.id) }
  );
  return language;
}
function languageForVoice(voice) {
  if (!voice || typeof voice.lang !== "string") return null;
  try { return normalizeTtsLanguage(voice.lang); } catch (_) { return null; }
}

const EVENT_NAME_PATTERN = /^[a-z][a-z0-9:_-]{0,63}$/i;
const BACKEND_ID_PATTERN = /^[a-z][a-z0-9_-]{1,63}$/i;
/* Future adapters must keep probe() local and side-effect free: it must not
 * download a model, contact a server, or start inference. */
const REQUIRED_BACKEND_METHODS = [
  "probe", "initialize", "getVoices", "speak", "pause", "resume", "cancel", "dispose"
];
const REQUIRED_KNOWLEDGE_ADAPTER_METHODS = Object.freeze([
  "loadKnowledge", "getGuidance", "getPronunciationEntries", "getDiagnostics", "getLoadedDocuments", "dispose"
]);

function asError(error, fallbackCode) {
  if (error instanceof TtsEngineError) return error;
  const message = error && error.message ? error.message : String(error || "Unknown error");
  return new TtsEngineError(message, fallbackCode || "BACKEND_ERROR", { cause: error || null });
}

function finiteNumber(value, fallback, minimum, maximum) {
  let number;
  try { number = Number(value); } catch (_) { return fallback; }
  if (!Number.isFinite(number)) return fallback;
  return Math.min(maximum, Math.max(minimum, number));
}

function freezeCopy(value, seen = new WeakMap()) {
  if (value === null || typeof value !== "object") return value;
  if (seen.has(value)) return seen.get(value);
  const copy = Array.isArray(value) ? [] : {};
  seen.set(value, copy);
  for (const key of Object.keys(value)) {
    Object.defineProperty(copy, key, {
      value: freezeCopy(value[key], seen), enumerable: true, writable: false, configurable: false
    });
  }
  return Object.freeze(copy);
}

const NATIVE_TTS_ENGINE_NAME = "Web Speech API SpeechSynthesis";
const NATIVE_RESUME_CONFIRMATION_TIMEOUT_MS = 1800;

function makeCompilerFallbackResult(originalText, code, message) {
  const codePointLength = Array.from(originalText).length;
  const sourceMap = originalText.length ? [Object.freeze({
    kind: "copy",
    sourceStartUtf16: 0,
    sourceEndUtf16: originalText.length,
    sourceStartCodePoint: 0,
    sourceEndCodePoint: codePointLength,
    outputStartUtf16: 0,
    outputEndUtf16: originalText.length,
    outputStartCodePoint: 0,
    outputEndCodePoint: codePointLength,
    sourceText: originalText,
    outputText: originalText
  })] : [];
  return Object.freeze({
    originalText,
    speechText: originalText,
    modified: false,
    confidence: "fallback",
    matchedLexiconEntries: Object.freeze([]),
    appliedRules: Object.freeze([]),
    warnings: Object.freeze([Object.freeze({
      code: String(code || "COMPILER_SAFE_FALLBACK"),
      message: String(message || "Compiler उपलब्ध नहीं हुआ; मूल पाठ सुरक्षित रखा गया।"),
      severity: "warning",
      details: null
    })]),
    sourceMap: Object.freeze(sourceMap),
    compilerVersion: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
    improvementId: SWR_TTS_COMPILER_IMPROVEMENT_ID,
    analysisSummary: null
  });
}


function makeG2PFallbackResult(originalText, error) {
  const failure = asError(error, "G2P_ANALYSIS_FAILED");
  const warning = Object.freeze({
    code: failure.code,
    message: failure.message || "G2P विश्लेषण उपलब्ध नहीं; मूल संस्कृत पाठ सुरक्षित है।",
    severity: "warning",
    details: null
  });
  return Object.freeze({
    schema: "swar-sadhika.sanskrit-g2p",
    schemaVersion: 1,
    engineVersion: SANSKRIT_G2P_ENGINE_VERSION,
    originalText,
    originalTextPreserved: true,
    status: "partial",
    complete: false,
    contextSensitive: false,
    requiresContext: false,
    hasUnsupportedGraphemes: true,
    phonemicTransliteration: null,
    phonemeSequence: Object.freeze([]),
    phonemeCount: 0,
    vowelNuclei: Object.freeze([]),
    orthographicUnits: Object.freeze([]),
    rulesApplied: Object.freeze([]),
    warnings: Object.freeze([warning]),
    outputContract: Object.freeze({
      ipa: null,
      nativeSpeechText: null,
      phoneticSyllablesInferred: false,
      melodyGenerated: false,
      audioGenerated: false,
      note: "G2P विश्लेषण विफल हुआ; मूल Native TTS पाठ अप्रभावित है।"
    }),
    failure: Object.freeze({ code: failure.code, message: failure.message })
  });
}

function summarizeG2PAnalysis(result) {
  return Object.freeze({
    engineVersion: result.engineVersion || SANSKRIT_G2P_ENGINE_VERSION,
    status: result.status || "partial",
    complete: result.complete === true,
    contextSensitive: result.contextSensitive === true,
    requiresContext: result.requiresContext === true,
    hasUnsupportedGraphemes: result.hasUnsupportedGraphemes === true,
    inputCodePointCount: Number(result.inputCodePointCount) || Array.from(result.originalText || "").length,
    orthographicUnitCount: Array.isArray(result.orthographicUnits) ? result.orthographicUnits.length : 0,
    phonemeCount: Number(result.phonemeCount) || 0,
    phonemicTransliterationAvailable: typeof result.phonemicTransliteration === "string",
    warningCount: Array.isArray(result.warnings) ? result.warnings.length : 0,
    warningCodes: Object.freeze(Array.isArray(result.warnings)
      ? result.warnings.map(item => String(item && item.code || "G2P_WARNING")) : []),
    originalTextPreserved: result.originalTextPreserved === true,
    nativeSpeechTextProduced: false,
    ipaProduced: false,
    audioGenerated: false
  });
}

function validateKnowledgeAdapter(adapter) {
  if (!adapter || typeof adapter !== "object" || Array.isArray(adapter)) {
    throw new TtsEngineError("Knowledge Adapter object आवश्यक है।", "INVALID_KNOWLEDGE_ADAPTER");
  }
  const missing = REQUIRED_KNOWLEDGE_ADAPTER_METHODS.filter(method => typeof adapter[method] !== "function");
  if (missing.length) {
    throw new TtsEngineError("Knowledge Adapter contract अधूरा है: " + missing.join(", "),
      "KNOWLEDGE_ADAPTER_CONTRACT_MISMATCH", { missing });
  }
  return adapter;
}

function validateEngineCompilerOutput(compiled, originalText) {
  const base = validateCompiledSpeech(compiled);
  const errors = Array.isArray(base && base.errors) ? base.errors.slice() : ["compiler-validation-result-invalid"];
  if (!compiled || typeof compiled !== "object" || Array.isArray(compiled)) {
    return Object.freeze({ valid: false, errors: Object.freeze(errors) });
  }
  if (compiled.improvementId !== SWR_TTS_COMPILER_IMPROVEMENT_ID) errors.push("compiler-improvement-id-mismatch");
  if (compiled.originalText !== originalText) errors.push("compiler-original-text-mismatch");
  if (typeof compiled.speechText !== "string" || !compiled.speechText.trim()) errors.push("compiler-speech-text-empty");
  if (compiled.modified && (!Array.isArray(compiled.appliedRules) || compiled.appliedRules.length === 0)) {
    errors.push("modified-output-has-no-applied-rules");
  }
  if (Array.isArray(compiled.sourceMap) && Array.isArray(compiled.appliedRules)) {
    const replacements = compiled.sourceMap.filter(segment => segment && segment.kind === "replace");
    if (replacements.length !== compiled.appliedRules.length) errors.push("replacement-segment-count-mismatch");
    const rules = new Map(compiled.appliedRules.map(rule => [rule && rule.ruleId, rule]));
    for (const segment of replacements) {
      const rule = rules.get(segment.ruleId);
      if (!rule || rule.entryId !== segment.entryId ||
          rule.originalForm !== segment.sourceText ||
          String(rule.nativeSpeechText || "").trim() !== segment.outputText) {
        errors.push("replacement-provenance-does-not-match-source-map");
        break;
      }
    }
  }
  return Object.freeze({ valid: errors.length === 0, errors: Object.freeze(errors) });
}

function detectNativePlatform(host) {
  let userAgent = "";
  try { userAgent = String(host && host.navigator && host.navigator.userAgent || ""); } catch (_) {}
  const isAndroid = /Android/i.test(userAgent);
  const hasChromeToken = /(?:Chrome|CriOS)\/[0-9.]+/i.test(userAgent);
  const alternateBrowser = /(?:EdgA|EdgiOS|OPR|SamsungBrowser|UCBrowser|YaBrowser|Vivaldi|Brave|Firefox|FxiOS|DuckDuckGo|MiuiBrowser|HuaweiBrowser|HeyTapBrowser)\//i.test(userAgent);
  const isWebView = /\bwv\b/i.test(userAgent);
  if (isAndroid && hasChromeToken && !alternateBrowser && !isWebView) return "Android Chrome";
  return "";
}

function createNativeBackend(host, resumeConfirmationTimeoutMs) {
  const synthesis = host && host.speechSynthesis;
  const Utterance = host && host.SpeechSynthesisUtterance;
  const timerHost = host && typeof host.setTimeout === "function" ? host : globalThis;
  const scheduleTimeout = typeof timerHost.setTimeout === "function"
    ? timerHost.setTimeout.bind(timerHost) : null;
  const cancelTimeout = typeof timerHost.clearTimeout === "function"
    ? timerHost.clearTimeout.bind(timerHost) : null;
  const scheduleInterval = typeof timerHost.setInterval === "function"
    ? timerHost.setInterval.bind(timerHost) : null;
  const cancelInterval = typeof timerHost.clearInterval === "function"
    ? timerHost.clearInterval.bind(timerHost) : null;
  const resumeConfirmationDelay = finiteNumber(
    resumeConfirmationTimeoutMs, NATIVE_RESUME_CONFIRMATION_TIMEOUT_MS, 10, 5000
  );
  let pending = null;
  let emitEvent = () => {};
  let voiceListener = null;
  let previousVoiceHandler = null;
  let voiceDiscoveryAttempted = false;
  const pendingVoiceWaits = new Set();

  function getVoices() {
    if (!synthesis || typeof synthesis.getVoices !== "function") return [];
    try {
      return synthesis.getVoices().slice();
    } catch (error) {
      throw asError(error, "NATIVE_VOICE_ENUMERATION_FAILED");
    }
  }

  function waitForVoices(timeoutMs) {
    const initial = getVoices();
    if (initial.length) return Promise.resolve(initial);
    const delay = finiteNumber(timeoutMs, 1200, 0, 5000);
    if (!delay || !scheduleTimeout || !scheduleInterval) return Promise.resolve(initial);

    return new Promise(resolve => {
      let settled = false;
      let timeoutId = null;
      let intervalId = null;

      const finish = result => {
        if (settled) return;
        settled = true;
        if (timeoutId !== null && cancelTimeout) cancelTimeout(timeoutId);
        if (intervalId !== null && cancelInterval) cancelInterval(intervalId);
        pendingVoiceWaits.delete(finish);
        let finalVoices = result;
        if (!Array.isArray(finalVoices)) {
          try { finalVoices = getVoices(); } catch (_) { finalVoices = []; }
        }
        resolve(finalVoices);
      };

      const poll = () => {
        try {
          const current = getVoices();
          if (current.length) finish(current);
        } catch (error) {
          emitEvent("warning", {
            code: "NATIVE_VOICE_REFRESH_FAILED",
            message: asError(error, "NATIVE_VOICE_ENUMERATION_FAILED").message
          });
          finish([]);
        }
      };

      pendingVoiceWaits.add(finish);
      intervalId = scheduleInterval(poll, 80);
      timeoutId = scheduleTimeout(() => finish(), delay);
      poll();
    });
  }

  function notifyVoicesChanged() {
    try {
      const voices = getVoices();
      const localVoices = voices.filter(voice => voice && voice.localService === true);
      const remoteVoiceCount = voices.filter(voice => voice && voice.localService === false).length;
      const unknownVoiceCount = voices.filter(voice => !voice || typeof voice.localService !== "boolean").length;
      emitEvent("voiceschanged", {
        voices: localVoices,
        backendId: "native",
        totalVoiceCount: voices.length,
        localVoiceCount: localVoices.length,
        remoteVoiceCount,
        unknownVoiceCount
      });
    } catch (error) {
      emitEvent("warning", {
        code: "NATIVE_VOICE_REFRESH_FAILED",
        message: asError(error, "NATIVE_VOICE_ENUMERATION_FAILED").message
      });
    }
  }

  function settlePending(expected, result, error) {
    if (!expected || pending !== expected || expected.settled) return;
    if (typeof expected.resumeWaiter === "function") expected.resumeWaiter(false);
    expected.settled = true;
    pending = null;
    if (error) expected.reject(error);
    else expected.resolve(result);
  }

  function resolveVoice(options) {
    const requested = options.voice;
    const voices = getVoices();
    let selected = null;
    if (requested && typeof requested === "object") {
      selected = voices.find(voice => voice === requested || (
        requested.voiceURI && voice.voiceURI === requested.voiceURI &&
        voice.name === requested.name && voice.lang === requested.lang
      )) || null;
      if (!selected) {
        throw new TtsEngineError("चुनी हुई Native Voice इस डिवाइस की Voice सूची में नहीं है।", "VOICE_NOT_FOUND");
      }
    }
    const key = String(options.voiceURI || options.voiceName || (typeof requested === "string" ? requested : ""));

    if (!selected && key) {
      selected = voices.find(voice => voice.voiceURI === key || voice.name === key) || null;
      if (!selected) {
        throw new TtsEngineError("चुनी हुई Native Voice उपलब्ध नहीं है।", "VOICE_NOT_FOUND", { key });
      }
    }
    if (!selected) {
      const localVoices = voices.filter(voice => voice && voice.localService === true);
      const language = String(options.lang || "hi-IN").toLowerCase();
      const baseLanguage = language.split("-")[0];
      selected = localVoices.find(voice => String(voice.lang || "").toLowerCase() === language) ||
        localVoices.find(voice => String(voice.lang || "").toLowerCase().split("-")[0] === baseLanguage) ||
        (options.allowLanguageFallback === true ? localVoices[0] : null) || null;
      if (!selected && localVoices.length) {
        throw new TtsEngineError("इस भाषा के लिए स्थानीय Native Voice उपलब्ध नहीं है।", "NO_LOCAL_VOICE_FOR_LANGUAGE", { language });
      }
    }
    if (!selected) {
      throw new TtsEngineError("कोई प्रमाणित स्थानीय Native Voice उपलब्ध नहीं है।", "NO_LOCAL_VOICE");
    }
    if (selected.localService !== true) {
      throw new TtsEngineError("स्थानीय उपयोग के लिए केवल localService=true वाली Voice स्वीकार है।", "REMOTE_VOICE_BLOCKED");
    }
    return selected;
  }

  const androidChromeRuntime = detectNativePlatform(host) === "Android Chrome";

  function attachUtterance(current, text, textOffset = 0) {
    const utterance = new Utterance(text);
    if (current.voice) utterance.voice = current.voice;
    utterance.lang = current.lang;
    utterance.rate = current.rate;
    utterance.pitch = current.pitch;
    utterance.volume = current.volume;
    current.utterance = utterance;
    current.textOffset = textOffset;
    current.suppressNativeEvents = false;

    const isCurrentUtterance = () => pending === current && !current.settled &&
      current.utterance === utterance && !current.suppressNativeEvents;

    utterance.onstart = event => {
      if (!isCurrentUtterance()) return;
      if (current.resumeMode === "android-restart" && typeof current.resumeWaiter === "function") {
        current.resumeWaiter(true);
      }
      emitEvent("utterancestart", {
        backendId: "native",
        charIndex: textOffset + (Number(event && event.charIndex) || 0)
      });
    };
    utterance.onboundary = event => {
      if (!isCurrentUtterance()) return;
      const relativeIndex = Number(event && event.charIndex);
      const absoluteIndex = textOffset + (Number.isFinite(relativeIndex) ? Math.max(0, relativeIndex) : 0);
      if (Number.isFinite(relativeIndex)) {
        current.lastBoundaryIndex = Math.max(
          current.lastBoundaryIndex,
          Math.min(current.fullText.length, absoluteIndex)
        );
      }
      emitEvent("boundary", {
        backendId: "native",
        charIndex: absoluteIndex,
        charLength: Number(event && event.charLength) || 0,
        name: event && event.name ? String(event.name) : "",
        elapsedTime: Number(event && event.elapsedTime) || 0
      });
    };
    utterance.onpause = event => {
      if (!isCurrentUtterance()) return;
      emitEvent("utterancepause", {
        backendId: "native",
        elapsedTime: Number(event && event.elapsedTime) || 0
      });
    };
    utterance.onresume = event => {
      if (!isCurrentUtterance()) return;
      if (current.resumeMode === "native" && typeof current.resumeWaiter === "function") {
        current.resumeWaiter(true);
      } else if (current.resumeTimedOut && typeof synthesis.pause === "function") {
        current.resumeTimedOut = false;
        try { synthesis.pause(); } catch (_) {}
        emitEvent("warning", {
          code: "NATIVE_LATE_RESUME_REPAUSED",
          message: "Resume confirmation समय-सीमा के बाद मिला; वाचन को पुनः Pause करने का प्रयास किया गया।"
        });
      }
      emitEvent("utteranceresume", {
        backendId: "native",
        elapsedTime: Number(event && event.elapsedTime) || 0
      });
    };
    utterance.onend = event => {
      if (!isCurrentUtterance()) return;
      settlePending(current, {
        status: "ended",
        backendId: "native",
        elapsedTime: Number(event && event.elapsedTime) || 0
      });
    };
    utterance.onerror = event => {
      if (!isCurrentUtterance()) return;
      const nativeCode = event && event.error ? String(event.error) : "unknown";
      if (nativeCode === "canceled" || nativeCode === "interrupted") {
        settlePending(current, { status: "cancelled", reason: nativeCode, backendId: "native" });
        return;
      }
      settlePending(current, null, new TtsEngineError(
        "Native Speech Synthesis त्रुटि: " + nativeCode,
        "NATIVE_SPEECH_ERROR",
        { nativeCode }
      ));
    };
    synthesis.speak(utterance);
  }

  return {
    id: "native",
    type: "native",
    label: "Native System TTS",
    probe({ capabilities }) {
      const supported = Boolean(capabilities.speechSynthesis && capabilities.speechSynthesisUtterance);
      return {
        supported,
        reason: supported ? "Speech Synthesis API उपलब्ध है।" : "Speech Synthesis API या Utterance constructor उपलब्ध नहीं है।"
      };
    },
    async initialize({ emit }) {
      if (!synthesis || !Utterance) {
        throw new TtsEngineError("इस ब्राउज़र में Native Speech Synthesis उपलब्ध नहीं है।", "NATIVE_TTS_UNSUPPORTED");
      }
      emitEvent = typeof emit === "function" ? emit : () => {};
      if (typeof synthesis.addEventListener === "function") {
        voiceListener = notifyVoicesChanged;
        synthesis.addEventListener("voiceschanged", voiceListener);
      } else if ("onvoiceschanged" in synthesis) {
        previousVoiceHandler = synthesis.onvoiceschanged;
        voiceListener = event => {
          try {
            if (typeof previousVoiceHandler === "function") previousVoiceHandler.call(synthesis, event);
          } catch (_) {}
          notifyVoicesChanged();
        };
        synthesis.onvoiceschanged = voiceListener;
      }
      return { ready: true };
    },
    async getVoices(voiceOptions = {}) {
      const voices = getVoices();
      if (voices.length || voiceDiscoveryAttempted) return voices;
      voiceDiscoveryAttempted = true;
      const timeoutMs = voiceOptions && typeof voiceOptions === "object"
        ? voiceOptions.waitTimeoutMs : undefined;
      return waitForVoices(timeoutMs);
    },
    getSelectedVoice(options = {}) {
      return resolveVoice(options);
    },
    speak(text, options = {}) {
      if (!synthesis || !Utterance) {
        return Promise.reject(new TtsEngineError("Native TTS उपलब्ध नहीं है।", "NATIVE_TTS_UNSUPPORTED"));
      }
      if (options.pronunciationAnalysis && typeof options.pronunciationAnalysis === "object") {
        emitEvent("pronunciationmetadata", options.pronunciationAnalysis);
      }
      if (pending) {
        const previous = pending;
        try { synthesis.cancel(); } catch (_) {}
        settlePending(previous, { status: "cancelled", reason: "replaced" });
      }

      return new Promise((resolve, reject) => {
        let voice;
        try { voice = resolveVoice(options); }
        catch (error) {
          reject(asError(error, "NATIVE_VOICE_RESOLUTION_FAILED"));
          return;
        }
        const current = {
          resolve, reject, utterance: null, settled: false,
          fullText: text, voice,
          lang: String(options.lang || (voice && voice.lang) || "hi-IN"),
          rate: finiteNumber(options.rate, 1, 0.1, 10),
          pitch: finiteNumber(options.pitch, 1, 0, 2),
          volume: finiteNumber(options.volume, 1, 0, 1),
          lastBoundaryIndex: 0, textOffset: 0,
          androidPauseOffset: 0, androidPaused: false,
          suppressNativeEvents: false
        };
        pending = current;
        try { attachUtterance(current, text, 0); }
        catch (error) { settlePending(current, null, asError(error, "NATIVE_SPEAK_FAILED")); }
      });
    },
    pause() {
      if (!synthesis || !pending || pending.settled) return false;
      const current = pending;
      if (androidChromeRuntime) {
        if (typeof synthesis.cancel !== "function") return false;
        if (current.androidPaused) return true;
        current.androidPauseOffset = Math.max(
          0, Math.min(current.fullText.length, current.lastBoundaryIndex || 0)
        );
        current.androidPaused = true;
        current.suppressNativeEvents = true;
        try {
          synthesis.cancel();
        } catch (error) {
          current.androidPaused = false;
          current.suppressNativeEvents = false;
          emitEvent("warning", {
            code: "NATIVE_ANDROID_SOFT_PAUSE_FAILED",
            message: asError(error, "NATIVE_ANDROID_SOFT_PAUSE_FAILED").message
          });
          return false;
        }
        emitEvent("utterancepause", {
          backendId: "native", charIndex: current.androidPauseOffset, emulated: true
        });
        if (current.androidPauseOffset === 0) {
          emitEvent("warning", {
            code: "NATIVE_ANDROID_BOUNDARY_UNAVAILABLE",
            message: "Voice ने शब्द-सीमा उपलब्ध नहीं कराई; Resume पर वर्तमान पंक्ति की शुरुआत दोबारा पढ़ी जा सकती है।"
          });
        }
        return true;
      }
      if (typeof synthesis.pause !== "function") return false;
      synthesis.pause();
      return true;
    },
    resume() {
      if (!synthesis || !pending || pending.settled) return false;
      const current = pending;
      if (current.resumePromise) return current.resumePromise;
      if (!scheduleTimeout) return false;

      if (androidChromeRuntime && current.androidPaused) {
        const offset = Math.max(0, Math.min(current.fullText.length, current.androidPauseOffset || 0));
        const remainingText = current.fullText.slice(offset);
        if (!remainingText.trim()) {
          settlePending(current, { status: "ended", backendId: "native", resumedFromOffset: offset });
          return true;
        }
        let resolveResume;
        const resumePromise = new Promise(resolve => { resolveResume = resolve; });
        current.resumePromise = resumePromise;
        current.resumeMode = "android-restart";
        let settled = false;
        let timeoutId = null;
        const finishAndroidResume = confirmed => {
          if (settled) return;
          settled = true;
          if (timeoutId !== null && cancelTimeout) cancelTimeout(timeoutId);
          if (current.resumeWaiter === finishAndroidResume) current.resumeWaiter = null;
          current.resumePromise = null;
          current.resumeMode = null;
          if (confirmed) {
            current.androidPaused = false;
            current.suppressNativeEvents = false;
            current.resumeTimedOut = false;
          } else {
            current.androidPaused = true;
            current.suppressNativeEvents = true;
          }
          resolveResume(Boolean(confirmed));
        };
        current.resumeWaiter = finishAndroidResume;
        try {
          timeoutId = scheduleTimeout(() => {
            current.suppressNativeEvents = true;
            current.androidPaused = true;
            try { synthesis.cancel(); } catch (_) {}
            finishAndroidResume(false);
            emitEvent("warning", {
              code: "NATIVE_ANDROID_RESTART_TIMEOUT",
              message: "Android Native TTS ने नया वाचन निर्धारित समय में शुरू नहीं किया।"
            });
          }, resumeConfirmationDelay);
          attachUtterance(current, remainingText, offset);
        } catch (error) {
          finishAndroidResume(false);
          emitEvent("warning", {
            code: "NATIVE_ANDROID_RESTART_FAILED",
            message: asError(error, "NATIVE_ANDROID_RESTART_FAILED").message
          });
        }
        return resumePromise;
      }

      if (typeof synthesis.resume !== "function") return false;
      let resolveResume;
      let rejectResume;
      const resumePromise = new Promise((resolve, reject) => {
        resolveResume = resolve;
        rejectResume = reject;
      });
      current.resumePromise = resumePromise;
      current.resumeTimedOut = false;
      current.resumeMode = "native";
      let settled = false;
      let timeoutId = null;
      const finishResume = (confirmed, error) => {
        if (settled) return;
        settled = true;
        if (timeoutId !== null && cancelTimeout) cancelTimeout(timeoutId);
        if (current.resumeWaiter === finishResume) current.resumeWaiter = null;
        current.resumePromise = null;
        current.resumeMode = null;
        if (confirmed === true) current.resumeTimedOut = false;
        else if (!error) current.resumeTimedOut = true;
        if (error) rejectResume(error);
        else resolveResume(confirmed === true);
      };
      current.resumeWaiter = finishResume;
      try {
        timeoutId = scheduleTimeout(() => finishResume(false), resumeConfirmationDelay);
        synthesis.resume();
      } catch (error) {
        finishResume(false, asError(error, "NATIVE_RESUME_FAILED"));
      }
      return resumePromise;
    },
    cancel() {
      if (!synthesis || typeof synthesis.cancel !== "function") return false;
      const current = pending;
      try {
        synthesis.cancel();
      } finally {
        if (current) settlePending(current, { status: "cancelled", reason: "user", backendId: "native" });
      }
      return true;
    },
    async dispose() {
      if (synthesis && typeof synthesis.removeEventListener === "function" && voiceListener) {
        synthesis.removeEventListener("voiceschanged", voiceListener);
      } else if (synthesis && voiceListener && synthesis.onvoiceschanged === voiceListener) {
        synthesis.onvoiceschanged = previousVoiceHandler;
      }
      voiceListener = null;
      previousVoiceHandler = null;
      if (pending && synthesis && typeof synthesis.cancel === "function") {
        const current = pending;
        try { synthesis.cancel(); } finally {
          settlePending(current, { status: "cancelled", reason: "disposed", backendId: "native" });
        }
      }
      pendingVoiceWaits.forEach(finish => finish([]));
      pendingVoiceWaits.clear();
      emitEvent = () => {};
    }
  };
}

function selfTest() {
  const checks = [];
  const add = (id, passed) => checks.push(Object.freeze({ id, passed: Boolean(passed) }));
  add("two-language-only", TTS_LANGUAGE_OPTIONS.length === 2 &&
    TTS_LANGUAGE_OPTIONS[0].id === "sa" && TTS_LANGUAGE_OPTIONS[1].id === "hi");
  add("sanskrit-locale", normalizeTtsLanguage("sa-IN").locale === "sa-IN");
  add("hindi-locale", normalizeTtsLanguage("hi-IN").locale === "hi-IN");
  add("reject-unsupported-language", (() => {
    try { normalizeTtsLanguage("en-US"); return false; }
    catch (error) { return error.code === "UNSUPPORTED_TTS_LANGUAGE"; }
  })());
  add("voice-language-identification", languageForVoice({ lang: "hi-IN" }).id === "hi");
  add("unsupported-voice-identification", languageForVoice({ lang: "en-US" }) === null);
  add("android-chrome-runtime-detection", detectNativePlatform({
    navigator: { userAgent: "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36" }
  }) === "Android Chrome");
  add("android-alternate-browser-not-mislabeled-as-chrome", detectNativePlatform({
    navigator: { userAgent: "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36 SamsungBrowser/26.0" }
  }) === "");
  add("android-webview-not-mislabeled-as-chrome", detectNativePlatform({
    navigator: { userAgent: "Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36" }
  }) === "");
  add("caller-supplied-platform-cannot-override-runtime-detection", detectNativePlatform({
    navigator: { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0 Safari/537.36" }
  }) !== "Android Chrome");
  let compilerTest = null;
  let g2pTest = null;
  try { compilerTest = runSanskritCompilerSelfTest(); } catch (_) {}
  try { g2pTest = runSanskritG2PSelfTest(); } catch (_) {}
  add("pronunciation-compiler-self-test", Boolean(compilerTest &&
    compilerTest.status === "PASSED" && compilerTest.failed === 0));
  add("sanskrit-g2p-self-test", Boolean(g2pTest &&
    g2pTest.status === "PASSED" && g2pTest.failed === 0));
  add("g2p-analysis-preserves-source-text", (() => {
    const source = "ॐ नमः शिवाय";
    const result = analyzeSanskritG2P(source);
    return result.originalText === source && result.originalTextPreserved === true &&
      result.phonemicTransliteration === "oṃ namaḥ śivāya";
  })());
  add("g2p-does-not-claim-native-speech-or-audio", (() => {
    const result = analyzeSanskritG2P("ॐ नमः शिवाय");
    return result.outputContract.nativeSpeechText === null &&
      result.outputContract.audioGenerated === false &&
      result.outputContract.melodyGenerated === false;
  })());
  add("compiler-output-validator", (() => {
    const fallback = makeCompilerFallbackResult("अग्निः", "TEST_FALLBACK", "Self-test fallback.");
    return validateEngineCompilerOutput(fallback, "अग्निः").valid;
  })());
  add("numeric-options-handle-coercion-errors", finiteNumber(Symbol("bad"), 1, 0, 2) === 1);
  add("event-detail-copy-is-deeply-frozen-and-cycle-safe", (() => {
    const sample = { nested: { value: 1 } }; sample.self = sample;
    const copy = freezeCopy(sample);
    return Object.isFrozen(copy) && Object.isFrozen(copy.nested) && copy.self === copy;
  })());
  add("incomplete-knowledge-adapter-is-rejected", (() => {
    try { validateKnowledgeAdapter({}); return false; }
    catch (error) { return error.code === "KNOWLEDGE_ADAPTER_CONTRACT_MISMATCH"; }
  })());
  return Object.freeze({
    module: "tts-engine", version: TTS_ENGINE_VERSION,
    improvementId: SWR_TTS_ENGINE_IMPROVEMENT_ID,
    compilerVersion: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
    status: checks.every(item => item.passed) ? "PASSED" : "FAILED",
    total: checks.length, passed: checks.filter(item => item.passed).length,
    failed: checks.filter(item => !item.passed).length, checks: Object.freeze(checks),
    compiler: compilerTest ? Object.freeze({
      status: compilerTest.status, total: compilerTest.total,
      passed: compilerTest.passed, failed: compilerTest.failed
    }) : null
  });
}

async function runIntegrationSelfTest() {
  const checks = [];
  const add = (id, passed, details = "") => checks.push(Object.freeze({
    id, passed: Boolean(passed), details: String(details || "")
  }));
  const capturedSpeech = [];
  const localVoice = Object.freeze({
    name: "AI App Integration Local Hindi Voice",
    voiceURI: "local://ai-app/integration/hi-IN",
    lang: "hi-IN", localService: true, default: true
  });
  const remoteVoice = Object.freeze({
    name: "AI App Integration Remote Hindi Voice",
    voiceURI: "remote://ai-app/integration/hi-IN",
    lang: "hi-IN", localService: false, default: false
  });
  const timers = new Map();
  let timerSequence = 0;
  const scheduleTimer = callback => {
    const id = ++timerSequence;
    timers.set(id, callback);
    Promise.resolve().then(() => {
      const task = timers.get(id);
      if (!task) return;
      timers.delete(id);
      task();
    });
    return id;
  };
  const clearTimer = id => { timers.delete(id); };
  const voiceListeners = new Set();
  let activeUtterance = null;
  let holdNextUtterance = false;
  let capturedBoundary = null;
  let capturedPronunciationMetadata = null;
  class IntegrationUtterance {
    constructor(text) {
      this.text = text;
      this.rate = 1;
      this.pitch = 1;
      this.volume = 1;
      this.voice = null;
      this.lang = "hi-IN";
    }
  }
  const synthesis = {
    getVoices() { return [localVoice, remoteVoice]; },
    addEventListener(type, callback) {
      if (type === "voiceschanged") voiceListeners.add(callback);
    },
    removeEventListener(type, callback) {
      if (type === "voiceschanged") voiceListeners.delete(callback);
    },
    speak(utterance) {
      capturedSpeech.push(utterance.text);
      activeUtterance = utterance;
      const hold = holdNextUtterance;
      holdNextUtterance = false;
      Promise.resolve().then(() => {
        if (activeUtterance !== utterance) return;
        if (typeof utterance.onstart === "function") utterance.onstart({ charIndex: 0 });
        if (typeof utterance.onboundary === "function") {
          utterance.onboundary({ charIndex: 0, charLength: 2, name: "word", elapsedTime: 0 });
        }
        if (!hold && typeof utterance.onend === "function") {
          utterance.onend({ elapsedTime: 1 });
          if (activeUtterance === utterance) activeUtterance = null;
        }
      });
    },
    pause() {
      if (activeUtterance && typeof activeUtterance.onpause === "function") {
        activeUtterance.onpause({ elapsedTime: 0 });
      }
    },
    resume() {
      if (activeUtterance && typeof activeUtterance.onresume === "function") {
        activeUtterance.onresume({ elapsedTime: 1 });
      }
    },
    cancel() {
      const current = activeUtterance;
      activeUtterance = null;
      if (current && typeof current.onerror === "function") current.onerror({ error: "canceled" });
    }
  };
  const host = {
    navigator: { userAgent: "AI-App-Integration-Test", onLine: false },
    isSecureContext: true,
    speechSynthesis: synthesis,
    SpeechSynthesisUtterance: IntegrationUtterance,
    setTimeout: scheduleTimer,
    clearTimeout: clearTimer,
    setInterval: scheduleTimer,
    clearInterval: clearTimer,
    console: { error() {}, warn() {} }
  };
  let engine = null;
  let failure = null;
  try {
    engine = createTtsEngine({
      target: host,
      defaultBackend: "native",
      defaultLanguage: "hi",
      nativeVoiceDiscoveryTimeoutMs: 20,
      nativeResumeConfirmationTimeoutMs: 100
    });
    engine.on("boundary", detail => { capturedBoundary = detail || null; });
    engine.on("pronunciationmetadata", detail => { capturedPronunciationMetadata = detail || null; });
    const initialized = await engine.initialize({ backendId: "native" });
    add("native-backend-initializes", Boolean(initialized && initialized.ready === true));
    const voices = await engine.getVoices({ backendId: "native", language: "hi" });
    add("only-local-supported-language-voices-exposed",
      voices.length === 1 && voices[0].localService === true && voices[0].voiceURI === localVoice.voiceURI);
    const mantra = "ॐ नमः शिवाय";
    const preparation = engine.prepareSpeech(mantra, { voice: localVoice });
    add("sanskrit-g2p-analysis-is-attached",
      Boolean(preparation.g2pAnalysis &&
        preparation.g2pAnalysis.phonemicTransliteration === "oṃ namaḥ śivāya"));
    add("display-source-is-preserved-for-native-speech",
      preparation.originalText === mantra && preparation.speechText === mantra &&
      preparation.compilerValidation && preparation.compilerValidation.valid === true);
    const outcome = await engine.speak(mantra, { voice: localVoice, language: "hi" });
    add("native-backend-receives-compiled-source-text",
      Boolean(outcome && outcome.status === "ended" && capturedSpeech[0] === mantra));
    const mantraBoundarySnapshot = capturedBoundary;
    const mantraPronunciationMetadataSnapshot = capturedPronunciationMetadata;
    add("g2p-metadata-and-word-boundary-events-flow",
      Boolean(mantraPronunciationMetadataSnapshot &&
        mantraPronunciationMetadataSnapshot.mode === "analysis-only" &&
        mantraPronunciationMetadataSnapshot.g2p &&
        mantraPronunciationMetadataSnapshot.g2p.phonemicTransliteration === "oṃ namaḥ śivāya" &&
        mantraBoundarySnapshot && mantraBoundarySnapshot.backendId === "native" && mantraBoundarySnapshot.charLength === 2));

    const shivaTandavaVerses = Object.freeze([
      "जटाटवीगलज्जलप्रवाहपावितस्थले गलेऽवलम्ब्य लम्बितां भुजङ्गतुङ्गमालिकाम् । डमड्डमड्डमड्डमन्निनादवड्डमर्वयं चकार चण्डताण्डवं तनोतु नः शिवः शिवम् ॥१॥",
      "जटाकटाहसम्भ्रमभ्रमन्निलिम्पनिर्झरी विलोलवीचिवल्लरीविराजमानमूर्धनि । धगद्धगद्धगज्ज्वलल्ललाटपट्टपावके किशोरचन्द्रशेखरे रतिः प्रतिक्षणं मम ॥२॥",
      "धराधरेन्द्रनन्दिनीविलासबन्धुबन्धुर स्फुरद्दिगन्तसन्ततिप्रमोदमानमानसे । कृपाकटाक्षधोरणीनिरुद्धदुर्धरापदि क्वचिद्दिगम्बरे मनो विनोदमेतु वस्तुनि ॥३॥",
      "जटाभुजङ्गपिङ्गलस्फुरत्फणामणिप्रभा कदम्बकुङ्कुमद्रवप्रलिप्तदिग्वधूमुखे । मदान्धसिन्धुरस्फुरत्त्वगुत्तरीयमेदुरे मनो विनोदमद्भुतं बिभर्तु भूतभर्तरि ॥४॥",
      "सहस्रलोचनप्रभृत्यशेषलेखशेखर प्रसूनधूलिधोरणीविधूसराङ्घ्रिपीठभूः । भुजङ्गराजमालया निबद्धजाटजूटकः श्रियै चिराय जायतां चकोरबन्धुशेखरः ॥५॥",
      "ललाटचत्वरज्वलद्धनञ्जयस्फुलिङ्गभा निपीतपञ्चसायकं नमन्निलिम्पनायकम् । सुधामयूखलेखया विराजमानशेखरं महाकपालि सम्पदे शिरो जटालमस्तु नः ॥६॥",
      "करालभालपट्टिकाधगद्धगद्धगज्ज्वलद्धनञ्जयाहुतीकृतप्रचण्डपञ्चसायके । धराधरेन्द्रनन्दिनीकुचाग्रचित्रपत्रकप्रकल्पनैकशिल्पिनि त्रिलोचने रतिर्मम ॥७॥",
      "नवीनमेघमण्डलीनिरुद्धदुर्धरस्फुरत् कुहूनिशीथिनीतमःप्रबन्धबद्धकन्धरः । निलिम्पनिर्झरीधरस्तनोतु कृत्तिसिन्धुरः कलानिधानबन्धुरः श्रियं जगद्धुरन्धरः ॥८॥",
      "प्रफुल्लनीलपङ्कजप्रपञ्चकालिमप्रभाविलम्बिकण्ठकन्दलीरुचिप्रबद्धकन्धरम् । स्मरच्छिदं पुरच्छिदं भवच्छिदं मखच्छिदं गजच्छिदान्धकच्छिदं तमन्तकच्छिदं भजे ॥९॥",
      "अखर्वसर्वमङ्गलाकलाकदम्बमञ्जरी रसप्रवाहमाधुरीविजृम्भणामधुव्रतम् । स्मरान्तकं पुरान्तकं भवान्तकं मखान्तकं गजान्तकान्धकान्तकं तमन्तकान्तकं भजे ॥१०॥",
      "जयत्वदभ्रविभ्रमभ्रमद्भुजङ्गमश्वस द्विनिर्गमत्क्रमस्फुरत्करालभालहव्यवाट् । धिमिद्धिमिद्धिमिद्ध्वनन्मृदङ्गतुङ्गमङ्गलध्वनिक्रमप्रवर्तितप्रचण्डताण्डवः शिवः ॥११॥",
      "दृषद्विचित्रतल्पयोर्भुजङ्गमौक्तिकस्रजोर् गरिष्ठरत्नलोष्ठयोः सुहृद्विपक्षपक्षयोः । तृणारविन्दचक्षुषोः प्रजामहीमहेन्द्रयोः समं प्रवर्तयन्मनः कदा सदाशिवं भजे ॥१२॥",
      "कदा निलिम्पनिर्झरीनिकुञ्जकोटरे वसन् विमुक्तदुर्मतिः सदा शिरःस्थमञ्जलिं वहन् । विलोललोललोचनो ललामभाललग्नकः शिवेति मन्त्रमुच्चरन् कदा सुखी भवाम्यहम् ॥१३॥",
      "निलिम्पनाथनागरीकदम्बमौलमल्लिका निगुम्फनिर्भरक्षरन्मधूष्णिकामनोहरः । तनोतु नो मनोमुदं विनोदिनीमहर्निशं परश्रियः परं पदं तदङ्गजत्विषां चयः ॥१४॥",
      "प्रचण्डवाडवानलप्रभाशुभप्रचारणी महाष्टसिद्धिकामिनीजनाऽवहूतजल्पना । विमुक्तवामलोचनाविवाहकालिकध्वनिः शिवेति मन्त्रभूषणा जगज्जयाय जायताम् ॥१५॥",
      "इमं हि नित्यमेवमुक्तमुत्तमोत्तमं स्तवं पठन्स्मरन्ब्रुवन्नरो विशुद्धिमेतिसन्ततम् । हरे गुरौ सुभक्तिमाशु याति नाऽन्यथा गतिं विमोहनं हि देहिनां सुशङ्करस्य चिन्तनम् ॥१६॥",
      "पूजावसानसमये दशवक्त्रगीतं यः शम्भूपूजनपरं पठति प्रदोषे । तस्य स्थिरां रथगजेन्द्रतुरङ्गयुक्तां लक्ष्मीं सदैव सुमुखीं प्रददाति शम्भुः ॥१७॥"
    ]);
    const stotraCaptureStart = capturedSpeech.length;
    let stotraPreparedSafely = shivaTandavaVerses.length === 17;
    const preparedStotraSpeech = [];
    for (const verse of shivaTandavaVerses) {
      const preparedVerse = engine.prepareSpeech(verse, { voice: localVoice, backendType: "native" });
      const preservesCharacters =
        preparedVerse.originalText === verse &&
        preparedVerse.speechText.replace(/\s+/gu, "") === verse.replace(/\s+/gu, "") &&
        preparedVerse.compilerValidation && preparedVerse.compilerValidation.valid === true;
      if (!preservesCharacters) stotraPreparedSafely = false;
      preparedStotraSpeech.push(preparedVerse.speechText);
      const verseOutcome = await engine.speak(verse, { voice: localVoice, language: "hi" });
      if (!verseOutcome || verseOutcome.status !== "ended") stotraPreparedSafely = false;
    }
    const stotraCapturedSpeech = capturedSpeech.slice(stotraCaptureStart);
    add("complete-shiva-tandava-17-verses-and-phalashruti-reach-native-tts",
      stotraPreparedSafely && stotraCapturedSpeech.length === 17 &&
      stotraCapturedSpeech.every((text, index) => text === preparedStotraSpeech[index]));
    add("shiva-tandava-bhujanga-tunga-malikam-native-text-is-chunked",
      stotraCapturedSpeech.length === 17 &&
      stotraCapturedSpeech[0].includes("भुजङ्ग तुङ्ग मालिकाम्"));
    add("complete-shiva-tandava-source-characters-remain-unchanged",
      stotraPreparedSafely &&
      shivaTandavaVerses.every((verse, index) =>
        preparedStotraSpeech[index].replace(/\s+/gu, "") === verse.replace(/\s+/gu, "")));


    holdNextUtterance = true;
    const pendingSpeech = engine.speak("परीक्षण पाठ", { voice: localVoice, language: "hi" });
    await new Promise(resolve => host.setTimeout(resolve, 0));
    const pauseResult = await engine.pause();
    add("native-pause-changes-engine-state", Boolean(pauseResult && engine.getStatus().paused));
    const resumeResult = await engine.resume();
    add("native-resume-is-confirmed-by-backend", Boolean(resumeResult && engine.getStatus().speaking));
    const cancelResult = await engine.cancel();
    const cancelledOutcome = await pendingSpeech;
    add("cancel-settles-pending-speech", Boolean(cancelResult && cancelledOutcome &&
      cancelledOutcome.status === "cancelled" && engine.getStatus().playback === "idle"));
    const status = engine.getStatus();
    add("engine-reports-local-spoken-not-singing-mode",
      status.localOnly === true && status.singingSupported === false &&
      status.melodyGenerated === false && status.outputMode === "native-spoken-speech");
  } catch (error) {
    failure = asError(error, "TTS_INTEGRATION_SELF_TEST_FAILED");
    add("integration-runtime-completed", false, failure.message);
  } finally {
    if (engine) {
      try { await engine.dispose(); }
      catch (error) {
        failure = failure || asError(error, "TTS_INTEGRATION_CLEANUP_FAILED");
        add("engine-disposal-completes", false, error && error.message);
      }
    }
    add("engine-disposal-completes", Boolean(engine && !failure));
  }
  const failed = checks.filter(item => !item.passed);
  return Object.freeze({
    module: "tts-engine-native-backend-integration",
    engineVersion: TTS_ENGINE_VERSION,
    improvementId: SWR_TTS_ENGINE_IMPROVEMENT_ID,
    status: failed.length ? "FAILED" : "PASSED",
    total: checks.length,
    passed: checks.length - failed.length,
    failed: failed.length,
    checks: Object.freeze(checks),
    error: failure ? Object.freeze({ code: failure.code, message: failure.message }) : null,
    capturedSpeechText: Object.freeze(capturedSpeech.slice()),
    remoteVoiceExcluded: !capturedSpeech.includes(remoteVoice.voiceURI)
  });
}

function createTtsEngine(options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new TtsEngineError("createTtsEngine() के विकल्प Object होने चाहिए।", "INVALID_ENGINE_OPTIONS");
  }
  const host = options.target || globalThis;
  const defaultBackend = String(options.defaultBackend || "native");
  let selectedLanguage = normalizeTtsLanguage(options.defaultLanguage || "hi");
  // Optional knowledge adapters are injectable; this single-file build does not
  // silently import Nano Server modules. Without an injected adapter, the bundled
  // reviewed compiler lexicon is used and all uncertain source text remains unchanged.
  let knowledgeAPI = options.knowledgeAPI || null;
  let knowledgeAdapter = options.knowledgeAdapter || null;
  const ownsKnowledgeAPI = false;
  const ownsKnowledgeAdapter = false;
  let knowledgeAdapterError = null;
  let knowledgeAutoLoadAttempted = false;
  if (knowledgeAdapter) {
    try { validateKnowledgeAdapter(knowledgeAdapter); }
    catch (error) {
      knowledgeAdapterError = asError(error, "KNOWLEDGE_ADAPTER_CONTRACT_MISMATCH");
      knowledgeAdapter = null;
    }
  } else {
    knowledgeAdapterError = new TtsEngineError(
      "इस एकल-फाइल संस्करण में बाहरी Knowledge Adapter शामिल नहीं है; केवल bundled, स्पष्ट रूप से अनुमोदित compiler नियम उपयोग होंगे।",
      "KNOWLEDGE_ADAPTER_NOT_CONFIGURED"
    );
  }
  const backends = new Map();
  const listeners = new Map();

  let phase = "idle";
  let playback = "idle";
  let activeBackendId = null;
  let activeBackend = null;
  let activeSpeech = null;
  let speechSequence = 0;
  let initializePromise = null;
  let initializingBackendId = null;
  let cancelPromise = null;
  let disposePromise = null;
  let capabilities = null;
  let lastError = null;
  let lastDiagnostics = null;
  let lastPronunciationReport = null;
  let disposed = false;

  function emit(eventName, detail = {}) {
    const callbacks = listeners.get(eventName);
    if (!callbacks) return;
    const event = Object.freeze({
      type: eventName,
      detail: freezeCopy(detail),
      timestamp: Date.now(),
      engineVersion: TTS_ENGINE_VERSION
    });
    callbacks.forEach(callback => {
      try { callback(event.detail, event); } catch (error) {
        if (host && host.console && typeof host.console.error === "function") {
          host.console.error("[Swar-Sadhika TTS] Event listener failed:", error);
        }
      }
    });
  }

  function ensureNotDisposed() {
    if (disposed || phase === "disposed") {
      throw new TtsEngineError("TTS Engine बंद हो चुका है।", "ENGINE_DISPOSED");
    }
  }

  function isKnowledgeLoaded() {
    if (!knowledgeAdapter) return false;
    try {
      const diagnostics = knowledgeAdapter.getDiagnostics();
      return Boolean(diagnostics && diagnostics.loaded === true);
    } catch (_) { return false; }
  }

  function getStatus() {
    const backend = activeBackend;
    return Object.freeze({
      version: TTS_ENGINE_VERSION,
      g2pVersion: SANSKRIT_G2P_ENGINE_VERSION,
      phase,
      playback,
      ready: phase === "ready" && Boolean(backend),
      speaking: playback === "speaking",
      paused: playback === "paused",
      runtimePlatform: detectNativePlatform(host) || "unconfirmed",
      outputMode: "native-spoken-speech",
      singingSupported: false,
      melodyGenerated: false,
      backendId: activeBackendId,
      backendType: backend ? backend.type : null,
      backendLabel: backend ? backend.label : null,
      language: selectedLanguage,
      supportedLanguages: TTS_LANGUAGE_OPTIONS,
      knowledgeLoaded: isKnowledgeLoaded(),
      localOnly: true,
      lastError: lastError ? Object.freeze({ code: lastError.code, message: lastError.message }) : null,
      pronunciationKnowledgeBaseVersion: VEDIC_PRONUNCIATION_VERSION,
      lastPronunciationReport: lastPronunciationReport
    });
  }

  async function detectCapabilities() {
    const navigatorObject = host && host.navigator ? host.navigator : {};
    const storage = navigatorObject.storage;
    let storageEstimate = null;
    if (storage && typeof storage.estimate === "function") {
      try {
        const estimate = await storage.estimate();
        const quota = Number.isFinite(estimate && estimate.quota) ? estimate.quota : null;
        const usage = Number.isFinite(estimate && estimate.usage) ? estimate.usage : null;
        storageEstimate = Object.freeze({
          quota,
          usage,
          available: quota !== null && usage !== null ? Math.max(0, quota - usage) : null
        });
      } catch (error) {
        storageEstimate = Object.freeze({ error: error && error.message ? error.message : "Storage estimate unavailable" });
      }
    }

    let webGpuAvailable = false;
    try { webGpuAvailable = Boolean(navigatorObject.gpu); } catch (_) {}

    capabilities = Object.freeze({
      secureContext: Boolean(host && host.isSecureContext),
      online: typeof navigatorObject.onLine === "boolean" ? navigatorObject.onLine : null,
      speechSynthesis: Boolean(host && host.speechSynthesis &&
        ["speak", "getVoices", "pause", "resume", "cancel"].every(method => typeof host.speechSynthesis[method] === "function")),
      speechSynthesisUtterance: Boolean(host && typeof host.SpeechSynthesisUtterance === "function"),
      webAudio: Boolean(host && (typeof host.AudioContext === "function" || typeof host.webkitAudioContext === "function")),
      webWorker: Boolean(host && typeof host.Worker === "function"),
      webAssembly: Boolean(host && host.WebAssembly),
      webGpuApi: webGpuAvailable,
      indexedDB: Boolean(host && host.indexedDB),
      cacheStorage: Boolean(host && host.caches),
      opfs: Boolean(storage && typeof storage.getDirectory === "function"),
      storageEstimate
    });
    emit("capabilities", capabilities);
    return capabilities;
  }

  function validateBackend(adapter) {
    if (!adapter || typeof adapter !== "object") {
      throw new TtsEngineError("Backend Adapter object आवश्यक है।", "INVALID_BACKEND");
    }
    const id = typeof adapter.id === "string" ? adapter.id : "";
    if (!BACKEND_ID_PATTERN.test(id)) {
      throw new TtsEngineError("Backend ID का प्रारूप अमान्य है।", "INVALID_BACKEND_ID");
    }
    if (!String(adapter.label || "").trim()) {
      throw new TtsEngineError("Backend का label आवश्यक है।", "INVALID_BACKEND_LABEL");
    }
    if (!["native", "neural", "custom"].includes(adapter.type)) {
      throw new TtsEngineError("Backend type native, neural या custom होना चाहिए।", "INVALID_BACKEND_TYPE");
    }
    if (adapter.type !== "native" &&
        (adapter.executionMode !== "local" || adapter.inferenceRequiresNetwork !== false)) {
      throw new TtsEngineError(
        "Neural/Custom Backend को executionMode=local और inferenceRequiresNetwork=false घोषित करना होगा।",
        "NON_LOCAL_BACKEND_REJECTED"
      );
    }
    const missing = REQUIRED_BACKEND_METHODS.filter(method => typeof adapter[method] !== "function");
    if (missing.length) {
      throw new TtsEngineError("Backend में आवश्यक methods अनुपस्थित हैं: " + missing.join(", "), "INCOMPLETE_BACKEND", { missing });
    }
    return id;
  }

  function registerBackend(adapter) {
    ensureNotDisposed();
    const id = validateBackend(adapter);
    if (backends.has(id)) {
      throw new TtsEngineError("यह Backend पहले से पंजीकृत है: " + id, "BACKEND_ALREADY_REGISTERED");
    }
    backends.set(id, adapter);
    lastDiagnostics = null;
    emit("backendregistered", { id, type: adapter.type, label: adapter.label });
    return Object.freeze({ id, type: adapter.type, label: adapter.label });
  }

  function listBackends() {
    return Object.freeze(Array.from(backends.values(), backend => Object.freeze({
      id: backend.id,
      type: backend.type,
      label: backend.label,
      status: backend.id === activeBackendId ? (phase === "ready" ? "ready" : phase) : "registered"
    })));
  }

  async function cleanupBackend(adapter) {
    if (!adapter) return [];
    const failures = [];
    if (typeof adapter.cancel === "function") {
      try { await adapter.cancel(); }
      catch (error) { failures.push(asError(error, "BACKEND_CANCEL_FAILED")); }
    }
    if (typeof adapter.dispose === "function") {
      try { await adapter.dispose(); }
      catch (error) { failures.push(asError(error, "BACKEND_DISPOSE_FAILED")); }
    }
    return failures;
  }

  async function initialize(initOptions = {}) {
    ensureNotDisposed();
    if (cancelPromise) await cancelPromise;
    ensureNotDisposed();
    if (!initOptions || typeof initOptions !== "object" || Array.isArray(initOptions)) {
      throw new TtsEngineError("initialize() के विकल्प Object होने चाहिए।", "INVALID_INITIALIZE_OPTIONS");
    }
    const backendId = String(initOptions.backendId || defaultBackend);
    if (phase === "ready" && activeBackendId === backendId) return getStatus();
    const requestedAdapter = backends.get(backendId);
    if (!requestedAdapter) {
      throw new TtsEngineError("Backend पंजीकृत नहीं है: " + backendId, "BACKEND_NOT_REGISTERED");
    }
    if (initializePromise) {
      if (initializingBackendId !== backendId) {
        throw new TtsEngineError("दूसरा Backend पहले से initialize हो रहा है।", "BACKEND_SWITCH_BUSY");
      }
      return initializePromise;
    }

    const previousBackend = activeBackend;
    const previousBackendId = activeBackendId;
    initializingBackendId = backendId;
    initializePromise = (async () => {
      phase = "initializing";
      lastError = null;
      lastDiagnostics = null;
      emit("statuschange", getStatus());
      let requestedInitializeAttempted = false;
      try {
        const currentCapabilities = await detectCapabilities();
        ensureNotDisposed();
        const probeResult = await requestedAdapter.probe({ target: host, capabilities: currentCapabilities });
        ensureNotDisposed();
        const probe = typeof probeResult === "boolean" ? { supported: probeResult } : (probeResult || {});
        if (probe.supported !== true) {
          lastError = new TtsEngineError(
            probe.reason || "चयनित Backend इस डिवाइस पर उपलब्ध नहीं है।",
            "BACKEND_UNSUPPORTED",
            { backendId }
          );
          if (previousBackend) {
            phase = "ready";
            emit("backendselectionrejected", { backendId, reason: lastError.message });
          } else {
            phase = "unsupported";
            emit("unsupported", { backendId, reason: lastError.message });
          }
          emit("statuschange", getStatus());
          return Object.freeze({ ...getStatus(), requestedBackendId: backendId, selectionSupported: false });
        }

        if (requestedAdapter !== previousBackend) {
          if (previousBackend && activeSpeech) await cancel();
          requestedInitializeAttempted = true;
          await requestedAdapter.initialize({ target: host, capabilities: currentCapabilities, emit });
          ensureNotDisposed();
        }

        const voices = await requestedAdapter.getVoices({
          waitTimeoutMs: options.nativeVoiceDiscoveryTimeoutMs
        });
        ensureNotDisposed();
        activeBackend = requestedAdapter;
        activeBackendId = backendId;
        phase = "ready";
        playback = "idle";
        lastError = null;

        if (!knowledgeAutoLoadAttempted && knowledgeAdapter && options.autoLoadKnowledge !== false) {
          knowledgeAutoLoadAttempted = true;
          try {
            await loadKnowledge({ refreshManifest: true, downloadIfMissing: false });
          } catch (error) {
            if (!disposed) emit("knowledgewarning", {
              code: error && error.code ? error.code : "KNOWLEDGE_CACHE_UNAVAILABLE",
              message: error && error.message ? error.message : "Cached Knowledge उपलब्ध नहीं है।",
              automaticDownload: false
            });
          }
          ensureNotDisposed();
        }

        if (previousBackend && previousBackend !== requestedAdapter) {
          const cleanupFailures = await cleanupBackend(previousBackend);
          ensureNotDisposed();
          cleanupFailures.forEach(cleanupError => emit("warning", {
            code: cleanupError.code,
            message: cleanupError.message,
            backendId: previousBackendId
          }));
        }

        emit("ready", { backendId, voiceCount: Array.isArray(voices) ? voices.length : 0 });
        emit("statuschange", getStatus());
        return getStatus();
      } catch (error) {
        if (requestedInitializeAttempted && requestedAdapter !== previousBackend && activeBackend !== requestedAdapter) {
          const cleanupFailures = await cleanupBackend(requestedAdapter);
          cleanupFailures.forEach(cleanupError => emit("warning", {
            code: cleanupError.code,
            message: cleanupError.message,
            backendId
          }));
        }
        if (disposed) throw asError(error, "ENGINE_INITIALIZATION_FAILED");
        activeBackend = previousBackend;
        activeBackendId = previousBackendId;
        phase = previousBackend ? "ready" : "error";
        playback = "idle";
        lastError = asError(error, "ENGINE_INITIALIZATION_FAILED");
        emit("error", { code: lastError.code, message: lastError.message });
        emit("statuschange", getStatus());
        throw lastError;
      }
    })();

    try {
      return await initializePromise;
    } finally {
      initializePromise = null;
      initializingBackendId = null;
    }
  }

  async function selectBackend(backendId) {
    ensureNotDisposed();
    return initialize({ backendId: String(backendId || "") });
  }

  function getSupportedLanguages() { ensureNotDisposed(); return TTS_LANGUAGE_OPTIONS; }
  function getLanguage() { ensureNotDisposed(); return selectedLanguage; }
  function setLanguage(language) {
    ensureNotDisposed();
    if (activeSpeech || phase === "initializing") throw new TtsEngineError(
      "वाचन या Backend initialization के दौरान भाषा नहीं बदली जा सकती।", "LANGUAGE_CHANGE_BUSY"
    );
    selectedLanguage = normalizeTtsLanguage(language);
    lastDiagnostics = null;
    emit("languagechange", { language: selectedLanguage });
    return selectedLanguage;
  }

  async function getVoices(voiceOptions = {}) {
    ensureNotDisposed();
    if (!voiceOptions || typeof voiceOptions !== "object" || Array.isArray(voiceOptions)) {
      throw new TtsEngineError("getVoices() के विकल्प Object होने चाहिए।", "INVALID_VOICE_OPTIONS");
    }
    const backendId = String(voiceOptions.backendId || activeBackendId || defaultBackend);
    const adapter = backends.get(backendId);
    if (!adapter) throw new TtsEngineError("Backend पंजीकृत नहीं है: " + backendId, "BACKEND_NOT_REGISTERED");
    const voices = await adapter.getVoices({
      waitTimeoutMs: voiceOptions.waitTimeoutMs
    });
    ensureNotDisposed();
    const requestedLanguage = voiceOptions.language == null ? null : normalizeTtsLanguage(voiceOptions.language);
    return Object.freeze((Array.isArray(voices) ? voices.slice() : []).filter(voice => {
      if (adapter.type === "native" && (!voice || voice.localService !== true)) return false;
      const language = languageForVoice(voice);
      return Boolean(language && (!requestedLanguage || language.id === requestedLanguage.id));
    }));
  }

  async function speak(text, speechOptions = {}) {
    ensureNotDisposed();
    if (cancelPromise) await cancelPromise;
    ensureNotDisposed();
    if (!speechOptions || typeof speechOptions !== "object" || Array.isArray(speechOptions)) {
      throw new TtsEngineError("speak() के विकल्प Object होने चाहिए।", "INVALID_SPEECH_OPTIONS");
    }
    if (phase !== "ready" || !activeBackend) throw new TtsEngineError(
      "TTS Backend तैयार नहीं है। पहले initialize() सफल होना चाहिए।", "ENGINE_NOT_READY"
    );
    const voiceLanguage = speechOptions.voice ? languageForVoice(speechOptions.voice) : null;
    if (speechOptions.voice && !voiceLanguage) throw new TtsEngineError(
      "चुनी हुई Voice संस्कृत या हिंदी के लिए पंजीकृत नहीं है।", "UNSUPPORTED_VOICE_LANGUAGE"
    );
    const speechLanguage = normalizeTtsLanguage(
      speechOptions.language || speechOptions.lang || (voiceLanguage && voiceLanguage.id) || selectedLanguage.id
    );
    if (voiceLanguage && voiceLanguage.id !== speechLanguage.id) throw new TtsEngineError(
      "चुनी हुई Voice और TTS भाषा अलग-अलग हैं। उसी भाषा की स्थानीय Voice चुनें।",
      "VOICE_LANGUAGE_MISMATCH",
      { voiceLanguage: voiceLanguage.id, requestedLanguage: speechLanguage.id }
    );
    if (typeof text !== "string" || !text.trim()) {
      throw new TtsEngineError("वाचन के लिए अर्थपूर्ण पाठ आवश्यक है।", "EMPTY_SPEECH_TEXT");
    }
    if (activeSpeech) {
      if (speechOptions.replace === false) {
        throw new TtsEngineError("एक वाचन पहले से चल रहा है।", "SPEECH_BUSY");
      }
      await cancel();
      if (phase !== "ready" || !activeBackend) {
        throw new TtsEngineError("वाचन बदलते समय Backend तैयार नहीं रहा।", "ENGINE_NOT_READY");
      }
    }

    const adapter = activeBackend;
    const backendId = activeBackendId;
    const pronunciationOptions = speechOptions.pronunciation && typeof speechOptions.pronunciation === "object" &&
      !Array.isArray(speechOptions.pronunciation) ? speechOptions.pronunciation : {};
    let selectedNativeVoice = speechOptions.voice || null;
    let voiceResolutionError = null;
    if (adapter.type === "native" && typeof adapter.getSelectedVoice === "function") {
      try {
        selectedNativeVoice = adapter.getSelectedVoice({
          ...speechOptions, voice: speechOptions.voice, lang: speechLanguage.locale
        });
      } catch (error) {
        selectedNativeVoice = null;
        voiceResolutionError = asError(error, "NATIVE_VOICE_PROFILE_RESOLUTION_FAILED");
      }
    }
    const configuredVoiceProfile = (
      speechOptions.voiceProfile && typeof speechOptions.voiceProfile === "object" ? speechOptions.voiceProfile :
      pronunciationOptions.voiceProfile && typeof pronunciationOptions.voiceProfile === "object" ? pronunciationOptions.voiceProfile :
      options.nativeVoiceProfile && typeof options.nativeVoiceProfile === "object" ? options.nativeVoiceProfile :
      options.voiceProfile && typeof options.voiceProfile === "object" ? options.voiceProfile : {}
    );
    const nativeVoiceProfile = Object.freeze({
      ...configuredVoiceProfile,
      engine: configuredVoiceProfile.engine || NATIVE_TTS_ENGINE_NAME,
      platform: detectNativePlatform(host)
    });
    const preparedSpeech = prepareSpeech(text, {
      ...pronunciationOptions,
      backendType: adapter.type,
      voice: selectedNativeVoice,
      voiceProfile: nativeVoiceProfile
    });
    const analysis = preparedSpeech.analysis || {};
    const knowledgeGuidance = preparedSpeech.knowledgeGuidance;
    const pronunciationSummary = Object.freeze({
      language: speechLanguage.id,
      codePointCount: Number(analysis.codePointCount) || Array.from(text).length,
      wordCount: Array.isArray(analysis.words) ? analysis.words.length : 0,
      knownDifficultWordCount: Array.isArray(analysis.knownDifficultWords) ? analysis.knownDifficultWords.length : 0,
      unlistedWordCount: Array.isArray(analysis.unlistedWords) ? analysis.unlistedWords.length : 0,
      conjunctCount: Array.isArray(analysis.conjuncts) ? analysis.conjuncts.length : 0,
      matraCount: Number(analysis.matras && analysis.matras.total) || 0,
      accentMarkCount: Array.isArray(analysis.accentMarks) ? analysis.accentMarks.length : 0,
      unclassifiedMarkCount: Array.isArray(analysis.unclassifiedMarks) ? analysis.unclassifiedMarks.length : 0,
      requiresBranchContext: Boolean(preparedSpeech.requiresBranchContext),
      requiresAccentAwareBackend: Boolean(preparedSpeech.requiresAccentAwareBackend),
      nativeTtsRecommendation: preparedSpeech.nativeTtsRecommendation || "original-text-fallback",
      originalTextPreserved: preparedSpeech.speechText === text,
      originalTextRetained: preparedSpeech.originalText === text,
      speechTextModified: preparedSpeech.speechText !== text,
      knowledgeMatchedTermCount: knowledgeGuidance.matches.length,
      knowledgeContextRequiredCount: knowledgeGuidance.contextRequired.length,
      compilerVersion: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
      g2pVersion: SANSKRIT_G2P_ENGINE_VERSION,
      g2pStatus: preparedSpeech.g2pDiagnostics.status,
      g2pPhonemeCount: preparedSpeech.g2pDiagnostics.phonemeCount,
      g2pTransliterationAvailable: preparedSpeech.g2pDiagnostics.phonemicTransliterationAvailable,
      compilerConfidence: preparedSpeech.pronunciationConfidence,
      compilerOutputValidated: preparedSpeech.compilerValidation.valid,
      matchedLexiconEntryCount: preparedSpeech.matchedLexiconEntries.length,
      appliedRuleCount: preparedSpeech.appliedRules.length,
      fallbackRuleCount: preparedSpeech.fallbackRules.length,
      knowledgeAppliedToSpeech: preparedSpeech.knowledgeAppliedToSpeech,
      selectedVoiceResolved: Boolean(selectedNativeVoice),
      voiceResolutionError: voiceResolutionError ? Object.freeze({
        code: voiceResolutionError.code, message: voiceResolutionError.message
      }) : null
    });
    lastPronunciationReport = pronunciationSummary;
    lastDiagnostics = null;
    emit("pronunciationanalysis", { backendId, ...pronunciationSummary });
    emit("knowledgeguidance", {
      backendId,
      language: speechLanguage.id,
      matches: knowledgeGuidance.matches,
      contextRequired: knowledgeGuidance.contextRequired,
      pendingReviewCount: knowledgeGuidance.pendingReviewCount || 0,
      note: knowledgeGuidance.note
    });
    emit("speechpreparationdiagnostics", {
      backendId,
      originalText: text,
      speechText: preparedSpeech.speechText,
      knowledgeAppliedToSpeech: preparedSpeech.knowledgeAppliedToSpeech,
      appliedRules: preparedSpeech.appliedRules,
      fallbackRules: preparedSpeech.fallbackRules,
      validation: preparedSpeech.compilerValidation,
      diagnostics: preparedSpeech.speechPreparationDiagnostics,
      g2pAnalysis: preparedSpeech.g2pAnalysis,
      g2pDiagnostics: preparedSpeech.g2pDiagnostics
    });
    if (voiceResolutionError) {
      emit("pronunciationwarning", {
        backendId, backendType: adapter.type,
        code: voiceResolutionError.code, message: voiceResolutionError.message, safeFallback: true
      });
    }
    if (preparedSpeech.fallbackRules.length) {
      emit("pronunciationwarning", {
        backendId, backendType: adapter.type,
        reasons: preparedSpeech.fallbackRules,
        knowledgeAppliedToSpeech: preparedSpeech.knowledgeAppliedToSpeech,
        message: "केवल संरचनात्मक रूप से वैध, स्पष्ट रूप से सक्रिय तथा चयनित Voice/Context से मेल खाने वाले नियम लागू किए गए हैं।"
      });
    }
    if (preparedSpeech.blockedReasons && preparedSpeech.blockedReasons.length) {
      emit("pronunciationwarning", {
        backendId, backendType: adapter.type,
        reasons: preparedSpeech.blockedReasons,
        nativeTtsRecommendation: preparedSpeech.nativeTtsRecommendation,
        message: "विशेष/अज्ञात चिह्नों का उच्चारण चयनित Backend पर प्रमाणित नहीं है। मूल पाठ बिना बदलाव के भेजा जाएगा।"
      });
    }
    const token = ++speechSequence;
    const backendOptions = { ...speechOptions };
    delete backendOptions.replace;
    delete backendOptions.pronunciation;
    delete backendOptions.language;
    backendOptions.pronunciationAnalysis = Object.freeze({
      mode: "analysis-only",
      sourceText: text,
      authorizedSpeechText: preparedSpeech.speechText,
      g2p: preparedSpeech.g2pAnalysis,
      g2pDiagnostics: preparedSpeech.g2pDiagnostics
    });
    if (adapter.type === "native" && selectedNativeVoice) backendOptions.voice = selectedNativeVoice;
    backendOptions.lang = speechLanguage.locale;
    activeSpeech = { token, backendId };
    playback = "speaking";
    lastError = null;
    emit("speechstart", { backendId, text, pronunciation: pronunciationSummary });
    emit("statuschange", getStatus());
    try {
      const result = await adapter.speak(
        preparedSpeech.compilerValidation.valid ? preparedSpeech.speechText : text,
        backendOptions
      );
      if (token !== speechSequence) return Object.freeze({ status: "cancelled", backendId });
      activeSpeech = null;
      playback = "idle";
      const outcome = result && result.status ? String(result.status) : "ended";
      if (outcome === "cancelled") emit("speechcancel", { backendId, result: freezeCopy(result) });
      else emit("speechend", { backendId, result: freezeCopy(result || { status: "ended" }) });
      emit("statuschange", getStatus());
      return result || Object.freeze({ status: "ended", backendId });
    } catch (error) {
      if (token !== speechSequence) return Object.freeze({ status: "cancelled", backendId });
      activeSpeech = null;
      playback = "idle";
      lastError = asError(error, "SPEECH_FAILED");
      emit("speecherror", { backendId, code: lastError.code, message: lastError.message });
      emit("statuschange", getStatus());
      throw lastError;
    }
  }

  async function pause() {
    ensureNotDisposed();
    if (!activeSpeech || !activeBackend || playback !== "speaking") return false;
    const speech = activeSpeech;
    const backend = activeBackend;
    try {
      const result = await backend.pause();
      if (result === false || activeSpeech !== speech || activeBackend !== backend) return false;
      playback = "paused";
      emit("speechpaused", { backendId: activeBackendId });
      emit("statuschange", getStatus());
      return true;
    } catch (error) {
      lastError = asError(error, "SPEECH_PAUSE_FAILED");
      emit("speecherror", { code: lastError.code, message: lastError.message });
      return false;
    }
  }

  async function resume() {
    ensureNotDisposed();
    if (!activeSpeech || !activeBackend || playback !== "paused") return false;
    const speech = activeSpeech;
    const backend = activeBackend;
    try {
      const result = await backend.resume();
      if (result === false || activeSpeech !== speech || activeBackend !== backend) {
        if (result === false && activeSpeech === speech && activeBackend === backend) {
          lastError = new TtsEngineError(
            "Native Speech Synthesis ने निर्धारित समय में Resume की पुष्टि नहीं की।",
            "SPEECH_RESUME_UNCONFIRMED"
          );
          emit("speecherror", { backendId: activeBackendId, code: lastError.code, message: lastError.message });
          emit("statuschange", getStatus());
        }
        return false;
      }
      playback = "speaking";
      lastError = null;
      emit("speechresumed", { backendId: activeBackendId });
      emit("statuschange", getStatus());
      return true;
    } catch (error) {
      lastError = asError(error, "SPEECH_RESUME_FAILED");
      emit("speecherror", { code: lastError.code, message: lastError.message });
      return false;
    }
  }

  function cancel() {
    ensureNotDisposed();
    if (cancelPromise) return cancelPromise;
    const hadSpeech = Boolean(activeSpeech);
    const backend = activeBackend;
    const backendId = activeBackendId;
    const token = ++speechSequence;
    activeSpeech = null;
    playback = "cancelling";
    emit("statuschange", getStatus());

    cancelPromise = Promise.resolve().then(async () => {
      let failure = null;
      try {
        if (backend && typeof backend.cancel === "function") await backend.cancel();
      } catch (error) {
        failure = asError(error, "SPEECH_CANCEL_FAILED");
        lastError = failure;
        emit("speecherror", { code: failure.code, message: failure.message });
      } finally {
        if (speechSequence === token) playback = "idle";
        if (hadSpeech) emit("speechcancel", { backendId, reason: "cancelled" });
        emit("statuschange", getStatus());
      }
      if (failure) throw failure;
      return hadSpeech;
    }).finally(() => {
      cancelPromise = null;
    });
    return cancelPromise;
  }

  async function runDiagnostics() {
    ensureNotDisposed();
    const currentCapabilities = await detectCapabilities();
    ensureNotDisposed();
    const results = [];
    for (const adapter of backends.values()) {
      try {
        const raw = await adapter.probe({ target: host, capabilities: currentCapabilities });
        ensureNotDisposed();
        const probe = typeof raw === "boolean" ? { supported: raw } : (raw || {});
        results.push(Object.freeze({
          id: adapter.id,
          type: adapter.type,
          label: adapter.label,
          supported: probe.supported === true,
          reason: String(probe.reason || (probe.supported ? "Backend probe सफल।" : "Backend उपलब्ध नहीं।")),
          probeOnly: true,
          active: adapter.id === activeBackendId
        }));
      } catch (error) {
        ensureNotDisposed();
        const failure = asError(error, "BACKEND_PROBE_FAILED");
        results.push(Object.freeze({
          id: adapter.id,
          type: adapter.type,
          label: adapter.label,
          supported: false,
          reason: failure.message,
          errorCode: failure.code,
          probeOnly: true,
          active: adapter.id === activeBackendId
        }));
      }
    }
    let voiceLocality = null;
    const nativeAdapter = backends.get("native");
    if (nativeAdapter) {
      try {
        const nativeVoices = await nativeAdapter.getVoices();
        ensureNotDisposed();
        voiceLocality = Object.freeze({
          available: nativeVoices.length,
          local: nativeVoices.filter(voice => voice && voice.localService === true).length,
          remote: nativeVoices.filter(voice => voice && voice.localService === false).length,
          unknown: nativeVoices.filter(voice => !voice || typeof voice.localService !== "boolean").length,
          note: "ऐप केवल localService=true वाली Voice को वाचन के लिए स्वीकार करता है; यह संख्या या नाम स्त्री-स्वर/मधुरता की पुष्टि नहीं करता।"
        });
      } catch (error) {
        ensureNotDisposed();
        voiceLocality = Object.freeze({ error: asError(error, "VOICE_DIAGNOSTICS_FAILED").message });
      }
    }
    const pronunciationKnowledgeBase = getPronunciationKnowledgeBaseInfo();
    const knowledgeDiagnostics = getKnowledgeDiagnostics();
    lastDiagnostics = Object.freeze({
      engineVersion: TTS_ENGINE_VERSION,
      selectedLanguage,
      supportedLanguages: TTS_LANGUAGE_OPTIONS,
      knowledge: knowledgeDiagnostics,
      generatedAt: new Date().toISOString(),
      phase,
      playback,
      selectedBackend: activeBackendId,
      runtimePlatform: detectNativePlatform(host) || "unconfirmed",
      outputMode: "native-spoken-speech",
      singingSupported: false,
      melodyGenerated: false,
      capabilities: currentCapabilities,
      voiceLocality,
      backends: Object.freeze(results),
      pronunciationKnowledgeBase,
      note: "यह API/Backend/Pronunciation Knowledge Base जाँच है; यह स्वयं वास्तविक ध्वनि गुणवत्ता, स्त्री-स्वर, गायन या शुद्ध वैदिक उच्चारण प्रमाणित नहीं करती।"
    });
    emit("diagnostics", lastDiagnostics);
    return lastDiagnostics;
  }

  function analyzeText(text, pronunciationOptions = {}) {
    ensureNotDisposed();
    try { return analyzeVedicPronunciationText(text, pronunciationOptions); }
    catch (error) { throw asError(error, "PRONUNCIATION_ANALYSIS_FAILED"); }
  }

  function getKnowledgeDiagnostics() {
    ensureNotDisposed();
    if (knowledgeAdapter) {
      try {
        const diagnostics = knowledgeAdapter.getDiagnostics();
        if (diagnostics && typeof diagnostics === "object" && !Array.isArray(diagnostics)) return diagnostics;
        throw new TtsEngineError("Knowledge Adapter diagnostics object अमान्य है।", "INVALID_KNOWLEDGE_DIAGNOSTICS");
      } catch (error) {
        const failure = asError(error, "KNOWLEDGE_DIAGNOSTICS_FAILED");
        return Object.freeze({
          available: true, loaded: false, hasGuidance: false,
          error: Object.freeze({ code: failure.code, message: failure.message })
        });
      }
    }
    return Object.freeze({
      available: false, loaded: false, hasGuidance: false,
      error: knowledgeAdapterError
        ? Object.freeze({ code: knowledgeAdapterError.code, message: knowledgeAdapterError.message })
        : Object.freeze({ code: "KNOWLEDGE_ADAPTER_UNAVAILABLE", message: "Knowledge Adapter उपलब्ध नहीं है।" })
    });
  }

  function getKnowledgeGuidance(text, guidanceOptions = {}) {
    ensureNotDisposed();
    if (typeof text !== "string") throw new TtsEngineError("Knowledge text string होना चाहिए।", "INVALID_TEXT");
    if (!knowledgeAdapter) return Object.freeze({
      matches: Object.freeze([]), contextRequired: Object.freeze([]), matchedTermCount: 0,
      pendingReviewCount: 0, available: false,
      note: "Nano Server Knowledge Adapter उपलब्ध नहीं है; मूल पाठ अक्षरशः सुरक्षित रहेगा।"
    });
    const guidance = knowledgeAdapter.getGuidance(text, guidanceOptions);
    if (!guidance || typeof guidance !== "object" || !Array.isArray(guidance.matches)) {
      throw new TtsEngineError("Knowledge Adapter ने वैध guidance result नहीं दिया।", "INVALID_KNOWLEDGE_GUIDANCE");
    }
    const sourceMatches = guidance.matches.filter(item => item && typeof item === "object");
    const deliverableMatches = sourceMatches.filter(item =>
      item.deliveryStatus === "available-to-tts" || item.reviewStatus === "reviewed");
    const declaredPendingCount = sourceMatches.filter(item => {
      const status = item.declaredReviewStatus || item.reviewStatus;
      return typeof status === "string" && status !== "reviewed";
    }).length;
    const pendingReviewCount = Math.max(sourceMatches.length - deliverableMatches.length, declaredPendingCount);
    return Object.freeze({
      ...guidance,
      matches: Object.freeze(deliverableMatches),
      matchedTermCount: new Set(deliverableMatches.map(item => item.term)).size,
      pendingReviewCount,
      available: true
    });
  }

  async function loadKnowledge(loadOptions = {}) {
    ensureNotDisposed();
    if (!loadOptions || typeof loadOptions !== "object" || Array.isArray(loadOptions)) {
      throw new TtsEngineError("Knowledge load options object होना चाहिए।", "INVALID_KNOWLEDGE_OPTIONS");
    }
    if (!knowledgeAdapter) throw new TtsEngineError(
      knowledgeAdapterError ? knowledgeAdapterError.message : "Nano Server Knowledge Adapter उपलब्ध नहीं है।",
      knowledgeAdapterError ? knowledgeAdapterError.code : "KNOWLEDGE_ADAPTER_UNAVAILABLE"
    );
    const safeLoadOptions = {
      ...loadOptions,
      downloadIfMissing: loadOptions.downloadIfMissing === true
    };
    try {
      const result = await knowledgeAdapter.loadKnowledge(safeLoadOptions);
      ensureNotDisposed();
      lastDiagnostics = null;
      emit("knowledgechange", result);
      return result;
    } catch (error) {
      const wrapped = asError(error, "KNOWLEDGE_LOAD_FAILED");
      emit("knowledgeerror", { code: wrapped.code, message: wrapped.message });
      throw wrapped;
    }
  }

  function prepareSpeech(text, pronunciationOptions = {}) {
    ensureNotDisposed();
    if (typeof text !== "string") {
      throw new TtsEngineError("वाचन-तैयारी के लिए मूल पाठ string होना चाहिए।", "INVALID_TEXT");
    }
    const prepOptions = pronunciationOptions && typeof pronunciationOptions === "object" &&
      !Array.isArray(pronunciationOptions) ? pronunciationOptions : {};
    let g2pAnalysis;
    try {
      g2pAnalysis = analyzeSanskritG2P(text, {
        shakha: prepOptions.shakha || (prepOptions.context && prepOptions.context.shakha) || undefined
      });
    } catch (error) {
      g2pAnalysis = makeG2PFallbackResult(text, error);
    }
    const g2pDiagnostics = summarizeG2PAnalysis(g2pAnalysis);
    let baseline = null;
    let baselineError = null;
    try {
      baseline = prepareVedicSpeechText(text, prepOptions);
      if (!baseline || baseline.originalText !== text || baseline.speechText !== text || baseline.modified !== false) {
        throw new TtsEngineError("Pronunciation Analyzer का आधार-पाठ अमान्य है।", "PRONUNCIATION_ANALYSIS_RESULT_INVALID");
      }
    } catch (error) {
      baselineError = asError(error, "PRONUNCIATION_PREPARATION_FAILED");
      let analysis = null;
      try { analysis = analyzeVedicPronunciationText(text, prepOptions); } catch (_) {}
      baseline = {
        originalText: text, speechText: text, modified: false, safeToTransform: false,
        analysis,
        nativeTtsRecommendation: "original-text-fallback",
        requiresBranchContext: Boolean(analysis && analysis.needsBranchContext),
        requiresAccentAwareBackend: Boolean(analysis && (analysis.accentMarks.length || analysis.hasVedicExtensions || analysis.hasSamavedaExtended)),
        blockedReasons: Object.freeze(["Pronunciation Analyzer का परिणाम उपलब्ध नहीं; मूल पाठ सुरक्षित रखा गया।"]),
        policy: "विश्लेषण विफल होने पर मूल पाठ अक्षरशः सुरक्षित रखा जाता है।"
      };
    }

    let knowledgeGuidance;
    try {
      knowledgeGuidance = getKnowledgeGuidance(text, prepOptions);
    } catch (error) {
      const failure = asError(error, "KNOWLEDGE_GUIDANCE_FAILED");
      knowledgeGuidance = Object.freeze({
        matches: Object.freeze([]), contextRequired: Object.freeze([]), matchedTermCount: 0,
        pendingReviewCount: 0, available: false,
        error: Object.freeze({ code: failure.code, message: failure.message }),
        note: "Knowledge Guidance उपलब्ध नहीं है; Native TTS को मूल पाठ दिया जाएगा।"
      });
    }

    let compilerOutput;
    try {
      if (prepOptions.backendType && prepOptions.backendType !== "native") {
        compilerOutput = makeCompilerFallbackResult(
          text, "NON_NATIVE_BACKEND_COMPILER_SKIPPED",
          "यह Compiler केवल Native SpeechSynthesis pipeline के लिए सक्रिय है; मूल पाठ सुरक्षित रखा गया।"
        );
      } else {
        compilerOutput = compileSanskritSpeech({
          originalText: text,
          analysis: baseline.analysis || undefined,
          adapter: knowledgeAdapter,
          voice: prepOptions.voice || prepOptions.selectedVoice || null,
          voiceProfile: prepOptions.voiceProfile || {},
          shakha: prepOptions.shakha || (prepOptions.context && prepOptions.context.shakha) || null,
          patha: prepOptions.patha || (prepOptions.context && prepOptions.context.patha) || null,
          context: prepOptions.context || {}
        });
      }
    } catch (error) {
      const failure = asError(error, "PRONUNCIATION_COMPILER_FAILED");
      compilerOutput = makeCompilerFallbackResult(text, failure.code, failure.message);
    }

    let compilerValidation;
    try {
      compilerValidation = validateEngineCompilerOutput(compilerOutput, text);
    } catch (error) {
      const failure = asError(error, "COMPILER_OUTPUT_VALIDATION_FAILED");
      compilerOutput = makeCompilerFallbackResult(text, failure.code, failure.message);
      compilerValidation = validateEngineCompilerOutput(compilerOutput, text);
    }
    if (!compilerValidation.valid) {
      compilerOutput = makeCompilerFallbackResult(
        text, "COMPILER_OUTPUT_VALIDATION_FAILED",
        "Compiler output validation विफल हुई; केवल मूल पाठ Native TTS को दिया जाएगा।"
      );
      compilerValidation = validateEngineCompilerOutput(compilerOutput, text);
    }

    const speechText = compilerValidation.valid ? compilerOutput.speechText : text;
    const appliedRules = compilerValidation.valid && Array.isArray(compilerOutput.appliedRules)
      ? compilerOutput.appliedRules : Object.freeze([]);
    const matchedLexiconEntries = compilerValidation.valid && Array.isArray(compilerOutput.matchedLexiconEntries)
      ? compilerOutput.matchedLexiconEntries : Object.freeze([]);
    const fallbackRules = compilerValidation.valid && Array.isArray(compilerOutput.warnings)
      ? compilerOutput.warnings : Object.freeze([]);
    const recitationBoundaryApplied = compilerValidation.valid &&
      appliedRules.some(rule => rule && rule.ruleType === "orthographic-recitation-boundary");
    const knowledgeAppliedToSpeech = compilerValidation.valid &&
      speechText !== text && appliedRules.length > 0 && matchedLexiconEntries.length > 0;
    const safeToTransform = compilerValidation.valid &&
      speechText !== text && appliedRules.length > 0;

    let adapterDiagnostics = null;
    try {
      if (knowledgeAdapter && typeof knowledgeAdapter.getDiagnostics === "function") {
        adapterDiagnostics = knowledgeAdapter.getDiagnostics();
      }
    } catch (_) {}
    const selectedVoice = prepOptions.voice || prepOptions.selectedVoice || null;
    const voiceProfileDiagnostics = selectedVoice ? Object.freeze({
      name: typeof selectedVoice.name === "string" ? selectedVoice.name : null,
      voiceURI: typeof selectedVoice.voiceURI === "string" ? selectedVoice.voiceURI : null,
      locale: typeof selectedVoice.lang === "string" ? selectedVoice.lang : null,
      localService: selectedVoice.localService === true
    }) : null;
    const speechPreparationDiagnostics = Object.freeze({
      improvementId: SWR_TTS_ENGINE_IMPROVEMENT_ID,
      analyzerAvailable: Boolean(baseline.analysis),
      analyzerError: baselineError ? Object.freeze({ code: baselineError.code, message: baselineError.message }) : null,
      knowledgeAdapterAvailable: Boolean(knowledgeAdapter),
      knowledgeLoaded: Boolean(adapterDiagnostics && adapterDiagnostics.loaded),
      knowledgeGuidanceMatchCount: knowledgeGuidance.matches.length,
      pendingGuidanceReviewCount: knowledgeGuidance.pendingReviewCount || 0,
      pronunciationLexiconRegistered: Boolean(adapterDiagnostics && adapterDiagnostics.lexiconRegistered),
      pronunciationLexiconReadyCount: Number(adapterDiagnostics && adapterDiagnostics.activePronunciationEntries) || 0,
      compilerVersion: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
      g2pVersion: SANSKRIT_G2P_ENGINE_VERSION,
      g2p: g2pDiagnostics,
      compilerOutputValidated: compilerValidation.valid,
      compilerConfidence: compilerOutput.confidence,
      compilerWarningCount: fallbackRules.length,
      matchedLexiconEntryCount: matchedLexiconEntries.length,
      appliedRuleCount: appliedRules.length,
      recitationBoundaryApplied,
      recitationBoundaryRuleCount: appliedRules.filter(rule => rule && rule.ruleType === "orthographic-recitation-boundary").length,
      knowledgeAppliedToSpeech,
      originalTextRetained: compilerOutput.originalText === text,
      speechTextModified: speechText !== text,
      selectedVoiceProfile: voiceProfileDiagnostics
    });

    return Object.freeze({
      ...baseline,
      originalText: text,
      speechText,
      modified: speechText !== text,
      safeToTransform,
      knowledgeGuidance,
      knowledgeAppliedToSpeech,
      matchedLexiconEntries,
      appliedRules,
      fallbackRules,
      pronunciationConfidence: compilerOutput.confidence,
      compilerOutput,
      compilerValidation,
      speechPreparationDiagnostics,
      g2pAnalysis,
      g2pDiagnostics
    });
  }

  function findPronunciation(word, pronunciationOptions = {}) {
    ensureNotDisposed();
    try { return findVedicPronunciation(word, pronunciationOptions); }
    catch (error) { throw asError(error, "PRONUNCIATION_LOOKUP_FAILED"); }
  }

  function getTextPronunciationDiagnostics(text, pronunciationOptions = {}) {
    ensureNotDisposed();
    try { return getVedicPronunciationDiagnostics(text, pronunciationOptions); }
    catch (error) { throw asError(error, "PRONUNCIATION_DIAGNOSTICS_FAILED"); }
  }

  function runPronunciationSelfTest() {
    ensureNotDisposed();
    try { return runVedicPronunciationSelfTest(); }
    catch (error) { throw asError(error, "PRONUNCIATION_SELF_TEST_FAILED"); }
  }

  function analyzeG2P(text, g2pOptions = {}) {
    ensureNotDisposed();
    try { return analyzeSanskritG2P(text, g2pOptions); }
    catch (error) { throw asError(error, "G2P_ANALYSIS_FAILED"); }
  }

  function getG2PDiagnostics(text, g2pOptions = {}) {
    ensureNotDisposed();
    try { return getSanskritG2PDiagnostics(text, g2pOptions); }
    catch (error) { throw asError(error, "G2P_DIAGNOSTICS_FAILED"); }
  }

  function runG2PSelfTest() {
    ensureNotDisposed();
    try { return runSanskritG2PSelfTest(); }
    catch (error) { throw asError(error, "G2P_SELF_TEST_FAILED"); }
  }

  function getPronunciationKnowledgeBaseInfo() {
    ensureNotDisposed();
    let coverage, selfTest, compilerSelfTest, g2pSelfTest;
    try {
      coverage = getVedicKnowledgeBaseCoverage();
      selfTest = runVedicPronunciationSelfTest();
      compilerSelfTest = runSanskritCompilerSelfTest();
      g2pSelfTest = runSanskritG2PSelfTest();
    } catch (error) {
      throw asError(error, "PRONUNCIATION_KNOWLEDGE_BASE_FAILED");
    }
    return Object.freeze({
      available: true,
      version: VEDIC_PRONUNCIATION_VERSION,
      compilerVersion: SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
      g2pVersion: SANSKRIT_G2P_ENGINE_VERSION,
      improvementId: SWR_TTS_ENGINE_IMPROVEMENT_ID,
      integrationMode: "G2P phonemic analysis is passed to TTS adapters as metadata only; only separately authorized Compiler text can change the native speech string; original text is retained separately",
      coverage,
      selfTest: Object.freeze({ status: selfTest.status, total: selfTest.total, passed: selfTest.passed, failed: selfTest.failed }),
      compilerSelfTest: Object.freeze({
        status: compilerSelfTest.status, total: compilerSelfTest.total,
        passed: compilerSelfTest.passed, failed: compilerSelfTest.failed
      }),
      g2pSelfTest: Object.freeze({
        status: g2pSelfTest.status, total: g2pSelfTest.total,
        passed: g2pSelfTest.passed, failed: g2pSelfTest.failed
      })
    });
  }

  function getSpeechCompilerDiagnostics(compiledSpeech = null) {
    ensureNotDisposed();
    try { return getSanskritCompilerDiagnostics(compiledSpeech); }
    catch (error) { throw asError(error, "COMPILER_DIAGNOSTICS_FAILED"); }
  }

  async function getCapabilities() {
    ensureNotDisposed();
    const currentCapabilities = await detectCapabilities();
    ensureNotDisposed();
    return currentCapabilities;
  }

  async function getDiagnostics() {
    ensureNotDisposed();
    return lastDiagnostics || runDiagnostics();
  }

  function on(eventName, callback) {
    ensureNotDisposed();
    if (typeof eventName !== "string" || !EVENT_NAME_PATTERN.test(eventName)) {
      throw new TtsEngineError("Event नाम अमान्य है।", "INVALID_EVENT_NAME");
    }
    if (typeof callback !== "function") {
      throw new TtsEngineError("Event listener Function होना चाहिए।", "INVALID_EVENT_LISTENER");
    }
    if (!listeners.has(eventName)) listeners.set(eventName, new Set());
    const bucket = listeners.get(eventName);
    bucket.add(callback);
    return () => {
      bucket.delete(callback);
      if (!bucket.size) listeners.delete(eventName);
    };
  }

  async function dispose() {
    if (disposePromise) return disposePromise;
    if (disposed) return;
    disposed = true;
    phase = "disposing";
    speechSequence += 1;
    activeSpeech = null;
    playback = "idle";
    emit("statuschange", getStatus());
    disposePromise = (async () => {
      if (cancelPromise) {
        try { await cancelPromise; } catch (_) {}
      }
      if (initializePromise) {
        try { await initializePromise; } catch (_) {}
      }
      const backend = activeBackend;
      const backendId = activeBackendId;
      try {
        const cleanupFailures = await cleanupBackend(backend);
        cleanupFailures.forEach(cleanupError => emit("warning", {
          code: cleanupError.code, message: cleanupError.message, backendId
        }));
        if (ownsKnowledgeAdapter && knowledgeAdapter && typeof knowledgeAdapter.dispose === "function") {
          try { await knowledgeAdapter.dispose(); }
          catch (error) { emit("warning", { code: "KNOWLEDGE_ADAPTER_DISPOSE_FAILED", message: asError(error).message }); }
        }
        if (ownsKnowledgeAPI && knowledgeAPI && typeof knowledgeAPI.dispose === "function") {
          try { await knowledgeAPI.dispose(); }
          catch (error) { emit("warning", { code: "KNOWLEDGE_API_DISPOSE_FAILED", message: asError(error).message }); }
        }
      } finally {
        activeBackend = null;
        activeBackendId = null;
        phase = "disposed";
        emit("disposed", { backendId });
        listeners.clear();
        backends.clear();
      }
    })();
    return disposePromise;
  }

  registerBackend(createNativeBackend(host, options.nativeResumeConfirmationTimeoutMs));

  return Object.freeze({
    version: TTS_ENGINE_VERSION,
    improvementId: SWR_TTS_ENGINE_IMPROVEMENT_ID,
    initialize,
    getCapabilities,
    getStatus,
    getSupportedLanguages,
    getLanguage,
    setLanguage,
    analyzeText,
    prepareSpeech,
    loadKnowledge,
    getKnowledgeGuidance,
    getKnowledgeDiagnostics,
    findPronunciation,
    getTextPronunciationDiagnostics,
    getPronunciationKnowledgeBaseInfo,
    getSpeechCompilerDiagnostics,
    runPronunciationSelfTest,
    analyzeG2P,
    getG2PDiagnostics,
    runG2PSelfTest,
    runIntegrationSelfTest,
    getDiagnostics,
    runDiagnostics,
    listBackends,
    registerBackend,
    selectBackend,
    getVoices,
    speak,
    pause,
    resume,
    cancel,
    on,
    dispose
  });
}

return Object.freeze({TTS_ENGINE_VERSION,SWR_TTS_ENGINE_IMPROVEMENT_ID,TtsEngineError,TTS_LANGUAGE_OPTIONS,selfTest,runIntegrationSelfTest,createTtsEngine});
})();

/* ===== PUBLIC CONSOLIDATED SELF-TEST ===== */
export function runSanskritTtsSelfTests() {
  const suites = [
    Vedic.selfTest(),
    G2P.selfTest(),
    Compiler.selfTest(),
    TtsEngine.selfTest()
  ];
  const failed = suites.filter(item => !item || item.status !== "PASSED" || Number(item.failed || 0) !== 0);
  return Object.freeze({
    module:"ai-sanskrit-tts-single-file",
    status:failed.length ? "FAILED" : "PASSED",
    totalSuites:suites.length,
    passedSuites:suites.length-failed.length,
    failedSuites:failed.length,
    suites:Object.freeze(suites.map(item=>Object.freeze({
      module:item && item.module || "unnamed",
      status:item && item.status || "FAILED",
      total:Number(item && item.total)||0,
      passed:Number(item && item.passed)||0,
      failed:Number(item && item.failed)||0
    })))
  });
}
export async function runSanskritTtsIntegrationSelfTest() {
  return TtsEngine.runIntegrationSelfTest();
}
export const SanskritTtsBundle = Object.freeze({
  version:"1.0.0",
  vedic:Vedic.VEDIC_PRONUNCIATION_API,
  g2p:G2P.SANSKRIT_G2P_API,
  compiler:Object.freeze({
    version:Compiler.SANSKRIT_PRONUNCIATION_COMPILER_VERSION,
    compile:Compiler.compileSanskritSpeech,
    validate:Compiler.validateCompiledSpeech,
    diagnostics:Compiler.getCompilerDiagnostics,
    selfTest:Compiler.selfTest
  }),
  tts:Object.freeze({
    version:TtsEngine.TTS_ENGINE_VERSION,
    create:TtsEngine.createTtsEngine,
    selfTest:TtsEngine.selfTest,
    integrationSelfTest:TtsEngine.runIntegrationSelfTest
  }),
  mountIndexTts
});


/* ===== 5 · INDEX PANEL INTEGRATION =====
   Binds the existing Index controls to the bundled pronunciation/compiler/TTS pipeline.
   This adapter preserves the original display text and only submits compiler-validated
   native speech text through the local Speech Synthesis backend. */
const indexMounts = new WeakMap();

export async function mountIndexTts(options = {}) {
  const doc = options.document || (typeof document !== "undefined" ? document : null);
  const win = options.window || (doc && doc.defaultView);
  if (!doc || !win) throw new TypeError("Index TTS को Browser document और window आवश्यक हैं।");
  if (indexMounts.has(doc)) return indexMounts.get(doc).publicApi;

  const byId = id => doc.getElementById(id);
  const ui = {
    input: byId("tts-text"),
    voice: byId("voice-select"),
    rate: byId("speech-rate"),
    speak: byId("speak-button"),
    pause: byId("pause-button"),
    resume: byId("resume-button"),
    stop: byId("stop-button"),
    status: byId("tts-status"),
    overlay: byId("display-overlay"),
    line: byId("display-line"),
    counter: byId("display-counter")
  };
  const missing = Object.entries(ui)
    .filter(([key,value]) => !value && !["overlay","line","counter"].includes(key))
    .map(([key]) => key);
  if (missing.length) throw new Error("Index TTS UI में आवश्यक तत्व अनुपस्थित हैं: " + missing.join(", "));

  const engineFactory = typeof options.createEngine === "function"
    ? options.createEngine : TtsEngine.createTtsEngine;
  const engine = engineFactory({
    target: win,
    defaultBackend: "native",
    defaultLanguage: "hi",
    nativeVoiceDiscoveryTimeoutMs: 1600
  });
  const state = {
    voices: [], selectedVoice: null, active: false, paused: false, starting: false,
    index: 0, lines: [], generation: 0, initialized: false, destroyed: false,
    voiceRefreshGeneration: 0, removeVoiceListener: null
  };
  const status = (message, warning = false) => {
    ui.status.textContent = String(message || "");
    ui.status.className = "status" + (warning ? " warn" : "");
  };
  const languageForVoice = voice => String(voice && voice.lang || "").toLowerCase().startsWith("sa") ? "sa" : "hi";
  const dispatchState = () => {
    doc.dispatchEvent(new win.CustomEvent("ai-index-tts-statechange", {
      detail: {
        speaking: state.active || state.starting,
        paused: state.paused,
        starting: state.starting
      }
    }));
  };
  const dispatchFinished = message => {
    doc.dispatchEvent(new win.CustomEvent("ai-index-tts-finished", {
      detail: { message: String(message || "वाचन समाप्त हुआ।") }
    }));
  };
  const setDisplay = (text, index, total) => {
    if (ui.line) ui.line.textContent = String(text || "");
    if (ui.overlay) ui.overlay.hidden = !String(text || "").trim();
    if (ui.counter) ui.counter.textContent = index > 0 && total > 0
      ? "पंक्ति " + index + " / " + total
      : "पाठ पूर्वावलोकन";
  };
  const updateButtons = () => {
    ui.speak.disabled = !state.initialized || !state.selectedVoice || state.active || state.starting;
    ui.pause.disabled = !state.active || state.paused || state.starting;
    ui.resume.disabled = !state.active || !state.paused;
    ui.stop.disabled = !(state.active || state.starting);
  };
  async function refreshVoices() {
    if (state.destroyed) return;
    const refreshToken = ++state.voiceRefreshGeneration;
    const previousVoice = state.selectedVoice;
    let voices = [];
    try {
      voices = await engine.getVoices({ backendId: "native" });
    } catch (error) {
      if (refreshToken !== state.voiceRefreshGeneration || state.destroyed) return;
      status("स्थानीय Voice सूची उपलब्ध नहीं: " + error.message, true);
    }
    if (refreshToken !== state.voiceRefreshGeneration || state.destroyed) return;
    state.voices = Array.isArray(voices)
      ? voices.filter(v => v && v.localService === true &&
          /^(hi|sa)(?:[-_]|$)/i.test(String(v.lang || "")))
      : [];
    ui.voice.replaceChildren();
    state.voices.forEach((voice,index) => {
      const option = doc.createElement("option");
      option.value = String(index);
      option.textContent = String(voice.name || "स्थानीय आवाज़") + " · " + String(voice.lang || "भाषा अज्ञात");
      ui.voice.appendChild(option);
    });
    if (state.voices.length) {
      const identityMatch = previousVoice
        ? state.voices.findIndex(voice =>
            (previousVoice.voiceURI && voice.voiceURI === previousVoice.voiceURI) ||
            (voice.name === previousVoice.name && voice.lang === previousVoice.lang))
        : -1;
      const chosen = identityMatch >= 0 ? identityMatch : 0;
      ui.voice.value = String(chosen);
      state.selectedVoice = state.voices[chosen];
      status("स्थानीय Hindi/Sanskrit आवाज़ें: " + state.voices.length + "। Voice का वास्तविक स्वर और उच्चारण सुनकर जाँचें।");
    } else {
      const option = doc.createElement("option");
      option.value = "";
      option.textContent = "स्थानीय Hindi/Sanskrit Voice उपलब्ध नहीं";
      ui.voice.appendChild(option);
      state.selectedVoice = null;
      status("स्थानीय Hindi/Sanskrit Voice उपलब्ध नहीं मिली। Android Text-to-Speech Settings जाँचें।", true);
    }
    updateButtons();
  }
  async function speakNext(generation) {
    if (!state.active || state.paused || generation !== state.generation || state.destroyed) return;
    if (state.index >= state.lines.length) {
      state.active = false;
      state.paused = false;
      dispatchState();
      updateButtons();
      status("पूरा पाठ पढ़ लिया गया।");
      dispatchFinished("पूरा पाठ पढ़ लिया गया।");
      return;
    }
    const current = state.lines[state.index];
    setDisplay(current, state.index + 1, state.lines.length);
    status("पंक्ति " + (state.index + 1) + " / " + state.lines.length + " पढ़ी जा रही है।");
    const voice = state.selectedVoice;
    const language = languageForVoice(voice);
    let outcome;
    try {
      outcome = await engine.speak(current, {
        backendId: "native",
        voice,
        language,
        rate: Number(ui.rate.value) || 1,
        replace: true
      });
    } catch (error) {
      if (generation !== state.generation || state.destroyed) return;
      state.active = false;
      state.paused = false;
      dispatchState();
      updateButtons();
      status("वाचन त्रुटि: " + error.message, true);
      dispatchFinished("वाचन त्रुटि: " + error.message);
      return;
    }
    if (generation !== state.generation || state.destroyed || !state.active || state.paused) return;
    if (outcome && ["cancelled","canceled"].includes(String(outcome.status || "").toLowerCase())) {
      state.active = false;
      state.paused = false;
      state.starting = false;
      dispatchState();
      updateButtons();
      status("Native TTS ने वाचन रोक दिया; शेष पंक्तियाँ आगे नहीं पढ़ी गईं।", true);
      dispatchFinished("Native TTS ने वाचन रोक दिया।");
      return;
    }
    state.index += 1;
    void speakNext(generation);
  }
  async function start() {
    if (!state.initialized) {
      status("Native TTS Engine तैयार नहीं है।", true);
      return;
    }
    if (state.starting) {
      status("वाचन शुरू होने की प्रक्रिया पहले से चल रही है।", true);
      return;
    }
    const lines = ui.input.value.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
    if (!lines.length) {
      status("पहले मंत्र / श्लोक लिखें।", true);
      ui.input.focus();
      return;
    }
    if (!state.selectedVoice) {
      status("स्थानीय आवाज़ उपलब्ध नहीं है।", true);
      return;
    }
    state.generation += 1;
    const generation = state.generation;
    state.active = false;
    state.paused = false;
    state.starting = true;
    dispatchState();
    updateButtons();
    try {
      await engine.cancel();
    } catch (error) {
      if (generation !== state.generation || state.destroyed) return;
      state.starting = false;
      dispatchState();
      updateButtons();
      const message = "पिछला वाचन सुरक्षित रूप से बंद नहीं हो सका; नया वाचन शुरू नहीं किया गया। " +
        (error && error.message ? error.message : "");
      status(message, true);
      dispatchFinished(message);
      return;
    }
    if (generation !== state.generation || state.destroyed) return;
    state.lines = lines;
    state.index = 0;
    state.starting = false;
    state.active = true;
    dispatchState();
    updateButtons();
    void speakNext(generation);
  }
  async function pause() {
    if (!state.active || state.paused || state.starting) return;
    const generation = state.generation;
    const paused = await engine.pause();
    if (generation !== state.generation || !state.active || state.destroyed) return;
    if (paused) {
      state.paused = true;
      dispatchState();
      status("पाठ रोक दिया गया है।");
      updateButtons();
    } else {
      status("इस समय Native TTS Pause की पुष्टि नहीं कर सका।", true);
    }
  }
  async function resume() {
    if (!state.active || !state.paused) return;
    const generation = state.generation;
    const resumed = await engine.resume();
    if (generation !== state.generation || !state.active || state.destroyed) return;
    if (resumed) {
      state.paused = false;
      dispatchState();
      status("पाठ फिर से जारी है।");
      updateButtons();
    } else {
      status("Native TTS वाचन फिर शुरू नहीं कर सका।", true);
    }
  }
  async function stop(message = "वाचन समाप्त किया गया।") {
    if (!state.active && !state.paused && !state.starting) return;
    state.generation += 1;
    state.active = false;
    state.paused = false;
    state.starting = false;
    dispatchState();
    try { await engine.cancel(); } catch (error) {
      status("वाचन रोकने में समस्या: " + (error && error.message ? error.message : "Native TTS त्रुटि"), true);
    }
    updateButtons();
    status(message, true);
    dispatchFinished(message);
  }
  const capture = (node, name, handler) => {
    const listener = event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      void handler();
    };
    node.addEventListener("click", listener, true);
    return () => node.removeEventListener("click", listener, true);
  };
  const removeHandlers = [
    capture(ui.speak,"speak",start),
    capture(ui.pause,"pause",pause),
    capture(ui.resume,"resume",resume),
    capture(ui.stop,"stop",()=>stop())
  ];
  const onVoiceChange = event => {
    event.stopImmediatePropagation();
    const index = Number(ui.voice.value);
    state.selectedVoice = Number.isInteger(index) ? state.voices[index] || null : null;
    if (state.selectedVoice) {
      try { engine.setLanguage(languageForVoice(state.selectedVoice)); } catch (_) {}
    }
    updateButtons();
  };
  ui.voice.addEventListener("change", onVoiceChange, true);
  const onVoicesChanged = () => { win.setTimeout(() => { void refreshVoices(); }, 0); };
  let removeEngineVoiceListener = null;
  try { removeEngineVoiceListener = engine.on("voiceschanged", onVoicesChanged); } catch (_) {}

  try {
    const initialized = await engine.initialize({ backendId: "native" });
    state.initialized = Boolean(initialized && initialized.ready);
    if (!state.initialized) throw new Error(initialized && initialized.lastError && initialized.lastError.message || "Native Speech Synthesis उपलब्ध नहीं।");
    const pronunciation = engine.getPronunciationKnowledgeBaseInfo();
    if (!pronunciation || !pronunciation.selfTest || pronunciation.selfTest.status !== "PASSED" ||
        pronunciation.compilerSelfTest.status !== "PASSED" || pronunciation.g2pSelfTest.status !== "PASSED") {
      throw new Error("Pronunciation/G2P/Compiler Self-Test सफल नहीं हुआ; सुरक्षित रूप से Engine बंद रखा गया।");
    }
    await refreshVoices();
    // Engine readiness is independent of voice enumeration. A later voiceschanged
    // event may load local voice data and should be able to enable speech.
    updateButtons();
    if (state.initialized && ui.input.value.trim()) {
      const first = ui.input.value.split(/\r?\n/u).map(line => line.trim()).filter(Boolean)[0] || "";
      setDisplay(first,0,0);
    }
    if (!state.initialized) status("TTS Engine तैयार है, लेकिन स्थानीय Hindi/Sanskrit Voice उपलब्ध नहीं है।", true);
  } catch (error) {
    state.initialized = false;
    status("Sanskrit TTS Engine शुरू नहीं हुआ: " + error.message, true);
    updateButtons();
  }

  const publicApi = Object.freeze({
    engine,
    getStatus: () => Object.freeze({
      initialized: state.initialized, speaking: state.active, paused: state.paused,
      starting: state.starting,
      localVoiceCount: state.voices.length,
      mode: "local-native-speech-with-sanskrit-analysis-and-validated-compiler"
    }),
    refreshVoices,
    start,
    pause,
    resume,
    stop,
    async unmount() {
      if (state.destroyed) return;
      state.destroyed = true;
      state.generation += 1;
      state.active = false;
      state.paused = false;
      state.starting = false;
      dispatchState();
      for (const remove of removeHandlers) remove();
      ui.voice.removeEventListener("change", onVoiceChange, true);
      if (removeEngineVoiceListener) removeEngineVoiceListener();
      try { await engine.cancel(); } catch (_) {}
      try {
        await engine.dispose();
      } finally {
        indexMounts.delete(doc);
      }
    }
  });
  indexMounts.set(doc,{publicApi});
  return publicApi;
}
