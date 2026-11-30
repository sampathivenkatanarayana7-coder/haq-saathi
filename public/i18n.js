/* Haq Saathi - interface text. Keys: en / te / hi. {name} placeholders are filled by get(). */
(function (root) {
  'use strict';
  const S = {
    headline: {
      en: 'Find your course.\nClaim your scholarship.',
      te: 'మీ కోర్సును కనుగొనండి.\nమీ స్కాలర్‌షిప్ పొందండి.',
      hi: 'अपना कोर्स खोजिए।\nअपनी स्कॉलरशिप पाइए।'
    },
    sub: {
      en: 'Just speak. I will guide you, one step at a time.',
      te: 'మాట్లాడితే చాలు. నేను ఒక్కో అడుగూ చెబుతాను.',
      hi: 'बस बोलिए। मैं एक-एक कदम बताऊँगा।'
    },
    start: { en: 'Start', te: 'ప్రారంభించండి', hi: 'शुरू करें' },
    chooseLang: { en: 'Choose your language', te: 'మీ భాషను ఎంచుకోండి', hi: 'अपनी भाषा चुनिए' },
    sample: {
      en: 'Prototype. All scheme data is sample data. Always verify on the official site.',
      te: 'ఇది ప్రోటోటైప్. పథకాల వివరాలు నమూనా మాత్రమే. ఎల్లప్పుడూ అధికారిక సైట్‌లో సరిచూడండి.',
      hi: 'यह प्रोटोटाइप है। योजनाओं का डेटा नमूना है। हमेशा आधिकारिक साइट पर जाँचिए।'
    },
    sayStart: { en: 'Tap Start, or say "start".', te: '"ప్రారంభించండి" నొక్కండి, లేదా "start" అనండి.', hi: '"शुरू करें" दबाइए, या "start" बोलिए।' },
    stepOf: { en: 'Step {n} of {total}', te: 'దశ {n} / {total}', hi: 'चरण {n} / {total}' },
    tapMic: { en: 'Tap the mic, then speak', te: 'మైక్ నొక్కి, మాట్లాడండి', hi: 'माइक दबाइए, फिर बोलिए' },
    listening: { en: 'Listening…', te: 'వింటున్నాను…', hi: 'सुन रहा हूँ…' },
    heard: { en: 'I heard', te: 'నేను విన్నది', hi: 'मैंने सुना' },
    typePlaceholder: { en: 'Or type here', te: 'లేదా ఇక్కడ టైప్ చేయండి', hi: 'या यहाँ लिखिए' },
    send: { en: 'Send', te: 'పంపు', hi: 'भेजें' },
    back: { en: 'Back', te: 'వెనక్కి', hi: 'पीछे' },
    yes: { en: 'Yes, correct', te: 'అవును, సరైనది', hi: 'हाँ, सही है' },
    no: { en: 'No, go back', te: 'తప్పు', hi: 'गलत है' },
    confirmTitle: { en: 'Is this right?', te: 'ఇది సరైనదేనా?', hi: 'क्या यह सही है?' },
    confirmQ: {
      en: '{v}. Is this correct? Say yes, or no, go back.',
      te: '{v}. ఇది సరైనదేనా? అవును, లేదా తప్పు, వెనక్కి అనండి.',
      hi: '{v}। क्या यह सही है? हाँ कहिए, या गलत है बोलिए।'
    },
    confirmHint: {
      en: 'Please say yes, or no, go back.',
      te: 'దయచేసి అవును, లేదా తప్పు, వెనక్కి అనండి.',
      hi: 'कृपया हाँ कहिए, या गलत है बोलिए।'
    },
    unclear: {
      en: 'Sorry, I could not hear that clearly. Please say it again. Example: {ex}',
      te: 'క్షమించండి, స్పష్టంగా వినపడలేదు. దయచేసి మళ్ళీ చెప్పండి. ఉదాహరణ: {ex}',
      hi: 'माफ़ कीजिए, साफ़ सुनाई नहीं दिया। कृपया फिर से बोलिए। उदाहरण: {ex}'
    },
    example: { en: 'Example: {ex}', te: 'ఉదాహరణ: {ex}', hi: 'उदाहरण: {ex}' },
    lenOff: {
      en: 'I heard {got} digits, but I need {need}. I will not guess. Please say it again, or type it.',
      te: 'నాకు {got} అంకెలు వినపడ్డాయి, కానీ {need} కావాలి. నేను ఊహించను. మళ్ళీ చెప్పండి లేదా టైప్ చేయండి.',
      hi: 'मुझे {got} अंक सुनाई दिए, पर {need} चाहिए। मैं अंदाज़ा नहीं लगाऊँगा। फिर से बोलिए या टाइप कीजिए।'
    },
    notValid: {
      en: 'That number does not look valid. I will not guess. Please say it again, or type it.',
      te: 'ఈ నంబర్ సరిగా లేనట్లుంది. నేను ఊహించను. మళ్ళీ చెప్పండి లేదా టైప్ చేయండి.',
      hi: 'यह नंबर सही नहीं लगता। मैं अंदाज़ा नहीं लगाऊँगा। फिर से बोलिए या टाइप कीजिए।'
    },
    optionsTitle: { en: 'Did you mean…', te: 'మీరు అనుకున్నది…', hi: 'क्या आपका मतलब…' },
    optionsQ: {
      en: 'I am not sure. Did you mean one of these? Tap one.',
      te: 'నాకు ఖచ్చితంగా తెలియదు. వీటిలో ఏదైనా అనుకున్నారా? ఒకటి నొక్కండి.',
      hi: 'मुझे पक्का नहीं पता। क्या आपका मतलब इनमें से कोई है? एक दबाइए।'
    },
    outScope: {
      en: 'I can help only with education: courses and scholarships. For this, please visit your nearest Mee Seva or CSC centre.',
      te: 'నేను చదువుకు సంబంధించి మాత్రమే సహాయం చేయగలను: కోర్సులు, స్కాలర్‌షిప్‌లు. దీనికి దయచేసి మీ దగ్గరలోని మీ సేవ లేదా CSC కేంద్రానికి వెళ్ళండి.',
      hi: 'मैं केवल पढ़ाई में मदद कर सकता हूँ: कोर्स और स्कॉलरशिप। इसके लिए कृपया अपने नज़दीकी मी सेवा या CSC केंद्र जाइए।'
    },
    dangerTitle: { en: 'You may be in danger', te: 'మీరు ప్రమాదంలో ఉండవచ్చు', hi: 'आप ख़तरे में हो सकते हैं' },
    dangerText: {
      en: 'Call 112 (emergency) or 100 (police) right now. Tell someone near you. I am stopping here.',
      te: '112 (అత్యవసరం) లేదా 100 (పోలీస్)కు ఇప్పుడే కాల్ చేయండి. మీ దగ్గరి వారికి చెప్పండి. నేను ఇక్కడ ఆపేస్తున్నాను.',
      hi: 'अभी 112 (आपातकाल) या 100 (पुलिस) पर कॉल कीजिए। अपने पास किसी को बताइए। मैं यहीं रुक रहा हूँ।'
    },
    call112: { en: 'Call 112', te: 'కాల్ 112', hi: 'कॉल 112' },
    call100: { en: 'Call 100', te: 'కాల్ 100', hi: 'कॉल 100' },
    backNote: { en: 'Okay, going back one step.', te: 'సరే, ఒక అడుగు వెనక్కి వెళ్తున్నాను.', hi: 'ठीक है, एक कदम पीछे जा रहे हैं।' },
    retryNote: { en: 'Okay, let us try again.', te: 'సరే, మళ్ళీ ప్రయత్నిద్దాం.', hi: 'ठीक है, फिर से कोशिश करते हैं।' },
    noVoice: {
      en: 'Voice is not available in this browser. Please type your answer.',
      te: 'ఈ బ్రౌజర్‌లో వాయిస్ లేదు. దయచేసి టైప్ చేయండి.',
      hi: 'इस ब्राउज़र में आवाज़ नहीं चलती। कृपया टाइप कीजिए।'
    },
    micDenied: {
      en: 'The microphone is blocked. Allow it in Chrome settings, or type your answer.',
      te: 'మైక్ బ్లాక్ అయింది. Chrome సెట్టింగ్స్‌లో అనుమతించండి, లేదా టైప్ చేయండి.',
      hi: 'माइक बंद है। Chrome सेटिंग्स में अनुमति दीजिए, या टाइप कीजिए।'
    },
    found: {
      en: 'I found {c} courses and {s} scholarships for you.',
      te: 'మీకు {c} కోర్సులు, {s} స్కాలర్‌షిప్‌లు దొరికాయి.',
      hi: 'आपके लिए {c} कोर्स और {s} स्कॉलरशिप मिली हैं।'
    },
    coursesTitle: { en: 'Courses for you', te: 'మీకు తగిన కోర్సులు', hi: 'आपके लिए कोर्स' },
    schTitle: { en: 'Scholarships for you', te: 'మీకు తగిన స్కాలర్‌షిప్‌లు', hi: 'आपके लिए स्कॉलरशिप' },
    incomeUpTo: { en: 'Family income up to ₹{v} (sample limit)', te: 'కుటుంబ ఆదాయం ₹{v} వరకు (నమూనా పరిమితి)', hi: 'पारिवारिक आय ₹{v} तक (नमूना सीमा)' },
    choose: { en: 'Apply for this', te: 'దీనికి దరఖాస్తు చేయి', hi: 'इसके लिए आवेदन करें' },
    verify: {
      en: 'Sample data. Verify on the official site.',
      te: 'నమూనా డేటా. అధికారిక సైట్‌లో సరిచూడండి.',
      hi: 'नमूना डेटा। आधिकारिक साइट पर जाँचिए।'
    },
    open: { en: 'Official site', te: 'అధికారిక సైట్', hi: 'आधिकारिक साइट' },
    noMatch: {
      en: 'I found no sample scholarship that matches. Please visit your nearest Mee Seva or CSC centre for help.',
      te: 'సరిపోయే నమూనా స్కాలర్‌షిప్ దొరకలేదు. సహాయం కోసం మీ దగ్గరలోని మీ సేవ లేదా CSC కేంద్రానికి వెళ్ళండి.',
      hi: 'कोई मेल खाती नमूना स्कॉलरशिप नहीं मिली। मदद के लिए अपने नज़दीकी मी सेवा या CSC केंद्र जाइए।'
    },
    formIntro: {
      en: 'Now we fill the form for: {name}. I will ask one field at a time.',
      te: 'ఇప్పుడు {name} ఫారం నింపుదాం. ఒక్కో వివరం అడుగుతాను.',
      hi: 'अब {name} का फ़ॉर्म भरते हैं। मैं एक-एक जानकारी पूछूँगा।'
    },
    summaryTitle: { en: 'Your form is ready', te: 'మీ ఫారం సిద్ధం', hi: 'आपका फ़ॉर्म तैयार है' },
    summarySub: {
      en: 'Copy these answers into the official form. This prototype does not submit anything.',
      te: 'ఈ సమాధానాలను అధికారిక ఫారంలో కాపీ చేయండి. ఈ ప్రోటోటైప్ ఏమీ సమర్పించదు.',
      hi: 'इन जवाबों को आधिकारिक फ़ॉर्म में भरिए। यह प्रोटोटाइप कुछ जमा नहीं करता।'
    },
    doneSpoken: {
      en: 'All done. Please check the summary and verify on the official site.',
      te: 'అంతా పూర్తయింది. సారాంశం చూసి, అధికారిక సైట్‌లో సరిచూడండి.',
      hi: 'सब पूरा हुआ। कृपया सारांश देखिए और आधिकारिक साइट पर जाँचिए।'
    },
    copy: { en: 'Copy answers', te: 'సమాధానాలు కాపీ చేయి', hi: 'जवाब कॉपी करें' },
    copied: { en: 'Copied', te: 'కాపీ అయింది', hi: 'कॉपी हो गया' },
    startOver: { en: 'Start over', te: 'మళ్ళీ మొదలుపెట్టు', hi: 'फिर से शुरू करें' },
    tapToSpeak: { en: 'Tap to speak', te: 'మాట్లాడటానికి నొక్కండి', hi: 'बोलने के लिए दबाइए' },
    listeningTap: { en: 'Listening… tap to stop', te: 'వింటున్నాను… ఆపడానికి నొక్కండి', hi: 'सुन रहा हूँ… रोकने के लिए दबाइए' },
    speakingTap: { en: 'Speaking… tap to interrupt', te: 'మాట్లాడుతున్నాను… ఆపడానికి నొక్కండి', hi: 'बोल रहा हूँ… रोकने के लिए दबाइए' },
    noSpeechTap: {
      en: 'I did not hear anything. Tap to speak again.',
      te: 'ఏమీ వినపడలేదు. మళ్ళీ మాట్లాడటానికి నొక్కండి.',
      hi: 'कुछ सुनाई नहीं दिया। फिर से बोलने के लिए दबाइए।'
    },
    netErr: {
      en: 'Voice needs internet. Check your connection, or type your answer.',
      te: 'వాయిస్‌కు ఇంటర్నెట్ కావాలి. కనెక్షన్ చూసుకోండి, లేదా టైప్ చేయండి.',
      hi: 'आवाज़ के लिए इंटरनेट चाहिए। कनेक्शन देखिए, या टाइप कीजिए।'
    },
    typeOnly: { en: 'Type your answer below', te: 'దిగువన టైప్ చేయండి', hi: 'नीचे टाइप कीजिए' },
    printPdf: { en: 'Download PDF', te: 'PDF డౌన్‌లోడ్ చేయి', hi: 'PDF डाउनलोड करें' },
    printHint: {
      en: 'The print window opens. Choose \'Save as PDF\' as the destination.',
      te: 'ప్రింట్ విండో తెరుచుకుంటుంది. గమ్యస్థానంగా \'Save as PDF\' ఎంచుకోండి.',
      hi: 'प्रिंट विंडो खुलेगी। गंतव्य में \'Save as PDF\' चुनिए।'
    },
    printTitle: {
      en: 'Haq Saathi: my scholarship form answers',
      te: 'హక్ సాథీ: నా స్కాలర్‌షిప్ ఫారం వివరాలు',
      hi: 'हक़ साथी: मेरे स्कॉलरशिप फ़ॉर्म के जवाब'
    },
    answersTitle: { en: 'My answers', te: 'నా సమాధానాలు', hi: 'मेरे जवाब' },
    docsTitle: { en: 'Documents to keep ready', te: 'సిద్ధంగా ఉంచుకోవాల్సిన పత్రాలు', hi: 'तैयार रखने वाले दस्तावेज़' },
    printNote: {
      en: 'Prototype. This PDF does not submit anything. Apply on the official site.',
      te: 'ప్రోటోటైప్. ఈ PDF ఏమీ సమర్పించదు. అధికారిక సైట్‌లోనే దరఖాస్తు చేయండి.',
      hi: 'प्रोटोटाइप। यह PDF कुछ जमा नहीं करता। आवेदन आधिकारिक साइट पर ही कीजिए।'
    },
    brandTitle: { en: 'Haq Saathi', te: 'హక్ సాథీ', hi: 'हक़ साथी' },
    stateTypeQ: {
      en: 'Please say or type the name of your state.',
      te: 'దయచేసి మీ రాష్ట్రం పేరు చెప్పండి లేదా టైప్ చేయండి.',
      hi: 'कृपया अपने राज्य का नाम बोलिए या लिखिए।'
    },
    stateAgain: {
      en: 'I did not find that state. Please say the name again, for example Telangana, or tap a state.',
      te: 'ఆ రాష్ట్రం దొరకలేదు. దయచేసి మళ్ళీ పేరు చెప్పండి, ఉదాహరణకు తెలంగాణ, లేదా ఒక రాష్ట్రం నొక్కండి.',
      hi: 'वह राज्य नहीं मिला। कृपया नाम फिर से बोलिए, जैसे तेलंगाना, या कोई राज्य दबाइए।'
    },
    didYouMean: {
      en: 'Did you mean {list}? Tap one, or say it again.',
      te: 'మీరు {list} అనుకున్నారా? ఒకటి నొక్కండి, లేదా మళ్ళీ చెప్పండి.',
      hi: 'क्या आपका मतलब {list} है? एक दबाइए, या फिर से बोलिए।'
    },
    or: { en: ' or ', te: ' లేదా ', hi: ' या ' },
    shortRedo: {
      en: 'I heard only {got}: {digits}. Please tell the whole number again from the start, or type it below.',
      te: 'నాకు {got} మాత్రమే వినపడ్డాయి: {digits}. నంబర్ మొత్తం మొదటి నుంచి మళ్ళీ చెప్పండి, లేదా కింద టైప్ చేయండి.',
      hi: 'मुझे सिर्फ़ {got} सुनाई दिए: {digits}। पूरा नंबर शुरू से फिर बोलिए, या नीचे लिखिए।'
    },
    nothingHeard: {
      en: 'I did not hear any number. Please tell the whole number from the start, or type it below.',
      te: 'ఏ నంబర్ వినపడలేదు. మొత్తం నంబర్ మొదటి నుంచి చెప్పండి, లేదా కింద టైప్ చేయండి.',
      hi: 'कोई नंबर सुनाई नहीं दिया। पूरा नंबर शुरू से बोलिए, या नीचे लिखिए।'
    },
    wrongNum: {
      en: 'That number was wrong.',
      te: 'ఆ నంబర్ తప్పు.',
      hi: 'वह नंबर गलत था।'
    },
    wrongAgain: {
      en: 'Please tell the whole number again from the start, or type it below.',
      te: 'దయచేసి మొత్తం నంబర్ మొదటి నుంచి మళ్ళీ చెప్పండి, లేదా కింద టైప్ చేయండి.',
      hi: 'कृपया पूरा नंबर शुरू से फिर बोलिए, या नीचे लिखिए।'
    },
    changeVoice: { en: 'Change voice', te: 'వాయిస్ మార్చు', hi: 'आवाज़ बदलें' },
    voiceChanged: { en: 'This is my new voice.', te: 'ఇది నా కొత్త వాయిస్.', hi: 'यह मेरी नई आवाज़ है।' },
    voiceOne: { en: 'This device has only one voice for this language.', te: 'ఈ పరికరంలో ఈ భాషకు ఒకే వాయిస్ ఉంది.', hi: 'इस उपकरण में इस भाषा की एक ही आवाज़ है।' },
    nameLbl: { en: 'First name', te: 'మొదటి పేరు', hi: 'पहला नाम' },
    summaryHelp: {
      en: 'To download your answers as a PDF, click Download PDF. To visit the official site, click the official site link. To copy your answers, click Copy answers.',
      te: 'PDF డౌన్‌లోడ్ కోసం Download PDF నొక్కండి. అధికారిక సైట్‌కు వెళ్లడానికి లింక్ నొక్కండి. సమాధానాలు కాపీ చేయడానికి Copy answers నొక్కండి.',
      hi: 'जवाब PDF में लेने के लिए Download PDF दबाइए। आधिकारिक साइट पर जाने के लिए लिंक दबाइए। जवाब कॉपी करने के लिए Copy answers दबाइए।'
    },
    copiedSpoken: { en: 'Your answers are copied.', te: 'మీ సమాధానాలు కాపీ అయ్యాయి.', hi: 'आपके जवाब कॉपी हो गए।' },
    copyFail: { en: 'Copying did not work here. Please select the answers on the screen and copy them.', te: 'ఇక్కడ కాపీ కాలేదు. స్క్రీన్‌పై సమాధానాలు ఎంచుకుని కాపీ చేయండి.', hi: 'यहाँ कॉपी नहीं हो सका। स्क्रीन पर जवाब चुनकर कॉपी कीजिए।' },
    thanksBye: { en: 'Thank you for visiting. Have a nice day.', te: 'మమ్మల్ని సందర్శించినందుకు ధన్యవాదాలు. మీకు మంచి రోజు కావాలి.', hi: 'हमारे साथ जुड़ने के लिए धन्यवाद। आपका दिन शुभ हो।' },
    browserNote: {
      en: 'This app works best on a PC or laptop. It uses the voice feature built into your browser. If you cannot hear anything, try another browser (Chrome or Edge). If it still does not work, your browser cannot speak in this language.',
      te: 'ఈ యాప్ PC లేదా ల్యాప్‌టాప్‌లో ఉత్తమంగా పనిచేస్తుంది. ఇది మీ బ్రౌజర్‌లో ఉన్న వాయిస్ ఫీచర్‌ను ఉపయోగిస్తుంది.',
      hi: 'यह ऐप PC या लैपटॉप पर सबसे अच्छा चलता है। यह आपके ब्राउज़र में बनी आवाज़ की सुविधा का उपयोग करता है। अगर कुछ सुनाई न दे, तो दूसरा ब्राउज़र (Chrome या Edge) आज़माइए। फिर भी न चले, तो आपका ब्राउज़र इस भाषा में नहीं बोल सकता।'
    },
    monthlyIncome: {
      en: 'That is a monthly amount. Please tell your family income for one year, for example "2 lakh".',
      te: 'అది నెలవారీ మొత్తం. దయచేసి మీ కుటుంబ వార్షిక ఆదాయం చెప్పండి, ఉదాహరణకు "2 లక్షలు".',
      hi: 'यह मासिक राशि है। कृपया अपने परिवार की सालाना आमदनी बोलिए, जैसे "2 लाख"।'
    },
    partialDigits: {
      en: 'I have {got} so far. The number needs {need} in all. Please say the rest.',
      te: 'ఇప్పటికి {got} వచ్చాయి. మొత్తం {need} కావాలి. మిగిలినవి చెప్పండి.',
      hi: 'अभी {got} मिले हैं। कुल {need} चाहिए। बाकी बोलिए।'
    },
    repeat: { en: 'Repeat', te: 'మళ్ళీ వినండి', hi: 'फिर से सुनिए' },
    hearBtn: { en: 'Tap to hear', te: 'వినడానికి నొక్కండి', hi: 'सुनने के लिए दबाइए' },
    langNoMic: {
      en: 'This device cannot hear this language by voice. Type your answer below, or use the keyboard mic (voice typing) in the box. Hindi and English voice still work.',
      te: 'ఈ పరికరం ఈ భాషను వాయిస్‌తో వినలేదు. కింద టైప్ చేయండి, లేదా కీబోర్డ్ మైక్ (voice typing) వాడండి. హిందీ, ఇంగ్లీష్ వాయిస్ పనిచేస్తుంది.',
      hi: 'इस उपकरण में यह भाषा आवाज़ से नहीं सुनाई देती। नीचे लिखिए, या कीबोर्ड का माइक (voice typing) इस्तेमाल कीजिए। हिंदी और अंग्रेज़ी आवाज़ चलती है।'
    },
    nameQ: {
      en: 'What is your first name? Type it below or speak it.',
      te: 'మీ మొదటి పేరు ఏంటి? కింద టైప్ చేయండి లేదా మాట్లాడండి.',
      hi: 'आपका पहला नाम क्या है? नीचे लिखिए या बोलिए।'
    },
    nameHint: { en: 'Just the first name is enough.', te: 'మొదటి పేరు మాత్రమే చాలు.', hi: 'सिर्फ़ पहला नाम काफ़ी है।' },
    hiName: { en: 'Hi {name}!', te: 'హాయ్ {name}!', hi: 'नमस्ते {name} जी!' },
    nameAgain: {
      en: 'Sorry, I did not catch the name. Please say or type it again.',
      te: 'క్షమించండి, పేరు సరిగా వినపడలేదు. మళ్ళీ చెప్పండి లేదా టైప్ చేయండి.',
      hi: 'माफ़ कीजिए, नाम साफ़ सुनाई नहीं दिया। फिर से बोलिए या लिखिए।'
    },
    langAgain: {
      en: 'Please say English or Hindi.',
      hi: 'कृपया अंग्रेज़ी या हिंदी बोलिए।'
    },
    langOptions: {
      en: 'Say or type: English, Hindi, or Telugu.',
      te: 'చెప్పండి లేదా టైప్ చేయండి: English, Hindi, లేదా Telugu.',
      hi: 'बोलिए या लिखिए: English, हिंदी, या तेलुगु।'
    },
    langAsk: {
      en: 'Which language do you prefer: English, Hindi, or Telugu?',
      hi: 'आप कौन सी भाषा चाहेंगे: अंग्रेज़ी, हिंदी या तेलुगु?'
    },
    selectLang: {
      en: 'Please select English or Hindi.',
      te: 'దయచేసి ఇంగ్లీష్ లేదా హిందీ ఎంచుకోండి.',
      hi: 'कृपया अंग्रेज़ी या हिंदी चुनिए।'
    },
    teOffTitle: { en: 'Telugu is not available', te: 'తెలుగు అందుబాటులో లేదు', hi: 'तेलुगु उपलब्ध नहीं है' },
    teOff: {
      en: 'Telugu is not enabled in this prototype. The browser on this device cannot hear or speak Telugu, and Telugu needs an API key. We will continue in English or Hindi.',
      te: 'ఈ ప్రోటోటైప్‌లో తెలుగు ఇంకా ఎనేబుల్ కాలేదు. ఈ పరికర బ్రౌజర్ తెలుగును వినలేదు, మాట్లాడలేదు, దీనికి API key కావాలి. మనం ఇంగ్లీష్ లేదా హిందీలో కొనసాగిద్దాం.',
      hi: 'इस प्रोटोटाइप में तेलुगु अभी चालू नहीं है। इस उपकरण का ब्राउज़र तेलुगु न सुन सकता है, न बोल सकता है, और इसके लिए API key चाहिए। हम अंग्रेज़ी या हिंदी में आगे बढ़ेंगे।'
    }
  };

  // Lists (arrays of strings) per language.
  const LISTS = {
    docs: {
      en: ['Aadhaar card', 'Marks memo of your last class', 'Caste certificate (if applicable)',
        'Income certificate', 'Bank passbook (first page)', 'Passport-size photo'],
      te: ['ఆధార్ కార్డు', 'చివరి తరగతి మార్కుల మెమో', 'కుల ధృవీకరణ పత్రం (వర్తిస్తే)',
        'ఆదాయ ధృవీకరణ పత్రం', 'బ్యాంక్ పాస్‌బుక్ (మొదటి పేజీ)', 'పాస్‌పోర్ట్ సైజు ఫోటో'],
      hi: ['आधार कार्ड', 'पिछली कक्षा की मार्कशीट', 'जाति प्रमाणपत्र (यदि लागू हो)',
        'आय प्रमाणपत्र', 'बैंक पासबुक (पहला पन्ना)', 'पासपोर्ट साइज़ फ़ोटो']
    }
  };

  function get(lang, key, vars) {
    const entry = S[key];
    let s = entry ? (entry[lang] || entry.en) : key;
    if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }

  function list(lang, key) {
    const entry = LISTS[key];
    return entry ? (entry[lang] || entry.en) : [];
  }

  const api = { get: get, list: list, S: S };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HaqI18n = api;
})(typeof window !== 'undefined' ? window : globalThis);
