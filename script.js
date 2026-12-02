/* ALMEDICALL — comportement (i18n FR/EN/AR, thème, séjour) */
(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const ic=(n,c='i')=>`<svg class="${c}"><use href="#${n}"/></svg>`;
const arrow=()=>ic('arrow','i dir');
const bigIc=n=>`<span class="ic">${ic(n)}</span>`;
const LANGS=['fr','en','ar'];let LI=0;
const L=x=>x[LI];
const eur=n=>`<bdi class="n">${n} €</bdi>`;

/* ================= Traductions [fr, en, ar] ================= */
const T={
a_menu:['Ouvrir le menu','Open menu','فتح القائمة'],
a_nav:['Navigation principale','Main navigation','التنقل الرئيسي'],
a_lang:['Langue','Language','اللغة'],
a_theme:['Changer de thème','Switch theme','تبديل المظهر'],
a_filter:['Filtrer les conseils par thème','Filter advice by topic','تصفية النصائح حسب الموضوع'],
n_home:['Accueil','Home','الرئيسية'],n_care:['Soins','Treatments','العلاجات'],n_stays:['Séjours','Stays','الإقامة'],n_about:['À propos','About','من نحن'],n_faq:['FAQ','FAQ','الأسئلة الشائعة'],n_contact:['Contact','Contact','اتصل بنا'],
cta:['Réservez en ligne','Book online','احجز عبر الإنترنت'],
h1:["Soignez-vous en Algérie. On s'occupe du reste.",'Get treated in Algeria. We take care of the rest.','عالج نفسك في الجزائر. ونحن نتكفل بالباقي.'],
h_sub:["Implants, yeux, IRM, bilans de santé : choisissez votre soin. Nous réservons la clinique vérifiée, l'hôtel et le chauffeur. Devis détaillé sous 48 h, prix des soins et frais de service affichés séparément.",
 'Implants, eyes, MRI, health check-ups: choose your treatment. We book the vetted clinic, the hotel and the driver. Itemised quote within 48 h, with treatment prices and service fees shown separately.',
 'زراعة الأسنان، العيون، الرنين المغناطيسي، الفحوص الصحية: اختر علاجك. نحجز لك العيادة الموثوقة والفندق والسائق. عرض سعر مفصّل خلال 48 ساعة، مع بيان ثمن العلاج ورسوم الخدمة كلًّا على حدة.'],
h_see:['Voir les soins','See treatments','اطّلع على العلاجات'],
st_title:['Votre séjour à Alger','Your stay in Algiers','إقامتك في الجزائر العاصمة'],
st_sub:['Implant dentaire · 6 nuits','Dental implant · 6 nights','زراعة الأسنان · 6 ليالٍ'],
st_ex:['Exemple','Example','مثال'],
st1b:['Dossier envoyé','File sent','تم إرسال الملف'],st1s:['Radio et ordonnance transmises, sans engagement','X-ray and prescription sent, no commitment','أُرسلت الأشعة والوصفة، دون أي التزام'],
st2b:['Devis validé par le praticien','Quote approved by the practitioner','عرض سعر معتمد من الطبيب'],st2s:['Centre Dentaire Safir, réponse sous 48 h','Safir Dental Centre, reply within 48 h','مركز صفير لطب الأسنان، الرد خلال 48 ساعة'],
st3b:["Chauffeur à l'aéroport",'Driver at the airport','سائق في المطار'],st3s:["Yacine vous attend à l'arrivée, quelle que soit l'heure du vol",'Yacine waits for you on arrival, whatever the flight time','ياسين في انتظارك عند الوصول، أيًا كان موعد الرحلة'],
st4b:["Pose de l'implant",'Implant placement','زرع السن'],st4s:['Sous anesthésie locale, contrôle avant le départ','Under local anaesthesia, check-up before you leave','تحت التخدير الموضعي، مع فحص قبل المغادرة'],
st5b:['Suivi par vidéo','Video follow-up','متابعة عبر الفيديو'],st5s:['Compte rendu et ordonnance dans votre espace','Report and prescription in your account','التقرير والوصفة في حسابك'],
st_f1:['Acompte de 20 % en séquestre','20% deposit held in escrow','عربون 20% محفوظ في حساب ضمان'],st_f2:['Versé après le premier soin','Released after the first treatment','يُدفع بعد أول علاج'],
partners_l:['Cliniques partenaires','Partner clinics','العيادات الشريكة'],
care_k:['Nos soins','Our treatments','علاجاتنا'],
care_h:['Sept soins, des cliniques choisies pour chacun','Seven treatments, clinics chosen for each','سبعة علاجات، وعيادات مختارة لكل منها'],
care_p:["Chaque soin est réalisé par un praticien diplômé d'une clinique agréée, visitée par notre équipe. Vous voyez d'avance quelles cliniques le proposent.",'Each treatment is performed by a qualified practitioner at an accredited clinic our team has visited. You see in advance which clinics offer it.','يجريه طبيب حاصل على شهادة في عيادة معتمدة زارها فريقنا. وترى مسبقًا العيادات التي تقدّمه.'],
offered:['Proposé par','Offered by','تقدّمه'],build:['Composer ce séjour','Build this stay','صمّم هذه الإقامة'],
adv_k:['Conseils santé','Health advice','نصائح صحية'],adv_h:['Des guides pour préparer votre séjour','Guides to prepare your stay','أدلة لتحضير إقامتك'],adv_p:['Chaque article répond à une question que nos patients nous posent.','Each article answers a question our patients ask us.','كل مقال يجيب عن سؤال يطرحه علينا مرضانا.'],
read:['Lire le guide','Read the guide','اقرأ الدليل'],
stays_k:['Séjours','Stays','الإقامة'],stays_h:['Composez votre séjour, étape par étape','Build your stay, step by step','صمّم إقامتك خطوة بخطوة'],
stays_p:["Choisissez un soin : les cliniques, hôtels et chauffeurs proposés s'adaptent. L'hôtel et le chauffeur sont des options, vous pouvez loger en famille.",'Choose a treatment and the clinics, hotels and drivers adapt. Hotel and driver are optional; you can stay with family.','اختر علاجًا فتتكيّف العيادات والفنادق والسائقون المقترحون. الفندق والسائق اختياريان، ويمكنك الإقامة عند عائلتك.'],
s1:['1. Votre soin','1. Your treatment','1 · علاجك'],s1p:["Le séjour conseillé s'ajuste au soin choisi.",'The suggested stay adjusts to the treatment.','تتكيّف مدة الإقامة المقترحة مع العلاج المختار.'],
s2:['2. Votre clinique','2. Your clinic','2 · عيادتك'],s2p:['Seules les cliniques qui proposent ce soin apparaissent.','Only clinics offering this treatment appear.','تظهر فقط العيادات التي تقدّم هذا العلاج.'],
s3:['3. Votre hôtel','3. Your hotel','3 · فندقك'],opt:['option','optional','اختياري'],s3p:['Choisis près de la clinique pour limiter les trajets.','Chosen near the clinic to limit travel.','مختارة قرب العيادة لتقليل التنقل.'],
sw_h:['Réserver un hôtel partenaire','Book a partner hotel','حجز فندق شريك'],
s4:['4. Votre chauffeur','4. Your driver','4 · سائقك'],s4p:['Un chauffeur de la ville de votre clinique, joignable pendant tout le séjour.',"A driver from your clinic's city, reachable throughout your stay.",'سائق من مدينة عيادتك، يمكن التواصل معه طوال الإقامة.'],
sw_v:['Réserver un chauffeur','Book a driver','حجز سائق'],
hotel_off:["Hébergement en famille ou par vos soins. Vous ne payez que les soins et nos frais de service.",'Staying with family or arranged by you. You only pay for treatment and our service fee.','إقامة عند العائلة أو بترتيب منك. تدفع فقط ثمن العلاج ورسوم خدمتنا.'],
vtc_off:["Sans chauffeur. Vous organisez vos déplacements vers la clinique.",'No driver. You arrange your own travel to the clinic.','بدون سائق. تتولى ترتيب تنقلاتك إلى العيادة.'],
sum_h:['Votre séjour','Your stay','إقامتك'],
sum_note:['Soins et frais de service : détaillés dans votre devis. Tarifs des options indicatifs.','Treatment and service fee: itemised in your quote. Option prices are indicative.','العلاج ورسوم الخدمة: مفصّلة في عرض السعر. أسعار الخيارات تقريبية.'],
k_soin:['Soin','Treatment','العلاج'],k_clinic:['Clinique','Clinic','العيادة'],k_hotel:['Hôtel','Hotel','الفندق'],k_drv:['Chauffeur','Driver','السائق'],
fam:['Hébergement en famille','Staying with family','إقامة عند العائلة'],nodrv:['Sans chauffeur','No driver','بدون سائق'],
est_soin:['Soins et frais de service','Treatment and service fee','العلاج ورسوم الخدمة'],est_quote:['Sur devis','On quote','حسب عرض السعر'],est_tot:['Options estimées','Estimated options','الخيارات التقديرية'],
r_nohotel:['sans hôtel','no hotel','بدون فندق'],r_notrips:['aucun trajet','no trips','بدون رحلات'],
ab_k:['À propos','About','من نحن'],ab_h:['Un seul interlocuteur, de la première demande au suivi','One point of contact, from first request to follow-up','جهة اتصال واحدة، من الطلب الأول إلى المتابعة'],
ab_lead:["ALMEDICALL est une société algérienne. Nous vous mettons en relation avec des cliniques vérifiées, puis nous organisons tout autour de vos soins. Nous ne réalisons aucun acte médical : diagnostics et soins relèvent des praticiens.",
 "ALMEDICALL is an Algerian company. We connect you with vetted clinics, then arrange everything around your treatment. We perform no medical acts: diagnosis and treatment are the practitioners' responsibility.",
 'ALMEDICALL شركة جزائرية. نضعك على اتصال بعيادات تم التحقق منها، ثم ننظّم كل ما يحيط بعلاجك. نحن لا نجري أي عمل طبي: التشخيص والعلاج من مسؤولية الأطباء.'],
who1:['Diaspora','Diaspora','الجالية'],who2:['Résidents en Algérie','Residents of Algeria','المقيمون في الجزائر'],who3:["Patients d'Afrique",'Patients from Africa','مرضى من إفريقيا'],who4:["Patients d'Europe",'Patients from Europe','مرضى من أوروبا'],
sv1b:['Devis et plan de traitement','Quote and treatment plan','عرض السعر وخطة العلاج'],sv1s:['Le praticien étudie votre dossier et valide le devis sous 48 h. Soins, hôtel, chauffeur et frais de service sont indiqués séparément.','The practitioner reviews your file and approves the quote within 48 h. Treatment, hotel, driver and service fee are listed separately.','يدرس الطبيب ملفك ويعتمد عرض السعر خلال 48 ساعة. يُذكر العلاج والفندق والسائق ورسوم الخدمة كلٌّ على حدة.'],
sv2b:['Cliniques vérifiées','Vetted clinics','عيادات تم التحقق منها'],sv2s:["Agrément, visite de notre équipe, équipement, accueil en français et en arabe, avis des patients après chaque séjour.",'Accreditation, a visit from our team, equipment, reception in French and Arabic, patient reviews after each stay.','الترخيص، وزيارة فريقنا، والتجهيزات، والاستقبال بالفرنسية والعربية، وآراء المرضى بعد كل إقامة.'],
sv3b:['Hôtel près de la clinique','Hotel near the clinic','فندق قرب العيادة'],sv3s:["En option. Si vous logez en famille, le chauffeur vient vous chercher là où vous êtes.",'Optional. If you stay with family, the driver picks you up where you are.','اختياري. إذا أقمت عند عائلتك، يأتي السائق ليقلّك من مكان إقامتك.'],
sv4b:['Chauffeur privé','Private driver','سائق خاص'],sv4s:["En option. Accueil à l'aéroport à toute heure, trajets vers chaque rendez-vous, retour à l'aéroport.",'Optional. Airport pickup at any hour, trips to every appointment, return to the airport.','اختياري. استقبال في المطار في أي ساعة، وتنقل إلى كل موعد، وتوصيل إلى المطار عند العودة.'],
sv5b:['Paiement protégé','Protected payment','دفع مضمون'],sv5s:["Un acompte de 20 % reste en séquestre jusqu'à votre premier soin. Si votre visa est refusé, il vous est remboursé.",'A 20% deposit stays in escrow until your first treatment. If your visa is refused, it is refunded.','يبقى عربون 20% في حساب ضمان حتى أول علاج. وإذا رُفضت تأشيرتك يُسترد لك.'],
sv6b:['Suivi après votre retour','Follow-up after you return','متابعة بعد عودتك'],sv6s:['Compte rendu et ordonnance dans votre espace, contrôle par vidéo avec la clinique, coordinateur toujours joignable.','Report and prescription in your account, video check-up with the clinic, coordinator always reachable.','التقرير والوصفة في حسابك، وفحص عبر الفيديو مع العيادة، ومنسّق يمكن التواصل معه دائمًا.'],
how_h:['Comment ça marche','How it works','كيف تعمل الخدمة'],
hw1b:['Vous envoyez votre dossier','You send your file','ترسل ملفك'],hw1s:['Radio, photos, ordonnance ou quelques mots sur votre besoin. Gratuit et sans engagement.','X-ray, photos, prescription or a few words about your need. Free, no commitment.','أشعة أو صور أو وصفة أو بضع كلمات عن حاجتك. مجاني ودون التزام.'],
hw2b:['Vous recevez votre devis sous 48 h','You get your quote within 48 h','تتلقى عرض السعر خلال 48 ساعة'],hw2s:['Plan de traitement validé par le praticien, avec les dates proposées.','Treatment plan approved by the practitioner, with proposed dates.','خطة علاج معتمدة من الطبيب، مع المواعيد المقترحة.'],
hw3b:['Vous réservez avec un acompte','You book with a deposit','تحجز بعربون'],hw3s:['Il bloque votre créneau, votre chambre et votre chauffeur.','It secures your slot, your room and your driver.','يحجز لك الموعد والغرفة والسائق.'],
hw4b:["On vous accueille",'We welcome you','نستقبلك'],hw4s:["Chauffeur à l'aéroport, rendez-vous planifiés, un coordinateur joignable pendant votre séjour.",'Driver at the airport, appointments scheduled, a coordinator reachable throughout your stay.','سائق في المطار، ومواعيد مجدولة، ومنسّق يمكن التواصل معه طوال إقامتك.'],
hw5b:['On reste à vos côtés après','We stay with you afterwards','نبقى إلى جانبك بعد ذلك'],hw5s:['Suivi par vidéo, compte rendu dans votre espace.','Video follow-up, report in your account.','متابعة عبر الفيديو، والتقرير في حسابك.'],
how_note:["Vous payez les soins à la clinique, nos frais de service à part, et l'hôtel et le chauffeur si vous les choisissez.",'You pay for treatment at the clinic, our service fee separately, and the hotel and driver if you choose them.','تدفع العلاج للعيادة، ورسوم خدمتنا على حدة، والفندق والسائق إن اخترتهما.'],
faq_k:['FAQ','FAQ','الأسئلة الشائعة'],faq_h:["Les questions qu'on nous pose le plus",'The questions we get most','الأسئلة الأكثر تكرارًا'],faq_p:['Une autre question ? Écrivez-nous, nous répondons avec le dossier sous les yeux.','Another question? Write to us; we answer with your file in front of us.','لديك سؤال آخر؟ راسلنا، ونجيب وملفك أمامنا.'],faq_link:['Nous contacter','Contact us','تواصل معنا'],
ct_k:['Contact','Contact','اتصل بنا'],ct_h:['Parlons de votre séjour',"Let's talk about your stay",'لنتحدث عن إقامتك'],ct_p:['Envoyez-nous votre dossier ou posez votre question. Votre devis détaillé arrive sous 48 h.','Send us your file or ask your question. Your itemised quote arrives within 48 h.','أرسل لنا ملفك أو اطرح سؤالك. يصلك عرض السعر المفصّل خلال 48 ساعة.'],
mail_h:['E-mail','Email','البريد الإلكتروني'],mail_p:["Joignez radio, photos ou ordonnance. Un coordinateur vérifie que rien ne manque.",'Attach X-ray, photos or prescription. A coordinator checks nothing is missing.','أرفق الأشعة أو الصور أو الوصفة. يتحقق منسّق من اكتمال الملف.'],mail_btn:['Écrire un e-mail','Send an email','أرسل بريدًا إلكترونيًا'],
copy:['Copier','Copy','نسخ'],copied:['Copié','Copied','تم النسخ'],selected:['Sélectionné','Selected','تم التحديد'],
tel_h:['Téléphone','Phone','الهاتف'],tel_p:['Le numéro et la messagerie WhatsApp seront communiqués très prochainement.','The number and WhatsApp messaging will be announced very soon.','سيُعلَن عن الرقم وخدمة واتساب قريبًا جدًا.'],tel_tag:['Bientôt disponible','Coming soon','قريبًا'],
recap_k:['Votre sélection','Your selection','اختيارك'],recap_btn:['Modifier le séjour','Edit stay','تعديل الإقامة'],
rq_h:['Demander mon devis','Request my quote','اطلب عرض السعر'],
rq_p:['Votre sélection est transmise à la clinique, qui prépare votre devis. Vous pourrez tout modifier ensuite.','Your selection goes to the clinic, which prepares your quote. You can change anything afterwards.','يُرسَل اختيارك إلى العيادة التي تُعدّ عرض السعر. يمكنك تعديل كل شيء لاحقًا.'],
rq_name:['Nom complet','Full name','الاسم الكامل'],rq_email:['E-mail','Email','البريد الإلكتروني'],rq_phone:['Téléphone (facultatif)','Phone (optional)','الهاتف (اختياري)'],
rq_country:['Pays ou ville de départ','Country or city you travel from','بلد أو مدينة المغادرة'],rq_date:['Arrivée souhaitée (facultatif)','Preferred arrival (optional)','تاريخ الوصول المفضل (اختياري)'],
rq_msg:['Votre situation, en quelques lignes','Your situation, in a few lines','حالتك في بضعة أسطر'],rq_send:['Envoyer ma demande','Send my request','أرسل طلبي'],
rq_cons:["J'accepte que ces informations soient transmises à la clinique choisie pour établir mon devis.",'I agree that this information is shared with the chosen clinic to prepare my quote.','أوافق على إرسال هذه المعلومات إلى العيادة المختارة لإعداد عرض السعر.'],
rq_ok_h:['Demande enregistrée','Request received','تم تسجيل الطلب'],rq_new:['Nouvelle demande','New request','طلب جديد'],
rq_ok_p:['Référence {ref}. La clinique prépare votre devis détaillé. Vous le recevrez à {email} et pourrez y répondre depuis votre page de suivi.','Reference {ref}. The clinic is preparing your itemised quote. You will receive it at {email} and can reply to it from your tracking page.','المرجع {ref}. تُعدّ العيادة عرض السعر المفصّل وسيصلك على {email}، ويمكنك الرد عليه من صفحة المتابعة.'],
rq_track:['Suivre ma demande','Track my request','تتبّع طلبي'],n_track:['Suivre ma demande','Track my request','تتبّع طلبي'],
rq_err:["Impossible d'enregistrer la demande. Écrivez-nous par e-mail.",'We could not save your request. Please email us.','تعذّر حفظ الطلب. راسلنا عبر البريد الإلكتروني.'],
band_h:['Prêt à vous soigner, sans vous soucier du reste ?','Ready to get treated, without worrying about the rest?','مستعد للعلاج دون أن تقلق بشأن الباقي؟'],band_p:["Choisissez votre soin, nous organisons la clinique, l'hôtel et le chauffeur.",'Choose your treatment; we arrange the clinic, hotel and driver.','اختر علاجك، ونحن ننظّم العيادة والفندق والسائق.'],
ft_p:["Nous organisons votre séjour de soins en Algérie. Nous ne réalisons aucun acte médical : les soins sont assurés par les praticiens des cliniques partenaires.",'We organise your treatment stay in Algeria. We perform no medical acts: treatment is provided by the practitioners of our partner clinics.','ننظّم إقامتك العلاجية في الجزائر. نحن لا نجري أي عمل طبي: يقدّم العلاج أطباء العيادات الشريكة.'],
ft_nav:['Navigation','Navigation','التنقل'],ft_legal:['Informations légales','Legal','معلومات قانونية'],ft_co:['Société','Company','الشركة'],
l_cgu:["Conditions générales d'utilisation",'Terms of use','شروط الاستخدام'],l_cgv:['Conditions générales de vente','Terms of sale','شروط البيع'],l_ment:['Mentions légales','Legal notice','الإشعار القانوني'],l_priv:['Politique de confidentialité','Privacy policy','سياسة الخصوصية'],l_cook:['Gestion des cookies','Cookie settings','إعدادات ملفات تعريف الارتباط'],
c_name:['Raison sociale : [à compléter]','Company name: [to be completed]','الاسم التجاري: [يُستكمل]'],c_rc:['Registre du commerce : [à compléter]','Trade register: [to be completed]','السجل التجاري: [يُستكمل]'],c_nif:['NIF : [à compléter]','Tax ID (NIF): [to be completed]','الرقم الجبائي (NIF): [يُستكمل]'],c_addr:['Adresse : [à compléter], Algérie','Address: [to be completed], Algeria','العنوان: [يُستكمل]، الجزائر'],
copyright:['© 2026 ALMEDICALL. Tous droits réservés.','© 2026 ALMEDICALL. All rights reserved.','© 2026 ALMEDICALL. جميع الحقوق محفوظة.'],
all:['Tous','All','الكل'],
doc_title:['ALMEDICALL','ALMEDICALL','ALMEDICALL'],
doc_desc:["ALMEDICALL organise votre séjour de soins en Algérie : clinique vérifiée, hôtel et chauffeur, devis détaillé sous 48 h.",'ALMEDICALL organises your treatment stay in Algeria: vetted clinic, hotel and driver, itemised quote within 48 h.','ALMEDICALL تنظّم إقامتك العلاجية في الجزائر: عيادة موثوقة وفندق وسائق وعرض سعر مفصّل خلال 48 ساعة.']
};

/* ================= Données ================= */
const CITY={Alger:['Alger','Algiers','الجزائر العاصمة'],Oran:['Oran','Oran','وهران'],Constantine:['Constantine','Constantine','قسنطينة']};
const SOINS=[
 {id:'implant',ic:'dent',n:['Implant dentaire','Dental implant','زراعة الأسنان'],d:["Pose d'implants et couronnes céramique, d'une dent à la mâchoire complète.",'Implants and ceramic crowns, from a single tooth to a full jaw.','زرع الأسنان وتيجان السيراميك، من سنّ واحدة إلى الفك كاملًا.'],dur:['Séjour de 5 à 10 jours','Stay of 5 to 10 days','إقامة من 5 إلى 10 أيام'],nights:6},
 {id:'facettes',ic:'smile',n:['Facettes et esthétique dentaire','Veneers and cosmetic dentistry','القشور وتجميل الأسنان'],d:['Facettes céramique et blanchiment pour un sourire régulier.','Ceramic veneers and whitening for an even smile.','قشور السيراميك وتبييض الأسنان لابتسامة متناسقة.'],dur:['Séjour de 5 à 7 jours','Stay of 5 to 7 days','إقامة من 5 إلى 7 أيام'],nights:6},
 {id:'greffe',ic:'hair',n:['Greffe de cheveux','Hair transplant','زراعة الشعر'],d:['Techniques FUE et DHI, de la ligne frontale au sommet du crâne.','FUE and DHI techniques, from the hairline to the crown.','تقنيتا FUE وDHI، من خط الشعر الأمامي إلى قمة الرأس.'],dur:['Séjour de 2 à 4 jours','Stay of 2 to 4 days','إقامة من 2 إلى 4 أيام'],nights:3},
 {id:'cataracte',ic:'eye',n:['Opération de la cataracte','Cataract surgery','جراحة الساد (إعتام عدسة العين)'],d:['Chirurgie avec implant et contrôle avant votre retour.','Surgery with lens implant and a check-up before you go home.','جراحة مع زرع عدسة وفحص قبل عودتك.'],dur:['Séjour de 3 à 5 jours','Stay of 3 to 5 days','إقامة من 3 إلى 5 أيام'],nights:4},
 {id:'laser',ic:'laser',n:['Chirurgie laser des yeux','Laser eye surgery','جراحة العيون بالليزر'],d:['LASIK ou PKR pour corriger myopie, hypermétropie et astigmatisme.','LASIK or PKR to correct short-sightedness, long-sightedness and astigmatism.','LASIK أو PKR لتصحيح قصر النظر وطوله والاستجماتيزم.'],dur:['Séjour de 3 à 5 jours','Stay of 3 to 5 days','إقامة من 3 إلى 5 أيام'],nights:3},
 {id:'irm',ic:'scan',n:['Imagerie médicale','Medical imaging','التصوير الطبي'],d:["IRM, scanner, échographie et radiographie, compte rendu du radiologue déposé dans votre espace.","MRI, CT scan, ultrasound and X-ray, with the radiologist's report added to your account.",'الرنين المغناطيسي والأشعة المقطعية والموجات فوق الصوتية والأشعة السينية، مع تقرير الأخصائي في حسابك.'],dur:['Rendez-vous en 1 à 2 jours','Appointment within 1 to 2 days','موعد خلال يوم إلى يومين'],nights:2},
 {id:'bilan',ic:'heart',n:['Bilan de santé complet','Full health check-up','فحص صحي شامل'],d:['Analyses, examens du cœur et consultations adaptés à votre âge, résultats expliqués par un médecin.','Tests, heart exams and consultations suited to your age, with results explained by a doctor.','تحاليل وفحوص للقلب واستشارات مناسبة لعمرك، مع شرح النتائج من طبيب.'],dur:["D'une demi-journée à 2 jours",'Half a day to 2 days','من نصف يوم إلى يومين'],nights:2}
];
const Q={hydra:['Hydra','Hydra','حيدرة'],didouche:['Didouche Mourad','Didouche Mourad','ديدوش مراد'],bez:['Bab Ezzouar','Bab Ezzouar','باب الزوار'],biar:['El Biar','El Biar','الأبيار'],front:['Front de mer','Seafront','الواجهة البحرية'],centre:['Centre-ville','City centre','وسط المدينة'],coudiat:['Coudiat','Coudiat','القديات'],centr:['Centre','Centre','الوسط'],canastel:['Canastel','Canastel','كاناستيل'],sidi:['Sidi Mabrouk','Sidi Mabrouk','سيدي مبروك']};
const CLINICS=[
 {id:'oliviers',n:['Clinique Les Oliviers','Les Oliviers Clinic','عيادة الزيتون'],city:'Alger',q:Q.hydra,soins:['cataracte','laser','bilan','irm']},
 {id:'safir',n:['Centre Dentaire Safir','Safir Dental Centre','مركز صفير لطب الأسنان'],city:'Alger',q:Q.didouche,soins:['implant','facettes']},
 {id:'tamda',n:['Institut Capillaire Tamda','Tamda Hair Institute','معهد تامدا لزراعة الشعر'],city:'Alger',q:Q.bez,soins:['greffe']},
 {id:'atlas',n:["Centre d'Imagerie Atlas",'Atlas Imaging Centre','مركز أطلس للتصوير الطبي'],city:'Alger',q:Q.biar,soins:['irm','bilan']},
 {id:'phare',n:['Clinique du Phare','Phare Clinic','عيادة المنارة'],city:'Oran',q:Q.front,soins:['cataracte','laser','bilan','greffe','irm']},
 {id:'andalouses',n:['Centre Dentaire Les Andalouses','Les Andalouses Dental Centre','مركز الأندلسيات لطب الأسنان'],city:'Oran',q:Q.centre,soins:['implant','facettes']},
 {id:'rhumel',n:['Centre Dentaire Rhumel','Rhumel Dental Centre','مركز الرمال لطب الأسنان'],city:'Constantine',q:Q.coudiat,soins:['implant','facettes']}
];
const HOTELS={
 Alger:[{id:'didouche',n:['Hôtel Didouche','Didouche Hotel','فندق ديدوش'],q:Q.centr,p:55},{id:'hydra',n:['Résidence Hydra','Hydra Residence','إقامة حيدرة'],q:Q.hydra,p:70}],
 Oran:[{id:'front',n:['Hôtel Front de mer','Seafront Hotel','فندق الواجهة البحرية'],q:Q.front,p:55},{id:'canastel',n:['Résidence Canastel','Canastel Residence','إقامة كاناستيل'],q:Q.canastel,p:65}],
 Constantine:[{id:'coudiat',n:['Hôtel Coudiat','Coudiat Hotel','فندق القديات'],q:Q.coudiat,p:55},{id:'sidi',n:['Résidence Sidi Mabrouk','Sidi Mabrouk Residence','إقامة سيدي مبروك'],q:Q.sidi,p:60}]
};
const VEH={b:['Berline','Saloon','سيدان'],m:['Monospace','Minivan','ميني فان']};
const DRIVERS={
 Alger:[{id:'yacine',n:['Yacine','Yacine','ياسين'],v:VEH.b},{id:'samir',n:['Samir','Samir','سمير'],v:VEH.m}],
 Oran:[{id:'nadia',n:['Nadia','Nadia','نادية'],v:VEH.b},{id:'karim',n:['Karim','Karim','كريم'],v:VEH.m}],
 Constantine:[{id:'walid',n:['Walid','Walid','وليد'],v:VEH.b},{id:'sofiane',n:['Sofiane','Sofiane','سفيان'],v:VEH.m}]
};
const LEGS=[{id:'arr',n:["Accueil à l'aéroport",'Airport pickup','الاستقبال في المطار'],c:1},{id:'mid',n:['Trajets hôtel et clinique','Hotel and clinic trips','التنقل بين الفندق والعيادة'],c:2},{id:'ret',n:["Retour à l'aéroport",'Airport drop-off','التوصيل إلى المطار'],c:1}];
const LEG_PRICE=20;
const nightsT=n=>LI===0?`${n} nuits`:LI===1?`${n} nights`:(n===2?'ليلتان':`${n} ليالٍ`);
const tripsT=n=>LI===0?`${n} trajet${n>1?'s':''}`:LI===1?`${n} trip${n>1?'s':''}`:(n===1?'رحلة واحدة':n===2?'رحلتان':`${n} رحلات`);
const perNight=p=>LI===0?`dès ${eur(p)} / nuit`:LI===1?`from ${eur(p)} / night`:`ابتداءً من ${eur(p)} / الليلة`;
const perTrip=(p=LEG_PRICE)=>LI===0?`${eur(p)} / trajet`:LI===1?`${eur(p)} / trip`:`${eur(p)} / الرحلة`;
const minsT=(q,m)=>LI===0?`${q} · à ${m} min de la clinique`:LI===1?`${q} · ${m} min from the clinic`:`${q} · على بُعد ${m} دقائق من العيادة`;
const drvSub=(v,c)=>LI===0?`${v} · français et arabe · ${c}`:LI===1?`${v} · French and Arabic · ${c}`:`${v} · الفرنسية والعربية · ${c}`;

const CATS={dental:['Soins dentaires','Dental care','العناية بالأسنان'],eyes:['Soins des yeux','Eye care','العناية بالعيون'],imaging:['Imagerie et bilans','Imaging and check-ups','التصوير والفحوص'],diaspora:['Diaspora','Diaspora','الجالية'],africa:['Patients africains','African patients','مرضى من إفريقيا'],hair:['Greffe de cheveux','Hair transplant','زراعة الشعر']};
const POSTS=[
 {c:'dental',f:1,t:['Combien coûte un implant dentaire en Algérie ?','How much does a dental implant cost in Algeria?','كم تبلغ تكلفة زراعة الأسنان في الجزائر؟'],d:["Ce qui fait varier le devis, ce qu'il doit inclure, et comment le comparer avec un devis européen.",'What makes a quote vary, what it should include, and how to compare it with a European quote.','ما الذي يجعل السعر يختلف، وما يجب أن يشمله، وكيف تقارنه بعرض أوروبي.']},
 {c:'diaspora',f:1,t:['Se soigner pendant les vacances au pays : le guide pratique','Getting treated during holidays back home: the practical guide','العلاج أثناء العطلة في الوطن: الدليل العملي'],d:['Quand réserver, combien de temps prévoir, comment concilier soins et famille.','When to book, how long to allow, how to combine treatment and family time.','متى تحجز، وكم من الوقت تخصّص، وكيف توفّق بين العلاج والعائلة.']},
 {c:'eyes',f:1,t:['Opération de la cataracte : les jours qui suivent et comment accompagner un parent','Cataract surgery: the days after and how to support a parent','جراحة الساد: الأيام التالية وكيف ترافق أحد والديك'],d:['Les premiers jours, les gouttes, les précautions et le contrôle.','The first days, eye drops, precautions and the check-up.','الأيام الأولى والقطرات والاحتياطات والفحص.']},
 {c:'imaging',f:1,t:['IRM en Algérie : délais, préparation et résultats','MRI in Algeria: waiting times, preparation and results','الرنين المغناطيسي في الجزائر: المواعيد والتحضير والنتائج'],d:["Délai de rendez-vous, durée de l'examen et réception du compte rendu, même à l'étranger.",'Appointment times, scan length and how to receive the report, even abroad.','مدة انتظار الموعد ومدة الفحص وكيفية استلام التقرير ولو من الخارج.']},
 {c:'africa',f:1,t:['Venir se soigner en Algérie : quels documents préparer ?','Coming to Algeria for treatment: which documents to prepare?','السفر إلى الجزائر للعلاج: ما الوثائق التي يجب تحضيرها؟'],d:['Examens médicaux, passeport, visa, paiement : la liste à préparer avant le départ.','Medical records, passport, visa, payment: the list to prepare before you leave.','الفحوص الطبية وجواز السفر والتأشيرة والدفع: قائمة ما تحضّره قبل السفر.']},
 {c:'hair',f:1,t:['Greffe de cheveux : Algérie ou Turquie ?','Hair transplant: Algeria or Turkey?','زراعة الشعر: الجزائر أم تركيا؟'],d:['Prix, qui opère, langue, suivi, séjour en famille : les critères pour comparer.','Price, who operates, language, follow-up, family stay: the criteria to compare.','السعر ومن يجري العملية واللغة والمتابعة والإقامة مع العائلة: معايير المقارنة.']},
 {c:'dental',t:['Implant dentaire ou bridge : que choisir ?','Dental implant or bridge: which to choose?','زراعة السن أم الجسر السني: ماذا تختار؟'],d:['Différences, durée de traitement et prix avant de remplacer une dent.','Differences, treatment time and price before replacing a tooth.','الفروق ومدة العلاج والسعر قبل تعويض سنّ.']},
 {c:'dental',t:["Soins dentaires à l'étranger : pourquoi penser à l'Algérie ?",'Dental care abroad: why consider Algeria?','العناية بالأسنان في الخارج: لماذا التفكير في الجزائر؟'],d:['Délais, prix, langue, distance : les points à comparer avant de partir.','Waiting times, price, language, distance: what to compare before you go.','مدة الانتظار والسعر واللغة والمسافة: ما يجب مقارنته قبل السفر.']},
 {c:'diaspora',t:["Organiser le bilan de santé de ses parents depuis l'étranger",'Organising your parents’ health check-up from abroad','تنظيم الفحص الصحي لوالديك وأنت في الخارج'],d:['Rendez-vous, chauffeur et compte rendu envoyé à vous, à distance.','Appointments, driver and report sent to you, all remotely.','المواعيد والسائق والتقرير المرسل إليك، كل ذلك عن بُعد.']},
 {c:'africa',t:["Venir d'Afrique pour se soigner en Algérie : les étapes",'Coming from Africa for treatment in Algeria: the steps','القدوم من إفريقيا للعلاج في الجزائر: الخطوات'],d:["Du dossier médical à la lettre d'invitation pour le visa.",'From the medical file to the invitation letter for your visa.','من الملف الطبي إلى رسالة الدعوة الخاصة بالتأشيرة.']},
 {c:'hair',t:['Après une greffe de cheveux : les suites jour par jour','After a hair transplant: day-by-day recovery','بعد زراعة الشعر: التعافي يومًا بيوم'],d:['Lavage, croûtes, chute des greffons, repousse : le calendrier à connaître.','Washing, scabs, shedding grafts, regrowth: the timeline to know.','الغسل والقشور وتساقط البصيلات والنمو من جديد: الجدول الزمني الواجب معرفته.']}
];
const FAQ=[
 [['Qui réalise les soins ?','Who performs the treatments?','من يجري العلاجات؟'],["Des praticiens diplômés exerçant dans des cliniques agréées en Algérie. ALMEDICALL organise votre séjour, mais ne réalise aucun acte médical.",'Qualified practitioners working in accredited clinics in Algeria. ALMEDICALL organises your stay but performs no medical acts.','أطباء حاصلون على شهادات يعملون في عيادات معتمدة في الجزائر. تنظّم ALMEDICALL إقامتك لكنها لا تجري أي عمل طبي.']],
 [['Combien coûte un séjour ?','How much does a stay cost?','كم تكلّف الإقامة؟'],["Cela dépend du soin et de la durée. Votre devis détaille séparément le prix des soins, l'hôtel, le chauffeur et nos frais de service.",'It depends on the treatment and length of stay. Your quote itemises treatment, hotel, driver and our service fee separately.','يعتمد ذلك على العلاج ومدة الإقامة. يفصّل عرض السعر ثمن العلاج والفندق والسائق ورسوم خدمتنا كلًّا على حدة.']],
 [['Comment payer ?','How do I pay?','كيف أدفع؟'],["Par carte bancaire, carte CIB ou Edahabia, ou par virement. L'acompte de 20 % est conservé en séquestre jusqu'à votre premier soin.",'By bank card, CIB or Edahabia card, or bank transfer. The 20% deposit is held in escrow until your first treatment.','بالبطاقة البنكية أو بطاقة CIB أو الذهبية، أو بالتحويل البنكي. يُحتفظ بعربون 20% في حساب ضمان حتى أول علاج.']],
 [["L'hôtel et le chauffeur sont-ils obligatoires ?",'Are the hotel and driver compulsory?','هل الفندق والسائق إلزاميان؟'],["Non, ce sont des options. Si vous logez en famille, le chauffeur peut venir vous chercher là où vous êtes, et le prix du trajet figure sur votre devis.",'No, they are options. If you stay with family, the driver can pick you up where you are, and the price of the trip appears on your quote.','لا، فهما اختياريان. إذا أقمت عند عائلتك، يمكن للسائق أن يقلّك من مكان إقامتك، ويظهر سعر الرحلة في عرض السعر.']],
 [['Ai-je besoin d’un visa ?','Do I need a visa?','هل أحتاج إلى تأشيرة؟'],["Selon votre nationalité, un visa peut être nécessaire. La clinique vous envoie une lettre d'invitation pour votre demande. Si le visa est refusé, votre acompte vous est remboursé.",'Depending on your nationality, you may need one. The clinic sends you an invitation letter for your application. If the visa is refused, your deposit is refunded.','حسب جنسيتك قد تحتاج إليها. ترسل لك العيادة رسالة دعوة لطلبك. وإذا رُفضت التأشيرة يُسترد عربونك.']],
 [['Parle-t-on français à la clinique ?','Is French spoken at the clinics?','هل تُتحدث الفرنسية في العيادات؟'],['Oui, les cliniques partenaires reçoivent les patients en français et en arabe.','Yes, partner clinics welcome patients in French and Arabic.','نعم، تستقبل العيادات الشريكة المرضى بالفرنسية والعربية.']],
 [['Puis-je venir accompagné ?','Can I bring a companion?','هل يمكنني اصطحاب مرافق؟'],["Oui, c'est même conseillé après une opération des yeux. Indiquez-le dans votre demande : l'hôtel sera prévu pour deux et le chauffeur peut transporter un accompagnant.",'Yes, and it is recommended after eye surgery. Mention it in your request: the hotel will be booked for two and the driver can carry a companion.','نعم، وهذا موصى به بعد جراحة العيون. اذكر ذلك في طلبك: سيُحجز الفندق لشخصين ويمكن للسائق نقل مرافق.']],
 [['Mes soins seront-ils remboursés ?','Will my treatment be reimbursed?','هل سيُسدَّد لي ثمن العلاج؟'],["Cela dépend de votre caisse d'assurance maladie et de votre mutuelle. Renseignez-vous avant de partir : nous vous fournissons des factures détaillées.",'It depends on your health insurance and top-up cover. Check with them before you travel; we provide itemised invoices.','يتوقف ذلك على صندوق التأمين الصحي والتأمين التكميلي لديك. استعلم لديهما قبل السفر؛ نزوّدك بفواتير مفصّلة.']],
 [['Que se passe-t-il après mon retour ?','What happens after I return?','ماذا يحدث بعد عودتي؟'],["Votre compte rendu et votre ordonnance restent dans votre espace, et un suivi par vidéo est prévu avec la clinique. Si un nouveau rendez-vous est nécessaire, nous l'organisons.",'Your report and prescription stay in your account, and a video follow-up is planned with the clinic. If another appointment is needed, we arrange it.','يبقى تقريرك ووصفتك في حسابك، وتُجدول متابعة عبر الفيديو مع العيادة. وإذا لزم موعد جديد فنحن ننظّمه.']],
 [["ALMEDICALL est-elle une clinique ?",'Is ALMEDICALL a clinic?','هل ALMEDICALL عيادة؟'],["Non. ALMEDICALL est une société d'organisation de séjours de soins. Les soins sont réalisés par les praticiens des cliniques partenaires.",'No. ALMEDICALL is a company that organises treatment stays. Treatment is performed by practitioners at the partner clinics.','لا. ALMEDICALL شركة تنظّم إقامات العلاج. ويجري العلاج أطباء العيادات الشريكة.']],
 [['Et en cas de problème pendant le séjour ?','What if there is a problem during my stay?','وماذا لو حدثت مشكلة أثناء الإقامة؟'],['Un coordinateur est joignable pendant tout votre séjour, et vous pouvez signaler un problème depuis votre espace.','A coordinator is reachable throughout your stay, and you can report a problem from your account.','يمكن التواصل مع منسّق طوال إقامتك، ويمكنك الإبلاغ عن أي مشكلة من حسابك.']]
];

/* ================= Traduction statique ================= */
function applyStatic(){
  $$('[data-t]').forEach(el=>{const v=T[el.dataset.t];if(v)el.textContent=v[LI]});
  $$('[data-a]').forEach(el=>{const [a,k]=el.dataset.a.split(':');if(T[k])el.setAttribute(a,T[k][LI])});
  $$('[data-ta]').forEach(el=>{const [a,k]=el.dataset.ta.split(':');if(T[k])el.setAttribute(a,T[k][LI])});
}

/* ================= Rendus ================= */
const clinicOf=id=>CLINICS.find(c=>c.id===id);
const cn=c=>L(c.n)+' · '+L(CITY[c.city]);
function renderPartners(){
  $('#partners').innerHTML=CLINICS.map(c=>`<li>${L(c.n)}<small>${L(CITY[c.city])}</small></li>`).join('');
  const cities=Object.keys(CITY).map(k=>L(CITY[k]));
  $('#cities').innerHTML=cities.map(c=>`<span>${c}</span>`).join('');
  $('#citiesFt').textContent=cities.join(' · ');
}
function renderSoins(){
  $('#soinsGrid').innerHTML=SOINS.map(s=>{
    const cl=CLINICS.filter(c=>c.soins.includes(s.id));
    return `<article class="soin">${bigIc(s.ic)}
      <div><h3>${L(s.n)}</h3><p>${L(s.d)}</p></div>
      <div class="meta"><span>${L(s.dur)}</span></div>
      <div class="cl"><span class="lab">${L(T.offered)}</span><div class="chips">${cl.map(c=>`<span class="chip">${cn(c)}</span>`).join('')}</div></div>
      <button class="link" data-soin="${s.id}">${L(T.build)} ${arrow()}</button></article>`}).join('');
}
let cat='all';
function renderPosts(){
  const keys=['all',...Object.keys(CATS)];
  $('#filters').innerHTML=keys.map(k=>`<button aria-pressed="${k===cat}" data-cat="${k}">${k==='all'?L(T.all):L(CATS[k])}</button>`).join('');
  const list=cat==='all'?POSTS.filter(p=>p.f):POSTS.filter(p=>p.c===cat);
  $('#posts').innerHTML=list.map(p=>`<a class="post" href="#conseils"><span class="chip" style="align-self:flex-start">${L(CATS[p.c])}</span><h4>${L(p.t)}</h4><p>${L(p.d)}</p><span class="more">${L(T.read)} ${arrow()}</span></a>`).join('');
}
$('#filters').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(b){cat=b.dataset.cat;renderPosts();const n=document.querySelector(`[data-cat="${cat}"]`);n&&n.focus()}});

