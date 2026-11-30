/* Haq Saathi - question steps and SAMPLE scheme data.
   Every scheme below is sample data. The UI marks each item "verify on the official site". */
(function (root) {
  'use strict';
  const L = (typeof module !== 'undefined' && module.exports) ? require('./logic.js') : root.HaqLogic;
  const tr = (en, te, hi) => ({ en: en, te: te, hi: hi });

  // Everyday words people really say for scholarship choices ("first one", "BC one", "merit").
  const ORDINALS = [['first', 'modati', 'modatidi', 'pehla', 'pahla', 'pehli'],
    ['second', 'rendava', 'rendo', 'dusra', 'doosra', 'dusri'],
    ['third', 'moodava', 'teesra', 'tisra', 'teesri']];
  const KEYS = {
    s1: ['sc', 'st', 'bc', 'post matric', 'post metric', 'matric', 'caste'],
    s2: ['central', 'merit', 'central merit', 'marks', 'good marks'],
    s3: ['fee', 'reimbursement', 'reimbursment', 'professional', 'course fee', 'fee reimbursement'],
    s4: ['oc', 'open', 'means', 'low income', 'general'],
    s5: ['skill', 'stipend', 'training', 'skill training']
  };
  const keysOf = (id) => KEYS[id] || [];

  // ---------- the questions, one per screen ----------
  // All states and union territories of India. Short names and older names are accepted too.
  const STATE_LIST = [
    { id: 'ap', label: { en: 'Andhra Pradesh', te: 'ఆంధ్రప్రదేశ్', hi: 'आंध्र प्रदेश' }, syn: ['andhra pradesh', 'andhra', 'andra pradesh', 'ap', 'ఆంధ్రప్రదేశ్', 'ఆంధ్ర', 'ఏపీ', 'आंध्र प्रदेश', 'आंध्र'] },
    { id: 'ar', label: { en: 'Arunachal Pradesh', te: 'అరుణాచల్ ప్రదేశ్', hi: 'अरुणाचल प्रदेश' }, syn: ['arunachal pradesh', 'arunachal', 'अरुणाचल प्रदेश', 'अरुणाचल'] },
    { id: 'as', label: { en: 'Assam', te: 'అస్సాం', hi: 'असम' }, syn: ['assam', 'असम'] },
    { id: 'br', label: { en: 'Bihar', te: 'బీహార్', hi: 'बिहार' }, syn: ['bihar', 'बिहार'] },
    { id: 'cg', label: { en: 'Chhattisgarh', te: 'ఛత్తీస్గఢ్', hi: 'छत्तीसगढ़' }, syn: ['chhattisgarh', 'chattisgarh', 'chhatisgarh', 'cg', 'छत्तीसगढ़', 'छत्तीसगढ'] },
    { id: 'ga', label: { en: 'Goa', te: 'గోవా', hi: 'गोवा' }, syn: ['goa', 'गोवा'] },
    { id: 'gj', label: { en: 'Gujarat', te: 'గుజరాత్', hi: 'गुजरात' }, syn: ['gujarat', 'गुजरात'] },
    { id: 'hr', label: { en: 'Haryana', te: 'హరియాణా', hi: 'हरियाणा' }, syn: ['haryana', 'हरियाणा'] },
    { id: 'hp', label: { en: 'Himachal Pradesh', te: 'హిమాచల్ ప్రదేశ్', hi: 'हिमाचल प्रदेश' }, syn: ['himachal pradesh', 'himachal', 'हिमाचल प्रदेश', 'हिमाचल'] },
    { id: 'jh', label: { en: 'Jharkhand', te: 'జార్ఖండ్', hi: 'झारखंड' }, syn: ['jharkhand', 'jharkhad', 'झारखंड', 'झारखण्ड'] },
    { id: 'ka', label: { en: 'Karnataka', te: 'కర్ణాటక', hi: 'कर्नाटक' }, syn: ['karnataka', 'karnatak', 'कर्नाटक'] },
    { id: 'kl', label: { en: 'Kerala', te: 'కేరళ', hi: 'केरल' }, syn: ['kerala', 'केरल', 'केरला'] },
    { id: 'mp', label: { en: 'Madhya Pradesh', te: 'మధ్య ప్రదేశ్', hi: 'मध्य प्रदेश' }, syn: ['madhya pradesh', 'mp', 'मध्य प्रदेश', 'मध्यप्रदेश'] },
    { id: 'mh', label: { en: 'Maharashtra', te: 'మహారాష్ట్ర', hi: 'महाराष्ट्र' }, syn: ['maharashtra', 'maharastra', 'महाराष्ट्र'] },
    { id: 'mn', label: { en: 'Manipur', te: 'మణిపూర్', hi: 'मणिपुर' }, syn: ['manipur', 'मणिपुर'] },
    { id: 'ml', label: { en: 'Meghalaya', te: 'మేఘాలయ', hi: 'मेघालय' }, syn: ['meghalaya', 'मेघालय'] },
    { id: 'mz', label: { en: 'Mizoram', te: 'మిజోరం', hi: 'मिज़ोरम' }, syn: ['mizoram', 'मिजोरम', 'मिज़ोरम'] },
    { id: 'nl', label: { en: 'Nagaland', te: 'నాగాలాండ్', hi: 'नागालैंड' }, syn: ['nagaland', 'नागालैंड'] },
    { id: 'od', label: { en: 'Odisha', te: 'ఒడిశా', hi: 'ओडिशा' }, syn: ['odisha', 'orissa', 'ओडिशा', 'उड़ीसा'] },
    { id: 'pb', label: { en: 'Punjab', te: 'పంజాబ్', hi: 'पंजाब' }, syn: ['punjab', 'पंजाब'] },
    { id: 'rj', label: { en: 'Rajasthan', te: 'రాజస్థాన్', hi: 'राजस्थान' }, syn: ['rajasthan', 'राजस्थान'] },
    { id: 'sk', label: { en: 'Sikkim', te: 'సిక్కిం', hi: 'सिक्किम' }, syn: ['sikkim', 'सिक्किम'] },
    { id: 'tn', label: { en: 'Tamil Nadu', te: 'తమిళనాడు', hi: 'तमिलनाडु' }, syn: ['tamil nadu', 'tamilnadu', 'tn', 'तमिलनाडु'] },
    { id: 'ts', label: { en: 'Telangana', te: 'తెలంగాణ', hi: 'तेलंगाना' }, syn: ['telangana', 'telengana', 'telangna', 'ts', 'తెలంగాణ', 'तेलंगाना'] },
    { id: 'tr', label: { en: 'Tripura', te: 'త్రిపుర', hi: 'त्रिपुरा' }, syn: ['tripura', 'त्रिपुरा'] },
    { id: 'up', label: { en: 'Uttar Pradesh', te: 'ఉత్తర ప్రదేశ్', hi: 'उत्तर प्रदेश' }, syn: ['uttar pradesh', 'up', 'उत्तर प्रदेश', 'यूपी'] },
    { id: 'ut', label: { en: 'Uttarakhand', te: 'ఉత్తరాఖండ్', hi: 'उत्तराखंड' }, syn: ['uttarakhand', 'uttaranchal', 'उत्तराखंड', 'उत्तराखण्ड'] },
    { id: 'wb', label: { en: 'West Bengal', te: 'పశ్చిమ బెంగాల్', hi: 'पश्चिम बंगाल' }, syn: ['west bengal', 'bengal', 'wb', 'पश्चिम बंगाल', 'बंगाल'] },
    { id: 'an', label: { en: 'Andaman and Nicobar Islands', te: 'అండమాన్ మరియు నికోబార్ దీవులు', hi: 'अंडमान और निकोबार द्वीप समूह' }, syn: ['andaman and nicobar islands', 'andaman nicobar', 'andaman', 'अंडमान', 'अंडमान और निकोबार'] },
    { id: 'ch', label: { en: 'Chandigarh', te: 'చండీగఢ్', hi: 'चंडीगढ़' }, syn: ['chandigarh', 'चंडीगढ़', 'चंडीगढ'] },
    { id: 'dd', label: { en: 'Dadra and Nagar Haveli and Daman and Diu', te: 'దాద్రా మరియు నగర్ హవేలీ మరియు దమన్ మరియు దీవ్', hi: 'दादरा और नगर हवेली और दमन और दीव' }, syn: ['dadra and nagar haveli', 'daman and diu', 'daman', 'diu', 'दमन', 'दीव', 'दादरा'] },
    { id: 'dl', label: { en: 'Delhi', te: 'ఢిల్లీ', hi: 'दिल्ली' }, syn: ['delhi', 'new delhi', 'nct of delhi', 'दिल्ली'] },
    { id: 'jk', label: { en: 'Jammu and Kashmir', te: 'జమ్మూ మరియు కాశ్మీర్', hi: 'जम्मू और कश्मीर' }, syn: ['jammu and kashmir', 'jammu', 'kashmir', 'j&k', 'जम्मू', 'कश्मीर', 'जम्मू और कश्मीर'] },
    { id: 'la', label: { en: 'Ladakh', te: 'లడఖ్', hi: 'लद्दाख' }, syn: ['ladakh', 'लद्दाख'] },
    { id: 'ld', label: { en: 'Lakshadweep', te: 'లక్షద్వీప్', hi: 'लक्षद्वीप' }, syn: ['lakshadweep', 'लक्षद्वीप'] },
    { id: 'py', label: { en: 'Puducherry', te: 'పుదుచ్చేరి', hi: 'पुडुचेरी' }, syn: ['puducherry', 'pondicherry', 'pondy', 'पुडुचेरी', 'पुदुचेरी'] }
  ];
  // PLACEHOLDER, NOT A VERIFIED FORMAT. The real income-certificate number differs between
  // state portals. VERIFY it on the official AP / Telangana portal, then change min/max here.
  // For a number that contains letters, set pattern to a RegExp instead of null.
  const INCOME_CERT = { min: 6, max: 10, pattern: null };
  INCOME_CERT.valid = INCOME_CERT.pattern ||
    new RegExp('^\\d{' + INCOME_CERT.min + ',' + INCOME_CERT.max + '}$');

  const STEPS = [
    {
      id: 'level', type: 'choice',
      label: tr('Studies completed', 'పూర్తి చేసిన చదువు', 'पूरी की हुई पढ़ाई'),
      q: tr('What have you studied so far? For example 10th, Inter or Diploma.', 'మీరు ఇప్పటివరకు ఏం చదువుకున్నారు? ఉదాహరణకు 10th, ఇంటర్ లేదా డిప్లొమా.', 'आपने अब तक क्या पढ़ा है? जैसे 10वीं, इंटर या डिप्लोमा।'),
      ex: tr('"10th", "Inter" or "Diploma"', '"పదో తరగతి", "ఇంటర్" లేదా "డిప్లొమా"', '"दसवीं", "इंटर" या "डिप्लोमा"'),
      options: [
        { id: 'tenth', label: tr('10th class', 'పదో తరగతి', 'दसवीं'),
          syn: ['10', '10th', 'tenth', 'tenth class', 'ssc', 'పదో తరగతి', 'పదవ తరగతి', 'టెన్త్', 'दसवीं', 'दसवी', '10वीं'] },
        { id: 'inter', label: tr('Inter / 12th', 'ఇంటర్ / 12వ తరగతి', 'इंटर / बारहवीं'),
          syn: ['12', '12th', 'twelfth', 'inter', 'intermediate', 'plus two', 'ఇంటర్', 'ఇంటర్మీడియట్', 'इंटर', 'इंटरमीडिएट', 'बारहवीं', '12वीं'] },
        { id: 'diploma', label: tr('Diploma', 'డిప్లొమా', 'डिप्लोमा'),
          syn: ['diploma', 'polytechnic', 'డిప్లొమా', 'డిప్లోమా', 'डिप्लोमा', 'पॉलिटेक्निक'] }
      ]
    },
    {
      id: 'interest', type: 'choice',
      label: tr('Wants to study', 'చదవాలనుకునేది', 'आगे पढ़ना चाहते हैं'),
      q: tr('What do you want to study next?', 'తర్వాత ఏం చదవాలనుకుంటున్నారు?', 'आगे क्या पढ़ना चाहते हैं?'),
      ex: tr('"Engineering", "Nursing", "Degree" or "ITI"', '"ఇంజనీరింగ్", "నర్సింగ్", "డిగ్రీ" లేదా "ఐటీఐ"', '"इंजीनियरिंग", "नर्सिंग", "डिग्री" या "आईटीआई"'),
      options: [
        { id: 'engineering', label: tr('Engineering / Technology', 'ఇంజనీరింగ్ / టెక్నాలజీ', 'इंजीनियरिंग / टेक्नोलॉजी'),
          syn: ['engineering', 'engineer', 'btech', 'b tech', 'technology', 'computer', 'ఇంజనీరింగ్', 'బీటెక్', 'టెక్నాలజీ', 'इंजीनियरिंग', 'बीटेक', 'टेक्नोलॉजी'] },
        { id: 'medical', label: tr('Medical / Nursing', 'మెడికల్ / నర్సింగ్', 'मेडिकल / नर्सिंग'),
          syn: ['medical', 'nursing', 'nurse', 'doctor', 'pharmacy', 'mbbs', 'health', 'మెడికల్', 'నర్సింగ్', 'డాక్టర్', 'फार्मेसी', 'मेडिकल', 'नर्सिंग', 'डॉक्टर'] },
        { id: 'degree', label: tr('Degree (Arts / Science / Commerce)', 'డిగ్రీ (ఆర్ట్స్ / సైన్స్ / కామర్స్)', 'डिग्री (आर्ट्स / साइंस / कॉमर्स)'),
          syn: ['degree', 'arts', 'science', 'commerce', 'bsc', 'ba', 'bcom', 'డిగ్రీ', 'ఆర్ట్స్', 'సైన్స్', 'కామర్స్', 'डिग्री', 'आर्ट्स', 'साइंस', 'कॉमर्स'] },
        { id: 'skill', label: tr('ITI / Skill training', 'ఐటీఐ / స్కిల్ ట్రైనింగ్', 'आईटीआई / स्किल ट्रेनिंग'),
          syn: ['iti', 'skill', 'trade', 'electrician', 'fitter', 'ఐటీఐ', 'ఐటిఐ', 'స్కిల్', 'आईटीआई', 'स्किल'] }
      ]
    },
    {
      id: 'state', type: 'choice',
      label: tr('State', 'రాష్ట్రం', 'राज्य'),
      q: tr('Which state do you live in?', 'మీరు ఏ రాష్ట్రంలో ఉంటారు?', 'आप किस राज्य में रहते हैं?'),
      ex: tr('"Telangana" or "Uttar Pradesh"', '"తెలంగాణ" లేదా "ఉత్తరప్రదేశ్"', '"तेलंगाना" या "उत्तर प्रदेश"'),
      options: STATE_LIST.concat([{ id: 'other', label: tr('Not in the list: say or type it', 'జాబితాలో లేదు: చెప్పండి లేదా టైప్ చేయండి', 'सूची में नहीं: बोलिए या लिखिए'), syn: ['other'] }]),
    },
    {
      id: 'category', type: 'choice',
      label: tr('Category', 'కేటగిరీ', 'श्रेणी'),
      q: tr('Which category are you? This decides which scholarships fit.',
        'మీ కేటగిరీ ఏది? దీన్ని బట్టి స్కాలర్‌షిప్‌లు నిర్ణయమవుతాయి.',
        'आपकी श्रेणी क्या है? इसी से स्कॉलरशिप तय होती है।'),
      ex: tr('"OC", "BC", "SC" or "ST"', '"ఓసీ", "బీసీ", "ఎస్సీ" లేదా "ఎస్టీ"', '"जनरल", "बीसी", "एससी" या "एसटी"'),
      options: [
        { id: 'oc', label: tr('OC / General', 'ఓసీ / జనరల్', 'ओसी / जनरल'),
          syn: ['oc', 'general', 'open', 'ఓసీ', 'ఓసి', 'జనరల్', 'ओसी', 'जनरल', 'सामान्य', 'अनारक्षित', 'ओ सी'] },
        { id: 'bc', label: tr('BC', 'బీసీ', 'बीसी'),
          syn: ['bc', 'obc', 'backward', 'బీసీ', 'బిసి', 'बीसी', 'पिछड़ा', 'पिछड़ा वर्ग', 'बी सी', 'अन्य पिछड़ा वर्ग'] },
        { id: 'sc', label: tr('SC', 'ఎస్సీ', 'एससी'),
          syn: ['sc', 'scheduled caste', 'ఎస్సీ', 'ఎస్ సి', 'एससी', 'एस सी', 'अनुसूचित जाति'] },
        { id: 'st', label: tr('ST', 'ఎస్టీ', 'एसटी'),
          syn: ['st', 'scheduled tribe', 'ఎస్టీ', 'ఎస్ టి', 'एसटी', 'एस टी', 'अनुसूचित जनजाति'] }
      ]
    },
    {
      id: 'income', type: 'amount',
      label: tr('Family income per year', 'కుటుంబ వార్షిక ఆదాయం', 'परिवार की सालाना आमदनी'),
      q: tr('What is your family income in one year?', 'మీ కుటుంబ వార్షిక ఆదాయం ఎంత?', 'आपके परिवार की सालाना आमदनी कितनी है?'),
      ex: tr('"2 lakh"', '"2 లక్షలు"', '"2 लाख"')
    },
    {
      // options are built from the matching scholarships
      id: 'pick', type: 'choice',
      label: tr('Scholarship', 'స్కాలర్‌షిప్', 'स्कॉलरशिप'),
      q: tr('Which scholarship do you want to apply for?', 'ఏ స్కాలర్‌షిప్‌కు దరఖాస్తు చేయాలనుకుంటున్నారు?', 'किस स्कॉलरशिप के लिए आवेदन करना है?'),
      ex: tr('"one" or "two"', '"ఒకటి" లేదా "రెండు"', '"एक" या "दो"'),
      options: (answers) => matchScholarships(answers).map((s, i) => ({
        id: s.id, label: s.name, syn: [String(i + 1)].concat(L.DIGIT_WORDS[i + 1] || [], ORDINALS[i] || [], keysOf(s.id))
      }))
    },
    {
      id: 'name', type: 'text',
      label: tr('Full name', 'పూర్తి పేరు', 'पूरा नाम'),
      q: tr('Say your full name, as on your certificates.', 'మీ పూర్తి పేరు చెప్పండి, సర్టిఫికెట్‌లో ఉన్నట్లు.', 'अपना पूरा नाम बोलिए, जैसा सर्टिफ़िकेट में है।'),
      ex: tr('"Ravi Kumar Reddy"', '"రవి కుమార్ రెడ్డి"', '"रवि कुमार रेड्डी"')
    },
    {
      id: 'mobile', type: 'digits', min: 10, max: 10, group: 5, valid: /^[6-9]\d{9}$/,
      label: tr('Mobile number', 'మొబైల్ నంబర్', 'मोबाइल नंबर'),
      q: tr('Say your 10-digit mobile number, digit by digit.', 'మీ 10 అంకెల మొబైల్ నంబర్ ఒక్కో అంకె చెప్పండి.', 'अपना 10 अंकों का मोबाइल नंबर एक-एक अंक बोलिए।'),
      ex: tr('"9 8 4 8 0 1 2 3 4 5"', '"9 8 4 8 0 1 2 3 4 5"', '"9 8 4 8 0 1 2 3 4 5"')
    },
    {
      id: 'aadhaar', type: 'digits', min: 12, max: 12, group: 4, valid: /^[2-9]\d{11}$/,
      label: tr('Aadhaar number', 'ఆధార్ నంబర్', 'आधार नंबर'),
      q: tr('Say your 12-digit Aadhaar number, digit by digit.', 'మీ 12 అంకెల ఆధార్ నంబర్ ఒక్కో అంకె చెప్పండి.', 'अपना 12 अंकों का आधार नंबर एक-एक अंक बोलिए।'),
      ex: tr('"2 3 4 5 6 7 8 9 0 1 2 3"', '"2 3 4 5 6 7 8 9 0 1 2 3"', '"2 3 4 5 6 7 8 9 0 1 2 3"')
    },
    {
      id: 'cert', type: 'digits', min: INCOME_CERT.min, max: INCOME_CERT.max, group: 5, valid: INCOME_CERT.valid,
      label: tr('Income certificate no.', 'ఆదాయ ధృవీకరణ పత్రం నం.', 'आय प्रमाणपत्र नं.'),
      q: tr('Say your income certificate number, digit by digit. For testing, any 6 to 10 digits.',
        'మీ ఆదాయ ధృవీకరణ పత్రం నంబర్ ఒక్కో అంకె చెప్పండి.',
        'अपना आय प्रमाणपत्र नंबर एक-एक अंक बोलिए। परीक्षण के लिए 6 से 10 अंक कोई भी।'),
      ex: tr('"1 2 3 4 5 6"', '"1 2 3 4 5 6"', '"1 2 3 4 5 6"')
    },
    {
      id: 'bank', type: 'digits', min: 9, max: 18, group: 4, valid: /^\d{9,18}$/,
      label: tr('Bank account number', 'బ్యాంక్ ఖాతా నంబర్', 'बैंक खाता नंबर'),
      q: tr('Say your bank account number, digit by digit.', 'మీ బ్యాంక్ ఖాతా నంబర్ ఒక్కో అంకె చెప్పండి.', 'अपना बैंक खाता नंबर एक-एक अंक बोलिए।'),
      ex: tr('"1 2 3 4 5 6 7 8 9 0 1"', '"1 2 3 4 5 6 7 8 9 0 1"', '"1 2 3 4 5 6 7 8 9 0 1"')
    }
  ];

  // Extra everyday words, spellings and romanised forms, so the student need not say the exact label.
  const EXTRA = {
    level: {
      tenth: ['pathi', 'pathi tharagathi', 'ten pass', 'tenth pass', 'ten', '10 pass', '10 class', 'x class',
        'sslc', 'matric', 'matriculation', 'dasavi', 'dasvi', 'dasva', 'dasaviki', 'పది', 'పదవ', '10వ', 'పదో',
        'దసవ', 'दसवी', 'दसवाँ', 'दसवा', '10वी'],
      inter: ['inter 1st year', 'inter second year', 'intermediate', 'plus 2', 'plus two', '+2', 'twelve', '12 class',
        'interu', 'ఇంటరు', 'ఇంటర్ పాస్', 'ఇంటర్ పూర్తి', 'बारहवीं पास', 'बारवी', 'barahvi', 'barvi', '12వ', '12వీ'],
      diploma: ['poly', 'polytech', 'diploma pass', 'diplomo', 'డిప్లమో', 'డిప్లోమో', 'డిప్లమా', 'డిప్లోమా కోర్సు']
    },
    interest: {
      engineering: ['eng', 'engg', 'engineering course', 'cse', 'ece', 'eee', 'mech', 'civil', 'b tech', 'iit',
        'ఇంజినీరింగ్', 'ఇంజనీర్', 'इंजिनियरिंग', 'इंजीनियर', 'इंजीनियरिंग कोर्स'],
      medical: ['nurse', 'nursing course', 'pharma', 'pharmacy course', 'medicine', 'hospital', 'paramedical',
        'నర్స్', 'మెడిసిన్', 'मेडिसिन', 'फार्मा', 'नर्स'],
      degree: ['degree course', 'ba degree', 'bsc', 'b sc', 'bcom', 'b com', 'commerce course', 'arts course',
        'science course', 'డిగ్రీ కోర్సు', 'డిగ్రి', 'बीए', 'बी.कॉम', 'डिग्री कोर्स'],
      skill: ['iti course', 'industrial training', 'vocational', 'trade course', 'welding', 'welder', 'tailoring',
        'computer course', 'ఐటిఐ కోర్సు', 'ఐటీఐ కోర్స్', 'స్కిల్ కోర్సు', 'वोकेशनल', 'आईटीआई कोर्स']
    },
    state: {
      ap: ['andhra', 'ap state', 'andra pradesh', 'andhra pardesh', 'andhrapradesh', 'andhra state',
        'ఆంధ్ర ప్రదేశ్', 'ఏపి', 'आंध्र'],
      ts: ['telangana state', 'telengana', 'telangna', 'telagana', 'tg', 'తెలంగాణా', 'తెలంగాణ రాష్ట్రం', 'तेलंगाना राज्य']
    },
    category: {
      oc: ['open category', 'general category', 'general', 'ఓపెన్', 'ओपन', 'जनरल'],
      bc: ['bc a', 'bc b', 'bc c', 'bc d', 'bc e', 'other backward class', 'backward class', 'బ్యాక్‌వర్డ్', 'बैकवर्ड'],
      sc: ['sc category', 'schedule caste', 'scheduled caste', 'dalit', 'దళిత', 'दलित'],
      st: ['tribal', 'adivasi', 'girijan', 'గిరిజన', 'ఆదివాసీ', 'आदिवासी']
    }
  };
  STEPS.forEach((st) => {
    if (!Array.isArray(st.options)) return;
    st.options.forEach((o) => {
      const add = (EXTRA[st.id] || {})[o.id];
      if (add) o.syn = o.syn.concat(add);
    });
  });

  // ---------- SAMPLE courses (links are site home pages; verify there) ----------
  const COURSES = [
    { id: 'c1', level: ['tenth'], interest: ['engineering'],
      name: tr('Polytechnic Diploma (3 years)', 'పాలిటెక్నిక్ డిప్లొమా (3 సంవత్సరాలు)', 'पॉलिटेक्निक डिप्लोमा (3 साल)'),
      info: tr('Admission through POLYCET', 'POLYCET ద్వారా ప్రవేశం', 'POLYCET से प्रवेश'),
      link: { ap: 'https://polycetap.nic.in', ts: 'https://sbtet.telangana.gov.in', any: 'https://www.aicte-india.org' } },
    { id: 'c2', level: ['tenth', 'inter'], interest: ['skill'],
      name: tr('ITI trade courses (1-2 years)', 'ఐటీఐ ట్రేడ్ కోర్సులు (1-2 సంవత్సరాలు)', 'आईटीआई ट्रेड कोर्स (1-2 साल)'),
      info: tr('Electrician, fitter, welder and more', 'ఎలక్ట్రీషియన్, ఫిట్టర్, వెల్డర్ మొదలైనవి', 'इलेक्ट्रीशियन, फिटर, वेल्डर आदि'),
      link: { any: 'https://dgt.gov.in' } },
    { id: 'c3', level: ['tenth'], interest: ['medical', 'degree'],
      name: tr('Intermediate (BiPC / MPC / MEC / CEC)', 'ఇంటర్మీడియట్ (BiPC / MPC / MEC / CEC)', 'इंटरमीडिएट (BiPC / MPC / MEC / CEC)'),
      info: tr('2 years, then degree or professional courses', '2 సంవత్సరాలు, తర్వాత డిగ్రీ లేదా ప్రొఫెషనల్ కోర్సులు', '2 साल, फिर डिग्री या प्रोफेशनल कोर्स'),
      link: { ap: 'https://bie.ap.gov.in', ts: 'https://tgbie.cgg.gov.in', any: 'https://www.education.gov.in' } },
    { id: 'c4', level: ['inter'], interest: ['engineering'],
      name: tr('B.Tech (4 years)', 'బీటెక్ (4 సంవత్సరాలు)', 'बीटेक (4 साल)'),
      info: tr('Admission through EAPCET', 'EAPCET ద్వారా ప్రవేశం', 'EAPCET से प्रवेश'),
      link: { ap: 'https://cets.apsche.ap.gov.in', ts: 'https://eapcet.tgche.ac.in', any: 'https://www.aicte-india.org' } },
    { id: 'c5', level: ['inter'], interest: ['medical'],
      name: tr('B.Sc Nursing / B.Pharmacy / Paramedical', 'బి.ఎస్సీ నర్సింగ్ / బి.ఫార్మసీ / పారామెడికల్', 'बी.एससी नर्सिंग / बी.फार्मेसी / पैरामेडिकल'),
      info: tr('3-4 years, entrance exam needed', '3-4 సంవత్సరాలు, ప్రవేశ పరీక్ష అవసరం', '3-4 साल, प्रवेश परीक्षा ज़रूरी'),
      link: { ap: 'https://cets.apsche.ap.gov.in', ts: 'https://knruhs.telangana.gov.in', any: 'https://www.education.gov.in' } },
    { id: 'c6', level: ['inter'], interest: ['degree'],
      name: tr('Degree: BA / B.Sc / B.Com (3 years)', 'డిగ్రీ: BA / B.Sc / B.Com (3 సంవత్సరాలు)', 'डिग्री: BA / B.Sc / B.Com (3 साल)'),
      info: tr('Online degree admissions', 'ఆన్‌లైన్ డిగ్రీ ప్రవేశాలు', 'ऑनलाइन डिग्री प्रवेश'),
      link: { ap: 'https://www.apsche.ap.gov.in', ts: 'https://dost.cgg.gov.in', any: 'https://www.ugc.gov.in' } },
    { id: 'c7', level: ['inter', 'diploma'], interest: ['skill'],
      name: tr('Short skill certificate courses', 'షార్ట్ స్కిల్ సర్టిఫికెట్ కోర్సులు', 'शॉर्ट स्किल सर्टिफिकेट कोर्स'),
      info: tr('A few weeks to 6 months', 'కొన్ని వారాల నుండి 6 నెలలు', 'कुछ हफ्तों से 6 महीने'),
      link: { any: 'https://www.skillindiadigital.gov.in' } },
    { id: 'c8', level: ['diploma'], interest: ['engineering'],
      name: tr('B.Tech lateral entry (3 years)', 'బీటెక్ లేటరల్ ఎంట్రీ (3 సంవత్సరాలు)', 'बीटेक लेटरल एंट्री (3 साल)'),
      info: tr('Direct second-year entry through ECET', 'ECET ద్వారా నేరుగా రెండో సంవత్సరంలో ప్రవేశం', 'ECET से सीधे दूसरे साल में प्रवेश'),
      link: { ap: 'https://cets.apsche.ap.gov.in', ts: 'https://ecet.tgche.ac.in', any: 'https://www.aicte-india.org' } },
    { id: 'c9', level: ['diploma'], interest: ['medical', 'degree'],
      name: tr('Degree or allied-health bridge courses', 'డిగ్రీ లేదా అలైడ్ హెల్త్ బ్రిడ్జ్ కోర్సులు', 'डिग्री या अलाइड हेल्थ ब्रिज कोर्स'),
      info: tr('Ask your college about eligibility', 'అర్హత గురించి మీ కాలేజీని అడగండి', 'पात्रता के बारे में अपने कॉलेज से पूछिए'),
      link: { ap: 'https://www.apsche.ap.gov.in', ts: 'https://dost.cgg.gov.in', any: 'https://www.ugc.gov.in' } }
  ];

  // ---------- SAMPLE scholarships ----------
  const ALL = ['oc', 'bc', 'sc', 'st'];
  const SCHOLARSHIPS = [
    { id: 's1', levels: ['tenth', 'inter', 'diploma'], categories: ['sc', 'st', 'bc'], interests: null, maxIncome: 250000,
      name: tr('Post-Matric Scholarship for SC / ST / BC (sample)', 'SC / ST / BC పోస్ట్-మెట్రిక్ స్కాలర్‌షిప్ (నమూనా)', 'SC / ST / BC पोस्ट-मैट्रिक स्कॉलरशिप (नमूना)'),
      info: tr('Tuition fee and a yearly allowance', 'ట్యూషన్ ఫీజు మరియు వార్షిక భత్యం', 'ट्यूशन फीस और सालाना भत्ता'),
      link: { ap: 'https://jnanabhumi.ap.gov.in', ts: 'https://telanganaepass.cgg.gov.in' } },
    { id: 's2', levels: ['inter', 'diploma'], categories: ALL, interests: null, maxIncome: 800000,
      name: tr('Central Merit Scholarship (sample)', 'కేంద్ర మెరిట్ స్కాలర్‌షిప్ (నమూనా)', 'केंद्रीय मेरिट स्कॉलरशिप (नमूना)'),
      info: tr('For students with good marks', 'మంచి మార్కులు ఉన్న విద్యార్థులకు', 'अच्छे अंक वाले छात्रों के लिए'),
      link: { any: 'https://scholarships.gov.in' } },
    { id: 's3', levels: ['inter', 'diploma'], categories: ALL, interests: ['engineering', 'medical'], maxIncome: 250000,
      name: tr('Fee Reimbursement for Professional Courses (sample)', 'ప్రొఫెషనల్ కోర్సుల ఫీజు రీయింబర్స్‌మెంట్ (నమూనా)', 'प्रोफेशनल कोर्स फीस रीइम्बर्समेंट (नमूना)'),
      info: tr('Course fee paid for eligible students', 'అర్హులైన విద్యార్థులకు కోర్సు ఫీజు చెల్లింపు', 'पात्र छात्रों की कोर्स फीस का भुगतान'),
      link: { ap: 'https://jnanabhumi.ap.gov.in', ts: 'https://telanganaepass.cgg.gov.in' } },
    { id: 's4', levels: ['tenth', 'inter', 'diploma'], categories: ['oc'], interests: null, maxIncome: 150000,
      name: tr('Means-based Support for OC students (sample)', 'ఓసీ విద్యార్థులకు ఆదాయ ఆధారిత సహాయం (నమూనా)', 'ओसी छात्रों के लिए आय-आधारित सहायता (नमूना)'),
      info: tr('For low-income families', 'తక్కువ ఆదాయ కుటుంబాల కోసం', 'कम आय वाले परिवारों के लिए'),
      link: { any: 'https://scholarships.gov.in' } },
    { id: 's5', levels: ['tenth', 'inter', 'diploma'], categories: ALL, interests: ['skill'], maxIncome: 300000,
      name: tr('Skill Training Stipend (sample)', 'స్కిల్ ట్రైనింగ్ స్టైపెండ్ (నమూనా)', 'स्किल ट्रेनिंग स्टाइपेंड (नमूना)'),
      info: tr('Small monthly stipend during training', 'శిక్షణ సమయంలో చిన్న నెలవారీ స్టైపెండ్', 'ट्रेनिंग के दौरान छोटा मासिक स्टाइपेंड'),
      link: { any: 'https://www.skillindiadigital.gov.in' } }
  ];

  function matchCourses(a) {
    const exact = COURSES.filter((c) => c.level.includes(a.level) && c.interest.includes(a.interest));
    return exact.length ? exact : COURSES.filter((c) => c.level.includes(a.level)).slice(0, 3);
  }
  function matchScholarships(a) {
    return SCHOLARSHIPS.filter((s) =>
      s.levels.includes(a.level) &&
      s.categories.includes(a.category) &&
      (!s.interests || s.interests.includes(a.interest)) &&
      typeof a.income === 'number' && a.income <= s.maxIncome);
  }
  const NATIONAL_LINK = 'https://scholarships.gov.in/';
  const COURSE_HOME = 'https://www.education.gov.in';
  function linkFor(item, st) {
    const direct = item.link[st] || item.link.any;
    if (direct) return direct;
    // A course must never fall back to the scholarship portal.
    return Array.isArray(item.interest) ? COURSE_HOME : NATIONAL_LINK;
  }
  // The "no scholarship match" screen still shows these courses and a Back button.
  function noMatchPlan(a) { return { courses: matchCourses(a) }; }

  SCHOLARSHIPS.forEach((x) => { x.keys = keysOf(x.id); });

  const api = { STEPS, COURSES, SCHOLARSHIPS, INCOME_CERT, matchCourses, matchScholarships, noMatchPlan, linkFor, tr };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HaqData = api;
})(typeof window !== 'undefined' ? window : globalThis);
