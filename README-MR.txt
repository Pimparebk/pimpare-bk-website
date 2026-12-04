PIM PARE BK. WEBSITE STARTER
=============================

ही सुरुवातीची वेबसाइट फाइल्स आहेत. ही अजून पूर्ण/प्रकाशित वेबसाइट नाही.
प्रकाशित करण्यापूर्वी Supabase जोडणे, डेटाबेसमधील कॉलम तपासणे,
RLS/Storage सुरक्षा तपासणे आणि प्रत्यक्ष चाचणी करणे आवश्यक आहे.

फाइल्स
------
index.html   : मराठी वेबसाइटचे मुख्य पान
styles.css   : वेबसाइटची रचना व रंग
app.js       : Supabase जोडणी, सूचना व Admin लॉगिनची प्राथमिक सोय

GitHub वर अपलोड
---------------
1. ZIP फाइल Extract All करा.
2. तयार झालेल्या फोल्डरमध्ये जा.
3. index.html, styles.css, app.js आणि README-MR.txt या फाइल्स निवडा.
4. GitHub Repository > Add file > Upload files मध्ये या फाइल्स ड्रॅग/निवडा.
5. Commit changes करा.

Supabase जोडणी
--------------
1. Supabase Dashboard > Project Settings > API उघडा.
2. Project URL आणि anon/public key घ्या.
3. app.js मधील SUPABASE_URL आणि SUPABASE_ANON_KEY मध्ये भरा.
4. service_role/secret key कधीही वेबसाइटमध्ये, GitHub मध्ये किंवा सार्वजनिक ठिकाणी ठेवू नका.

महत्त्वाची तڪniki નોંધ
--------------------
- app.js मध्ये notices टेबलचे title, content, created_at आणि created_by
  कॉलम वापरले आहेत. तुमच्या विद्यमान डेटाबेसमधील कॉलम नावे वेगळी असू शकतात.
  अशा वेळी कोड/डेटाबेस जुळवून घेणे आवश्यक आहे.
- Admin login फक्त profiles.role = 'admin' असल्यास पुढे जाऊ देतो.
- Citizen complaint form, private photo preview, पूर्ण Admin CMS,
  gallery upload, events/news/works management आणि recovery/MFA अद्याप जोडलेले नाहीत.
- सार्वजनिक वेबसाइट सुरू करण्यापूर्वी सुरक्षा धोरणे अनुभवी व्यक्तीकडून तपासून घ्या.
- Supabase Free plan ला वापर मर्यादा आहेत; मर्यादा ओलांडल्यास सेवा थांबू शकते.