/* Cliniques, hôtels et chauffeurs : lus depuis l'API (/api/catalog), avec les valeurs ci-dessus en secours si l'API ne répond pas */
const vehT=v=>v==='Berline'?VEH.b:v==='Monospace'?VEH.m:[v||'',v||'',v||''];
function fromCatalog(d){
  const tr=(o,k,fr)=>[fr,(o.i18n&&o.i18n.en&&o.i18n.en[k])||fr,(o.i18n&&o.i18n.ar&&o.i18n.ar[k])||fr];
  if(d.clinics&&d.clinics.length){CLINICS.length=0;d.clinics.forEach(c=>CLINICS.push({id:c.id,n:tr(c,'name',c.name),city:c.city,q:tr(c,'district',c.district||''),soins:(c.soins||[]).filter(s=>SOINS.some(x=>x.id===s))}))}
  if(d.hotels||d.drivers){
    Object.keys(CITY).forEach(k=>{HOTELS[k]=[];DRIVERS[k]=[]});
    (d.hotels||[]).forEach(h=>(HOTELS[h.city]=HOTELS[h.city]||[]).push({id:h.id,n:tr(h,'name',h.name),q:tr(h,'district',h.district||''),p:num0(h.price)}));
    (d.drivers||[]).forEach(x=>(DRIVERS[x.city]=DRIVERS[x.city]||[]).push({id:x.id,n:tr(x,'name',x.name),v:vehT(x.vehicle),p:num0(x.price)}));
  }
}
const num0=v=>{const n=parseFloat(v);return isFinite(n)?n:0};
const S={soin:'implant',clinic:'',hotelOn:true,hotel:'',vtcOn:true,driver:'',legs:{arr:true,mid:true,ret:true}};
function syncCity(){
  const c=clinicOf(S.clinic);if(!c)return;
  const hs=HOTELS[c.city]||[],ds=DRIVERS[c.city]||[];
  if(!hs.find(h=>h.id===S.hotel))S.hotel=hs[0]?hs[0].id:'';
  if(!ds.find(d=>d.id===S.driver))S.driver=ds[0]?ds[0].id:'';
}
function normS(){
  const ok=CLINICS.filter(c=>c.soins.includes(S.soin));
  if(!ok.length){const f=CLINICS.find(c=>c.soins.length);if(f)S.soin=f.soins[0]}
  const ok2=CLINICS.filter(c=>c.soins.includes(S.soin));
  if(!ok2.find(c=>c.id===S.clinic)&&ok2[0])S.clinic=ok2[0].id;
  syncCity();
}
function setSoin(id){S.soin=id;normS();renderStay()}
normS();
const mins=(h,c)=>{let x=0;for(const ch of h+c)x=(x*31+ch.charCodeAt(0))%9;return 6+x};
function radio(name,val,checked,title,sub,price){
  return `<label class="row"><input type="radio" name="${name}" value="${val}" data-k="${name}:${val}" ${checked?'checked':''}><span class="t"><b>${title}</b><span>${sub}</span></span>${price?`<span class="p">${price}</span>`:''}</label>`;
}
function renderStay(){
  const act=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.k:null;
  const clinic=clinicOf(S.clinic);
  if(!clinic){$('#pickClinic').innerHTML=`<div class="off">—</div>`;return}
  const city=clinic.city,cityN=L(CITY[city]),hl=HOTELS[city]||[],dl=DRIVERS[city]||[];
  $('#pickSoin').innerHTML=SOINS.map(s=>`<button aria-pressed="${s.id===S.soin}" data-k="soin:${s.id}" data-pick="${s.id}">${L(s.n)}</button>`).join('');
  $('#pickClinic').innerHTML=CLINICS.filter(c=>c.soins.includes(S.soin)).map(c=>radio('clinic',c.id,c.id===S.clinic,L(c.n),`${cityN===L(CITY[c.city])?'':''}${L(CITY[c.city])}, ${L(c.q)}`,'')).join('');
  $('#hotelOn').checked=S.hotelOn;$('#vtcOn').checked=S.vtcOn;
  $('#pickHotel').innerHTML=S.hotelOn&&hl.length?hl.map(h=>radio('hotel',h.id,h.id===S.hotel,L(h.n),minsT(L(h.q),mins(h.id,clinic.id)),perNight(h.p))).join(''):`<div class="off">${L(T.hotel_off)}</div>`;
  $('#pickDriver').innerHTML=S.vtcOn&&dl.length?dl.map(d=>radio('driver',d.id,d.id===S.driver,L(d.n),drvSub(L(d.v),cityN),perTrip(d.p))).join(''):`<div class="off">${L(T.vtc_off)}</div>`;
  $('#legs').innerHTML=S.vtcOn?LEGS.map(l=>`<label class="row"><input type="checkbox" data-k="leg:${l.id}" data-leg="${l.id}" ${S.legs[l.id]?'checked':''}><span class="t"><b>${L(l.n)}</b></span></label>`).join(''):'';
  const soin=SOINS.find(s=>s.id===S.soin),h=hl.find(x=>x.id===S.hotel),d=dl.find(x=>x.id===S.driver);
  const hOn=S.hotelOn&&!!h,vOn=S.vtcOn&&!!d;
  const trips=vOn?LEGS.filter(l=>S.legs[l.id]).reduce((a,l)=>a+l.c,0):0;
  const hotelCost=hOn?soin.nights*h.p:0,vtcCost=vOn?trips*(d.p||LEG_PRICE):0;
  S.nTrips=trips;
  const sep=LI===2?'، ':', ';
  const legsTxt=LEGS.filter(l=>S.legs[l.id]).map(l=>LI===2?L(l.n):L(l.n).toLowerCase()).join(sep)||L(T.r_notrips);
  $('#sumList').innerHTML=[
    [T.k_soin,L(soin.n),'done'],
    [T.k_clinic,`${L(clinic.n)}${sep}${cityN}`,'done'],
    [T.k_hotel,hOn?`${L(h.n)}${sep}${nightsT(soin.nights)}`:L(T.fam),hOn?'done':''],
    [T.k_drv,vOn?`${L(d.n)}${sep}${tripsT(trips)}`:L(T.nodrv),vOn?'done':'']
  ].map(([k,v,c])=>`<li class="${c}"><div class="k">${L(k)}</div><b>${v}</b></li>`).join('');
  const rows=[];
  if(hOn)rows.push(`<div><span>${L(T.k_hotel)}${sep}${nightsT(soin.nights)}</span><b>${eur(hotelCost)}</b></div>`);
  if(vOn)rows.push(`<div><span>${L(T.k_drv)}${sep}${tripsT(trips)}</span><b>${eur(vtcCost)}</b></div>`);
  rows.push(`<div><span>${L(T.est_soin)}</span><b>${L(T.est_quote)}</b></div>`);
  if(hOn||vOn)rows.push(`<div style="color:var(--ink)"><span>${L(T.est_tot)}</span><b>${eur(hotelCost+vtcCost)}</b></div>`);
  $('#est').innerHTML=rows.join('');
  $('#recapTxt').textContent=[L(soin.n),`${L(clinic.n)}${sep}${cityN}`,hOn?L(h.n):L(T.r_nohotel),vOn?`${L(T.k_drv)} ${L(d.n)} (${legsTxt})`:L(T.nodrv)].join(' · ');
  if(act){const n=document.querySelector(`[data-k="${act}"]`);n&&n.focus()}
}
function renderFaq(){
  const open=[...$$('#faqList details')].map(x=>x.open);
  $('#faqList').innerHTML=FAQ.map((f,i)=>`<details${(open.length?open[i]:i===0)?' open':''}><summary>${L(f[0])}${ic('chev')}</summary><p>${L(f[1])}</p></details>`).join('');
}

/* ================= Événements ================= */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-soin]');
  if(b){setSoin(b.dataset.soin);document.getElementById('sejours').scrollIntoView()}
});
const sej=$('#sejours');
sej.addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)setSoin(b.dataset.pick)});
sej.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='hotelOn')S.hotelOn=t.checked;
  else if(t.id==='vtcOn')S.vtcOn=t.checked;
  else if(t.name==='clinic'){S.clinic=t.value;syncCity()}
  else if(t.name==='hotel')S.hotel=t.value;
  else if(t.name==='driver')S.driver=t.value;
  else if(t.dataset.leg)S.legs[t.dataset.leg]=t.checked;
  renderStay();
});

/* Menu mobile + repère de section */
const burger=$('#burger'),menu=$('#navmenu');
const setBurger=o=>{menu.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);burger.querySelector('use').setAttribute('href',o?'#x':'#menu')};
burger.addEventListener('click',()=>setBurger(!menu.classList.contains('open')));
menu.addEventListener('click',e=>{if(e.target.closest('a'))setBurger(false)});
const links=$$('.menu a.l'),map={};links.forEach(a=>map[a.getAttribute('href').slice(1)]=a);
if('IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){links.forEach(l=>l.classList.remove('on'));const l=map[en.target.id];l&&l.classList.add('on')}})},{rootMargin:'-45% 0px -50% 0px'});
  Object.keys(map).forEach(id=>{const el=document.getElementById(id);el&&io.observe(el)});
}

/* Copier */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-copy]');if(!b)return;
  const el=document.getElementById(b.dataset.copy),lab=b.querySelector('span');
  const back=()=>setTimeout(()=>lab.textContent=L(T.copy),1800);
  const done=()=>{lab.textContent=L(T.copied);back()};
  const fallback=()=>{const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r);lab.textContent=L(T.selected);back()};
  try{navigator.clipboard.writeText(el.textContent.trim()).then(done,fallback)}catch(_){fallback()}
});

/* ================= Langue ================= */
const store={get(k){try{return localStorage.getItem(k)}catch(_){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(_){}}};
function setLang(code,save){
  LI=Math.max(0,LANGS.indexOf(code));
  const root=document.documentElement;
  root.lang=LANGS[LI];root.dir=LI===2?'rtl':'ltr';
  document.title=L(T.doc_title);
  let m=document.querySelector('meta[name="description"]');if(m)m.content=L(T.doc_desc);
  $$('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===LANGS[LI]));
  applyStatic();renderPartners();renderSoins();renderPosts();renderStay();renderFaq();renderOk();
  if(save)store.set('almedicall-lang',LANGS[LI]);
}

/* ================= Demande de devis ================= */
let okState=null;
const fmtMsg=(k,o)=>L(T[k]).replace(/\{(\w+)\}/g,(_,x)=>'⁦'+o[x]+'⁩');
function renderOk(){
  const f=$('#reqForm'),ok=$('#reqOk');if(!f||!ok)return;
  f.hidden=!!okState;ok.hidden=!okState;
  if(okState){$('#reqOkP').textContent=fmtMsg('rq_ok_p',okState);const tl=$('#reqTrack');if(tl&&okState.link)tl.href=okState.link}
}
const reqForm=$('#reqForm');
if(reqForm)reqForm.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target,v=n=>f.elements[n].value.trim(),err=$('#reqErr');
  err.hidden=true;
  if(!window.AM){err.textContent=L(T.rq_err);err.hidden=false;return}
  const btn=f.querySelector('button[type=submit]');btn.disabled=true;
  try{
    const clinic=clinicOf(S.clinic),soin=SOINS.find(s=>s.id===S.soin);
    const sel=[soin.n[0],clinic.n[0]].join(' · ');
    const r=await AM.Public.submitRequest({client:{name:v('name'),email:v('email'),phone:v('phone'),country:v('country'),lang:LANGS[LI]},arrive:v('arrive'),message:v('message'),
      soin:S.soin,clinicId:clinic.id,hotelId:S.hotelOn&&S.hotel?S.hotel:null,driverId:S.vtcOn&&S.driver?S.driver:null,selection:sel});
    okState={ref:r.ref,email:v('email'),link:r.link};f.reset();renderOk();
    $('#reqOk').scrollIntoView({block:'nearest'});
  }catch(x){err.textContent=(x&&x.status===422&&x.message)?x.message:L(T.rq_err);err.hidden=false}
  btn.disabled=false;
});
const reqNew=$('#reqNew');if(reqNew)reqNew.addEventListener('click',()=>{okState=null;renderOk();$('#reqForm').elements.name.focus()});
if(window.AM)AM.Public.catalog().then(d=>{fromCatalog(d);normS();setLang(LANGS[LI],false)}).catch(()=>{});
$$('[data-lang]').forEach(b=>b.addEventListener('click',()=>setLang(b.dataset.lang,true)));

/* ================= Thème ================= */
const root=document.documentElement;
const effTheme=()=>root.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
$('#thm').addEventListener('click',()=>{const n=effTheme()==='dark'?'light':'dark';root.dataset.theme=n;store.set('almedicall-theme',n)});
const savedTheme=store.get('almedicall-theme');if(savedTheme==='dark'||savedTheme==='light')root.dataset.theme=savedTheme;

const sl=store.get('almedicall-lang');
setLang(LANGS.includes(sl)?sl:'fr',false);
})();
