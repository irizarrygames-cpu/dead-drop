/* Eight languages. The English words are the key; {0} {1} are filled in afterwards. Order in each row:
   English | 中文 | हिन्दी | Español | Français | العربية | বাংলা | Português */
(function (root) {
'use strict';
const LANGS = [['en', 'English'], ['zh', '中文'], ['hi', 'हिन्दी'], ['es', 'Español'], ['fr', 'Français'], ['ar', 'العربية'], ['bn', 'বাংলা'], ['pt', 'Português']];
const ROWS = String.raw`
YOU USED|你使用了|आपने इस्तेमाल किया|HAS USADO|VOUS UTILISEZ|استخدمت|তুমি ব্যবহার করলে|VOCÊ USOU
MOVE|移动|चाल|MOVER|MOUVEMENT|حركة|চলন|MOVER
GUARD|防御|बचाव|DEFENSA|DÉFENSE|دفاع|রক্ষা|DEFESA
ATTACK|攻击|हमला|ATAQUE|ATTAQUE|هجوم|আক্রমণ|ATAQUE
BUILD|建造|निर्माण|CONSTRUIR|CONSTRUIRE|بناء|নির্মাণ|CONSTRUIR
TRICK|花招|चाल-बाज़ी|TRUCO|RUSE|خدعة|কৌশল|TRUQUE
PICK 2 TOOLS|选 2 件工具|2 औज़ार चुनें|ELIGE 2 HERRAMIENTAS|CHOISISSEZ 2 OUTILS|اختر أداتين|২টি হাতিয়ার বাছো|ESCOLHA 2 FERRAMENTAS
READY! WAITING FOR THE OTHERS|准备好了！等待其他人|तैयार! बाकियों का इंतज़ार|¡LISTO! ESPERANDO A LOS DEMÁS|PRÊT ! EN ATTENTE DES AUTRES|جاهز! بانتظار الآخرين|তৈরি! বাকিদের অপেক্ষা|PRONTO! ESPERANDO OS OUTROS
GO!|开始！|चलो!|¡YA!|PARTEZ !|انطلق!|শুরু!|VAI!
Before each round you pick 2 tools out of 50. Use them with keys 1 and 2 or by tapping them. They recharge.|每回合开始前从 50 件工具中选 2 件。按 1、2 或点击使用，用后会充能。|हर राउंड से पहले 50 में से 2 औज़ार चुनें। 1 और 2 से या छूकर इस्तेमाल करें। वे फिर भर जाते हैं।|Antes de cada ronda eliges 2 herramientas de 50. Úsalas con 1 y 2 o tocándolas. Se recargan.|Avant chaque manche, choisissez 2 outils parmi 50. Touches 1 et 2 ou toucher. Ils se rechargent.|قبل كل جولة تختار أداتين من 50. استخدمهما بـ 1 و2 أو باللمس. تعيدان الشحن.|প্রতি রাউন্ডের আগে ৫০টি থেকে ২টি হাতিয়ার বাছো। ১ আর ২ বা ছুঁয়ে ব্যবহার করো। আবার চার্জ হয়।|Antes de cada rodada você escolhe 2 de 50 ferramentas. Use com 1 e 2 ou tocando. Elas recarregam.
coconuts stun him|椰子打晕它|नारियल उसे सुन्न करे|cocos que lo aturden|noix de coco étourdissantes|جوز هند يصعقه|নারকেল অবশ করে|cocos que atordoam
boomerang stuns from far|回旋镖远距离打晕|दूर से बूमरैंग|bumerán de largo alcance|boomerang longue portée|مرتدة بعيدة المدى|দূর থেকে বুমেরাং|bumerangue de longe
slingshot slows him|弹弓减慢它|गुलेल धीमा करे|tirachinas que lo frena|lance-pierre ralentissant|مقلاع يبطئه|গুলতি ধীর করে|estilingue que freia
hammer flattens him|锤子砸扁它|हथौड़ा पटक दे|martillo que lo aplasta|marteau écraseur|مطرقة تسحقه|হাতুড়ি চ্যাপ্টা করে|martelo que achata
rocket blasts him back|火箭把它轰退|रॉकेट पीछे उड़ाए|cohete que lo empuja|roquette qui le repousse|صاروخ يدفعه|রকেট পিছনে ছোড়ে|foguete que empurra
ray freezes him|射线冻住它|किरण जमा दे|rayo que lo congela|rayon congélateur|شعاع يجمّده|রশ্মি জমিয়ে দেয়|raio que congela
mud gun slows him|泥浆枪减慢它|कीचड़ बंदूक धीमा करे|pistola de barro|pistolet à boue|مسدس طين يبطئه|কাদা বন্দুক ধীর করে|arma de lama
pie blinds him|派糊它一脸|पाई अंधा करे|tarta que lo ciega|tarte aveuglante|فطيرة تعميه|পাই অন্ধ করে|torta que cega
cannon blasts a chimp|炮轰黑猩猩|तोप चिंपांज़ी उड़ाए|cañón contra chimpancés|canon anti-chimpanzé|مدفع يقذف شمبانزي|কামান শিম্পাঞ্জি ওড়ায়|canhão contra chimpanzé
club swats chimps|棒打黑猩猩|गदा चिंपांज़ी मारे|garrote contra chimpancés|massue anti-chimpanzé|هراوة تضرب الشمبانزي|গদা শিম্পাঞ্জি মারে|porrete contra chimpanzés
lasso drags a chimp|套索拖走黑猩猩|फंदा चिंपांज़ी खींचे|lazo que arrastra|lasso qui traîne|حبل يسحب شمبانزي|ফাঁস শিম্পাঞ্জি টানে|laço que arrasta
bees hold chimps|蜜蜂困住黑猩猩|मधुमक्खियाँ रोकें|abejas que retienen|abeilles qui retiennent|نحل يوقفهم|মৌমাছি আটকায়|abelhas que seguram
lightning stops a chimp|闪电定住黑猩猩|बिजली रोक दे|rayo que paraliza|foudre paralysante|برق يشلّه|বিদ্যুৎ থামায়|raio que paralisa
TOO FAR AWAY|太远了|बहुत दूर|DEMASIADO LEJOS|TROP LOIN|بعيد جدًا|অনেক দূরে|LONGE DEMAIS
climb faster|爬得更快|तेज़ चढ़ाई|trepa más rápido|grimpe plus vite|تسلق أسرع|দ্রুত চড়া|escala mais rápido
jump again in the air|空中再跳一次|हवा में दोबारा कूद|salta otra vez en el aire|ressautez en l'air|قفزة ثانية في الهواء|হাওয়ায় আবার লাফ|pule de novo no ar
slide much faster|滑得快得多|बहुत तेज़ फिसलन|deslizas mucho más rápido|glissade bien plus rapide|انزلاق أسرع بكثير|অনেক দ্রুত পিছলানো|desliza muito mais rápido
grab the pile from farther|从更远处拿香蕉|दूर से केले पकड़ो|coge el montón desde lejos|saisissez le tas de plus loin|خذ الموز من بعيد|দূর থেকে কলা ধরা|pegue o monte de longe
open crates faster|开箱更快|बक्से जल्दी खोलो|abre cajas antes|caisses ouvertes plus vite|فتح الصناديق أسرع|দ্রুত বাক্স খোলা|abre caixas mais rápido
two more finds|再得两件道具|दो और चीज़ें|dos hallazgos más|deux trouvailles de plus|غرضان إضافيان|আরও দুটি জিনিস|mais dois achados
break free when grabbed|被抓住时挣脱|पकड़ से छूटो|suéltate si te agarran|échappez à sa poigne|أفلت عند الإمساك|ধরা থেকে ছুটে যাও|solte-se quando agarrado
survive a squash|被砸扁也能活|कुचलने से बचो|sobrevive a un aplastón|survit à un écrasement|انجُ من السحق|চাপা পড়েও বাঁচো|sobrevive a um esmagão
all chimps faster|全体黑猩猩加速|सब चिंपांज़ी तेज़|todos más rápidos|tous les chimpanzés plus vite|كل الشمبانزي أسرع|সব শিম্পাঞ্জি দ্রুত|todos mais rápidos
more time on the clock|增加时间|घड़ी में और समय|más tiempo|plus de temps|وقت إضافي|আরও সময়|mais tempo
protects the whole troop|保护整个队伍|पूरी टोली की रक्षा|protege a todo el grupo|protège toute la troupe|يحمي الفريق كله|পুরো দলকে বাঁচায়|protege o bando todo
bigger hideout|藏身处变大|बड़ा अड्डा|escondite más grande|planque plus grande|مخبأ أكبر|বড় আস্তানা|esconderijo maior
locks the banana pile|锁住香蕉堆|केले के ढेर पर ताला|bloquea el montón|verrouille le tas|يقفل كومة الموز|কলার স্তূপে তালা|tranca o monte
makes chimps drop bananas|让黑猩猩掉香蕉|चिंपांज़ी के केले गिराए|hace soltar plátanos|fait lâcher les bananes|يُسقط موز الشمبانزي|শিম্পাঞ্জির কলা ফেলায়|faz soltar bananas
empties chimp pockets|清空黑猩猩的口袋|चिंपांज़ी की जेब खाली|vacía sus bolsillos|vide leurs poches|يفرغ جيوبهم|পকেট খালি করে|esvazia os bolsos
chimps cannot use items|黑猩猩无法使用道具|चिंपांज़ी चीज़ें इस्तेमाल न कर सकें|sin usar objetos|objets interdits aux chimpanzés|لا يستطيعون استخدام الأغراض|শিম্পাঞ্জি জিনিস চালাতে পারে না|sem usar itens
chimps grab slower|黑猩猩拿得更慢|चिंपांज़ी धीरे पकड़ें|agarran más lento|ils saisissent plus lentement|يمسكون أبطأ|শিম্পাঞ্জি ধীরে ধরে|pegam mais devagar
knocked out chimps wait longer|出局的黑猩猩等更久|बाहर हुए देर से लौटें|los eliminados esperan más|les K.O. attendent plus|الخارجون ينتظرون أكثر|আউট হলে বেশি অপেক্ষা|nocauteados esperam mais
less time for chimps|减少黑猩猩的时间|चिंपांज़ी का समय कम|menos tiempo para ellos|moins de temps pour eux|وقت أقل للشمبانزي|শিম্পাঞ্জির সময় কম|menos tempo para eles
every step shakes|每一步都震动|हर कदम से धरती हिले|cada paso tiembla|chaque pas tremble|كل خطوة تهز|প্রতি পায়ে কাঁপন|cada passo treme
leap again and again|可以连续跳扑|बार-बार छलाँग|salta una y otra vez|bonds à répétition|وثب متكرر|বারবার ঝাঁপ|salta várias vezes
takes a banana back|拿回一根香蕉|एक केला वापस ले|recupera un plátano|reprend une banane|يستعيد موزة|একটি কলা ফেরত নেয়|pega uma banana de volta
builds a bounce pad|放置弹跳垫|उछाल गद्दी बनाए|pone un trampolín|pose un trampoline|يبني منصة قفز|লাফানোর গদি বানায়|monta um trampolim
builds a wall|建一堵墙|दीवार बनाए|levanta un muro|monte un mur|يبني جدارًا|দেয়াল বানায়|ergue um muro
builds a climbing tower|建一座攀爬塔|चढ़ने की मीनार बनाए|levanta una torre|monte une tour|يبني برج تسلق|চড়ার মিনার বানায়|ergue uma torre
lays a speed strip|铺加速带|तेज़ पट्टी बिछाए|pone una pista rápida|pose une piste rapide|يضع شريط سرعة|গতির পাটি পাতে|coloca uma pista rápida
pours tar that slows him|倒焦油减慢它|उसे धीमा करने वाला तारकोल|vierte brea que lo frena|verse du goudron|يسكب قطرانًا يبطئه|আলকাতরা ঢেলে ধীর করে|despeja piche que o freia
lays ice he slips on|铺冰让它滑倒|फिसलाने वाली बर्फ़|pone hielo resbaladizo|pose de la glace|يضع جليدًا ينزلق عليه|পিছলানোর বরফ পাতে|coloca gelo escorregadio
hides a net that holds him|藏一张困住它的网|उसे फँसाने वाला जाल|esconde una red|cache un filet|يخفي شبكة تمسكه|আটকানোর জাল লুকায়|esconde uma rede
builds a coconut thrower|建椰子投掷器|नारियल फेंकने वाला यंत्र|construye una catapulta de cocos|construit un lance-cocos|يبني قاذفة جوز هند|নারকেল ছোড়ার যন্ত্র|monta um lançador de cocos
makes a smoke cloud to hide in|放烟雾藏身|छिपने को धुआँ|humo para esconderse|nuage de fumée|سحابة دخان للاختباء|লুকানোর ধোঁয়া|fumaça para se esconder
raises a safe dome|升起安全罩|सुरक्षा गुंबद|alza una cúpula segura|dresse un dôme|يرفع قبة آمنة|নিরাপদ গম্বুজ|ergue uma cúpula segura
buries a banana bomb|埋香蕉炸弹|केला बम दबाए|entierra una bomba platanera|enterre une mine banane|يدفن قنبلة موز|কলা বোমা পোঁতে|enterra uma mina banana
puts up a scarecrow decoy|立稻草人诱饵|पुतला खड़ा करे|planta un espantapájaros|plante un épouvantail|ينصب فزّاعة|কাকতাড়ুয়া বসায়|arma um espantalho
grows spikes|长出尖刺|काँटे उगाए|hace crecer pinchos|fait pousser des piques|ينبت أشواكًا|কাঁটা গজায়|faz crescer espinhos
raises a rock wall|升起石墙|पत्थर की दीवार|alza un muro de roca|dresse un mur de roche|يرفع جدارًا صخريًا|পাথরের দেয়াল|ergue um muro de pedra
makes a swamp that slows chimps|造沼泽减慢黑猩猩|चिंपांज़ी धीमे करने वाला दलदल|crea un pantano|crée un marais|يصنع مستنقعًا|শিম্পাঞ্জি ধীর করা জলা|cria um pântano
plants a watching totem|立监视图腾|निगरानी स्तंभ|planta un tótem vigía|plante un totem guetteur|ينصب طوطم مراقبة|নজরদার স্তম্ভ|planta um totem vigia
opens a geyser|打开喷泉|गर्म फव्वारा|abre un géiser|ouvre un geyser|يفتح نافورة حارة|গরম ফোয়ারা|abre um gêiser
plants a chimp magnet|立黑猩猩磁铁|चिंपांज़ी चुंबक|planta un imán de chimpancés|plante un aimant à chimpanzés|ينصب مغناطيس شمبانزي|শিম্পাঞ্জি চুম্বক|planta um ímã de chimpanzés
sets a cage|放置笼子|पिंजरा लगाए|coloca una jaula|pose une cage|ينصب قفصًا|খাঁচা পাতে|arma uma gaiola
drops a timed boulder|扔定时巨石|समय वाला पत्थर गिराए|suelta una roca con mecha|lâche un rocher à retardement|يُسقط صخرة موقوتة|সময়-বাঁধা পাথর ফেলে|solta uma pedra com pavio
grows grabbing vines|长出缠人藤蔓|पकड़ने वाली बेलें|hace crecer lianas|fait pousser des lianes|ينبت كرومًا ممسكة|জড়ানো লতা|faz crescer cipós
lights a fire that speeds him|点火让它加速|उसे तेज़ करने वाली आग|enciende un fuego que lo acelera|allume un feu qui l'accélère|يشعل نارًا تسرّعه|গতি বাড়ানো আগুন|acende um fogo que o acelera
There are 400 different finds: 250 for chimps and 150 for the gorilla. Some give you a power, others are weapons or build things like walls, bounce pads and traps. They go into your 4 slots. Use one with keys 3-6 or by tapping it.|共有 400 种道具：黑猩猩 250 种，大猩猩 150 种。有的给能力，有的是武器，有的建造墙、弹跳垫和陷阱。它们进入 4 个格子，按 3-6 或点击使用。|400 अलग चीज़ें हैं: चिंपांज़ी की 250, गोरिल्ला की 150। कुछ शक्ति देती हैं, कुछ हथियार हैं, कुछ दीवार, गद्दी और जाल बनाती हैं। ये 4 खानों में जाती हैं; 3-6 या छूकर इस्तेमाल करें।|Hay 400 hallazgos: 250 para chimpancés y 150 para el gorila. Unos dan poderes, otros son armas y otros construyen muros, trampolines y trampas. Van a tus 4 huecos; usa 3-6 o tócalos.|Il y a 400 trouvailles : 250 pour les chimpanzés, 150 pour le gorille. Certaines donnent un pouvoir, d'autres sont des armes ou construisent murs, trampolines et pièges. Touches 3-6 ou toucher.|هناك 400 غرض: 250 للشمبانزي و150 للغوريلا. بعضها يمنح قوة، وبعضها أسلحة، وبعضها يبني جدرانًا ومنصات قفز وفخاخًا. تذهب إلى 4 خانات؛ استخدم 3-6 أو المس.|৪০০ রকম জিনিস: শিম্পাঞ্জির ২৫০, গরিলার ১৫০। কিছু শক্তি দেয়, কিছু অস্ত্র, কিছু দেয়াল, গদি আর ফাঁদ বানায়। ৪টি ঘরে জমা হয়; ৩-৬ বা ছুঁয়ে ব্যবহার করো।|São 400 achados: 250 para chimpanzés e 150 para o gorila. Uns dão poderes, outros são armas e outros constroem muros, trampolins e armadilhas. Vão para 4 espaços; use 3-6 ou toque.
LAYOUT|布局|बनावट|DISEÑO|AGENCEMENT|التصميم|বিন্যাস|FORMATO
CLASSIC|经典|क्लासिक|CLÁSICO|CLASSIQUE|كلاسيكي|ক্লাসিক|CLÁSSICO
MAZE|迷宫|भूलभुलैया|LABERINTO|LABYRINTHE|المتاهة|গোলকধাঁধা|LABIRINTO
SKYWAYS|空中走廊|आसमानी रास्ते|PASARELAS|VOIES AÉRIENNES|ممرات الهواء|আকাশপথ|PASSARELAS
HIGH TOWERS|高塔|ऊँची मीनारें|TORRES ALTAS|HAUTES TOURS|الأبراج العالية|উঁচু মিনার|TORRES ALTAS
CRATER|陨石坑|गड्ढा|CRÁTER|CRATÈRE|الفوهة|খাদ|CRATERA
TEMPLES|神庙|मंदिर|TEMPLOS|TEMPLES|المعابد|মন্দির|TEMPLOS
BRIDGES|桥梁|पुल|PUENTES|PONTS|الجسور|সেতু|PONTES
THICKET|密林|घना जंगल|ESPESURA|FOURRÉ|الأجمة|ঝোপঝাড়|MATAGAL
FORTRESS|堡垒|किला|FORTALEZA|FORTERESSE|القلعة|দুর্গ|FORTALEZA
TERRACES|梯田|सीढ़ीदार खेत|TERRAZAS|TERRASSES|المدرجات|সোপান|TERRAÇOS
TRENCHES|战壕|खाइयाँ|TRINCHERAS|TRANCHÉES|الخنادق|পরিখা|TRINCHEIRAS
PRESS {0} TO USE|按 {0} 使用|इस्तेमाल के लिए {0} दबाएँ|PULSA {0} PARA USAR|APPUYEZ SUR {0}|اضغط {0} للاستخدام|ব্যবহার করতে {0} চাপুন|APERTE {0} PARA USAR
TAP IT TO USE|点击使用|इस्तेमाल के लिए छुएँ|TÓCALO PARA USAR|TOUCHEZ POUR UTILISER|المسه للاستخدام|ব্যবহার করতে ছুঁয়ে দিন|TOQUE PARA USAR
GET OUT OF THE YELLOW CIRCLE! LAUNCH IN {0}|快离开黄圈！{0} 秒后弹飞|पीले घेरे से निकलो! {0} में उड़ोगे|¡SAL DEL CÍRCULO AMARILLO! VUELAS EN {0}|SORTEZ DU CERCLE JAUNE ! ÉJECTION DANS {0}|اخرج من الدائرة الصفراء! القذف بعد {0}|হলুদ বৃত্ত ছাড়ো! {0} পরে ছিটকাবে|SAIA DO CÍRCULO AMARELO! LANÇAMENTO EM {0}
GORILLA GETS LAUNCHED IN {0}|大猩猩 {0} 秒后被弹飞|गोरिल्ला {0} में उड़ेगा|EL GORILA VUELA EN {0}|LE GORILLE S'ENVOLE DANS {0}|يُقذف الغوريلا بعد {0}|গরিলা {0} পরে ছিটকাবে|O GORILA VOA EM {0}
STAY OUT {0} MORE SECONDS TO RESET|再在圈外待 {0} 秒即可重置|रीसेट के लिए {0} सेकंड और बाहर रहो|QUÉDATE FUERA {0} S MÁS PARA REINICIAR|RESTEZ DEHORS ENCORE {0} S POUR REMETTRE À ZÉRO|ابقَ خارجها {0} ثوانٍ أخرى للتصفير|রিসেট করতে আরও {0} সেকেন্ড বাইরে থাকো|FIQUE FORA MAIS {0} S PARA ZERAR
GORILLA MUST STAY OUT {0} MORE SECONDS|大猩猩还需在圈外待 {0} 秒|गोरिल्ला को {0} सेकंड और बाहर रहना है|EL GORILA DEBE SEGUIR FUERA {0} S|LE GORILLE DOIT RESTER DEHORS {0} S|على الغوريلا البقاء خارجها {0} ثوانٍ|গরিলাকে আরও {0} সেকেন্ড বাইরে থাকতে হবে|O GORILA PRECISA FICAR FORA MAIS {0} S
There are 200 different finds: 130 for chimps and 70 for the gorilla. They go into your 4 slots. Use one with keys 1-4 or by tapping it, and it wears off after a few seconds.|共有 200 种道具：黑猩猩 130 种，大猩猩 70 种。它们进入你的 4 个格子，按 1-4 或点击使用，几秒后消失。|200 अलग चीज़ें हैं: चिंपांज़ी की 130, गोरिल्ला की 70। वे आपके 4 खानों में जाती हैं। 1-4 से या छूकर इस्तेमाल करें, कुछ सेकंड में खत्म।|Hay 200 hallazgos: 130 para chimpancés y 70 para el gorila. Van a tus 4 huecos. Úsalos con 1-4 o tocándolos; duran unos segundos.|Il y a 200 trouvailles : 130 pour les chimpanzés, 70 pour le gorille. Elles vont dans vos 4 cases. Touches 1-4 ou toucher ; effet de quelques secondes.|هناك 200 غرض: 130 للشمبانزي و70 للغوريلا. تذهب إلى خاناتك الأربع. استخدمها بالأرقام 1-4 أو باللمس، وتزول بعد ثوانٍ.|২০০ রকম জিনিস: শিম্পাঞ্জির ১৩০, গরিলার ৭০। তোমার ৪টি ঘরে জমা হয়। ১-৪ চেপে বা ছুঁয়ে ব্যবহার করো, কয়েক সেকেন্ডে শেষ।|São 200 achados: 130 para chimpanzés e 70 para o gorila. Vão para seus 4 espaços. Use com 1-4 ou tocando; duram poucos segundos.
A match needs at least 2 players.|比赛至少需要 2 名玩家。|मैच के लिए कम से कम 2 खिलाड़ी चाहिए।|Se necesitan al menos 2 jugadores.|Il faut au moins 2 joueurs.|تحتاج المباراة إلى لاعبين على الأقل.|ম্যাচের জন্য অন্তত ২ জন লাগে।|A partida precisa de pelo menos 2 jogadores.
PLAY OFFLINE|离线游玩|ऑफ़लाइन खेलें|JUGAR SIN CONEXIÓN|JOUER HORS LIGNE|العب دون اتصال|অফলাইনে খেলুন|JOGAR OFFLINE
You need at least 2 players. One is drawn as the gorilla and the rest are chimps.|至少需要 2 名玩家。抽一人当大猩猩，其余是黑猩猩。|कम से कम 2 खिलाड़ी चाहिए। एक गोरिल्ला चुना जाता है, बाकी चिंपांज़ी।|Hacen falta al menos 2 jugadores. Uno es el gorila y el resto, chimpancés.|Il faut au moins 2 joueurs. Un est tiré comme gorille, les autres sont des chimpanzés.|تحتاج لاعبين على الأقل. يُختار واحد ليكون الغوريلا والباقي شمبانزي.|অন্তত ২ জন লাগে। একজন গরিলা, বাকিরা শিম্পাঞ্জি।|São precisos pelo menos 2 jogadores. Um é o gorila e os outros, chimpanzés.
GAME SETTINGS|游戏设置|खेल सेटिंग|AJUSTES DE PARTIDA|RÉGLAGES|إعدادات اللعبة|খেলার সেটিং|AJUSTES DA PARTIDA
CUSTOM GAME|自定义游戏|अपना खेल|PARTIDA PERSONALIZADA|PARTIE PERSONNALISÉE|لعبة مخصصة|নিজের খেলা|PARTIDA PERSONALIZADA
MAP|地图|नक्शा|MAPA|CARTE|الخريطة|ম্যাপ|MAPA
TIME|时间|समय|TIEMPO|TEMPS|الوقت|সময়|TEMPO
CRATES|空投箱|बक्से|CAJAS|CAISSES|الصناديق|বাক্স|CAIXAS
MAP VOTE|投票选图|वोट से नक्शा|MAPA POR VOTO|VOTE DE CARTE|تصويت الخريطة|ভোটে ম্যাপ|MAPA POR VOTO
ON|开|चालू|SÍ|OUI|تشغيل|চালু|SIM
OFF|关|बंद|NO|NON|إيقاف|বন্ধ|NÃO
fly: hold jump|飞行：按住跳跃|उड़ान: कूद दबाएँ|vuela: mantén saltar|vol : maintenez saut|طيران: استمر بالقفز|ওড়া: লাফ চেপে রাখো|voa: segure pular
faster|更快|तेज़|más rápido|plus rapide|أسرع|দ্রুততর|mais rápido
jump higher|跳得更高|ऊँची कूद|salta más|saute plus haut|قفز أعلى|উঁচু লাফ|pula mais alto
float|飘浮|तैरना|flotas|flottement|تطفو|ভাসা|flutua
blocks hits|抵挡攻击|वार रोकता है|bloquea golpes|bloque les coups|يصد الضربات|আঘাত আটকায়|bloqueia golpes
invisible|隐身|अदृश्य|invisible|invisible|مخفي|অদৃশ্য|invisível
drops peels|丢香蕉皮|छिलके गिराता है|suelta pieles|sème des peaux|يرمي القشور|খোসা ফেলে|solta cascas
sends a decoy|放出诱饵|नकली साथी भेजता है|suelta un señuelo|envoie un leurre|يرسل خدعة|ধোঁকা পাঠায়|solta uma isca
grab faster|拿得更快|तेज़ पकड़|agarras antes|saisie rapide|إمساك أسرع|দ্রুত ধরা|pega mais rápido
run with bananas|抱着香蕉全速跑|केले लेकर पूरी रफ़्तार|corre con plátanos|courez avec les bananes|اركض بالموز|কলা নিয়ে দৌড়|corra com bananas
banana magnet|香蕉磁铁|केला चुंबक|imán de plátanos|aimant à bananes|مغناطيس موز|কলার চুম্বক|ímã de banana
next banana counts double|下一根香蕉算两倍|अगला केला दोगुना|el próximo plátano vale doble|la prochaine banane compte double|الموزة التالية مضاعفة|পরের কলা দ্বিগুণ|a próxima banana vale o dobro
teleport ahead|向前瞬移|आगे टेलीपोर्ट|teletransporte|téléportation|انتقال فوري|সামনে টেলিপোর্ট|teletransporte
super launch|超级弹射|ज़बरदस्त उछाल|superlanzamiento|superpropulsion|قذف خارق|সুপার লাফ|superlançamento
stuns the gorilla|震晕大猩猩|गोरिल्ला को सुन्न करे|aturde al gorila|étourdit le gorille|يصعق الغوريلا|গরিলাকে অবশ করে|atordoa o gorila
blinds the gorilla|让大猩猩失明|गोरिल्ला को अंधा करे|ciega al gorila|aveugle le gorille|يعمي الغوريلا|গরিলাকে অন্ধ করে|cega o gorila
slows the gorilla|减慢大猩猩|गोरिल्ला को धीमा करे|frena al gorila|ralentit le gorille|يبطئ الغوريلا|গরিলাকে ধীর করে|deixa o gorila lento
hard to hit|很难打中|निशाना लगाना मुश्किल|difícil de golpear|dur à toucher|صعب الإصابة|আঘাত করা কঠিন|difícil de acertar
quick attacks|快速攻击|तेज़ हमले|ataques rápidos|attaques rapides|هجمات سريعة|দ্রুত আক্রমণ|ataques rápidos
sees every chimp|看见所有黑猩猩|हर चिंपांज़ी दिखे|ve a todos|voit tous les chimpanzés|يرى كل الشمبانزي|সব শিম্পাঞ্জি দেখা যায়|vê todos
lays traps|布下陷阱|जाल बिछाता है|pone trampas|pose des pièges|ينصب الفخاخ|ফাঁদ পাতে|arma armadilhas
endless breath|无限体力|असीम दम|aliento infinito|souffle infini|نَفَس بلا نهاية|অফুরন্ত দম|fôlego infinito
longer reach|攻击更远|लंबी पहुँच|más alcance|plus de portée|مدى أطول|দূর পর্যন্ত আঘাত|mais alcance
harder hits|打得更狠|ज़ोरदार वार|golpes más fuertes|coups plus forts|ضربات أقوى|জোরালো আঘাত|golpes mais fortes
ground quake|大地震颤|धरती हिलाए|terremoto|séisme|زلزال|ভূমিকম্প|terremoto
pulls chimps in|把黑猩猩吸过来|चिंपांज़ी खींचे|atrae a los chimpancés|aspire les chimpanzés|يسحب الشمبانزي|শিম্পাঞ্জি টানে|puxa os chimpanzés
freezes chimps nearby|冻住附近的黑猩猩|पास के चिंपांज़ी जमाए|congela a los cercanos|gèle les chimpanzés proches|يجمّد القريبين|কাছের শিম্পাঞ্জি জমায়|congela quem está perto
loose bananas go home|散落的香蕉回堆|गिरे केले वापस|los plátanos sueltos vuelven|les bananes perdues rentrent|الموز المتناثر يعود|পড়ে থাকা কলা ফেরে|bananas soltas voltam
cannot be slipped or slowed|不会滑倒或减速|न फिसले न धीमा हो|ni resbala ni se frena|ni glissade ni ralentissement|لا ينزلق ولا يبطؤ|পিছলায় না, ধীর হয় না|não escorrega nem desacelera
may stay in the circle|可以留在圈内|घेरे में रुक सकता है|puede quedarse en el círculo|peut rester dans le cercle|يمكنه البقاء في الدائرة|বৃত্তে থাকতে পারে|pode ficar no círculo
slows all chimps|减慢所有黑猩猩|सब चिंपांज़ी धीमे|frena a todos los chimpancés|ralentit tous les chimpanzés|يبطئ كل الشمبانزي|সব শিম্পাঞ্জি ধীর|deixa todos lentos
MISSED YOU!|没打中！|निशाना चूका!|¡FALLÓ!|RATÉ !|أخطأك!|লাগেনি!|ERROU!
There are 200 different finds: 130 for chimps and 70 for the gorilla. They work at once and wear off after a few seconds.|共有 200 种道具：黑猩猩 130 种，大猩猩 70 种。拿到立即生效，几秒后消失。|200 अलग चीज़ें हैं: चिंपांज़ी के लिए 130, गोरिल्ला के लिए 70। तुरंत असर करती हैं और कुछ सेकंड में खत्म।|Hay 200 hallazgos: 130 para chimpancés y 70 para el gorila. Actúan al instante y duran unos segundos.|Il y a 200 trouvailles : 130 pour les chimpanzés et 70 pour le gorille. Effet immédiat, pendant quelques secondes.|هناك 200 غرض: 130 للشمبانزي و70 للغوريلا. تعمل فورًا وتزول بعد ثوانٍ.|২০০ রকম জিনিস: শিম্পাঞ্জির ১৩০, গরিলার ৭০। সঙ্গে সঙ্গে কাজ করে, কয়েক সেকেন্ডে শেষ।|São 200 achados: 130 para chimpanzés e 70 para o gorila. Agem na hora e duram poucos segundos.
CLICK combo · RIGHT-CLICK throw combo · E grab · SPACE leap · Q spin · R roar · F rock · C clap · V charge|左键连招 · 右键投掷连招 · E 抓 · 空格跳扑 · Q 旋转 · R 怒吼 · F 石头 · C 拍掌 · V 冲撞|क्लिक कॉम्बो · राइट-क्लिक फेंक कॉम्बो · E पकड़ · SPACE छलाँग · Q घूम · R दहाड़ · F पत्थर · C ताली · V धावा|CLIC combo · CLIC DERECHO lanzamientos · E agarrar · ESPACIO salto · Q giro · R rugido · F roca · C palmada · V embestida|CLIC combo · CLIC DROIT lancers · E saisir · ESPACE bond · Q toupie · R rugir · F rocher · C clap · V charge|نقر: تسلسل · نقر أيمن: رميات · E إمساك · SPACE وثبة · Q دوران · R زئير · F صخرة · C تصفيق · V هجمة|ক্লিক কম্বো · রাইট-ক্লিক ছোড়ার কম্বো · E ধরা · SPACE ঝাঁপ · Q ঘূর্ণি · R গর্জন · F পাথর · C তালি · V ধাওয়া|CLIQUE combo · BOTÃO DIREITO arremessos · E agarrar · ESPAÇO salto · Q giro · R rugido · F pedra · C palmas · V investida
As the gorilla, keep clicking for a three-hit combo. Right click cycles rock, triple rock and great slam. You can walk while you attack.|当大猩猩时，连续点击打出三连击。右键依次是扔石头、三连石和大重砸。攻击时可以走动。|गोरिल्ला बनकर लगातार क्लिक करें, तीन वार का कॉम्बो होगा। राइट-क्लिक से पत्थर, तीन पत्थर और बड़ी पटक बारी-बारी आते हैं। हमला करते हुए चल सकते हैं।|De gorila, sigue haciendo clic para un combo de tres golpes. El clic derecho alterna roca, triple roca y gran golpe. Puedes caminar mientras atacas.|En gorille, cliquez encore pour un combo de trois coups. Le clic droit enchaîne rocher, triple rocher et grand écrasement. Vous pouvez marcher en attaquant.|وأنت الغوريلا، واصل النقر لتسلسل من ثلاث ضربات. النقر الأيمن يبدّل بين الصخرة والصخور الثلاث والضربة الكبرى. يمكنك المشي أثناء الهجوم.|গরিলা হলে ক্লিক করতে থাকো, তিন আঘাতের কম্বো হবে। রাইট-ক্লিকে পাথর, তিন পাথর আর বড় আছাড় পালা করে আসে। আক্রমণের সময় হাঁটা যায়।|De gorila, continue clicando para um combo de três golpes. O botão direito alterna pedra, três pedras e grande pancada. Dá para andar enquanto ataca.
SUPPLY DROP!|空投来了！|सप्लाई गिरी!|¡LLEGAN SUMINISTROS!|LARGAGE !|إمدادات!|সাপ্লাই নামল!|SUPRIMENTOS!
JETPACK: HOLD JUMP|喷气背包：按住跳跃|जेटपैक: कूद दबाए रखें|MOCHILA COHETE: MANTÉN SALTAR|JETPACK : MAINTENEZ SAUT|نفاثة: استمر بالقفز|জেটপ্যাক: লাফ চেপে রাখো|JETPACK: SEGURE PULAR
ROCKET SHOES|火箭鞋|रॉकेट जूते|BOTAS COHETE|CHAUSSURES FUSÉE|حذاء صاروخي|রকেট জুতো|BOTAS FOGUETE
BUBBLE SHIELD|泡泡护盾|बुलबुला ढाल|ESCUDO BURBUJA|BOUCLIER BULLE|درع الفقاعة|বুদবুদ ঢাল|ESCUDO BOLHA
INVISIBLE|隐身|अदृश्य|INVISIBLE|INVISIBLE|مخفي|অদৃশ্য|INVISÍVEL
BANANA PEELS|香蕉皮|केले के छिलके|PIELES DE PLÁTANO|PEAUX DE BANANE|قشور الموز|কলার খোসা|CASCAS DE BANANA
DECOY CHIMP|假猩猩诱饵|नकली चिंपांज़ी|CHIMPANCÉ SEÑUELO|LEURRE CHIMPANZÉ|شمبانزي خادع|নকল শিম্পাঞ্জি|CHIMPANZÉ ISCA
TURBO|加速|टर्बो|TURBO|TURBO|توربو|টার্বো|TURBO
RAGE: QUICK ATTACKS|狂暴：快速攻击|गुस्सा: तेज़ हमले|FURIA: ATAQUES RÁPIDOS|RAGE : ATTAQUES RAPIDES|غضب: هجمات سريعة|রাগ: দ্রুত আক্রমণ|FÚRIA: ATAQUES RÁPIDOS
X-RAY VISION|透视|एक्स-रे नज़र|VISIÓN DE RAYOS X|VISION RAYONS X|رؤية سينية|এক্স-রে দৃষ্টি|VISÃO DE RAIO X
STICKY TRAPS|黏性陷阱|चिपचिपे जाल|TRAMPAS PEGAJOSAS|PIÈGES COLLANTS|فخاخ لاصقة|আঠালো ফাঁদ|ARMADILHAS GRUDENTAS
HE SLIPPED!|他滑倒了！|वो फिसल गया!|¡SE HA RESBALADO!|IL A GLISSÉ !|انزلق!|সে পিছলে পড়ল!|ELE ESCORREGOU!
SHIELD BLOCKED IT|护盾挡住了|ढाल ने रोक लिया|EL ESCUDO LO PARÓ|LE BOUCLIER A BLOQUÉ|الدرع صدّها|ঢাল আটকে দিল|O ESCUDO SEGUROU
STUCK IN A TRAP!|被陷阱黏住了！|जाल में फँस गए!|¡ATRAPADO EN UNA TRAMPA!|COINCÉ DANS UN PIÈGE !|علقت في فخ!|ফাঁদে আটকে গেছ!|PRESO NA ARMADILHA!
The bananas are at the top of the mountain. Climb up, then slide home. Watch out for rolling boulders and the mudslide.|香蕉在山顶。爬上去，再滑回家。小心滚石和泥石流。|केले पहाड़ की चोटी पर हैं। ऊपर चढ़ो, फिर फिसलकर घर आओ। लुढ़कते पत्थरों और कीचड़ के बहाव से बचो।|Los plátanos están en la cima. Sube y deslízate a casa. Cuidado con las rocas y el alud de barro.|Les bananes sont au sommet. Grimpe, puis glisse jusqu’à la maison. Attention aux rochers et à la coulée de boue.|الموز في قمة الجبل. تسلق ثم انزلق إلى البيت. احذر الصخور المتدحرجة وانهيار الطين.|কলাগুলো পাহাড়ের চূড়ায়। উপরে ওঠো, তারপর পিছলে বাড়ি ফেরো। গড়ানো পাথর আর কাদার ধস থেকে সাবধান।|As bananas estão no topo. Sobe e desliza até casa. Cuidado com as pedras e o deslizamento de lama.
Every 20 seconds crates drop near the players. Walk into one for its power. Chimps take the wooden ones, the gorilla takes the dark ones.|每 20 秒会在玩家附近空投箱子，走上去就能获得能力。黑猩猩拿木箱，大猩猩拿黑箱。|हर 20 सेकंड में खिलाड़ियों के पास बक्से गिरते हैं। शक्ति पाने के लिए उसमें जाएँ। चिंपांज़ी लकड़ी वाले लें, गोरिल्ला काले वाले।|Cada 20 segundos caen cajas cerca. Tócalas para ganar su poder. Los chimpancés cogen las de madera y el gorila las oscuras.|Toutes les 20 secondes, des caisses tombent près des joueurs. Touchez-en une pour son pouvoir. Les chimpanzés prennent les caisses en bois, le gorille les sombres.|كل 20 ثانية تسقط صناديق قرب اللاعبين. المسها لتنال قوتها. الخشبية للشمبانزي والداكنة للغوريلا.|প্রতি ২০ সেকেন্ডে খেলোয়াড়দের কাছে বাক্স পড়ে। শক্তি পেতে তাতে যাও। কাঠের বাক্স শিম্পাঞ্জির, কালো বাক্স গরিলার।|A cada 20 segundos caem caixas perto dos jogadores. Encoste para ganhar o poder. Chimpanzés pegam as de madeira, o gorila as escuras.
Chimps: jetpack, rocket shoes, shield, invisibility, banana peels, decoy. Gorilla: turbo, rage, x-ray, sticky traps.|黑猩猩：喷气背包、火箭鞋、护盾、隐身、香蕉皮、诱饵。大猩猩：加速、狂暴、透视、黏性陷阱。|चिंपांज़ी: जेटपैक, रॉकेट जूते, ढाल, अदृश्यता, केले के छिलके, नकली साथी। गोरिल्ला: टर्बो, गुस्सा, एक्स-रे, चिपचिपे जाल।|Chimpancés: mochila cohete, botas, escudo, invisibilidad, pieles de plátano, señuelo. Gorila: turbo, furia, rayos X, trampas.|Chimpanzés : jetpack, chaussures fusée, bouclier, invisibilité, peaux de banane, leurre. Gorille : turbo, rage, rayons X, pièges collants.|الشمبانزي: نفاثة، حذاء صاروخي، درع، إخفاء، قشور موز، خدعة. الغوريلا: توربو، غضب، رؤية سينية، فخاخ لاصقة.|শিম্পাঞ্জি: জেটপ্যাক, রকেট জুতো, ঢাল, অদৃশ্যতা, কলার খোসা, ধোঁকা। গরিলা: টার্বো, রাগ, এক্স-রে, আঠালো ফাঁদ।|Chimpanzés: jetpack, botas foguete, escudo, invisibilidade, cascas de banana, isca. Gorila: turbo, fúria, raio X, armadilhas.
INSTALL APP|安装应用|ऐप इंस्टॉल करें|INSTALAR APP|INSTALLER L'APPLI|ثبّت التطبيق|অ্যাপ ইনস্টল করুন|INSTALAR APP
LEAVE THE CIRCLE! {0}|快离开圆圈！{0}|घेरे से बाहर निकलो! {0}|¡SAL DEL CÍRCULO! {0}|SORTEZ DU CERCLE ! {0}|اخرج من الدائرة! {0}|বৃত্ত থেকে বেরোও! {0}|SAIA DO CÍRCULO! {0}
THE GORILLA GOT LAUNCHED!|大猩猩被弹飞了！|गोरिल्ला उड़ा दिया गया!|¡EL GORILA SALIÓ VOLANDO!|LE GORILLE EST PROPULSÉ !|طار الغوريلا!|গরিলা ছিটকে গেল!|O GORILA FOI LANÇADO!
LAUNCHED! STAY OUT OF THE CIRCLE|被弹飞了！别赖在圆圈里|उड़ा दिए गए! घेरे में मत रुको|¡SALISTE VOLANDO! NO TE QUEDES EN EL CÍRCULO|ÉJECTÉ ! NE CAMPEZ PAS DANS LE CERCLE|طِرت! لا تبقَ في الدائرة|ছিটকে গেলে! বৃত্তে থেকো না|FOI LANÇADO! NÃO FIQUE NO CÍRCULO
{0} left the game|{0} 离开了游戏|{0} खेल छोड़ गया|{0} salió de la partida|{0} a quitté la partie|{0} غادر اللعبة|{0} খেলা ছেড়ে গেছে|{0} saiu da partida
The gorilla, {0}, left the game|大猩猩 {0} 离开了游戏|गोरिल्ला {0} खेल छोड़ गया|El gorila, {0}, salió de la partida|Le gorille, {0}, a quitté la partie|الغوريلا {0} غادر اللعبة|গরিলা {0} খেলা ছেড়ে গেছে|O gorila, {0}, saiu da partida
A computer player takes over|电脑玩家接手|कंप्यूटर खिलाड़ी ने जगह ली|Un jugador de la máquina toma su lugar|L'ordinateur prend sa place|يتولى الكمبيوتر مكانه|কম্পিউটার তার জায়গা নিল|O computador assume o lugar
{0} joined the game|{0} 加入了游戏|{0} खेल में आया|{0} entró en la partida|{0} a rejoint la partie|{0} انضم إلى اللعبة|{0} খেলায় যোগ দিল|{0} entrou na partida
Picking a new gorilla…|正在重新抽大猩猩…|नया गोरिल्ला चुना जा रहा है…|Sorteando un nuevo gorila…|Tirage d'un nouveau gorille…|يجري اختيار غوريلا جديدة…|নতুন গরিলা বাছা হচ্ছে…|Sorteando um novo gorila…
DOWNLOAD APP|下载应用|ऐप डाउनलोड करें|DESCARGAR APP|TÉLÉCHARGER|حمّل التطبيق|অ্যাপ নামান|BAIXAR APP
On iPhone: open this page in Safari, tap Share, then Add to Home Screen.|iPhone：用 Safari 打开本页，点“分享”，再点“添加到主屏幕”。|iPhone: इस पेज को Safari में खोलें, Share दबाएँ, फिर Add to Home Screen.|En iPhone: abre la página en Safari, toca Compartir y Añadir a pantalla de inicio.|Sur iPhone : ouvrez la page dans Safari, touchez Partager puis Sur l'écran d'accueil.|على iPhone: افتح الصفحة في Safari، اضغط مشاركة ثم إضافة إلى الشاشة الرئيسية.|iPhone: Safari-তে পাতাটি খুলে Share চাপুন, তারপর Add to Home Screen।|No iPhone: abra no Safari, toque em Compartilhar e Adicionar à Tela de Início.
In your browser menu, choose Install app or Add to Home screen.|在浏览器菜单里选择“安装应用”或“添加到主屏幕”。|ब्राउज़र मेन्यू में Install app या Add to Home screen चुनें।|En el menú del navegador, elige Instalar app o Añadir a pantalla de inicio.|Dans le menu du navigateur, choisissez Installer ou Ajouter à l'écran d'accueil.|من قائمة المتصفح اختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية.|ব্রাউজার মেনু থেকে Install app বা Add to Home screen বেছে নিন।|No menu do navegador, escolha Instalar app ou Adicionar à tela inicial.
VOTE FOR THE MAP|投票选地图|मैप के लिए वोट करें|VOTA EL MAPA|VOTEZ POUR LA CARTE|صوّت للخريطة|ম্যাপের জন্য ভোট দিন|VOTE NO MAPA
The closest players with the best connection are picked first.|优先匹配距离最近、网络最好的玩家。|सबसे पास और अच्छे कनेक्शन वाले खिलाड़ी पहले चुने जाते हैं।|Primero se eligen los jugadores más cercanos y con mejor conexión.|Les joueurs les plus proches et les mieux connectés sont choisis en premier.|يُختار أولًا أقرب اللاعبين وأفضلهم اتصالًا.|সবচেয়ে কাছের ও ভালো সংযোগের খেলোয়াড় আগে বাছা হয়।|Os jogadores mais próximos e com melhor conexão entram primeiro.
CHIMP|黑猩猩|चिंपांज़ी|CHIMPANCÉ|CHIMPANZÉ|الشمبانزي|শিম্পাঞ্জি|CHIMPANZÉ
LOCKER ROOM|更衣室|लॉकर रूम|VESTUARIO|VESTIAIRE|غرفة الملابس|সাজঘর|VESTIÁRIO
FUR|毛色|फर|PELAJE|PELAGE|الفرو|পশম|PELAGEM
PANTS|裤子|पैंट|PANTALÓN|PANTALON|البنطال|প্যান্ট|CALÇA
FACE|眼镜|चेहरा|CARA|VISAGE|الوجه|মুখ|ROSTO
HAT|帽子|टोपी|GORRO|CHAPEAU|القبعة|টুপি|CHAPÉU
NECK|项链|गला|CUELLO|COU|الرقبة|গলা|PESCOÇO
SURPRISE ME|随机搭配|कुछ भी चुनो|AL AZAR|SURPRENDS-MOI|فاجئني|চমক দাও|ME SURPREENDA
PLAY WITH RANDOMS|和陌生人匹配|अनजान खिलाड़ियों के साथ खेलें|JUGAR CON DESCONOCIDOS|JOUER AVEC DES INCONNUS|العب مع غرباء|অচেনাদের সাথে খেলুন|JOGAR COM DESCONHECIDOS
Finding players…|正在寻找玩家…|खिलाड़ी ढूँढे जा रहे हैं…|Buscando jugadores…|Recherche de joueurs…|جارٍ البحث عن لاعبين…|খেলোয়াড় খোঁজা হচ্ছে…|Procurando jogadores…
ROCK|石头|पत्थर|ROCA|ROCHER|صخرة|পাথর|PEDRA
CLAP|拍掌|ताली|PALMADA|CLAP|تصفيق|তালি|PALMAS
CHARGE|冲撞|धावा|EMBESTIR|CHARGE|هجمة|ধাওয়া|INVESTIDA
PLAY|开始游戏|खेलें|JUGAR|JOUER|العب|খেলুন|JOGAR
PLAY WITH FRIENDS|和朋友一起玩|दोस्तों के साथ खेलें|JUGAR CON AMIGOS|JOUER ENTRE AMIS|العب مع الأصدقاء|বন্ধুদের সাথে খেলুন|JOGAR COM AMIGOS
ACCOUNT: {0}|账号：{0}|खाता: {0}|CUENTA: {0}|COMPTE : {0}|الحساب: {0}|অ্যাকাউন্ট: {0}|CONTA: {0}
SIGN UP / SIGN IN|注册 / 登录|साइन अप / साइन इन|CREAR CUENTA / ENTRAR|S'INSCRIRE / SE CONNECTER|إنشاء حساب / دخول|সাইন আপ / সাইন ইন|CRIAR CONTA / ENTRAR
MUSIC ON|音乐：开|संगीत चालू|MÚSICA: SÍ|MUSIQUE : OUI|الموسيقى: تعمل|সঙ্গীত চালু|MÚSICA: SIM
MUSIC OFF|音乐：关|संगीत बंद|MÚSICA: NO|MUSIQUE : NON|الموسيقى: متوقفة|সঙ্গীত বন্ধ|MÚSICA: NÃO
WINTER HOLIDAYS|冬日佳节|सर्दियों का त्योहार|FIESTAS DE INVIERNO|FÊTES D’HIVER|أعياد الشتاء|শীতের উৎসব|FESTAS DE INVERNO
SPRING BLOOM|春暖花开|वसंत बहार|FLORES DE PRIMAVERA|FLEURS DU PRINTEMPS|أزهار الربيع|বসন্তের ফুল|FLORES DA PRIMAVERA
SUMMER PARTY|夏日派对|गर्मी की पार्टी|FIESTA DE VERANO|FÊTE D’ÉTÉ|حفلة الصيف|গ্রীষ্মের পার্টি|FESTA DE VERÃO
SPOOKY HARVEST|惊魂丰收|डरावनी फ़सल|COSECHA ESPELUZNANTE|MOISSON FRISSON|حصاد مرعب|ভূতুড়ে ফসল|COLHEITA ASSOMBRADA
EASY|简单|आसान|FÁCIL|FACILE|سهل|সহজ|FÁCIL
MEDIUM|中等|मध्यम|MEDIO|MOYEN|متوسط|মাঝারি|MÉDIO
HARD|困难|कठिन|DIFÍCIL|DIFFICILE|صعب|কঠিন|DIFÍCIL
NO MORE RESPAWNS|不能再复活了|अब वापसी नहीं|YA NO REAPARECES|PLUS DE RÉAPPARITION|لا عودة بعد الآن|আর ফেরা যাবে না|SEM MAIS RETORNOS
KNACK|特长|खासियत|HABILIDAD|TALENT|المهارة|দক্ষতা|TALENTO
ALL-ROUNDER|全能|हरफ़नमौला|COMPLETO|POLYVALENT|متكامل|সব্যসাচী|COMPLETO
FAST|快速|तेज़|RÁPIDO|RAPIDE|سريع|দ্রুত|RÁPIDO
STRONG|强壮|ताक़तवर|FUERTE|FORT|قوي|শক্তিশালী|FORTE
SNEAKY|潜行|चालाक|SIGILOSO|DISCRET|متسلل|চতুর|SORRATEIRO
GOLDEN BANANA! WORTH 3|金香蕉！值 3 个|सुनहरा केला! 3 के बराबर|¡BANANA DE ORO! VALE 3|BANANE EN OR ! VAUT 3|موزة ذهبية! تساوي 3|সোনার কলা! ৩টির সমান|BANANA DOURADA! VALE 3
{0} HAS THE GOLDEN BANANA|{0} 拿到了金香蕉|{0} के पास सुनहरा केला है|{0} TIENE LA BANANA DE ORO|{0} A LA BANANE EN OR|{0} لديه الموزة الذهبية|{0} সোনার কলা পেয়েছে|{0} ESTÁ COM A BANANA DOURADA
YOU STOLE HIS HAT!|你偷了他的帽子！|तुमने उसकी टोपी चुरा ली!|¡LE ROBASTE EL SOMBRERO!|TU AS VOLÉ SON CHAPEAU !|سرقت قبعته!|তুমি তার টুপি চুরি করেছ!|VOCÊ ROUBOU O CHAPÉU DELE!
THEY STOLE YOUR HAT!|他们偷了你的帽子！|उन्होंने तुम्हारी टोपी चुरा ली!|¡TE ROBARON EL SOMBRERO!|ON T’A VOLÉ TON CHAPEAU !|سرقوا قبعتك!|ওরা তোমার টুপি চুরি করেছে!|ROUBARAM SEU CHAPÉU!
{0} STOLE HIS HAT|{0} 偷了他的帽子|{0} ने उसकी टोपी चुरा ली|{0} LE ROBÓ EL SOMBRERO|{0} LUI A VOLÉ SON CHAPEAU|{0} سرق قبعته|{0} তার টুপি চুরি করেছে|{0} ROUBOU O CHAPÉU DELE
A FRIEND SAVED YOU!|队友救了你！|दोस्त ने तुम्हें बचाया!|¡UN AMIGO TE SALVÓ!|UN AMI T’A SAUVÉ !|صديق أنقذك!|এক বন্ধু তোমাকে বাঁচাল!|UM AMIGO SALVOU VOCÊ!
HELP!|救命！|मदद!|¡AYUDA!|À L’AIDE !|النجدة!|বাঁচাও!|SOCORRO!
GORILLA HERE!|大猩猩在这！|गोरिल्ला यहाँ है!|¡EL GORILA AQUÍ!|LE GORILLE EST LÀ !|الغوريلا هنا!|গরিলা এখানে!|GORILA AQUI!
PEEL|香蕉皮|छिलका|CÁSCARA|PEAU|قشرة|খোসা|CASCA
SHOUT|呼叫|आवाज़|GRITAR|CRIER|نادِ|ডাকো|GRITAR
SECOND WIND! FULL BREATH, FASTER FEET|爆发！体力全满，跑得更快|नया जोश! पूरा दम, तेज़ कदम|¡SEGUNDO AIRE! ALIENTO LLENO Y MÁS VELOZ|SECOND SOUFFLE ! SOUFFLE PLEIN, PLUS RAPIDE|طاقة جديدة! نَفَس كامل وسرعة أكبر|নতুন দম! পুরো শ্বাস, দ্রুত পা|NOVO FÔLEGO! FÔLEGO CHEIO E MAIS RÁPIDO
HE IS FURIOUS! RUN|他暴怒了！快跑|वो आग-बबूला है! भागो|¡ESTÁ FURIOSO! CORRE|IL EST FURIEUX ! COURS|إنه غاضب جدًا! اهرب|সে ভীষণ রেগে গেছে! দৌড়াও|ELE ESTÁ FURIOSO! CORRA
MOVE!|快躲开！|हटो!|¡MUÉVETE!|BOUGE !|تحرّك!|সরো!|SAIA DAÍ!
Chimps can stand by a knocked-out friend to get them up, jump on the gorilla from behind to steal his hat, hide in barrels and bushes, and throw peels (G). Z shouts where the gorilla is, X shouts for help.|黑猩猩可以站在倒下的队友旁边把他拉起来，从背后跳上大猩猩偷他的帽子，躲进木桶和灌木丛，扔香蕉皮（G）。Z 报告大猩猩位置，X 呼救。|चिम्प गिरे हुए साथी के पास खड़े होकर उसे उठा सकते हैं, पीछे से गोरिल्ला पर कूदकर उसकी टोपी चुरा सकते हैं, ड्रम और झाड़ियों में छिप सकते हैं, और छिलके फेंक सकते हैं (G)। Z से गोरिल्ला की जगह बताओ, X से मदद माँगो।|Los chimpancés pueden levantar a un amigo caído quedándose a su lado, saltar sobre el gorila por detrás para robarle el sombrero, esconderse en barriles y arbustos, y lanzar cáscaras (G). Z avisa dónde está el gorila, X pide ayuda.|Les chimpanzés peuvent relever un ami KO en restant à côté, sauter sur le gorille par derrière pour voler son chapeau, se cacher dans les tonneaux et les buissons, et lancer des peaux de banane (G). Z signale le gorille, X appelle à l’aide.|يمكن للشمبانزي الوقوف بجانب صديق مطروح لإنهاضه، والقفز على الغوريلا من الخلف لسرقة قبعته، والاختباء في البراميل والشجيرات، ورمي القشور (G). ‏Z للإبلاغ عن الغوريلا وX لطلب النجدة.|শিম্পাঞ্জিরা পড়ে যাওয়া বন্ধুর পাশে দাঁড়িয়ে তাকে তুলতে পারে, পেছন থেকে গরিলার ওপর লাফিয়ে টুপি চুরি করতে পারে, পিপে আর ঝোপে লুকাতে পারে, আর খোসা ছুঁড়তে পারে (G)। Z দিয়ে গরিলার জায়গা জানাও, X দিয়ে সাহায্য চাও।|Os chimpanzés podem levantar um amigo caído ficando ao lado, pular no gorila por trás para roubar o chapéu, se esconder em barris e arbustos, e jogar cascas (G). Z avisa onde está o gorila, X pede ajuda.
As the gorilla you can grab boulders and logs and throw them, flatten walls and thin trees with heavy blows, and follow footprints. When most bananas are gone you get a short second wind.|当大猩猩时，你可以抓起巨石和木头扔出去，用重击砸倒墙和细树，还能追踪脚印。香蕉快没了时，你会短暂爆发。|गोरिल्ला बनकर आप चट्टानें और लट्ठे उठाकर फेंक सकते हैं, भारी वार से दीवारें और पतले पेड़ गिरा सकते हैं, और पैरों के निशान देख सकते हैं। ज़्यादातर केले चले जाने पर आपको थोड़ी देर नया जोश मिलता है।|Como gorila puedes agarrar rocas y troncos y lanzarlos, derribar muros y árboles finos con golpes fuertes, y seguir huellas. Cuando casi no quedan bananas recibes un breve segundo aire.|En gorille, tu peux saisir rochers et troncs pour les lancer, abattre murs et arbres fins avec des coups lourds, et suivre les traces. Quand il reste peu de bananes, tu as un court second souffle.|بصفتك الغوريلا يمكنك حمل الصخور وجذوع الأشجار ورميها، وهدم الجدران والأشجار النحيلة بالضربات الثقيلة، وتتبع آثار الأقدام. عندما يذهب معظم الموز تحصل على طاقة قصيرة.|গরিলা হয়ে তুমি পাথর আর কাঠের গুঁড়ি তুলে ছুঁড়তে পারো, ভারী আঘাতে দেয়াল আর সরু গাছ ভাঙতে পারো, আর পায়ের ছাপ দেখতে পারো। বেশিরভাগ কলা চলে গেলে অল্প সময়ের জন্য নতুন দম পাও।|Como gorila você pode agarrar pedras e troncos e arremessar, derrubar muros e árvores finas com golpes pesados, e seguir pegadas. Quando quase não há bananas, você ganha um breve novo fôlego.
MODES|模式|मोड|MODOS|MODES|الأوضاع|মোড|MODOS
TUTORIAL|教程|ट्यूटोरियल|TUTORIAL|TUTORIEL|الدرس التعليمي|টিউটোরিয়াল|TUTORIAL
Learn by doing, one step at a time.|边做边学，一步一步来。|करके सीखो, एक-एक कदम।|Aprende haciendo, paso a paso.|Apprends en jouant, étape par étape.|تعلّم بالتجربة خطوة بخطوة.|করে শেখো, এক ধাপ করে।|Aprenda fazendo, um passo de cada vez.
PRACTICE GORILLA|大猩猩练习|गोरिल्ला अभ्यास|PRÁCTICA DE GORILA|ENTRAÎNEMENT GORILLE|تدريب الغوريلا|গরিলা অনুশীলন|TREINO DE GORILA
Be the gorilla. Endless breath, no clock.|扮演大猩猩。体力无限，没有时限。|गोरिल्ला बनो। असीम दम, कोई घड़ी नहीं।|Sé el gorila. Aliento infinito, sin reloj.|Sois le gorille. Souffle infini, sans chrono.|كن الغوريلا. نَفَس بلا نهاية وبلا وقت.|গরিলা হও। অফুরন্ত দম, সময়সীমা নেই।|Seja o gorila. Fôlego infinito, sem relógio.
DAILY CHALLENGE|每日挑战|रोज़ की चुनौती|RETO DIARIO|DÉFI DU JOUR|تحدي اليوم|দৈনিক চ্যালেঞ্জ|DESAFIO DO DIA
One map and one twist a day, the same for everyone.|每天一张地图一个变化，人人相同。|हर दिन एक नक्शा और एक मोड़, सबके लिए एक जैसा।|Un mapa y una sorpresa al día, igual para todos.|Une carte et une surprise par jour, la même pour tous.|خريطة ومفاجأة كل يوم، نفسها للجميع.|প্রতিদিন একটা ম্যাপ আর একটা চমক, সবার জন্য একই।|Um mapa e uma surpresa por dia, igual para todos.
DOUBLE TROUBLE|双重麻烦|दोहरी मुसीबत|DOBLE PROBLEMA|DOUBLE PROBLÈME|مشكلة مزدوجة|দ্বিগুণ বিপদ|PROBLEMA EM DOBRO
Eight chimps against two gorillas.|八只黑猩猩对两只大猩猩。|दो गोरिल्लों के ख़िलाफ़ आठ चिम्प।|Ocho chimpancés contra dos gorilas.|Huit chimpanzés contre deux gorilles.|ثمانية شمبانزي ضد غوريلتين.|দুই গরিলার বিরুদ্ধে আট শিম্পাঞ্জি।|Oito chimpanzés contra dois gorilas.
GORILLA TAG|大猩猩抓人|गोरिल्ला पकड़म-पकड़ाई|PILLA-PILLA GORILA|CHAT GORILLE|مطاردة الغوريلا|গরিলা ছোঁয়াছুঁয়ি|PEGA-PEGA GORILA
Get caught and you turn into a gorilla. Last two minutes.|被抓到就变成大猩猩。坚持两分钟。|पकड़े गए तो गोरिल्ला बन जाओगे। दो मिनट टिको।|Si te atrapan te vuelves gorila. Aguanta dos minutos.|Attrapé, tu deviens gorille. Tiens deux minutes.|إذا أُمسكت تصبح غوريلا. اصمد دقيقتين.|ধরা পড়লে গরিলা হয়ে যাবে। দুই মিনিট টিকে থাকো।|Se for pego você vira gorila. Aguente dois minutos.
KING OF THE PILE|香蕉堆之王|ढेर का राजा|REY DEL MONTÓN|ROI DU TAS|ملك الكومة|স্তূপের রাজা|REI DO MONTE
Stand on the bananas. First to 40 seconds wins.|站在香蕉上。先满40秒者胜。|केलों पर खड़े रहो। पहले 40 सेकंड वाला जीतेगा।|Quédate sobre las bananas. Gana quien llegue a 40 segundos.|Reste sur les bananes. Le premier à 40 secondes gagne.|قف فوق الموز. أول من يبلغ 40 ثانية يفوز.|কলার ওপর দাঁড়াও। আগে ৪০ সেকেন্ড করলে জয়।|Fique sobre as bananas. O primeiro a 40 segundos vence.
SURVIVAL|生存|सर्वाइवल|SUPERVIVENCIA|SURVIE|البقاء|টিকে থাকা|SOBREVIVÊNCIA
One life. He only gets faster.|只有一条命。他越来越快。|एक जान। वो बस तेज़ होता जाता है।|Una vida. Él solo se vuelve más rápido.|Une vie. Il ne fait qu'accélérer.|حياة واحدة. وهو يزداد سرعة.|একটাই জীবন। সে শুধু দ্রুত হয়।|Uma vida. Ele só fica mais rápido.
BOSS GORILLA|大猩猩头目|बॉस गोरिल्ला|GORILA JEFE|GORILLE BOSS|الغوريلا الزعيم|বস গরিলা|GORILA CHEFE
Throw bananas at him (10 damage). Banking one only does 4.|用香蕉砸他（伤害10）。运回一根只算4。|उस पर केले फेंको (10 नुकसान)। केला जमा करने पर सिर्फ़ 4।|Lánzale bananas (10 de daño). Guardar una solo hace 4.|Lance-lui des bananes (10 dégâts). En rapporter une n'en fait que 4.|ارمه بالموز (ضرر 10). إيداع موزة يساوي 4 فقط.|তাকে কলা ছুঁড়ে মারো (১০ ক্ষতি)। জমা দিলে মাত্র ৪।|Arremesse bananas nele (10 de dano). Guardar uma só causa 4.
LOW GRAVITY|低重力|कम गुरुत्व|POCA GRAVEDAD|FAIBLE GRAVITÉ|جاذبية منخفضة|কম মাধ্যাকর্ষণ|BAIXA GRAVIDADE
GOLDEN RUSH|金蕉热潮|सुनहरी होड़|FIEBRE DORADA|RUÉE VERS L'OR|حمّى الذهب|সোনার হিড়িক|CORRIDA DO OURO
FURIOUS GORILLA|暴怒大猩猩|गुस्सैल गोरिल्ला|GORILA FURIOSO|GORILLE FURIEUX|غوريلا غاضبة|রাগী গরিলা|GORILA FURIOSO
BIG HAUL|大丰收|बड़ी लूट|GRAN BOTÍN|GROS BUTIN|غنيمة كبيرة|বড় দাঁও|GRANDE SAQUE
BEST {0}|最佳 {0}|सर्वश्रेष्ठ {0}|RÉCORD {0}|RECORD {0}|الأفضل {0}|সেরা {0}|RECORDE {0}
AGAIN|再来一次|फिर से|OTRA VEZ|ENCORE|مرة أخرى|আবার|DE NOVO
You lasted {0}.|你坚持了 {0}。|तुम {0} टिके।|Aguantaste {0}.|Tu as tenu {0}.|صمدت {0}.|তুমি {0} টিকেছ।|Você aguentou {0}.
You held the pile for {0} seconds.|你占据香蕉堆 {0} 秒。|तुमने ढेर {0} सेकंड संभाला।|Dominaste el montón {0} segundos.|Tu as tenu le tas {0} secondes.|سيطرت على الكومة {0} ثانية.|তুমি {0} সেকেন্ড স্তূপ ধরে রেখেছ।|Você dominou o monte por {0} segundos.
The boss is beaten.|头目被打败了。|बॉस हार गया।|El jefe ha caído.|Le boss est vaincu.|هُزم الزعيم.|বস হেরে গেছে।|O chefe foi derrotado.
He had {0} health left.|他还剩 {0} 生命。|उसकी {0} सेहत बची थी।|Le quedaban {0} de vida.|Il lui restait {0} points de vie.|بقي له {0} من الصحة.|তার {0} স্বাস্থ্য বাকি ছিল।|Ele ainda tinha {0} de vida.
Done in {0}.|用时 {0}。|{0} में पूरा।|Logrado en {0}.|Réussi en {0}.|أنجزت في {0}.|{0}-এ শেষ।|Concluído em {0}.
You caught every chimp.|你抓住了所有黑猩猩。|तुमने सारे चिम्प पकड़ लिए।|Atrapaste a todos los chimpancés.|Tu as attrapé tous les chimpanzés.|أمسكت كل الشمبانزي.|তুমি সব শিম্পাঞ্জি ধরেছ।|Você pegou todos os chimpanzés.
You got away.|你逃掉了。|तुम बच निकले।|Te escapaste.|Tu t'es échappé.|نجوت.|তুমি পালাতে পেরেছ।|Você escapou.
Somebody got away.|有人逃掉了。|कोई बच निकला।|Alguien escapó.|Quelqu'un s'est échappé.|أحدهم نجا.|কেউ পালিয়ে গেছে।|Alguém escapou.
Everyone was caught.|所有人都被抓了。|सब पकड़े गए।|Todos fueron atrapados.|Tout le monde a été attrapé.|أُمسك الجميع.|সবাই ধরা পড়েছে।|Todos foram pegos.
Throw bananas at him (E)|用香蕉砸他（E）|उस पर केले फेंको (E)|Lánzale bananas (E)|Lance-lui des bananes (E)|ارمه بالموز (E)|তাকে কলা ছুঁড়ে মারো (E)|Arremesse bananas nele (E)
CAUGHT! NOW YOU ARE A GORILLA|被抓了！现在你是大猩猩|पकड़े गए! अब तुम गोरिल्ला हो|¡ATRAPADO! AHORA ERES GORILA|ATTRAPÉ ! TU ES UN GORILLE|أُمسكت! أنت الآن غوريلا|ধরা পড়েছ! এখন তুমি গরিলা|PEGO! AGORA VOCÊ É UM GORILA
{0} IS A GORILLA NOW|{0} 变成大猩猩了|{0} अब गोरिल्ला है|{0} AHORA ES GORILA|{0} EST UN GORILLE|{0} أصبح غوريلا|{0} এখন গরিলা|{0} AGORA É UM GORILA
Move with W A S D|用 W A S D 移动|W A S D से चलो|Muévete con W A S D|Déplace-toi avec W A S D|تحرّك بمفاتيح W A S D|W A S D দিয়ে চলো|Ande com W A S D
Push the left stick to move|推动左摇杆移动|चलने के लिए बाईं स्टिक दबाओ|Empuja el stick izquierdo|Pousse le stick gauche|ادفع العصا اليسرى للحركة|চলতে বাম স্টিক ঠেলো|Empurre o analógico esquerdo
Press SPACE to jump|按空格键跳跃|कूदने के लिए SPACE दबाओ|Pulsa ESPACIO para saltar|Appuie sur ESPACE pour sauter|اضغط المسافة للقفز|লাফাতে SPACE চাপো|Aperte ESPAÇO para pular
Tap JUMP|点跳跃|JUMP दबाओ|Toca SALTAR|Touche SAUTER|المس القفز|JUMP চাপো|Toque em PULAR
Go to the banana pile and grab one|去香蕉堆拿一根|केलों के ढेर पर जाओ और एक उठाओ|Ve al montón y agarra una banana|Va au tas et prends une banane|اذهب إلى كومة الموز وخذ واحدة|কলার স্তূপে গিয়ে একটা নাও|Vá até o monte e pegue uma
Carry it to the green flag. E throws it|把它带到绿旗。E 可以扔|इसे हरे झंडे तक ले जाओ। E से फेंको|Llévala a la bandera verde. E la lanza|Porte-la au drapeau vert. E la lance|احملها إلى العلم الأخضر. E لرميها|সবুজ পতাকায় নিয়ে যাও। E দিয়ে ছোঁড়া|Leve até a bandeira verde. E arremessa
Carry it to the green flag. THROW throws it|把它带到绿旗。“扔”键可以扔|इसे हरे झंडे तक ले जाओ। THROW से फेंको|Llévala a la bandera verde. LANZAR la lanza|Porte-la au drapeau vert. LANCER la lance|احملها إلى العلم الأخضر. زر الرمي لرميها|সবুজ পতাকায় নিয়ে যাও। THROW দিয়ে ছোঁড়া|Leve até a bandeira verde. JOGAR arremessa
Press G to throw a banana peel|按 G 扔香蕉皮|छिलका फेंकने के लिए G दबाओ|Pulsa G para lanzar una cáscara|Appuie sur G pour lancer une peau|اضغط G لرمي قشرة|খোসা ছুঁড়তে G চাপো|Aperte G para jogar uma casca
Tap PEEL to throw a banana peel|点“香蕉皮”扔出去|छिलका फेंकने के लिए PEEL दबाओ|Toca CÁSCARA para lanzar una|Touche PEAU pour en lancer une|المس قشرة لرميها|খোসা ছুঁড়তে PEEL চাপো|Toque em CASCA para jogar
He is awake! When the ground turns red, get out or roll with Q|他醒了！地面变红时快躲开，或按 Q 翻滚|वो जाग गया! ज़मीन लाल हो तो हटो या Q से लुढ़को|¡Despertó! Si el suelo se pone rojo, sal o rueda con Q|Il est réveillé ! Sol rouge : sors ou roule avec Q|لقد استيقظ! إذا احمرّت الأرض فاخرج أو تدحرج بـ Q|সে জেগেছে! মাটি লাল হলে সরো বা Q দিয়ে গড়াও|Ele acordou! Chão vermelho: saia ou role com Q
He is awake! When the ground turns red, get out or tap ROLL|他醒了！地面变红时快躲开，或点翻滚|वो जाग गया! ज़मीन लाल हो तो हटो या ROLL दबाओ|¡Despertó! Si el suelo se pone rojo, sal o toca RODAR|Il est réveillé ! Sol rouge : sors ou touche ROULADE|لقد استيقظ! إذا احمرّت الأرض فاخرج أو المس التدحرج|সে জেগেছে! মাটি লাল হলে সরো বা ROLL চাপো|Ele acordou! Chão vermelho: saia ou toque em ROLAR
Well done. You are ready. Press MENU|做得好。你准备好了。按菜单|शाबाश। तुम तैयार हो। MENU दबाओ|Bien hecho. Estás listo. Pulsa MENÚ|Bravo. Tu es prêt. Appuie sur MENU|أحسنت. أنت جاهز. اضغط القائمة|দারুণ। তুমি তৈরি। MENU চাপো|Muito bem. Você está pronto. Aperte MENU
Well done. You are ready. Tap MENU|做得好。你准备好了。点菜单|शाबाश। तुम तैयार हो। MENU दबाओ|Bien hecho. Estás listo. Toca MENÚ|Bravo. Tu es prêt. Touche MENU|أحسنت. أنت جاهز. المس القائمة|দারুণ। তুমি তৈরি। MENU চাপো|Muito bem. Você está pronto. Toque em MENU
COCONUTS ARE FALLING!|椰子掉下来了！|नारियल गिर रहे हैं!|¡CAEN COCOS!|DES NOIX DE COCO TOMBENT !|جوز الهند يتساقط!|নারকেল পড়ছে!|COCOS CAINDO!
THE VOLCANO IS ERUPTING!|火山喷发了！|ज्वालामुखी फट रहा है!|¡EL VOLCÁN ENTRA EN ERUPCIÓN!|LE VOLCAN ENTRE EN ÉRUPTION !|البركان يثور!|আগ্নেয়গিরি জেগেছে!|O VULCÃO ENTROU EM ERUPÇÃO!
METEOR SHOWER!|流星雨！|उल्का वर्षा!|¡LLUVIA DE METEOROS!|PLUIE DE MÉTÉORES !|وابل نيازك!|উল্কাবৃষ্টি!|CHUVA DE METEOROS!
GUMBALL STORM!|口香糖球风暴！|गमबॉल तूफ़ान!|¡TORMENTA DE CHICLES!|TEMPÊTE DE BONBONS !|عاصفة علكة!|গামবল ঝড়!|TEMPESTADE DE CHICLETES!
ROCKSLIDE!|山崩！|चट्टानें गिर रही हैं!|¡DERRUMBE!|ÉBOULEMENT !|انهيار صخري!|পাথর ধস!|DESLIZAMENTO!
AVALANCHE!|雪崩！|हिमस्खलन!|¡AVALANCHA!|AVALANCHE !|انهيار ثلجي!|তুষারধস!|AVALANCHE!
TRAFFIC!|车流来了！|ट्रैफ़िक!|¡TRÁFICO!|CIRCULATION !|زحمة سير!|গাড়ি আসছে!|TRÂNSITO!
TUMBLEWEEDS!|风滚草！|लुढ़कती झाड़ियाँ!|¡PLANTAS RODADORAS!|BUISSONS ROULANTS !|أعشاب متدحرجة!|গড়ানো ঝোপ!|BOLAS DE FENO!
A GHOSTLY FOG ROLLS IN|幽灵般的雾气袭来|भूतिया कोहरा छा रहा है|LLEGA UNA NIEBLA FANTASMAL|UN BROUILLARD FANTÔME ARRIVE|ضباب شبحي يقترب|ভুতুড়ে কুয়াশা নামছে|UMA NÉVOA FANTASMA CHEGA
SEA MIST!|海雾！|समुद्री धुंध!|¡BRUMA MARINA!|BRUME DE MER !|ضباب البحر!|সাগরের কুয়াশা!|NÉVOA DO MAR!
NEW MAPS|换一批地图|नए नक्शे|OTROS MAPAS|AUTRES CARTES|خرائط أخرى|নতুন ম্যাপ|OUTROS MAPAS
LEVEL BUILDER|关卡编辑器|लेवल बिल्डर|CREADOR DE NIVELES|ÉDITEUR DE NIVEAUX|صانع المراحل|লেভেল বিল্ডার|CRIADOR DE FASES
Make your own map and play it.|制作自己的地图并游玩。|अपना नक्शा बनाओ और खेलो।|Crea tu propio mapa y juégalo.|Crée ta carte et joue-la.|اصنع خريطتك والعبها.|নিজের ম্যাপ বানিয়ে খেলো।|Crie seu mapa e jogue.
WIDE WALL|横墙|चौड़ी दीवार|MURO ANCHO|MUR LARGE|جدار عرضي|আড়াআড়ি দেয়াল|MURO LARGO
DEEP WALL|竖墙|गहरी दीवार|MURO LARGO|MUR PROFOND|جدار طولي|লম্বালম্বি দেয়াল|MURO FUNDO
TOWER|高塔|मीनार|TORRE|TOUR|برج|টাওয়ার|TORRE
PLATFORM|平台|चबूतरा|PLATAFORMA|PLATEFORME|منصة|মঞ্চ|PLATAFORMA
TREE|树|पेड़|ÁRBOL|ARBRE|شجرة|গাছ|ÁRVORE
BARREL|木桶|ड्रम|BARRIL|TONNEAU|برميل|পিপে|BARRIL
BUSH|灌木|झाड़ी|ARBUSTO|BUISSON|شجيرة|ঝোপ|ARBUSTO
BOULDER|巨石|चट्टान|ROCA|ROCHER|صخرة|পাথর|PEDRA
LOG|木头|लट्ठा|TRONCO|TRONC|جذع|কাঠের গুঁড়ি|TRONCO
JUMP PAD|弹跳垫|उछाल पैड|TRAMPOLÍN|TREMPLIN|منصة قفز|লাফানোর প্যাড|TRAMPOLIM
VINE|藤蔓|बेल|LIANA|LIANE|كرمة|লতা|CIPÓ
ZIPLINE|滑索|ज़िपलाइन|TIROLESA|TYROLIENNE|حبل انزلاق|জিপলাইন|TIROLESA
ERASE|擦除|मिटाओ|BORRAR|GOMME|ممحاة|মুছো|APAGAR
WORLD|世界|दुनिया|MUNDO|MONDE|العالم|দুনিয়া|MUNDO
PLAY IT|开始游玩|खेलो|JUGARLO|JOUER|العبها|খেলো|JOGAR
CLEAR ALL|全部清除|सब साफ़ करो|BORRAR TODO|TOUT EFFACER|مسح الكل|সব মুছো|LIMPAR TUDO
TAP AGAIN TO CLEAR|再点一次清除|साफ़ करने के लिए फिर दबाओ|TOCA OTRA VEZ PARA BORRAR|TOUCHE ENCORE POUR EFFACER|المس مجددًا للمسح|মুছতে আবার চাপো|TOQUE DE NOVO PARA LIMPAR
COMBINED INTO {0}|合成了 {0}|मिलकर बना {0}|COMBINADO EN {0}|COMBINÉ EN {0}|اندمجت في {0}|মিলে হলো {0}|COMBINADO EM {0}
LEGENDARY CRATE!|传说宝箱！|महान क्रेट!|¡CAJA LEGENDARIA!|CAISSE LÉGENDAIRE !|صندوق أسطوري!|কিংবদন্তি বাক্স!|CAIXA LENDÁRIA!
SAME AS LAST TIME|和上次一样|पिछली बार वाले|IGUAL QUE ANTES|COMME LA DERNIÈRE FOIS|كالمرة السابقة|আগেরবারের মতো|IGUAL À ÚLTIMA VEZ
ITEM BOOK|道具图鉴|आइटम बुक|LIBRO DE OBJETOS|LIVRE DES OBJETS|كتاب الأدوات|আইটেম বই|LIVRO DE ITENS
Open crates to fill it.|打开箱子来收集。|क्रेट खोलकर इसे भरो।|Abre cajas para llenarlo.|Ouvre des caisses pour le remplir.|افتح الصناديق لملئه.|বাক্স খুলে এটা ভরো।|Abra caixas para preenchê-lo.
COINS|金币|सिक्के|MONEDAS|PIÈCES|عملات|কয়েন|MOEDAS
{0} WINS IN A ROW|连胜 {0} 场|लगातार {0} जीत|{0} VICTORIAS SEGUIDAS|{0} VICTOIRES D'AFFILÉE|{0} انتصارات متتالية|টানা {0} জয়|{0} VITÓRIAS SEGUIDAS
NEW SEASON FUR IN THE LOCKER|更衣室有新的节日毛色|लॉकर में नया मौसमी फर|NUEVO PELAJE DE TEMPORADA EN EL VESTUARIO|NOUVEAU PELAGE DE SAISON AU VESTIAIRE|فرو موسمي جديد في الغرفة|সাজঘরে নতুন মৌসুমি পশম|NOVA PELAGEM DA ESTAÇÃO NO VESTIÁRIO
AWARD: {0}|获得成就：{0}|इनाम: {0}|LOGRO: {0}|SUCCÈS : {0}|إنجاز: {0}|পুরস্কার: {0}|CONQUISTA: {0}
Win 3 matches in {0} to earn it|在{0}赢3场即可获得|{0} में 3 मैच जीतकर पाओ|Gana 3 partidas en {0} para conseguirlo|Gagne 3 matchs pendant {0} pour l'obtenir|اربح 3 مباريات في {0} للحصول عليه|{0}-এ ৩টি ম্যাচ জিতলে পাবে|Vença 3 partidas em {0} para ganhar
BUY|购买|ख़रीदो|COMPRAR|ACHETER|شراء|কেনো|COMPRAR
DANCE|舞蹈|नाच|BAILE|DANSE|رقصة|নাচ|DANÇA
CHEER|欢呼|जयकार|VITOREAR|ACCLAMER|هتاف|উল্লাস|COMEMORAR
AWARDS|成就|इनाम|LOGROS|SUCCÈS|الإنجازات|পুরস্কার|CONQUISTAS
LEADERBOARD|排行榜|लीडरबोर्ड|CLASIFICACIÓN|CLASSEMENT|المتصدرون|সেরাদের তালিকা|PLACAR
The leaderboard is not switched on yet.|排行榜尚未开启。|लीडरबोर्ड अभी चालू नहीं हुआ है।|La clasificación aún no está activada.|Le classement n'est pas encore activé.|لم يتم تفعيل قائمة المتصدرين بعد.|সেরাদের তালিকা এখনো চালু হয়নি।|O placar ainda não foi ativado.
Nobody is on it yet. Sign in and play.|榜上还没人。登录后开玩吧。|अभी कोई नहीं है। साइन इन करके खेलो।|Aún no hay nadie. Inicia sesión y juega.|Personne pour l'instant. Connecte-toi et joue.|لا أحد بعد. سجّل الدخول والعب.|এখনো কেউ নেই। সাইন ইন করে খেলো।|Ainda não há ninguém. Entre e jogue.
Not enough coins yet. Play to earn more.|金币不够。去玩游戏赚更多。|सिक्के कम हैं। खेलकर और कमाओ।|Faltan monedas. Juega para ganar más.|Pas assez de pièces. Joue pour en gagner.|العملات لا تكفي. العب لتكسب المزيد.|কয়েন কম। আরও পেতে খেলো।|Moedas insuficientes. Jogue para ganhar mais.
LEVEL {0}|等级 {0}|स्तर {0}|NIVEL {0}|NIVEAU {0}|المستوى {0}|স্তর {0}|NÍVEL {0}
ROOKIE|新手|नौसिखिया|NOVATO|DÉBUTANT|مبتدئ|নবীন|NOVATO
SNEAK|小贼|छुपा रुस्तम|SIGILOSO|FURTIF|متسلل|চুপিসারে|SORRATEIRO
BANDIT|大盗|डाकू|BANDIDO|BANDIT|لص|ডাকাত|BANDIDO
MASTER THIEF|神偷|महाचोर|LADRÓN MAESTRO|MAÎTRE VOLEUR|لص محترف|ওস্তাদ চোর|MESTRE LADRÃO
LEGEND|传奇|दिग्गज|LEYENDA|LÉGENDE|أسطورة|কিংবদন্তি|LENDA
FIRST HEIST|首次得手|पहली चोरी|PRIMER GOLPE|PREMIER CASSE|أول سرقة|প্রথম চুরি|PRIMEIRO GOLPE
Win a match.|赢一场比赛。|एक मैच जीतो।|Gana una partida.|Gagne un match.|اربح مباراة.|একটি ম্যাচ জেতো।|Vença uma partida.
BUSY HANDS|忙碌双手|फुर्तीले हाथ|MANOS OCUPADAS|MAINS ACTIVES|أيدٍ نشيطة|ব্যস্ত হাত|MÃOS OCUPADAS
Bank 5 bananas in one match.|一场运回5根香蕉。|एक मैच में 5 केले जमा करो।|Guarda 5 bananas en una partida.|Rapporte 5 bananes en un match.|أودع 5 موزات في مباراة.|এক ম্যাচে ৫টি কলা জমা দাও।|Guarde 5 bananas numa partida.
KING KONG|金刚|किंग कॉन्ग|KING KONG|KING KONG|كينغ كونغ|কিং কং|KING KONG
Win as the gorilla.|扮演大猩猩获胜。|गोरिल्ला बनकर जीतो।|Gana siendo el gorila.|Gagne en gorille.|اربح وأنت الغوريلا.|গরিলা হয়ে জেতো।|Vença como gorila.
TOUGH NUT|硬骨头|सख़्त जान|DURO DE ROER|CORIACE|صلب العود|শক্ত বাদাম|OSSO DURO
Win with the gorilla on Hard.|困难模式下获胜。|कठिन पर जीतो।|Gana con el gorila en difícil.|Gagne avec le gorille en difficile.|اربح والغوريلا على الصعب.|কঠিন মোডে জেতো।|Vença com o gorila no difícil.
HAT TRICK|帽子戏法|टोपी का कमाल|TRUCO DEL SOMBRERO|TOUR DU CHAPEAU|خدعة القبعة|টুপির কেরামতি|TRUQUE DO CHAPÉU
Steal the gorilla’s hat.|偷走大猩猩的帽子。|गोरिल्ला की टोपी चुराओ।|Roba el sombrero del gorila.|Vole le chapeau du gorille.|اسرق قبعة الغوريلا.|গরিলার টুপি চুরি করো।|Roube o chapéu do gorila.
SOLID GOLD|纯金|खरा सोना|ORO PURO|OR MASSIF|ذهب خالص|খাঁটি সোনা|OURO PURO
Bank a golden banana.|运回一根金香蕉。|सुनहरा केला जमा करो।|Guarda una banana de oro.|Rapporte une banane en or.|أودع موزة ذهبية.|একটি সোনার কলা জমা দাও।|Guarde uma banana dourada.
GOOD FRIEND|好伙伴|अच्छा दोस्त|BUEN AMIGO|BON AMI|صديق وفيّ|ভালো বন্ধু|BOM AMIGO
Get a knocked-out friend up.|扶起倒下的队友。|गिरे दोस्त को उठाओ।|Levanta a un amigo caído.|Relève un ami KO.|أنهض صديقًا مطروحًا.|পড়ে যাওয়া বন্ধুকে তোলো।|Levante um amigo caído.
UNTOUCHABLE|毫发无伤|अछूत|INTOCABLE|INTOUCHABLE|لا يُمس|অধরা|INTOCÁVEL
Win without being hit once.|一次都没被打中就获胜。|बिना एक भी चोट जीतो।|Gana sin que te golpeen.|Gagne sans être touché.|اربح دون أن تُضرب.|একবারও মার না খেয়ে জেতো।|Vença sem levar um golpe.
ON FIRE|势不可挡|धमाकेदार|EN RACHA|EN FEU|مشتعل|দুর্দান্ত ফর্মে|PEGANDO FOGO
Win 3 matches in a row.|连赢3场。|लगातार 3 मैच जीतो।|Gana 3 partidas seguidas.|Gagne 3 matchs de suite.|اربح 3 مباريات متتالية.|টানা ৩টি ম্যাচ জেতো।|Vença 3 partidas seguidas.
REGULAR|常客|नियमित खिलाड़ी|HABITUAL|HABITUÉ|زبون دائم|নিয়মিত|FREGUÊS
Play 10 matches.|玩10场。|10 मैच खेलो।|Juega 10 partidas.|Joue 10 matchs.|العب 10 مباريات.|১০টি ম্যাচ খেলো।|Jogue 10 partidas.
SURVIVOR|幸存者|बचने वाला|SUPERVIVIENTE|SURVIVANT|ناجٍ|টিকে থাকা যোদ্ধা|SOBREVIVENTE
Last 3 minutes in Survival.|在生存模式坚持3分钟。|सर्वाइवल में 3 मिनट टिको।|Aguanta 3 minutos en Supervivencia.|Tiens 3 minutes en Survie.|اصمد 3 دقائق في البقاء.|সারভাইভালে ৩ মিনিট টেকো।|Aguente 3 minutos na Sobrevivência.
DAILY BREAD|每日功课|रोज़ की रोटी|PAN DE CADA DÍA|PAIN QUOTIDIEN|خبز اليوم|রোজকার রুটি|PÃO DE CADA DIA
Beat a Daily Challenge.|完成一次每日挑战。|एक रोज़ की चुनौती जीतो।|Supera un reto diario.|Réussis un défi du jour.|اهزم تحدي اليوم.|একটি দৈনিক চ্যালেঞ্জ জেতো।|Vença um desafio do dia.
GIANT SLAYER|屠巨者|दानव-संहारक|MATAGIGANTES|TUEUR DE GÉANTS|قاهر العمالقة|দৈত্য বধকারী|MATADOR DE GIGANTES
Beat the Boss Gorilla.|击败大猩猩头目。|बॉस गोरिल्ला को हराओ।|Vence al Gorila Jefe.|Bats le Gorille Boss.|اهزم الغوريلا الزعيم.|বস গরিলাকে হারাও।|Derrote o Gorila Chefe.
GRADUATE|毕业生|स्नातक|GRADUADO|DIPLÔMÉ|خريج|স্নাতক|FORMADO
Finish the tutorial.|完成教程。|ट्यूटोरियल पूरा करो।|Termina el tutorial.|Termine le tutoriel.|أنهِ الدرس التعليمي.|টিউটোরিয়াল শেষ করো।|Termine o tutorial.
MY FRIENDS|我的好友|मेरे दोस्त|MIS AMIGOS|MES AMIS|أصدقائي|আমার বন্ধু|MEUS AMIGOS
OPEN ROOMS|公开房间|खुले कमरे|SALAS ABIERTAS|SALONS OUVERTS|غرف مفتوحة|খোলা রুম|SALAS ABERTAS
MUTE|静音|म्यूट|SILENCIAR|MUET|كتم|মিউট|SILENCIAR
UNMUTE|取消静音|अनम्यूट|ACTIVAR VOZ|RÉTABLIR|إلغاء الكتم|আনমিউট|REATIVAR
REPORT|举报|रिपोर्ट|DENUNCIAR|SIGNALER|إبلاغ|রিপোর্ট|DENUNCIAR
OPEN TO ANYONE: ON|所有人可加入：开|सबके लिए खुला: चालू|ABIERTA A TODOS: SÍ|OUVERT À TOUS : OUI|مفتوحة للجميع: نعم|সবার জন্য খোলা: চালু|ABERTA A TODOS: SIM
OPEN TO ANYONE: OFF|所有人可加入：关|सबके लिए खुला: बंद|ABIERTA A TODOS: NO|OUVERT À TOUS : NON|مفتوحة للجميع: لا|সবার জন্য খোলা: বন্ধ|ABERTA A TODOS: NÃO
INVITE A FRIEND|邀请好友|दोस्त को बुलाओ|INVITAR A UN AMIGO|INVITER UN AMI|ادعُ صديقًا|বন্ধুকে ডাকো|CONVIDAR UM AMIGO
Sign in to add friends.|登录后添加好友。|दोस्त जोड़ने के लिए साइन इन करो।|Inicia sesión para añadir amigos.|Connecte-toi pour ajouter des amis.|سجّل الدخول لإضافة أصدقاء.|বন্ধু যোগ করতে সাইন ইন করো।|Entre para adicionar amigos.
ADD|添加|जोड़ो|AÑADIR|AJOUTER|إضافة|যোগ করো|ADICIONAR
INVITE|邀请|बुलाओ|INVITAR|INVITER|دعوة|আমন্ত্রণ|CONVIDAR
REMOVE|移除|हटाओ|QUITAR|RETIRER|إزالة|সরাও|REMOVER
ACCEPT|接受|स्वीकार|ACEPTAR|ACCEPTER|قبول|গ্রহণ|ACEITAR
DECLINE|拒绝|मना करो|RECHAZAR|REFUSER|رفض|প্রত্যাখ্যান|RECUSAR
asked|已发送|पूछा गया|enviada|demandé|أُرسل الطلب|পাঠানো হয়েছে|enviado
No friends yet. Type a name above.|还没有好友。在上面输入名字。|अभी कोई दोस्त नहीं। ऊपर नाम लिखो।|Aún no tienes amigos. Escribe un nombre arriba.|Pas encore d'amis. Écris un nom ci-dessus.|لا أصدقاء بعد. اكتب اسمًا أعلاه.|এখনো বন্ধু নেই। ওপরে নাম লেখো।|Ainda sem amigos. Digite um nome acima.
No open rooms right now. Make one and switch on OPEN TO ANYONE.|目前没有公开房间。自己建一个并打开“所有人可加入”。|अभी कोई खुला कमरा नहीं। एक बनाओ और सबके लिए खोलो।|No hay salas abiertas. Crea una y ábrela a todos.|Aucun salon ouvert. Crées-en un et ouvre-le à tous.|لا توجد غرف مفتوحة الآن. أنشئ واحدة وافتحها للجميع.|এখন কোনো খোলা রুম নেই। একটা বানিয়ে সবার জন্য খুলে দাও।|Nenhuma sala aberta. Crie uma e abra a todos.
REFRESH|刷新|ताज़ा करो|ACTUALIZAR|ACTUALISER|تحديث|রিফ্রেশ|ATUALIZAR
{0} INVITED YOU|{0} 邀请了你|{0} ने तुम्हें बुलाया|{0} TE INVITÓ|{0} T'INVITE|{0} دعاك|{0} তোমাকে ডেকেছে|{0} CONVIDOU VOCÊ
Could not reach your friends list|无法读取好友列表|दोस्तों की सूची नहीं खुली|No se pudo abrir tu lista de amigos|Impossible d'ouvrir ta liste d'amis|تعذر الوصول إلى قائمة الأصدقاء|বন্ধু তালিকা আনা গেল না|Não foi possível abrir sua lista de amigos
You are friends now|你们现在是好友了|अब तुम दोस्त हो|Ahora son amigos|Vous êtes amis|أنتما صديقان الآن|তোমরা এখন বন্ধু|Agora vocês são amigos
Friend request sent|好友请求已发送|दोस्ती का अनुरोध भेजा|Solicitud enviada|Demande envoyée|تم إرسال طلب الصداقة|বন্ধুত্বের অনুরোধ পাঠানো হলো|Pedido enviado
Invite sent|邀请已发送|न्योता भेजा|Invitación enviada|Invitation envoyée|تم إرسال الدعوة|আমন্ত্রণ পাঠানো হলো|Convite enviado
Reported. Thank you!|已举报，谢谢！|रिपोर्ट हो गई। धन्यवाद!|Denunciado. ¡Gracias!|Signalé. Merci !|تم الإبلاغ. شكرًا!|রিপোর্ট হয়েছে। ধন্যবাদ!|Denunciado. Obrigado!
{0} is muted|{0} 已静音|{0} म्यूट है|{0} silenciado|{0} est muet|تم كتم {0}|{0} মিউট করা হলো|{0} silenciado
JUMP: next|跳跃：下一个|JUMP: अगला|SALTAR: siguiente|SAUTER : suivant|القفز: التالي|JUMP: পরেরটা|PULAR: próximo
SPACE: next|空格：下一个|SPACE: अगला|ESPACIO: siguiente|ESPACE : suivant|المسافة: التالي|SPACE: পরেরটা|ESPAÇO: próximo
lets do this|开干吧|चलो करते हैं|vamos allá|allons-y|هيا بنا|চলো শুরু করি|bora lá
split up|分头行动|अलग हो जाओ|sepárense|séparez-vous|تفرقوا|আলাদা হও|se separem
mine now|现在是我的了|अब मेरा है|ahora es mía|c'est à moi|صارت لي|এখন আমার|agora é minha
not the face|别打脸|चेहरे पर नहीं|en la cara no|pas le visage|ليس الوجه|মুখে না|na cara não
i saw stars|我眼冒金星|तारे दिख गए|vi las estrellas|j'ai vu des étoiles|رأيت النجوم|চোখে তারা দেখলাম|vi estrelas
easy one|小菜一碟|आसान था|facilita|trop facile|كانت سهلة|সহজ ছিল|essa foi fácil
who is next|下一个是谁|अगला कौन|quién sigue|au suivant|من التالي|এবার কে|quem é o próximo
flat as a pancake|被压成饼了|चपाती बन गया|hecho tortilla|plat comme une crêpe|صرت كالفطيرة|চ্যাপ্টা রুটি|virei panqueca
i am fine. mostly|我没事。大概吧|मैं ठीक हूँ, लगभग|estoy bien. casi|ça va. à peu près|أنا بخير. تقريبًا|আমি ঠিক আছি, প্রায়|tô bem. quase
my ears|我的耳朵|मेरे कान|mis oídos|mes oreilles|أذناي|আমার কান|meus ouvidos
one more push|再加把劲|एक और ज़ोर|un empujón más|encore un effort|دفعة أخيرة|আর একটু|só mais um esforço
we go again|再来一次|फिर चलते हैं|otra vez|on remet ça|نعيدها|আবার হবে|vamos de novo
REPLAY|回放|रीप्ले|REPETICIÓN|REVOIR|إعادة|রিপ্লে|REPLAY
SETTINGS|设置|सेटिंग्स|AJUSTES|RÉGLAGES|الإعدادات|সেটিংস|CONFIGURAÇÕES
MUSIC|音乐|संगीत|MÚSICA|MUSIQUE|الموسيقى|সঙ্গীত|MÚSICA
SOUNDS|音效|आवाज़ें|SONIDOS|SONS|الأصوات|শব্দ|SONS
CAMERA SPEED|镜头速度|कैमरा गति|VELOCIDAD DE CÁMARA|VITESSE CAMÉRA|سرعة الكاميرا|ক্যামেরার গতি|VELOCIDADE DA CÂMERA
BUTTON SIZE|按钮大小|बटन का आकार|TAMAÑO DE BOTONES|TAILLE DES BOUTONS|حجم الأزرار|বোতামের আকার|TAMANHO DOS BOTÕES
LOW GRAPHICS|低画质|कम ग्राफ़िक्स|GRÁFICOS BAJOS|GRAPHISMES BAS|رسومات منخفضة|কম গ্রাফিক্স|GRÁFICOS BAIXOS
COLOUR-BLIND|色盲模式|रंग-अंधता|DALTÓNICO|DALTONIEN|عمى الألوان|বর্ণান্ধ|DALTÔNICO
MINI-MAP|小地图|छोटा नक्शा|MINIMAPA|MINI-CARTE|خريطة مصغرة|ছোট ম্যাপ|MINIMAPA
MOVE BUTTONS|移动按钮|बटन हिलाओ|MOVER BOTONES|DÉPLACER LES BOUTONS|تحريك الأزرار|বোতাম সরাও|MOVER BOTÕES
CHANGE KEYS|更改按键|कुंजियाँ बदलो|CAMBIAR TECLAS|CHANGER LES TOUCHES|تغيير المفاتيح|কী বদলাও|MUDAR TECLAS
Press the new key (ESC cancels)|按新按键（ESC 取消）|नई कुंजी दबाओ (ESC रद्द)|Pulsa la nueva tecla (ESC cancela)|Appuie sur la nouvelle touche (ESC annule)|اضغط المفتاح الجديد (ESC للإلغاء)|নতুন কী চাপো (ESC বাতিল)|Aperte a nova tecla (ESC cancela)
That key is taken by the game|该按键已被游戏占用|वह कुंजी खेल की है|Esa tecla la usa el juego|Cette touche est réservée au jeu|هذا المفتاح محجوز للعبة|ঐ কীটি খেলার|Essa tecla é do jogo
RESET|重置|रीसेट|RESTABLECER|RÉINITIALISER|إعادة ضبط|রিসেট|REDEFINIR
DONE|完成|हो गया|LISTO|TERMINÉ|تم|হয়ে গেছে|PRONTO
Drag the buttons where you like them|把按钮拖到你喜欢的位置|बटनों को जहाँ चाहो खींचो|Arrastra los botones donde quieras|Fais glisser les boutons où tu veux|اسحب الأزرار إلى حيث تريد|বোতাম টেনে পছন্দের জায়গায় নাও|Arraste os botões para onde quiser
FORWARD|前进|आगे|AVANZAR|AVANCER|للأمام|সামনে|AVANÇAR
BACK UP|后退|पीछे|RETROCEDER|RECULER|للخلف|পেছনে|RECUAR
LEFT|左|बाएँ|IZQUIERDA|GAUCHE|يسار|বামে|ESQUERDA
RIGHT|右|दाएँ|DERECHA|DROITE|يمين|ডানে|DIREITA
SPRINT|冲刺|तेज़ दौड़|CORRER|SPRINT|ركض سريع|দৌড়|CORRER
In winter and summer, press B to throw snowballs or water balloons. In spring, find the hidden eggs for coins.|冬天和夏天按 B 扔雪球或水球。春天寻找藏起来的彩蛋赚金币。|सर्दी और गर्मी में B दबाकर बर्फ़ के गोले या पानी के गुब्बारे फेंको। वसंत में छुपे अंडे ढूँढकर सिक्के पाओ।|En invierno y verano, pulsa B para lanzar bolas de nieve o globos de agua. En primavera, busca los huevos escondidos para ganar monedas.|En hiver et en été, appuie sur B pour lancer boules de neige ou bombes à eau. Au printemps, trouve les oeufs cachés pour des pièces.|في الشتاء والصيف اضغط B لرمي كرات الثلج أو بالونات الماء. في الربيع ابحث عن البيض المخفي لكسب العملات.|শীতে আর গ্রীষ্মে B চেপে বরফের গোলা বা জলের বেলুন ছোঁড়ো। বসন্তে লুকানো ডিম খুঁজে কয়েন জেতো।|No inverno e no verão, aperte B para jogar bolas de neve ou balões de água. Na primavera, ache os ovos escondidos para ganhar moedas.
SNOWBALL|雪球|बर्फ़ गोला|BOLA DE NIEVE|BOULE DE NEIGE|كرة ثلج|বরফ গোলা|BOLA DE NEVE
BALLOON|水球|गुब्बारा|GLOBO|BOMBE À EAU|بالون|বেলুন|BALÃO
EGG FOUND|找到彩蛋|अंडा मिला|HUEVO ENCONTRADO|OEUF TROUVÉ|وجدت بيضة|ডিম পাওয়া গেছে|OVO ENCONTRADO
EVERY EGG FOUND!|彩蛋全部找到！|सारे अंडे मिल गए!|¡TODOS LOS HUEVOS!|TOUS LES OEUFS !|وجدت كل البيض!|সব ডিম পাওয়া গেছে!|TODOS OS OVOS!
SPLASH|投掷|फेंको|LANZAR BOLA|LANCER BOULE|رمي الكرة|ছোঁড়া|ARREMESSAR
SEASONS|赛季|सीज़न|TEMPORADAS|SAISONS|المواسم|মৌসুম|TEMPORADAS
{0} OF {1} SEEN|已见过 {0}/{1}|{1} में से {0} देखे|{0} DE {1} VISTAS|{0} SUR {1} VUES|شوهد {0} من {1}|{1}টির মধ্যে {0}টি দেখা|{0} DE {1} VISTAS
NOW: {0}. A new one in {1} days.|现在：{0}。{1} 天后换新。|अभी: {0}। {1} दिन में नया।|AHORA: {0}. Otra en {1} días.|EN CE MOMENT : {0}. Une autre dans {1} jours.|الآن: {0}. موسم جديد بعد {1} يوم.|এখন: {0}। {1} দিন পর নতুন।|AGORA: {0}. Outra em {1} dias.
WINTER|冬季|सर्दी|INVIERNO|HIVER|الشتاء|শীত|INVERNO
SPRING|春季|वसंत|PRIMAVERA|PRINTEMPS|الربيع|বসন্ত|PRIMAVERA
SUMMER|夏季|गर्मी|VERANO|ÉTÉ|الصيف|গ্রীষ্ম|VERÃO
AUTUMN|秋季|पतझड़|OTOÑO|AUTOMNE|الخريف|শরৎ|OUTONO
HUNT|寻宝|खोजो|BUSCAR|CHASSE|بحث|খোঁজা|CAÇAR
FOUND ONE|找到一个|एक मिला|HALLAZGO|TROUVÉ|وجدت واحدة|একটা পেলে|ACHOU UM
FOUND THEM ALL!|全部找到！|सब मिल गए!|¡TODOS ENCONTRADOS!|TOUT TROUVÉ !|وجدت الكل!|সব পেয়ে গেছ!|ACHOU TODOS!
There are 60 seasons, a new one every week. Each has its own game: throw things with B, or find ten hidden treats for coins.|共有60个赛季，每周换一个。每个都有自己的玩法：按 B 投掷，或寻找十个隐藏宝物赚金币。|60 सीज़न हैं, हर हफ़्ते नया। हर एक का अपना खेल: B से चीज़ें फेंको, या दस छुपी चीज़ें ढूँढकर सिक्के पाओ।|Hay 60 temporadas, una nueva cada semana. Cada una tiene su juego: lanza cosas con B o busca diez premios escondidos para ganar monedas.|Il y a 60 saisons, une nouvelle chaque semaine. Chacune a son jeu : lance des objets avec B, ou trouve dix trésors cachés pour des pièces.|هناك 60 موسمًا، موسم جديد كل أسبوع. لكل منها لعبته: ارمِ الأشياء بـ B أو ابحث عن عشرة كنوز مخفية لكسب العملات.|৬০টি মৌসুম আছে, প্রতি সপ্তাহে নতুন। প্রতিটির নিজস্ব খেলা: B দিয়ে জিনিস ছোঁড়ো, বা দশটি লুকানো জিনিস খুঁজে কয়েন পাও।|São 60 temporadas, uma nova por semana. Cada uma tem seu jogo: jogue coisas com B ou ache dez prêmios escondidos para ganhar moedas.
Remove this friend?|删除这个好友？|इस दोस्त को हटाएँ?|¿Quitar este amigo?|Retirer cet ami ?|إزالة هذا الصديق؟|এই বন্ধুকে সরাবে?|Remover este amigo?
YES|是|हाँ|SÍ|OUI|نعم|হ্যাঁ|SIM
NO|否|नहीं|NO|NON|لا|না|NÃO
That message cannot be sent|这条消息无法发送|यह संदेश नहीं भेजा जा सकता|Ese mensaje no se puede enviar|Ce message ne peut pas être envoyé|لا يمكن إرسال هذه الرسالة|এই বার্তা পাঠানো যাবে না|Essa mensagem não pode ser enviada
You can only chat with friends|只能和好友聊天|सिर्फ़ दोस्तों से चैट कर सकते हो|Solo puedes chatear con amigos|Tu ne peux discuter qu'avec des amis|يمكنك الدردشة مع الأصدقاء فقط|শুধু বন্ধুদের সাথে চ্যাট করা যায়|Você só pode conversar com amigos
Say hello. Be kind, and never share anything about yourself.|打个招呼吧。友善一点，不要透露任何个人信息。|नमस्ते कहो। अच्छे रहो और अपने बारे में कुछ न बताओ।|Saluda. Sé amable y nunca compartas datos tuyos.|Dis bonjour. Sois gentil et ne partage jamais rien sur toi.|ألقِ التحية. كن لطيفًا ولا تشارك أي شيء عن نفسك.|হ্যালো বলো। ভালো থেকো, নিজের কোনো তথ্য দিও না।|Diga olá. Seja gentil e nunca conte nada sobre você.
Type a message|输入消息|संदेश लिखो|Escribe un mensaje|Écris un message|اكتب رسالة|বার্তা লেখো|Digite uma mensagem
Your friend needs to have the game open to get it.|好友需要打开游戏才能收到。|दोस्त का गेम खुला होना चाहिए।|Tu amigo debe tener el juego abierto para recibirlo.|Ton ami doit avoir le jeu ouvert pour le recevoir.|يجب أن تكون اللعبة مفتوحة عند صديقك ليستلمها.|পেতে হলে বন্ধুর গেম খোলা থাকতে হবে।|Seu amigo precisa estar com o jogo aberto para receber.
seen on their screen|对方已收到|उन तक पहुँच गया|le llegó|bien reçu|وصلت إليه|পৌঁছেছে|chegou
not there yet|尚未送达|अभी नहीं पहुँचा|aún no llega|pas encore arrivé|لم تصل بعد|এখনো পৌঁছায়নি|ainda não chegou
MIC ON|麦克风开|माइक चालू|MICRO SÍ|MICRO OUI|الميكروفون يعمل|মাইক চালু|MIC LIGADO
MIC OFF|麦克风关|माइक बंद|MICRO NO|MICRO NON|الميكروفون مغلق|মাইক বন্ধ|MIC DESLIGADO
Voice chat is only for rooms with friends|语音聊天仅限好友房间|वॉइस चैट सिर्फ़ दोस्तों के कमरे में|La voz es solo para salas con amigos|La voix est réservée aux salons entre amis|الدردشة الصوتية لغرف الأصدقاء فقط|ভয়েস চ্যাট শুধু বন্ধুদের রুমে|Voz só em salas com amigos
Sign in to use voice chat|登录后才能使用语音|वॉइस चैट के लिए साइन इन करो|Inicia sesión para usar la voz|Connecte-toi pour parler|سجّل الدخول لاستخدام الصوت|ভয়েস চ্যাটের জন্য সাইন ইন করো|Entre para usar a voz
MUDSLIDE! JUMP IT!|泥石流！跳过去！|कीचड़ का बहाव! कूदो!|¡ALUD DE BARRO! ¡SÁLTALO!|COULÉE DE BOUE ! SAUTE !|انهيار طيني! اقفز فوقه!|কাদার ধস! লাফ দাও!|DESLIZAMENTO! SALTA!
MODE|模式|मोड|MODO|MODE|الوضع|মোড|MODO
NORMAL|普通|सामान्य|NORMAL|NORMAL|عادي|সাধারণ|NORMAL
MY LEVEL|我的关卡|मेरा लेवल|MI NIVEL|MON NIVEAU|مرحلتي|আমার লেভেল|MEU NÍVEL
Make a level first: MODES, then LEVEL BUILDER.|先做一个关卡：模式，然后关卡编辑器。|पहले एक लेवल बनाओ: मोड, फिर लेवल बिल्डर।|Primero crea un nivel: MODOS, luego EDITOR.|Crée d’abord un niveau : MODES, puis ÉDITEUR.|اصنع مرحلة أولاً: الأوضاع ثم محرر المراحل.|আগে একটা লেভেল বানাও: মোড, তারপর লেভেল বিল্ডার।|Cria um nível primeiro: MODOS, depois EDITOR.
BANANA VILLAGE|香蕉村|केला गाँव|ALDEA BANANA|VILLAGE BANANE|قرية الموز|কলা গ্রাম|ALDEIA BANANA
FIRST STEPS|第一步|पहले कदम|PRIMEROS PASOS|PREMIERS PAS|الخطوات الأولى|প্রথম ধাপ|PRIMEIROS PASSOS
THE ORCHARD|果园|बाग़|EL HUERTO|LE VERGER|البستان|বাগান|O POMAR
THE OLD WALL|古墙|पुरानी दीवार|EL VIEJO MURO|LE VIEUX MUR|السور القديم|পুরনো দেয়াল|O MURO VELHO
TWIN TOWERS|双塔|जुड़वाँ मीनारें|TORRES GEMELAS|TOURS JUMELLES|البرجان|জোড়া মিনার|TORRES GÉMEAS
STONE BRIDGES|石桥|पत्थर के पुल|PUENTES DE PIEDRA|PONTS DE PIERRE|الجسور الحجرية|পাথরের সেতু|PONTES DE PEDRA
THE SPIRAL|螺旋|घुमाव|LA ESPIRAL|LA SPIRALE|الحلزون|প্যাঁচ|A ESPIRAL
THE GATEHOUSE|门楼|द्वारघर|LA PUERTA|LA PORTE|البوابة|তোরণ|O PORTÃO
ROCK GARDEN|石园|चट्टान बाग़|JARDÍN DE ROCAS|JARDIN DE PIERRES|حديقة الصخور|পাথরের বাগান|JARDIM DE PEDRAS
THE LABYRINTH|迷宫|भूलभुलैया|EL LABERINTO|LE LABYRINTHE|المتاهة|গোলকধাঁধা|O LABIRINTO
TEMPLE STEPS|神庙台阶|मंदिर की सीढ़ियाँ|ESCALERAS DEL TEMPLO|MARCHES DU TEMPLE|درج المعبد|মন্দিরের সিঁড়ি|DEGRAUS DO TEMPLO
THREE RINGS|三重环|तीन घेरे|TRES ANILLOS|TROIS ANNEAUX|ثلاث حلقات|তিন বলয়|TRÊS ANÉIS
THE LOOKOUTS|瞭望塔|निगरानी मीनारें|LOS MIRADORES|LES BELVÉDÈRES|أبراج المراقبة|পাহারা মিনার|OS MIRANTES
FALLEN PILLARS|倒下的石柱|गिरे खंभे|PILARES CAÍDOS|PILIERS TOMBÉS|الأعمدة الساقطة|ভাঙা স্তম্ভ|PILARES CAÍDOS
THE CANOPY|树冠|पेड़ों की छत|LAS COPAS|LA CANOPÉE|قمم الأشجار|গাছের ছাউনি|A COPA
ZIGZAG PASS|之字山口|टेढ़ा दर्रा|PASO EN ZIGZAG|COL EN ZIGZAG|الممر المتعرج|আঁকাবাঁকা পথ|PASSO EM ZIGUEZAGUE
WATCH FIRES|烽火|पहरे की आग|FOGATAS|FEUX DE GUET|نيران الحراسة|পাহারার আগুন|FOGUEIRAS
CROWN OF STONE|石冠|पत्थर का ताज|CORONA DE PIEDRA|COURONNE DE PIERRE|تاج الحجر|পাথরের মুকুট|COROA DE PEDRA
THE LAST LADDER|最后的阶梯|आख़िरी सीढ़ी|LA ÚLTIMA ESCALERA|LA DERNIÈRE ÉCHELLE|السلم الأخير|শেষ মই|A ÚLTIMA ESCADA
THE KING SUMMIT|王者之巅|राजा की चोटी|LA CIMA DEL REY|LE SOMMET DU ROI|قمة الملك|রাজার চূড়া|O CUME DO REI
PUNCH|出拳|घूँसा|PUÑETAZO|COUP DE POING|لكمة|ঘুষি|SOCO
THROW ROCKS|扔石头|पत्थर फेंको|LANZAR ROCAS|LANCER DES PIERRES|ارمِ الصخور|পাথর ছোড়ো|JOGAR PEDRAS
AVALANCHE|雪崩|हिमस्खलन|AVALANCHA|AVALANCHE|انهيار|ধস|AVALANCHE
TOOLS|工具|औज़ार|HERRAMIENTAS|OUTILS|أدوات|সরঞ্জাম|FERRAMENTAS
CRATE FINDS|箱子道具|क्रेट की चीज़ें|COSAS DE CAJAS|TROUVAILLES|غنائم الصناديق|বাক্সের জিনিস|ACHADOS DE CAIXA
ATTACKS|攻击|हमले|ATAQUES|ATTAQUES|الهجمات|আক্রমণ|ATAQUES
Mini|迷你|मिनी|Mini|Mini|صغير|মিনি|Mini
Mega|超级|मेगा|Mega|Méga|خارق|মেগা|Mega
Small|小|छोटा|Pequeño|Petit|صغير|ছোট|Pequeno
Giant|巨型|विशाल|Gigante|Géant|عملاق|দৈত্য|Gigante
Toy|玩具|खिलौना|Juguete|Jouet|لعبة|খেলনা|Brinquedo
Kit|套装|किट|Kit|Kit|طقم|কিট|Kit
Rocket|火箭|रॉकेट|Cohete|Fusée|صاروخ|রকেট|Foguete
Jetpack|喷气背包|जेटपैक|Mochila|Jetpack|نفاث|জেটপ্যাক|Mochila
Turbo|涡轮|टर्बो|Turbo|Turbo|توربو|টার্বো|Turbo
Sneakers|球鞋|जूते|Zapatillas|Baskets|حذاء|জুতো|Tênis
Bouncy|弹跳|उछालू|Saltarín|Rebondissant|نطاط|লাফানো|Saltitante
Springs|弹簧|स्प्रिंग|Muelles|Ressorts|نوابض|স্প্রিং|Molas
Feather|羽毛|पंख|Pluma|Plume|ريشة|পালক|Pena
Balloon|气球|गुब्बारा|Globo|Ballon|بالون|বেলুন|Balão
Bubble|泡泡|बुलबुला|Burbuja|Bulle|فقاعة|বুদবুদ|Bolha
Shield|护盾|ढाल|Escudo|Bouclier|درع|ঢাল|Escudo
Ghost|幽灵|भूत|Fantasma|Fantôme|شبح|ভূত|Fantasma
Cloak|斗篷|लबादा|Capa|Cape|عباءة|চাদর|Capa
Slippy|滑溜|फिसलन|Resbaloso|Glissant|زلق|পিছল|Escorregadio
Peel|香蕉皮|छिलका|Cáscara|Peau|قشر|খোসা|Casca
Bag|袋|थैला|Bolsa|Sac|كيس|থলে|Saco
Copycat|模仿|नकलची|Imitador|Copieur|مقلد|নকল|Imitador
Dummy|假人|पुतला|Muñeco|Mannequin|دمية|পুতুল|Boneco
Grabby|抓力|पकड़ू|Agarrador|Agrippeur|قابض|আঁকড়ানো|Agarrador
Gloves|手套|दस्ताने|Guantes|Gants|قفازات|দস্তানা|Luvas
Sturdy|结实|मज़बूत|Resistente|Solide|متين|মজবুত|Resistente
Backpack|背包|बस्ता|Mochila|Sac à dos|حقيبة|ব্যাকপ্যাক|Mochila
Magnet|磁铁|चुंबक|Imán|Aimant|مغناطيس|চুম্বক|Ímã
Hook|钩|हुक|Gancho|Crochet|خطاف|আংটা|Gancho
Golden|黄金|सुनहरा|Dorado|Doré|ذهبي|সোনালি|Dourado
Basket|篮子|टोकरी|Cesta|Panier|سلة|ঝুড়ি|Cesta
Warp|瞬移|वार्प|Portal|Distorsion|انتقال|ওয়ার্প|Dobra
Button|按钮|बटन|Botón|Bouton|زر|বোতাম|Botão
Cannon|大炮|तोप|Cañón|Canon|مدفع|কামান|Canhão
Barrel|炮筒|पीपा|Barril|Tonneau|برميل|পিপে|Barril
Thunder|雷霆|गर्जन|Trueno|Tonnerre|رعد|বজ্র|Trovão
Coconut|椰子|नारियल|Coco|Noix de coco|جوز الهند|নারকেল|Coco
Smoky|烟雾|धुआँदार|Humeante|Fumigène|دخاني|ধোঁয়াটে|Fumegante
Bomb|炸弹|बम|Bomba|Bombe|قنبلة|বোমা|Bomba
Muddy|泥浆|कीचड़ वाली|Fangoso|Boueux|موحل|কাদামাখা|Lamacento
Bucket|桶|बाल्टी|Cubo|Seau|دلو|বালতি|Balde
Tiny|微型|नन्हा|Diminuto|Minuscule|ضئيل|খুদে|Minúsculo
Potion|药水|औषधि|Poción|Potion|جرعة|পানীয়|Poção
Raging|狂怒|क्रोधी|Furioso|Enragé|هائج|ক্রুদ্ধ|Raivoso
Boots|靴子|बूट|Botas|Bottes|جزمة|বুট|Botas
Furious|暴怒|गुस्सैल|Feroz|Furieux|غاضب|প্রচণ্ড|Furioso
War|战斗|युद्ध|Guerra|Guerre|حرب|যুদ্ধ|Guerra
Paint|彩绘|रंग|Pintura|Peinture|طلاء|রং|Pintura
Eagle|鹰眼|चील|Águila|Aigle|نسر|ঈগল|Águia
Goggles|护目镜|चश्मा|Gafas|Lunettes|نظارة|গগলস|Óculos
Sticky|黏性|चिपचिपा|Pegajoso|Collant|لزج|আঠালো|Grudento
Trap|陷阱|जाल|Trampa|Piège|فخ|ফাঁদ|Armadilha
Sack|麻袋|बोरी|Saco|Sac|كيس|বস্তা|Saco
Deep|深沉|गहरी|Profundo|Profond|عميق|গভীর|Profundo
Lungs|肺活量|फेफड़े|Pulmones|Poumons|رئتان|ফুসফুস|Pulmões
Long|长|लंबा|Largo|Long|طويل|লম্বা|Longo
Gauntlets|护手|कवच दस्ताने|Guanteletes|Gantelets|قفاز حديدي|হাতবর্ম|Manoplas
Iron|铁|लोहे का|Hierro|Fer|حديدي|লোহা|Ferro
Knuckles|指虎|मुक्के|Nudillos|Phalanges|قبضات|মুঠো|Punhos
Quaking|震地|भूकंपी|Sísmico|Sismique|زلزالي|কাঁপানো|Sísmico
Drum|战鼓|ढोल|Tambor|Tambour|طبل|ঢোল|Tambor
Vacuum|吸力|वैक्यूम|Aspiradora|Aspirant|شفط|শোষক|Vácuo
Horn|号角|भोंपू|Cuerno|Corne|بوق|শিঙা|Chifre
Frosty|冰霜|बर्फ़ीला|Helado|Givré|جليدي|হিমেল|Gelado
Crystal|水晶|क्रिस्टल|Cristal|Cristal|بلورة|স্ফটিক|Cristal
Homing|归巢|लौटाऊ|Mensajero|Guidé|موجه|ঘরমুখী|Guiado
Whistle|口哨|सीटी|Silbato|Sifflet|صافرة|বাঁশি|Apito
Grounded|稳固|ज़मीनी|Firme|Ancré|ثابت|অটল|Firme
Sandals|凉鞋|चप्पल|Sandalias|Sandales|صندل|চটি|Sandálias
Royal|皇家|शाही|Real|Royal|ملكي|রাজকীয়|Real
Throne|王座|सिंहासन|Trono|Trône|عرش|সিংহাসন|Trono
Heavy|沉重|भारी|Pesado|Lourd|ثقيل|ভারী|Pesado
Fog|浓雾|कोहरा|Niebla|Brouillard|ضباب|কুয়াশা|Névoa
Spider|蜘蛛|मकड़ी|Araña|Araignée|عنكبوت|মাকড়সা|Aranha
Grips|抓手|पकड़|Agarres|Poignées|مقابض|গ্রিপ|Pegadores
Winged|带翼|पंखदार|Alado|Ailé|مجنح|ডানাওয়ালা|Alado
Anklets|脚环|पायल|Tobilleras|Bracelets de cheville|خلاخيل|নূপুর|Tornozeleiras
Greased|抹油|चिकना|Engrasado|Graissé|مشحم|তেলতেলে|Engraxado
Board|滑板|तख़्ता|Tabla|Planche|لوح|তক্তা|Prancha
Stretchy|弹力|लचीली|Elástico|Élastique|مطاطي|স্থিতিস্থাপক|Elástico
Arms|手臂|बाँहें|Brazos|Bras|أذرع|বাহু|Braços
Arm|手臂|बाँह|Brazo|Bras|ذراع|বাহু|Braço
Handy|顺手|काम का|Útil|Pratique|عملي|কাজের|Útil
Crowbar|撬棍|सब्बल|Palanca|Pied-de-biche|عتلة|শাবল|Pé de cabra
Lucky|幸运|भाग्यशाली|Afortunado|Chanceux|محظوظ|ভাগ্যবান|Sortudo
Coin|硬币|सिक्का|Moneda|Pièce|عملة|মুদ্রা|Moeda
Slippery|滑滑|फिसलनदार|Resbaladizo|Glissant|منزلق|পিচ্ছিল|Liso
Butter|黄油|मक्खन|Mantequilla|Beurre|زبدة|মাখন|Manteiga
Phoenix|凤凰|फ़ीनिक्स|Fénix|Phénix|عنقاء|ফিনিক্স|Fênix
Victory|胜利|विजय|Victoria|Victoire|نصر|বিজয়|Vitória
Banner|旗帜|पताका|Estandarte|Bannière|راية|পতাকা|Estandarte
Hourglass|沙漏|रेतघड़ी|Reloj de arena|Sablier|ساعة رملية|বালিঘড়ি|Ampulheta
Guardian|守护|रक्षक|Guardián|Gardien|حارس|রক্ষক|Guardião
Charm|护符|ताबीज़|Amuleto|Charme|تميمة|তাবিজ|Amuleto
Roomy|宽敞|बड़ा|Amplio|Spacieux|واسع|প্রশস্ত|Espaçoso
Carpet|地毯|कालीन|Alfombra|Tapis|سجادة|গালিচা|Tapete
Padlock|挂锁|ताला|Candado|Cadenas|قفل|তালা|Cadeado
Booming|轰鸣|गूँजता|Retumbante|Retentissant|مدوٍّ|গর্জনকারী|Estrondoso
Gong|铜锣|घंटा|Gong|Gong|صنج|ঘণ্টা|Gongo
Sneaky|鬼祟|चालाक|Sigiloso|Furtif|متسلل|চতুর|Sorrateiro
Glove|手套|दस्ताना|Guante|Gant|قفاز|দস্তানা|Luva
Silent|静音|खामोश|Silencioso|Silencieux|صامت|নীরব|Silencioso
Bell|铃铛|घंटी|Campana|Cloche|جرس|ঘণ্টি|Sino
Sappy|树脂|गोंददार|Resinoso|Résineux|صمغي|আঠামাখা|Resinoso
Honey|蜂蜜|शहद|Miel|Miel|عسل|মধু|Mel
Sleepy|瞌睡|उनींदा|Dormilón|Endormi|نعسان|ঘুমকাতুরে|Sonolento
Pillow|枕头|तकिया|Almohada|Oreiller|وسادة|বালিশ|Travesseiro
Ticking|滴答|टिक-टिक|Tictac|Tic-tac|دقاق|টিকটিক|Tique-taque
Watch|怀表|घड़ी|Reloj|Montre|ساعة|ঘড়ি|Relógio
Stomping|跺脚|धमक वाली|Pisotón|Piétinant|دائس|দাপানো|Pisante
Anklet|脚环|पायल|Tobillera|Bracelet de cheville|خلخال|নূপুর|Tornozeleira
Spring|弹簧|स्प्रिंग|Muelle|Ressort|نابض|স্প্রিং|Mola
Heels|鞋跟|एड़ी|Tacones|Talons|كعوب|গোড়ালি|Saltos
Greedy|贪心|लालची|Codicioso|Cupide|طماع|লোভী|Ganancioso
Springy|弹性|लचकदार|Elástico|Élastique|مرن|স্প্রিংওয়ালা|Elástico
Trampoline|蹦床|ट्रैम्पोलिन|Cama elástica|Trampoline|ترامبولين|ট্রাম্পোলিন|Trampolim
Barricade|路障|घेराबंदी|Barricada|Barricade|متراس|ব্যারিকেড|Barricada
Tall|高|ऊँचा|Alto|Haut|عالٍ|উঁচু|Alto
Lookout|瞭望塔|मचान|Mirador|Guet|مرقب|পাহারামিনার|Mirante
Zippy|飞快|फुर्तीला|Veloz|Vif|خاطف|চটপটে|Veloz
Runway|跑道|दौड़पट्टी|Pista|Piste|مدرج|রানওয়ে|Pista
Gooey|黏糊|लसलसा|Viscoso|Gluant|لزج|চটচটে|Melado
Tar|沥青|डामर|Brea|Goudron|قطران|আলকাতরা|Piche
Pit|坑|गड्ढा|Foso|Fosse|حفرة|গর্ত|Fosso
Icy|结冰|बर्फ़|Helado|Glacé|متجمد|বরফ|Gelado
Rink|冰场|रिंक|Pista|Patinoire|حلبة|রিঙ্ক|Rinque
Hidden|隐藏|छिपा|Oculto|Caché|مخفي|লুকানো|Oculto
Net|网|जाल|Red|Filet|شبكة|জাল|Rede
Catapult|投石机|गुलेल|Catapulta|Catapulte|منجنيق|গুলতি|Catapulta
Misty|迷雾|धुंधला|Brumoso|Brumeux|ضبابي|ঝাপসা|Nebuloso
Cloud|云团|बादल|Nube|Nuage|سحابة|মেঘ|Nuvem
Safe|安全|सुरक्षित|Seguro|Sûr|آمن|নিরাপদ|Seguro
Bunker|掩体|बंकर|Búnker|Bunker|مخبأ|বাঙ্কার|Bunker
Banana|香蕉|केला|Banana|Banane|موز|কলা|Banana
Mine|地雷|सुरंग-बम|Mina|Mine|لغم|মাইন|Mina
Straw|稻草|पुआल|Paja|Paille|قش|খড়|Palha
Scarecrow|稻草人|बिजूका|Espantapájaros|Épouvantail|فزاعة|কাকতাড়ুয়া|Espantalho
Spiky|尖刺|काँटेदार|Pinchudo|Piquant|شائك|কাঁটাওয়ালা|Espinhoso
Patch|地块|टुकड़ा|Parche|Carré|رقعة|খেত|Canteiro
Stone|石头|पत्थर|Piedra|Pierre|حجر|পাথর|Pedra
Rampart|城墙|परकोटा|Muralla|Rempart|سور|প্রাচীর|Muralha
Murky|浑浊|गंदला|Turbio|Trouble|عكر|ঘোলা|Turvo
Swamp|沼泽|दलदल|Pantano|Marais|مستنقع|জলাভূমি|Pântano
Watching|监视|निगरानी|Vigilante|Guetteur|مراقب|নজরদার|Vigilante
Totem|图腾|टोटेम|Tótem|Totem|طوطم|টোটেম|Totem
Boiling|沸腾|खौलता|Hirviente|Bouillant|مغلي|ফুটন্ত|Fervente
Geyser|间歇泉|गीज़र|Géiser|Geyser|نبع فوار|উষ্ণপ্রস্রবণ|Gêiser
Pulling|牵引|खींचू|Atrayente|Attirant|ساحب|টানা|Puxador
Post|柱子|खंभा|Poste|Poteau|عمود|খুঁটি|Poste
Cage|笼子|पिंजरा|Jaula|Cage|قفص|খাঁচা|Jaula
Boulder|巨石|चट्टान|Roca|Rocher|صخرة|পাথরখণ্ড|Pedregulho
Creeping|蔓延|रेंगती|Trepador|Rampant|زاحف|লতানো|Rastejante
Vines|藤蔓|बेलें|Lianas|Lianes|كروم|লতা|Cipós
Vine|藤蔓|बेल|Liana|Liane|كرمة|লতা|Cipó
Blazing|烈焰|धधकता|Ardiente|Flamboyant|متأجج|জ্বলন্ত|Ardente
Bonfire|篝火|अलाव|Hoguera|Feu de joie|موقد|অগ্নিকুণ্ড|Fogueira
Blaster|发射器|ब्लास्टर|Lanzador|Blaster|قاذف|ব্লাস্টার|Lançador
Boomerang|回旋镖|बूमरैंग|Bumerán|Boomerang|بوميرانج|বুমেরাং|Bumerangue
Slingshot|弹弓|गुलेल|Tirachinas|Lance-pierre|مقلاع|গুলতি|Estilingue
Hammer|锤子|हथौड़ा|Martillo|Marteau|مطرقة|হাতুড়ি|Martelo
Bazooka|火箭筒|बज़ूका|Bazuca|Bazooka|بازوكا|বাজুকা|Bazuca
Freeze|冰冻|जमाने वाली|Congelador|Gel|تجميد|হিম|Congelante
Ray|射线|किरण|Rayo|Rayon|شعاع|রশ্মি|Raio
Mud|泥巴|कीचड़|Barro|Boue|طين|কাদা|Lama
Soaker|水枪|पिचकारी|Chorro|Arroseur|مرشة|পিচকারি|Esguicho
Cream|奶油|क्रीम|Crema|Crème|كريمة|ক্রিম|Creme
Pie|派|पाई|Tarta|Tarte|فطيرة|পাই|Torta
Tree|树|पेड़|Árbol|Arbre|شجرة|গাছ|Árvore
Club|棍棒|गदा|Garrote|Gourdin|هراوة|মুগুর|Porrete
Lasso|套索|फंदा|Lazo|Lasso|أنشوطة|ফাঁস|Laço
Bee|蜜蜂|मधुमक्खी|Abeja|Abeille|نحلة|মৌমাছি|Abelha
Jar|罐子|मर्तबान|Tarro|Bocal|مرطبان|বয়াম|Pote
Storm|风暴|तूफ़ान|Tormenta|Tempête|عاصفة|ঝড়|Tempestade
Staff|法杖|छड़ी|Bastón|Bâton|عصا|দণ্ড|Cajado
Howling|呼啸|गरजती|Aullante|Hurlant|عاوٍ|হুঙ্কারী|Uivante
Gale|狂风|आँधी|Vendaval|Bourrasque|ريح عاتية|ঝোড়ো হাওয়া|Ventania
Homeward|返乡|घर वापसी|Regreso|Retour|عودة|ঘরফেরা|Regresso
Pouncing|猛扑|झपट्टा|Acechante|Bondissant|منقض|ঝাঁপানো|Saltador
Claws|利爪|पंजे|Garras|Griffes|مخالب|নখর|Garras
Leaden|灌铅|सीसे की|Plomizo|Plombé|رصاصي|সিসার|Plúmbeo
Lighter|轻于|हल्का|Ligero|Léger|أخف|হালকা|Leve
Than|于|से|Que|Que|من|চেয়ে|Que
Air|空气|हवा|Aire|Air|هواء|বাতাস|Ar
Guilty|罪恶|दोषी|Culpable|Coupable|مذنب|দোষী|Culpado
Glue|胶水|गोंद|Pegamento|Colle|غراء|আঠা|Cola
Breath|呼吸|साँस|Aliento|Souffle|نفس|দম|Fôlego
Prickly|带刺|चुभने वाले|Espinoso|Épineux|واخز|খোঁচা|Espinhento
Footsteps|脚印|कदम|Pisadas|Pas|خطوات|পদচিহ্ন|Passos
Growth|生长|बढ़त|Crecimiento|Croissance|نمو|বৃদ্ধি|Crescimento
Rattling|咔嗒|खड़खड़|Traqueteante|Cliquetant|مقعقع|খটখটে|Chacoalhante
Skull|骷髅|खोपड़ी|Calavera|Crâne|جمجمة|খুলি|Caveira
CHERRY|樱桃红|चेरी|CEREZA|CERISE|كرزي|চেরি|CEREJA
CORAL|珊瑚色|मूँगा|CORAL|CORAIL|مرجاني|প্রবাল|CORAL
TOMATO|番茄红|टमाटर|TOMATE|TOMATE|طماطمي|টমেটো|TOMATE
TANGERINE|橘色|संतरी|MANDARINA|MANDARINE|يوسفي|কমলালেবু|TANGERINA
AMBER|琥珀色|एंबर|ÁMBAR|AMBRE|كهرماني|অ্যাম্বার|ÂMBAR
BANANA|香蕉黄|केला|BANANA|BANANE|موزي|কলা|BANANA
LEMON|柠檬黄|नींबू|LIMÓN|CITRON|ليموني|লেবু|LIMÃO
LIME|青柠色|लाइम|LIMA|CITRON VERT|لايمي|লাইম|LIMA
APPLE|苹果色|सेब|MANZANA|POMME|تفاحي|আপেল|MAÇÃ
FOREST|森林绿|जंगली|BOSQUE|FORÊT|غابي|অরণ্য|FLORESTA
JADE|翡翠色|जेड|JADE|JADE|يشمي|জেড|JADE
MINT|薄荷色|पुदीना|MENTA|MENTHE|نعناعي|পুদিনা|MENTA
TEAL|青色|हरित-नीला|TURQUESA|SARCELLE|أزرق مخضر|সবজে নীল|VERDE-AZULADO
LAGOON|泻湖蓝|लगून|LAGUNA|LAGON|بحيرة|লেগুন|LAGOA
SKY|天蓝|आसमानी|CIELO|CIEL|سماوي|আকাশি|CÉU
OCEAN|海洋蓝|सागर|OCÉANO|OCÉAN|محيطي|সাগর|OCEANO
COBALT|钴蓝|कोबाल्ट|COBALTO|COBALT|كوبالتي|কোবাল্ট|COBALTO
INDIGO|靛蓝|नील|ÍNDIGO|INDIGO|نيلي|নীল|ÍNDIGO
VIOLET|紫罗兰|बैंगनी|VIOLETA|VIOLET|بنفسجي|বেগুনি|VIOLETA
GRAPE|葡萄紫|अंगूरी|UVA|RAISIN|عنبي|আঙুর|UVA
ORCHID|兰花紫|ऑर्किड|ORQUÍDEA|ORCHIDÉE|أوركيدي|অর্কিড|ORQUÍDEA
MAGENTA|品红|मैजेंटा|MAGENTA|MAGENTA|أرجواني|ম্যাজেন্টা|MAGENTA
BUBBLEGUM|泡泡糖色|बबलगम|CHICLE|BUBBLE-GUM|علكي|বাবলগাম|CHICLETE
ROSE|玫瑰色|गुलाब|ROSA|ROSE|وردي|গোলাপ|ROSA
RUBY|红宝石|माणिक|RUBÍ|RUBIS|ياقوتي|চুনি|RUBI
DEEP|深|गहरा|INTENSO|PROFOND|داكن|গাঢ়|ESCURO
PASTEL|粉彩|पेस्टल|PASTEL|PASTEL|باستيل|প্যাস্টেল|PASTEL
DUSTY|灰调|धूसर|EMPOLVADO|POUDRÉ|مغبر|ধূসর|EMPOEIRADO
NEON|荧光|नियॉन|NEÓN|NÉON|نيون|নিয়ন|NEON
ROYAL|皇家|शाही|REAL|ROYAL|ملكي|রাজকীয়|REAL
SOLID|纯|ठोस|MACIZO|MASSIF|خالص|নিরেট|MACIÇO
CHROME|镀铬|क्रोम|CROMO|CHROME|كروم|ক্রোম|CROMO
MIDNIGHT|午夜|आधी रात|MEDIANOCHE|MINUIT|منتصف الليل|মধ্যরাত|MEIA-NOITE
STAR|星星|सितारा|ESTRELLA|ÉTOILE|نجمة|তারা|ESTRELA
LAVA|熔岩|लावा|LAVA|LAVE|حمم|লাভা|LAVA
KING|国王|राजा|REY|ROI|ملك|রাজা|REI
GHOST|幽灵|भूत|FANTASMA|FANTÔME|شبح|ভূত|FANTASMA
RED|红色|लाल|ROJO|ROUGE|أحمر|লাল|VERMELHO
BLUE|蓝色|नीला|AZUL|BLEU|أزرق|নীল|AZUL
GREEN|绿色|हरा|VERDE|VERT|أخضر|সবুজ|VERDE
BLACK|黑色|काला|NEGRO|NOIR|أسود|কালো|PRETO
ORANGE|橙色|नारंगी|NARANJA|ORANGE|برتقالي|কমলা|LARANJA
PINK|粉色|गुलाबी|ROSA|ROSE|وردي|গোলাপি|ROSA
PURPLE|紫色|बैंगनी|MORADO|VIOLET|بنفسجي|বেগুনি|ROXO
WHITE|白色|सफ़ेद|BLANCO|BLANC|أبيض|সাদা|BRANCO
AQUA|水蓝|एक्वा|AGUAMARINA|AIGUE-MARINE|مائي|অ্যাকোয়া|ÁGUA
ROUND|圆形|गोल|REDONDAS|RONDES|مستديرة|গোল|REDONDOS
GLASSES|眼镜|चश्मा|GAFAS|LUNETTES|نظارة|চশমা|ÓCULOS
NERD|书呆子|पढ़ाकू|EMPOLLÓN|INTELLO|عبقري|পড়ুয়া|NERD
EYE|眼|आँख|OJO|OEIL|عين|চোখ|OLHO
PATCH|眼罩|पट्टी|PARCHE|CACHE|رقعة|পট্টি|TAPA
VISOR|面罩|वाइज़र|VISERA|VISIÈRE|واقي|ভাইজর|VISEIRA
GOGGLES|护目镜|गॉगल्स|ANTIPARRAS|MASQUE|نظارة واقية|গগলস|ÓCULOS
MONOCLE|单片眼镜|एकल चश्मा|MONÓCULO|MONOCLE|مونوكل|একচশমা|MONÓCULO
NINJA|忍者|निंजा|NINJA|NINJA|نينجا|নিনজা|NINJA
MASK|面具|मास्क|MÁSCARA|MASQUE|قناع|মুখোশ|MÁSCARA
CAP|帽子|टोपी|GORRA|CASQUETTE|قبعة|ক্যাপ|BONÉ
BEANIE|毛线帽|ऊनी टोपी|GORRO|BONNET|طاقية|উলের টুপি|GORRO
PARTY|派对|पार्टी|FIESTA|FÊTE|حفلة|পার্টি|FESTA
HEADPHONES|耳机|हेडफ़ोन|AURICULARES|CASQUE AUDIO|سماعات|হেডফোন|FONES
TOP|礼帽|ऊँची|DE COPA|HAUT-DE-FORME|عالية|উঁচু|CARTOLA
COWBOY|牛仔|काउबॉय|VAQUERO|COW-BOY|راعي البقر|কাউবয়|CAUBÓI
CHEF|厨师|रसोइया|CHEF|CHEF|طباخ|রাঁধুনি|CHEF
MOHAWK|莫霍克|मोहॉक|CRESTA|CRÊTE|موهوك|মোহক|MOICANO
BUNNY|兔子|खरगोश|CONEJO|LAPIN|أرنب|খরগোশ|COELHO
EARS|耳朵|कान|OREJAS|OREILLES|آذان|কান|ORELHAS
HORNS|犄角|सींग|CUERNOS|CORNES|قرون|শিং|CHIFRES
PROPELLER|螺旋桨|पंखी|HÉLICE|HÉLICE|مروحة|প্রপেলার|HÉLICE
ANTENNAE|触角|एंटीना|ANTENAS|ANTENNES|هوائيات|অ্যান্টেনা|ANTENAS
WIZARD|巫师|जादूगर|MAGO|SORCIER|ساحر|জাদুকর|MAGO
CROWN|王冠|मुकुट|CORONA|COURONNE|تاج|মুকুট|COROA
HALO|光环|प्रभामंडल|AUREOLA|AURÉOLE|هالة|জ্যোতি|AURÉOLA
BOW|蝴蝶结|बो|PAJARITA|NOEUD|فيونكة|বো|GRAVATA-BORBOLETA
TIE|领结|टाई|CORBATA|CRAVATE|ربطة|টাই|GRAVATA
SCARF|围巾|दुपट्टा|BUFANDA|ÉCHARPE|وشاح|মাফলার|CACHECOL
MEDAL|奖牌|पदक|MEDALLA|MÉDAILLE|ميدالية|পদক|MEDALHA
CHAIN|链子|चेन|CADENA|CHAÎNE|سلسلة|চেইন|CORRENTE
NO PET|无宠物|कोई पालतू नहीं|SIN MASCOTA|SANS ANIMAL|بلا حيوان|পোষা নেই|SEM PET
CRAB|螃蟹|केकड़ा|CANGREJO|CRABE|سلطعون|কাঁকড়া|CARANGUEJO
DUCK|鸭子|बत्तख|PATO|CANARD|بطة|হাঁস|PATO
FROG|青蛙|मेंढक|RANA|GRENOUILLE|ضفدع|ব্যাঙ|SAPO
SNAIL|蜗牛|घोंघा|CARACOL|ESCARGOT|حلزون|শামুক|CARACOL
PIGLET|小猪|सूअर का बच्चा|CERDITO|PORCELET|خنزير صغير|শূকরছানা|LEITÃO
TURTLE|乌龟|कछुआ|TORTUGA|TORTUE|سلحفاة|কচ্ছপ|TARTARUGA
PARROT|鹦鹉|तोता|LORO|PERROQUET|ببغاء|টিয়া|PAPAGAIO
PENGUIN|企鹅|पेंगुइन|PINGÜINO|PINGOUIN|بطريق|পেঙ্গুইন|PINGUIM
BEE|蜜蜂|मधुमक्खी|ABEJA|ABEILLE|نحلة|মৌমাছি|ABELHA
BAT|蝙蝠|चमगादड़|MURCIÉLAGO|CHAUVE-SOURIS|خفاش|বাদুড়|MORCEGO
GHOST PAL|幽灵伙伴|भूत दोस्त|FANTASMITA|PETIT FANTÔME|شبح صديق|ভূত বন্ধু|FANTASMINHA
BABY DRAGON|龙宝宝|नन्हा ड्रैगन|DRAGONCITO|BÉBÉ DRAGON|تنين صغير|ড্রাগন ছানা|DRAGÃOZINHO
GOLDEN MONKEY|金丝猴|सुनहरा बंदर|MONO DORADO|SINGE DORÉ|قرد ذهبي|সোনালি বানর|MACACO DOURADO
CHRISTMAS|圣诞节|क्रिसमस|NAVIDAD|NOËL|عيد الميلاد|বড়দিন|NATAL
NEW YEAR|新年|नया साल|AÑO NUEVO|NOUVEL AN|رأس السنة|নববর্ষ|ANO NOVO
HEARTS WEEK|爱心周|दिलों का हफ़्ता|SEMANA DEL CORAZÓN|SEMAINE DES COEURS|أسبوع القلوب|হৃদয় সপ্তাহ|SEMANA DOS CORAÇÕES
SNOW DAY|雪天|बर्फ़ का दिन|DÍA DE NIEVE|JOUR DE NEIGE|يوم الثلج|তুষার দিন|DIA DE NEVE
FROST FAIR|冰霜集市|बर्फ़ मेला|FERIA HELADA|FOIRE DU GIVRE|مهرجان الصقيع|হিম মেলা|FEIRA DO GELO
NORTHERN LIGHTS|北极光|ध्रुवीय ज्योति|AURORA BOREAL|AURORE BORÉALE|الشفق القطبي|মেরুজ্যোতি|AURORA BOREAL
GINGERBREAD TOWN|姜饼镇|जिंजरब्रेड नगर|PUEBLO DE JENGIBRE|VILLAGE EN PAIN D'ÉPICES|بلدة كعك الزنجبيل|আদাকেক শহর|VILA DE BISCOITO
PENGUIN PARADE|企鹅游行|पेंगुइन परेड|DESFILE DE PINGÜINOS|PARADE DES PINGOUINS|موكب البطاريق|পেঙ্গুইন প্যারেড|DESFILE DE PINGUINS
TOY WORKSHOP|玩具工坊|खिलौना कारख़ाना|TALLER DE JUGUETES|ATELIER DE JOUETS|ورشة الألعاب|খেলনা কারখানা|OFICINA DE BRINQUEDOS
COCOA NIGHTS|可可之夜|कोको रातें|NOCHES DE CACAO|SOIRÉES CACAO|ليالي الكاكاو|কোকোর রাত|NOITES DE CACAU
ICE PALACE|冰宫|बर्फ़ महल|PALACIO DE HIELO|PALAIS DE GLACE|قصر الجليد|বরফ প্রাসাদ|PALÁCIO DE GELO
POLAR NIGHT|极夜|ध्रुवीय रात|NOCHE POLAR|NUIT POLAIRE|الليل القطبي|মেরু রাত|NOITE POLAR
SKI TRIP|滑雪之旅|स्की यात्रा|VIAJE DE ESQUÍ|SÉJOUR AU SKI|رحلة تزلج|স্কি ভ্রমণ|VIAGEM DE ESQUI
SILVER BELLS|银铃|चाँदी की घंटियाँ|CAMPANAS DE PLATA|CLOCHES D'ARGENT|أجراس فضية|রুপোর ঘণ্টা|SINOS DE PRATA
MIDWINTER FEAST|冬至盛宴|सर्दी की दावत|FESTÍN DE INVIERNO|FESTIN D'HIVER|وليمة الشتاء|শীতের ভোজ|BANQUETE DE INVERNO
CANDY CANE LANE|拐杖糖小巷|कैंडी गली|CALLE DEL CARAMELO|ALLÉE DES SUCRES D'ORGE|درب الحلوى|ক্যান্ডি গলি|RUA DOS DOCES
BLIZZARD|暴风雪|बर्फ़ीला तूफ़ान|VENTISCA|BLIZZARD|عاصفة ثلجية|তুষারঝড়|NEVASCA
MITTEN MARKET|手套市集|दस्ताना बाज़ार|MERCADO DE MANOPLAS|MARCHÉ DES MOUFLES|سوق القفازات|দস্তানা বাজার|MERCADO DE LUVAS
FIREWORKS NIGHT|烟花之夜|आतिशबाज़ी की रात|NOCHE DE FUEGOS|NUIT DES FEUX D'ARTIFICE|ليلة الألعاب النارية|আতশবাজির রাত|NOITE DE FOGOS
FIRST THAW|初融|पहली पिघलन|PRIMER DESHIELO|PREMIER DÉGEL|أول ذوبان|প্রথম বরফগলা|PRIMEIRO DEGELO
EGG HUNT|寻蛋|अंडा खोज|BÚSQUEDA DE HUEVOS|CHASSE AUX OEUFS|صيد البيض|ডিম খোঁজা|CAÇA AOS OVOS
CHERRY BLOSSOM|樱花|चेरी के फूल|CEREZOS EN FLOR|CERISIERS EN FLEURS|أزهار الكرز|চেরি ফুল|FLOR DE CEREJEIRA
BUTTERFLY MEADOW|蝴蝶草甸|तितली मैदान|PRADO DE MARIPOSAS|PRÉ AUX PAPILLONS|مرج الفراشات|প্রজাপতি মাঠ|CAMPO DAS BORBOLETAS
RAINBOW DAYS|彩虹日|इंद्रधनुषी दिन|DÍAS DE ARCOÍRIS|JOURS ARC-EN-CIEL|أيام قوس قزح|রংধনু দিন|DIAS DE ARCO-ÍRIS
LUCKY CLOVER|幸运草|शुभ तिपतिया|TRÉBOL DE LA SUERTE|TRÈFLE PORTE-BONHEUR|برسيم الحظ|সৌভাগ্যের ক্লোভার|TREVO DA SORTE
BUNNY HOLLOW|兔子洼|खरगोश घाटी|MADRIGUERA|VALLON DES LAPINS|وادي الأرانب|খরগোশ উপত্যকা|TOCA DOS COELHOS
APRIL SHOWERS|四月阵雨|अप्रैल की फुहार|LLUVIAS DE ABRIL|GIBOULÉES D'AVRIL|زخات أبريل|এপ্রিলের বৃষ্টি|CHUVAS DE ABRIL
MUSHROOM FOREST|蘑菇森林|कुकुरमुत्ता वन|BOSQUE DE SETAS|FORÊT DE CHAMPIGNONS|غابة الفطر|মাশরুম বন|FLORESTA DE COGUMELOS
TULIP FAIR|郁金香节|ट्यूलिप मेला|FERIA DEL TULIPÁN|FÊTE DES TULIPES|مهرجان التوليب|টিউলিপ মেলা|FEIRA DAS TULIPAS
KITE FESTIVAL|风筝节|पतंग उत्सव|FESTIVAL DE COMETAS|FÊTE DU CERF-VOLANT|مهرجان الطائرات الورقية|ঘুড়ি উৎসব|FESTIVAL DE PIPAS
FROG POND|青蛙池塘|मेंढक तालाब|ESTANQUE DE RANAS|MARE AUX GRENOUILLES|بركة الضفادع|ব্যাঙের পুকুর|LAGOA DOS SAPOS
HONEY WEEK|蜂蜜周|शहद हफ़्ता|SEMANA DE LA MIEL|SEMAINE DU MIEL|أسبوع العسل|মধু সপ্তাহ|SEMANA DO MEL
PICNIC PARTY|野餐派对|पिकनिक पार्टी|FIESTA DE PICNIC|PIQUE-NIQUE EN FÊTE|حفلة نزهة|পিকনিক পার্টি|FESTA DE PIQUENIQUE
MOONLIT GARDEN|月光花园|चाँदनी बाग़|JARDÍN DE LUNA|JARDIN AU CLAIR DE LUNE|حديقة القمر|জ্যোৎস্না বাগান|JARDIM AO LUAR
SPLASH BASH|水花大战|पानी की धूम|GUERRA DE AGUA|BATAILLE D'EAU|معركة الماء|জলকেলি|GUERRA DE ÁGUA
PIRATE COVE|海盗湾|समुद्री डाकू खाड़ी|CALA PIRATA|CRIQUE DES PIRATES|خليج القراصنة|জলদস্যু খাড়ি|ENSEADA PIRATA
BEACH DAYS|沙滩时光|समुद्रतट के दिन|DÍAS DE PLAYA|JOURS DE PLAGE|أيام الشاطئ|সৈকতের দিন|DIAS DE PRAIA
TIKI NIGHTS|提基之夜|टीकी रातें|NOCHES TIKI|NUITS TIKI|ليالي تيكي|টিকি রাত|NOITES TIKI
ICE CREAM WEEK|冰淇淋周|आइसक्रीम हफ़्ता|SEMANA DEL HELADO|SEMAINE DES GLACES|أسبوع المثلجات|আইসক্রিম সপ্তাহ|SEMANA DO SORVETE
FIREFLY EVENINGS|萤火虫之夜|जुगनू शामें|TARDES DE LUCIÉRNAGAS|SOIRS DE LUCIOLES|أمسيات اليراعات|জোনাকি সন্ধ্যা|NOITES DE VAGA-LUMES
SPORTS DAY|运动会|खेल दिवस|DÍA DEL DEPORTE|FÊTE DU SPORT|يوم الرياضة|ক্রীড়া দিবস|DIA DE ESPORTES
SAFARI TRAIL|狩猎小径|सफ़ारी राह|RUTA SAFARI|PISTE DU SAFARI|درب السفاري|সাফারি পথ|TRILHA SAFÁRI
UNDER THE SEA|海底世界|सागर के नीचे|BAJO EL MAR|SOUS LA MER|تحت البحر|সাগরতলে|NO FUNDO DO MAR
CARNIVAL|嘉年华|कार्निवल|CARNAVAL|CARNAVAL|كرنفال|কার্নিভাল|CARNAVAL
DESERT HEAT|沙漠热浪|रेगिस्तानी तपिश|CALOR DEL DESIERTO|CHALEUR DU DÉSERT|حر الصحراء|মরুর তাপ|CALOR DO DESERTO
JUNGLE FIESTA|丛林狂欢|जंगल जश्न|FIESTA EN LA SELVA|FÊTE DANS LA JUNGLE|حفلة الأدغال|জঙ্গল উৎসব|FESTA NA SELVA
STARGAZERS|观星夜|तारे निहारना|MIRAESTRELLAS|TÊTE DANS LES ÉTOILES|مراقبو النجوم|তারা দেখা|CAÇA-ESTRELAS
MELON FEST|西瓜节|तरबूज़ उत्सव|FIESTA DEL MELÓN|FÊTE DU MELON|مهرجان البطيخ|তরমুজ উৎসব|FESTA DO MELÃO
HALLOWEEN|万圣节|हैलोवीन|HALLOWEEN|HALLOWEEN|هالوين|হ্যালোউইন|HALLOWEEN
GHOST TOWN|鬼镇|भूतिया शहर|PUEBLO FANTASMA|VILLE FANTÔME|بلدة الأشباح|ভূতের শহর|CIDADE FANTASMA
GOLDEN LEAVES|金色落叶|सुनहरे पत्ते|HOJAS DORADAS|FEUILLES D'OR|أوراق ذهبية|সোনালি পাতা|FOLHAS DOURADAS
BACK TO SCHOOL|开学季|स्कूल वापसी|VUELTA AL COLE|RENTRÉE DES CLASSES|العودة للمدرسة|স্কুলে ফেরা|VOLTA ÀS AULAS
ACORN RUSH|橡果大战|बलूत दौड़|FIEBRE DE BELLOTAS|RUÉE AUX GLANDS|سباق البلوط|ওক ফলের হুড়োহুড়ি|CORRIDA DAS BOLOTAS
WITCHING HOUR|午夜魔法|जादुई घड़ी|HORA DE BRUJAS|HEURE DES SORCIÈRES|ساعة السحر|ডাইনি প্রহর|HORA DAS BRUXAS
HARVEST MOON|丰收之月|फ़सल का चाँद|LUNA DE COSECHA|LUNE DES MOISSONS|قمر الحصاد|ফসলের চাঁদ|LUA DA COLHEITA
FOGGY HOLLOW|雾谷|धुंध घाटी|VALLE BRUMOSO|VALLON BRUMEUX|وادي الضباب|কুয়াশা উপত্যকা|VALE DA NÉVOA
MONSTER MASH|怪兽狂欢|राक्षस धमाल|BAILE DE MONSTRUOS|BAL DES MONSTRES|حفلة الوحوش|দানব নাচ|BAILE DOS MONSTROS
PLAY RANKED|排位赛|रैंक मैच खेलें|JUGAR CLASIFICATORIA|JOUER CLASSÉ|العب المصنفة|র‍্যাঙ্ক ম্যাচ খেলুন|JOGAR RANQUEADA
Ranks move only in ranked matches, against real players: a win goes up, a loss goes down.|段位只在对战真人的排位赛中变化：赢了上升，输了下降。|रैंक सिर्फ़ असली खिलाड़ियों के रैंक मैच में बदलती है: जीत पर ऊपर, हार पर नीचे।|El rango solo cambia en partidas clasificatorias contra jugadores reales: ganas y subes, pierdes y bajas.|Le rang ne change que dans les parties classées contre de vrais joueurs : une victoire monte, une défaite descend.|تتغير الرتبة فقط في المباريات المصنفة ضد لاعبين حقيقيين: الفوز يرفعها والخسارة تخفضها.|র‍্যাঙ্ক শুধু আসল খেলোয়াড়দের র‍্যাঙ্ক ম্যাচে বদলায়: জিতলে ওঠে, হারলে নামে।|A posição só muda em partidas ranqueadas contra jogadores reais: vencer sobe, perder desce.
Nobody else is in this room|房间里没有其他人|इस कमरे में और कोई नहीं है|No hay nadie más en la sala|Personne d'autre dans la salle|لا أحد غيرك في الغرفة|ঘরে আর কেউ নেই|Não há mais ninguém na sala
Voice chat is only for rooms with a code|语音仅限房间码房间|वॉइस चैट सिर्फ़ कोड वाले कमरों में|El chat de voz es solo para salas con código|Le vocal est réservé aux salles à code|الدردشة الصوتية لغرف الرمز فقط|ভয়েস চ্যাট শুধু কোডওয়ালা ঘরে|O chat de voz é só para salas com código
Joining leaves what you are doing now.|加入会离开当前游戏。|जुड़ने पर अभी का खेल छूट जाएगा।|Al unirte dejas lo que estás haciendo.|Rejoindre quitte la partie en cours.|الانضمام يغادر ما تفعله الآن.|যোগ দিলে এখনকার খেলা ছেড়ে যাবে।|Entrar sai do que você está fazendo.
No friends from your list are in this match|这局没有你的好友|इस मैच में तुम्हारा कोई दोस्त नहीं|No hay amigos tuyos en esta partida|Aucun ami de ta liste dans ce match|لا يوجد أصدقاء من قائمتك في هذه المباراة|এই ম্যাচে তোমার কোনো বন্ধু নেই|Nenhum amigo seu nesta partida
FREEZING|冰冷|बहुत ठंडा|HELADO|GLACIAL|متجمد|হিমশীতল|GELADO
COLD|冷|ठंडा|FRÍO|FROID|بارد|ঠান্ডা|FRIO
COOL|有点凉|थोड़ा ठंडा|FRESCO|FRAIS|معتدل|শীতল|FRESCO
WARM|温热|गर्म|TIBIO|TIÈDE|دافئ|উষ্ণ|MORNO
HOT!|滚烫！|बहुत गर्म!|¡CALIENTE!|BRÛLANT !|ساخن!|গরম!|QUENTE!
READY OR NOT, HERE I COME!|藏好了没，我来啦！|तैयार हो या नहीं, मैं आ रहा हूँ!|¡ALLÁ VOY!|PRÊT OU PAS, J’ARRIVE !|مستعد أم لا، أنا قادم!|তৈরি হও বা না হও, আমি আসছি!|PRONTOS OU NÃO, LÁ VOU EU!
WHISTLE|吹口哨|सीटी|SILBAR|SIFFLE|صفّر|শিস|ASSOBIAR
Whistling bonus +{0}|口哨奖励 +{0}|सीटी इनाम +{0}|Premio por silbar +{0}|Bonus sifflet +{0}|مكافأة الصفير +{0}|শিস বোনাস +{0}|Bônus de assobio +{0}
Still hidden: {0}|还没被找到：{0}|अब भी छुपे: {0}|Siguen escondidos: {0}|Toujours cachés : {0}|ما زالوا مختبئين: {0}|এখনও লুকিয়ে: {0}|Ainda escondidos: {0}
HIDE AND SEEK: HIDE|捉迷藏：躲藏|छुपन-छुपाई: छुपो|ESCONDITE: ESCÓNDETE|CACHE-CACHE : CACHE-TOI|الغميضة: اختبئ|লুকোচুরি: লুকাও|ESCONDE-ESCONDE: ESCONDER
HIDE AND SEEK: SEEK|捉迷藏：寻找|छुपन-छुपाई: ढूँढो|ESCONDITE: BUSCA|CACHE-CACHE : CHERCHE|الغميضة: ابحث|লুকোচুরি: খোঁজো|ESCONDE-ESCONDE: PROCURAR
Turn into a barrel, bush or rock. Do not get found.|变成木桶、灌木或石头。别被发现。|पीपा, झाड़ी या पत्थर बनो। पकड़े मत जाओ।|Conviértete en barril, arbusto o roca. Que no te encuentren.|Deviens tonneau, buisson ou rocher. Ne te fais pas trouver.|تحوّل إلى برميل أو شجيرة أو صخرة. لا تدعهم يجدونك.|পিপে, ঝোপ বা পাথর হয়ে যাও। ধরা পড়ো না।|Vire um barril, arbusto ou pedra. Não seja achado.
Be the gorilla. Find every hiding chimp.|扮演大猩猩，找出所有躲藏的黑猩猩。|गोरिल्ला बनो। हर छुपे चिंपांज़ी को ढूँढो।|Sé el gorila. Encuentra a todos los chimpancés.|Sois le gorille. Trouve tous les chimpanzés.|كن الغوريلا. اعثر على كل شمبانزي مختبئ.|গরিলা হও। সব লুকানো শিম্পাঞ্জি খুঁজে বের করো।|Seja o gorila. Ache todos os chimpanzés.
COUNTING…|数数中…|गिनती जारी…|CONTANDO…|ON COMPTE…|جارٍ العدّ…|গোনা চলছে…|CONTANDO…
HIDE!|快躲起来！|छुपो!|¡ESCÓNDETE!|CACHE-TOI !|اختبئ!|লুকাও!|ESCONDA-SE!
HIDE|躲藏|छुपो|OCULTAR|CACHE|اختبئ|লুকাও|ESCONDER
No peeking. The chimps are hiding.|不许偷看。黑猩猩正在躲藏。|झाँकना मना है। चिंपांज़ी छुप रहे हैं।|Sin mirar. Se están escondiendo.|Ne triche pas. Les chimpanzés se cachent.|لا تختلس النظر. الشمبانزي يختبئ.|উঁকি দিও না। শিম্পাঞ্জিরা লুকাচ্ছে।|Sem espiar. Os chimpanzés estão se escondendo.
Tap HIDE to turn into something. Tap again to change. Moving gives you away.|点“躲藏”变成东西，再点换一种。一动就暴露。|कुछ बनने के लिए छुपो दबाओ। बदलने के लिए फिर दबाओ। हिलोगे तो पकड़े जाओगे।|Toca OCULTAR para transformarte. Toca otra vez para cambiar. Si te mueves, te ven.|Touche CACHE pour te transformer. Encore pour changer. Bouger te trahit.|اضغط اختبئ لتتحول. اضغط ثانية للتغيير. الحركة تفضحك.|কিছু হতে লুকাও চাপো। বদলাতে আবার চাপো। নড়লে ধরা পড়বে।|Toque ESCONDER para se transformar. Toque de novo para mudar. Mexer entrega você.
Press E to turn into something. Press again to change. Moving gives you away.|按 E 变成东西，再按换一种。一动就暴露。|कुछ बनने के लिए E दबाओ। बदलने के लिए फिर दबाओ। हिलोगे तो पकड़े जाओगे।|Pulsa E para transformarte. Otra vez para cambiar. Si te mueves, te ven.|Appuie sur E pour te transformer. Encore pour changer. Bouger te trahit.|اضغط E لتتحول. اضغط ثانية للتغيير. الحركة تفضحك.|কিছু হতে E চাপো। বদলাতে আবার চাপো। নড়লে ধরা পড়বে।|Aperte E para se transformar. De novo para mudar. Mexer entrega você.
You found every one of them.|你把他们全找出来了。|तुमने सबको ढूँढ लिया।|Los encontraste a todos.|Tu les as tous trouvés.|وجدتهم جميعًا.|তুমি সবাইকে খুঁজে পেয়েছ।|Você achou todos.
{0} chimps stayed hidden.|还有 {0} 只黑猩猩没被找到。|{0} चिंपांज़ी छुपे रह गए।|{0} chimpancés siguieron escondidos.|{0} chimpanzés sont restés cachés.|بقي {0} من الشمبانزي مختبئًا.|{0}টি শিম্পাঞ্জি লুকিয়ে রইল।|{0} chimpanzés continuaram escondidos.
You were never all found.|他没能找全。|वह सबको नहीं ढूँढ पाया।|No os encontró a todos.|Il ne vous a pas tous trouvés.|لم يعثر عليكم جميعًا.|সে সবাইকে খুঁজে পায়নি।|Ele não achou todos.
He found every chimp.|他找到了所有黑猩猩。|उसने हर चिंपांज़ी ढूँढ लिया।|Encontró a todos los chimpancés.|Il a trouvé tous les chimpanzés.|عثر على كل الشمبانزي.|সে সব শিম্পাঞ্জি খুঁজে পেয়েছে।|Ele achou todos os chimpanzés.
YOU WERE FOUND!|你被发现了！|तुम पकड़े गए!|¡TE ENCONTRARON!|TU ES TROUVÉ !|عُثر عليك!|তুমি ধরা পড়লে!|VOCÊ FOI ACHADO!
{0} WAS FOUND!|{0} 被发现了！|{0} पकड़ा गया!|¡ENCONTRARON A {0}!|{0} EST TROUVÉ !|عُثر على {0}!|{0} ধরা পড়ল!|{0} FOI ACHADO!
PET|宠物|पालतू|MASCOTA|COMPAGNON|حيوان أليف|পোষা|MASCOTE
FLOSS|甩手舞|फ्लॉस|FLOSS|FLOSS|فلوس|ফ্লস|FLOSS
ROBOT|机器人|रोबोट|ROBOT|ROBOT|الروبوت|রোবট|ROBÔ
THE WAVE|电流波浪|लहर|LA OLA|LA VAGUE|الموجة|ঢেউ|A ONDA
BREAKDANCE|霹雳舞|ब्रेकडांस|BREAKDANCE|BREAKDANCE|بريك دانس|ব্রেকড্যান্স|BREAKDANCE
BELLY DRUM|拍肚皮|पेट का ढोल|TAMBOR DE PANZA|TAMBOUR DU VENTRE|طبل البطن|পেটের ঢোল|TAMBOR NA PANÇA
AIR GUITAR|空气吉他|हवाई गिटार|GUITARRA DE AIRE|AIR GUITAR|جيتار وهمي|হাওয়ার গিটার|AIR GUITAR
ZOMBIE|僵尸舞|ज़ॉम्बी|ZOMBI|ZOMBIE|الزومبي|জম্বি|ZUMBI
SPRINKLER|洒水器|फ़व्वारा|ASPERSOR|L’ARROSEUR|المرشة|ফোয়ারা|IRRIGADOR
HULA|草裙舞|हूला|HULA|HULA|هولا|হুলা|HULA
STAR JUMPS|开合跳|स्टार जंप|SALTOS DE ESTRELLA|SAUTS EN ÉTOILE|قفزات النجمة|স্টার জাম্প|POLICHINELOS
DAILY CHEST|每日宝箱|रोज़ का ख़ज़ाना|COFRE DIARIO|COFFRE DU JOUR|صندوق اليوم|দৈনিক সিন্দুক|BAÚ DIÁRIO
QUESTS|任务|मिशन|MISIONES|QUÊTES|المهام|মিশন|MISSÕES
DAILY QUESTS|每日任务|रोज़ के मिशन|MISIONES DEL DÍA|QUÊTES DU JOUR|مهام اليوم|দৈনিক মিশন|MISSÕES DIÁRIAS
SHARP PICTURE|高清画面|साफ़ तस्वीर|IMAGEN NÍTIDA|IMAGE NETTE|صورة حادة|ঝকঝকে ছবি|IMAGEM NÍTIDA
NOW IN YOUR LOCKER|已放进更衣室|अब तुम्हारे लॉकर में|YA EN TU TAQUILLA|DANS TON VESTIAIRE|أصبح في خزانتك|এখন তোমার লকারে|JÁ NO SEU ARMÁRIO
Day {0} in a row|连续第 {0} 天|लगातार {0} दिन|Día {0} seguido|Jour {0} d’affilée|اليوم {0} على التوالي|টানা {0} দিন|Dia {0} seguido
OPEN|打开|खोलो|ABRIR|OUVRIR|افتح|খোলো|ABRIR
Come back tomorrow for another one.|明天再来领一个。|कल फिर आओ।|Vuelve mañana por otro.|Reviens demain.|عد غدًا لصندوق آخر.|কাল আবার এসো।|Volte amanhã por outro.
Three new ones every day.|每天换三个新任务。|हर दिन तीन नए।|Tres nuevas cada día.|Trois nouvelles chaque jour.|ثلاث مهام جديدة كل يوم.|প্রতিদিন নতুন তিনটি।|Três novas todo dia.
YOUR RANK|你的段位|तुम्हारी रैंक|TU RANGO|TON RANG|رتبتك|তোমার র‍্যাঙ্ক|SEU RANQUE
{0} points|{0} 分|{0} अंक|{0} puntos|{0} points|{0} نقطة|{0} পয়েন্ট|{0} pontos
Ranks move in matches with randoms: a win goes up, a loss goes down.|与陌生人对战时段位变化：赢了上升，输了下降。|अनजान खिलाड़ियों के मैच में रैंक बदलती है: जीत पर ऊपर, हार पर नीचे।|El rango cambia en partidas con desconocidos: ganar sube, perder baja.|Le rang change contre des inconnus : une victoire monte, une défaite descend.|تتغير الرتبة في المباريات مع الغرباء: الفوز يرفعها والخسارة تنزلها.|অচেনাদের সাথে ম্যাচে র‍্যাঙ্ক বদলায়: জিতলে বাড়ে, হারলে কমে।|O ranque muda nas partidas com estranhos: vitória sobe, derrota desce.
RANK UP!|升段了！|रैंक बढ़ी!|¡SUBES DE RANGO!|RANG SUPÉRIEUR !|ترقية!|র‍্যাঙ্ক বাড়ল!|SUBIU DE RANQUE!
Bank {0} bananas|存入 {0} 根香蕉|{0} केले जमा करो|Guarda {0} plátanos|Mets {0} bananes à l’abri|خزّن {0} موزات|{0}টি কলা জমা করো|Guarde {0} bananas
Play {0} matches|玩 {0} 局|{0} मैच खेलो|Juega {0} partidas|Joue {0} parties|العب {0} مباريات|{0}টি ম্যাচ খেলো|Jogue {0} partidas
Win {0} matches|赢 {0} 局|{0} मैच जीतो|Gana {0} partidas|Gagne {0} parties|اربح {0} مباريات|{0}টি ম্যাচ জেতো|Vença {0} partidas
Steal the gorilla’s hat|偷走大猩猩的帽子|गोरिल्ला की टोपी चुराओ|Roba el sombrero del gorila|Vole le chapeau du gorille|اسرق قبعة الغوريلا|গরিলার টুপি চুরি করো|Roube o chapéu do gorila
Get friends up {0} times|扶起队友 {0} 次|दोस्तों को {0} बार उठाओ|Levanta amigos {0} veces|Relève des amis {0} fois|أنهض أصدقاءك {0} مرات|{0} বার বন্ধুদের তোলো|Levante amigos {0} vezes
Throw {0} banana peels|扔 {0} 个香蕉皮|{0} केले के छिलके फेंको|Lanza {0} cáscaras|Lance {0} peaux de banane|ارمِ {0} قشور موز|{0}টি কলার খোসা ছোড়ো|Jogue {0} cascas de banana
Open {0} crates|打开 {0} 个箱子|{0} बक्से खोलो|Abre {0} cajas|Ouvre {0} caisses|افتح {0} صناديق|{0}টি বাক্স খোলো|Abra {0} caixas
Bank a golden banana|存入一根金香蕉|एक सुनहरा केला जमा करो|Guarda un plátano dorado|Mets une banane dorée à l’abri|خزّن موزة ذهبية|একটি সোনালি কলা জমা করো|Guarde uma banana dourada
Win as the gorilla|以大猩猩身份获胜|गोरिल्ला बनकर जीतो|Gana siendo el gorila|Gagne en gorille|اربح بدور الغوريلا|গরিলা হয়ে জেতো|Vença como o gorila
BANANA SPROUT|香蕉幼苗|केले का अंकुर|BROTE DE PLÁTANO|POUSSE DE BANANE|برعم الموز|কলার চারা|BROTO DE BANANA
BRONZE|青铜|कांस्य|BRONCE|BRONZE|برونزي|ব্রোঞ্জ|BRONZE
SILVER|白银|रजत|PLATA|ARGENT|فضي|রুপা|PRATA
GOLD|黄金|स्वर्ण|ORO|OR|ذهبي|সোনা|OURO
PLATINUM|铂金|प्लैटिनम|PLATINO|PLATINE|بلاتيني|প্লাটিনাম|PLATINA
DIAMOND|钻石|हीरा|DIAMANTE|DIAMANT|ماسي|হীরা|DIAMANTE
MASTER|大师|उस्ताद|MAESTRO|MAÎTRE|أستاذ|ওস্তাদ|MESTRE
BANANA KING|香蕉之王|केला राजा|REY BANANA|ROI DE LA BANANE|ملك الموز|কলার রাজা|REI DA BANANA
WEARING|穿戴中|पहना हुआ|PUESTO|PORTÉ|مرتدى|পরা আছে|USANDO
OWNED|已拥有|तुम्हारा|TUYO|À TOI|لديك|তোমার|SEU
WEAR|穿上|पहनो|PONER|PORTER|ارتدِ|পরো|USAR
ALL|全部|सब|TODO|TOUT|الكل|সব|TUDO
MINE|我的|मेरे|MÍOS|À MOI|ملكي|আমার|MEUS
MORE|更多|और|MÁS|PLUS|المزيد|আরও|MAIS
TRYING ON|试穿中|आज़मा रहे हो|PROBANDO|À L’ESSAI|تجربة|পরে দেখছ|PROVANDO
{0} more coins to buy|还差 {0} 金币|{0} सिक्के और चाहिए|Faltan {0} monedas|Encore {0} pièces|تحتاج {0} عملة أخرى|আরও {0} কয়েন লাগবে|Faltam {0} moedas
COMMON|普通|साधारण|COMÚN|COMMUN|عادي|সাধারণ|COMUM
RARE|稀有|दुर्लभ|RARO|RARE|نادر|বিরল|RARO
EPIC|史诗|महान|ÉPICO|ÉPIQUE|ملحمي|মহাকাব্যিক|ÉPICO
LEGENDARY|传说|पौराणिक|LEGENDARIO|LÉGENDAIRE|أسطوري|কিংবদন্তি|LENDÁRIO
MYTHIC|神话|मिथक|MÍTICO|MYTHIQUE|خرافي|পৌরাণিক|MÍTICO
OLD PHONE MODE|旧手机模式|पुराना फ़ोन मोड|MODO TELÉFONO VIEJO|MODE VIEUX TÉLÉPHONE|وضع الهاتف القديم|পুরনো ফোন মোড|MODO CELULAR ANTIGO
KEEP PLAYING|继续玩|खेलते रहो|SEGUIR JUGANDO|CONTINUER|واصل اللعب|খেলতে থাকো|CONTINUAR
YES, LEAVE|是的，离开|हाँ, छोड़ो|SÍ, SALIR|OUI, QUITTER|نعم، غادر|হ্যাঁ, ছাড়ো|SIM, SAIR
Leave the match?|要离开比赛吗？|मैच छोड़ दें?|¿Salir de la partida?|Quitter la partie ?|هل تريد مغادرة المباراة؟|ম্যাচ ছেড়ে যাবে?|Sair da partida?
HOST|房主|होस्ट|ANFITRIÓN|HÔTE|المضيف|হোস্ট|ANFITRIÃO
Press N to turn your mic on|按 N 打开麦克风|माइक चालू करने के लिए N दबाओ|Pulsa N para encender el micro|Appuie sur N pour activer ton micro|اضغط N لتشغيل الميكروفون|মাইক চালু করতে N চাপো|Aperte N para ligar o microfone
Tap MIC OFF to turn your mic on|点“麦克风关”打开麦克风|माइक चालू करने के लिए माइक बंद पर टैप करो|Toca MICRO APAGADO para encenderlo|Touche MICRO COUPÉ pour l’activer|اضغط على الميكروفون لتشغيله|মাইক চালু করতে মাইক বন্ধ বোতামে চাপো|Toque em MIC DESLIGADO para ligar
Voice connected with {0}|已与 {0} 接通语音|{0} से आवाज़ जुड़ गई|Voz conectada con {0}|Voix connectée avec {0}|تم توصيل الصوت مع {0}|{0}-এর সাথে ভয়েস যুক্ত হয়েছে|Voz conectada com {0}
Voice could not connect with {0}|无法与 {0} 接通语音|{0} से आवाज़ नहीं जुड़ सकी|No se pudo conectar la voz con {0}|La voix n’a pas pu se connecter avec {0}|تعذر توصيل الصوت مع {0}|{0}-এর সাথে ভয়েস যুক্ত করা যায়নি|Não foi possível conectar a voz com {0}
The microphone is not allowed|麦克风未获允许|माइक की अनुमति नहीं है|No se permite el micrófono|Micro non autorisé|الميكروفون غير مسموح|মাইকের অনুমতি নেই|Microfone não permitido
Please pick a different name|请换一个名字|कोई और नाम चुनो|Elige otro nombre|Choisis un autre nom|اختر اسمًا آخر|অন্য নাম বেছে নাও|Escolha outro nome
CHAMPION|冠军|चैंपियन|CAMPEÓN|CHAMPION|البطل|চ্যাম্পিয়ন|CAMPEÃO
Win {0} matches.|赢 {0} 场。|{0} मैच जीतो।|Gana {0} partidas.|Gagne {0} matchs.|اربح {0} مباراة.|{0}টি ম্যাচ জেতো।|Vença {0} partidas.
BANANA TYCOON|香蕉大亨|केला सेठ|MAGNATE BANANERO|MAGNAT DE LA BANANE|ملك الموز|কলার রাজা|MAGNATA DAS BANANAS
Bank {0} bananas in all.|累计运回 {0} 根香蕉。|कुल {0} केले जमा करो।|Guarda {0} bananas en total.|Rapporte {0} bananes au total.|أودع {0} موزة إجمالًا.|মোট {0}টি কলা জমা দাও।|Guarde {0} bananas no total.
SILVERBACK|银背|सिल्वरबैक|ESPALDA PLATEADA|DOS ARGENTÉ|الظهر الفضي|সিলভারব্যাক|COSTAS PRATEADAS
Win {0} times as the gorilla.|扮大猩猩赢 {0} 次。|गोरिल्ला बनकर {0} बार जीतो।|Gana {0} veces como gorila.|Gagne {0} fois en gorille.|اربح {0} مرة وأنت الغوريلا.|গরিলা হয়ে {0} বার জেতো।|Vença {0} vezes como gorila.
HAT COLLECTOR|帽子收藏家|टोपी संग्राहक|COLECCIONISTA DE SOMBREROS|COLLECTIONNEUR DE CHAPEAUX|جامع القبعات|টুপি সংগ্রাহক|COLECIONADOR DE CHAPÉUS
Steal {0} hats.|偷 {0} 顶帽子。|{0} टोपियाँ चुराओ।|Roba {0} sombreros.|Vole {0} chapeaux.|اسرق {0} قبعات.|{0}টি টুপি চুরি করো।|Roube {0} chapéus.
MEDIC|医护兵|डॉक्टर|MÉDICO|MÉDECIN|المسعف|চিকিৎসক|MÉDICO
Get friends up {0} times.|扶起队友 {0} 次。|दोस्तों को {0} बार उठाओ।|Levanta amigos {0} veces.|Relève des amis {0} fois.|أنهض أصدقاءك {0} مرة.|বন্ধুদের {0} বার তোলো।|Levante amigos {0} vezes.
GOLD RUSH|淘金热|सोने की होड़|FIEBRE DEL ORO|RUÉE VERS L'OR|حمى الذهب|সোনার নেশা|CORRIDA DO OURO
Bank {0} golden bananas.|运回 {0} 根金香蕉。|{0} सुनहरे केले जमा करो।|Guarda {0} bananas de oro.|Rapporte {0} bananes en or.|أودع {0} موزات ذهبية.|{0}টি সোনার কলা জমা দাও।|Guarde {0} bananas douradas.
MARATHON|马拉松|मैराथन|MARATÓN|MARATHON|ماراثون|ম্যারাথন|MARATONA
Play {0} matches.|玩 {0} 场。|{0} मैच खेलो।|Juega {0} partidas.|Joue {0} matchs.|العب {0} مباراة.|{0}টি ম্যাচ খেলো।|Jogue {0} partidas.
UNSTOPPABLE|无人能挡|अजेय|IMPARABLE|INARRÊTABLE|لا يمكن إيقافه|অপ্রতিরোধ্য|IMPARÁVEL
Win {0} matches in a row.|连赢 {0} 场。|लगातार {0} मैच जीतो।|Gana {0} partidas seguidas.|Gagne {0} matchs de suite.|اربح {0} مباريات متتالية.|টানা {0}টি ম্যাচ জেতো।|Vença {0} partidas seguidas.
SLIPPERY|滑溜溜|फिसलन भरा|RESBALADIZO|GLISSANT|زلق|পিচ্ছিল|ESCORREGADIO
Throw {0} banana peels.|扔 {0} 个香蕉皮。|{0} केले के छिलके फेंको।|Lanza {0} cáscaras.|Lance {0} peaux de banane.|ارمِ {0} قشرة موز.|{0}টি কলার খোসা ছোঁড়ো।|Jogue {0} cascas de banana.
TREASURE HUNTER|寻宝高手|खज़ाना खोजी|BUSCATESOROS|CHASSEUR DE TRÉSORS|صائد الكنوز|গুপ্তধন শিকারি|CAÇADOR DE TESOUROS
Find {0} season treats.|找到 {0} 个赛季宝物。|{0} सीज़न की चीज़ें ढूँढो।|Encuentra {0} premios de temporada.|Trouve {0} trésors de saison.|اعثر على {0} من كنوز الموسم.|{0}টি মৌসুমি পুরস্কার খুঁজে পাও।|Ache {0} prêmios da temporada.
UNBOXER|开箱达人|डिब्बा खोलू|ABRECAJAS|DÉBALLEUR|فاتح الصناديق|বাক্স খোলক|ABRIDOR DE CAIXAS
Open {0} crates.|打开 {0} 个箱子。|{0} क्रेट खोलो।|Abre {0} cajas.|Ouvre {0} caisses.|افتح {0} صندوقًا.|{0}টি বাক্স খোলো।|Abra {0} caixas.
JACKPOT|大奖|जैकपॉट|PREMIO GORDO|JACKPOT|الجائزة الكبرى|জ্যাকপট|SORTE GRANDE
Open {0} golden crates.|打开 {0} 个黄金宝箱。|{0} सुनहरे क्रेट खोलो।|Abre {0} cajas doradas.|Ouvre {0} caisses dorées.|افتح {0} صناديق ذهبية.|{0}টি সোনার বাক্স খোলো।|Abra {0} caixas douradas.
CANNOT CATCH ME|抓不到我|पकड़ न सकोगे|NO ME PILLAS|ATTRAPE-MOI SI TU PEUX|لن تمسكني|ধরতে পারবে না|NÃO ME PEGA
Win Gorilla Tag {0} times.|大猩猩抓人赢 {0} 次。|गोरिल्ला पकड़म-पकड़ाई {0} बार जीतो।|Gana Pilla-pilla {0} veces.|Gagne au Chat gorille {0} fois.|اربح مطاردة الغوريلا {0} مرة.|গরিলা ছোঁয়াছুঁয়ি {0} বার জেতো।|Vença o Pega-pega {0} vezes.
ROYALTY|王者|राजघराना|REALEZA|ROYAUTÉ|الملكية|রাজকীয়|REALEZA
Win King of the Pile {0} times.|香蕉堆之王赢 {0} 次。|ढेर का राजा {0} बार जीतो।|Gana Rey del montón {0} veces.|Gagne au Roi du tas {0} fois.|اربح ملك الكومة {0} مرة.|স্তূপের রাজা {0} বার জেতো।|Vença Rei do monte {0} vezes.
DOUBLE OR NOTHING|双倍或归零|दुगुना या कुछ नहीं|DOBLE O NADA|QUITTE OU DOUBLE|كل شيء أو لا شيء|দ্বিগুণ নয়তো শূন্য|TUDO OU NADA
Win Double Trouble {0} times.|双重麻烦赢 {0} 次。|दोहरी मुसीबत {0} बार जीतो।|Gana Doble problema {0} veces.|Gagne au Double problème {0} fois.|اربح المشكلة المزدوجة {0} مرة.|দ্বিগুণ বিপদ {0} বার জেতো।|Vença Problema em dobro {0} vezes.
IRON WILL|钢铁意志|लौह इरादा|VOLUNTAD DE HIERRO|VOLONTÉ DE FER|إرادة حديدية|লৌহ সংকল্প|VONTADE DE FERRO
Last {0} seconds in Survival.|生存模式坚持 {0} 秒。|सर्वाइवल में {0} सेकंड टिको।|Aguanta {0} segundos en Supervivencia.|Tiens {0} secondes en Survie.|اصمد {0} ثانية في البقاء.|সারভাইভালে {0} সেকেন্ড টেকো।|Aguente {0} segundos na Sobrevivência.
EVERY DAY|日复一日|हर दिन|CADA DÍA|CHAQUE JOUR|كل يوم|প্রতিদিন|TODO DIA
Beat the Daily Challenge on {0} days.|在 {0} 天完成每日挑战。|{0} दिनों तक रोज़ की चुनौती जीतो।|Supera el reto diario {0} días.|Réussis le défi du jour {0} jours.|اهزم تحدي اليوم في {0} أيام.|{0} দিন দৈনিক চ্যালেঞ্জ জেতো।|Vença o desafio diário em {0} dias.
RISING STAR|新星|उभरता सितारा|ESTRELLA EN ASCENSO|ÉTOILE MONTANTE|نجم صاعد|উদীয়মান তারকা|ESTRELA EM ASCENSÃO
Reach level {0}.|达到 {0} 级。|स्तर {0} पर पहुँचो।|Llega al nivel {0}.|Atteins le niveau {0}.|ابلغ المستوى {0}.|স্তর {0}-এ পৌঁছাও।|Chegue ao nível {0}.
TIME TRAVELLER|时间旅行者|समय यात्री|VIAJERO DEL TIEMPO|VOYAGEUR DU TEMPS|المسافر عبر الزمن|সময় পর্যটক|VIAJANTE DO TEMPO
Play in {0} different seasons.|在 {0} 个不同赛季游玩。|{0} अलग सीज़न में खेलो।|Juega en {0} temporadas distintas.|Joue pendant {0} saisons différentes.|العب في {0} مواسم مختلفة.|{0}টি আলাদা মৌসুমে খেলো।|Jogue em {0} temporadas diferentes.
ARCHITECT|建筑师|वास्तुकार|ARQUITECTO|ARCHITECTE|المعماري|স্থপতি|ARQUITETO
Play a level you built.|玩一次自己造的关卡。|अपना बनाया लेवल खेलो।|Juega un nivel que hayas creado.|Joue un niveau que tu as créé.|العب مرحلة صنعتها.|নিজের বানানো লেভেল খেলো।|Jogue uma fase que você criou.
SHOPPER|购物达人|खरीदार|COMPRADOR|ACHETEUR|المتسوق|ক্রেতা|COMPRADOR
Unlock {0} looks.|解锁 {0} 个外观。|{0} रूप खोलो।|Desbloquea {0} aspectos.|Débloque {0} apparences.|افتح {0} مظاهر.|{0}টি সাজ খোলো।|Desbloqueie {0} visuais.
blows chimps far away|把黑猩猩吹得老远|चिम्प को दूर उड़ा देता है|lanza lejos a los chimpancés|souffle les chimpanzés au loin|يقذف الشمبانزي بعيدًا|শিম্পাঞ্জিদের দূরে উড়িয়ে দেয়|sopra os chimpanzés para longe
jumps back to the bananas|跳回香蕉堆|केलों पर वापस कूदता है|salta de vuelta a las bananas|bondit vers les bananes|يقفز عائدًا إلى الموز|কলার কাছে লাফিয়ে ফেরে|pula de volta às bananas
lands on the nearest thief|扑向最近的小偷|सबसे पास के चोर पर कूदता है|cae sobre el ladrón más cercano|tombe sur le voleur le plus proche|ينقض على أقرب لص|সবচেয়ে কাছের চোরের ওপর পড়ে|cai em cima do ladrão mais perto
chimps can barely jump|黑猩猩几乎跳不起来|चिम्प मुश्किल से कूद पाते हैं|los chimpancés apenas saltan|les chimpanzés sautent à peine|بالكاد يقفز الشمبانزي|শিম্পাঞ্জিরা প্রায় লাফাতে পারে না|os chimpanzés mal pulam
chimps float helplessly|黑猩猩无助地飘起来|चिम्प बेबस तैरते हैं|los chimpancés flotan sin control|les chimpanzés flottent sans défense|يطفو الشمبانزي بلا حيلة|শিম্পাঞ্জিরা অসহায় ভাসে|os chimpanzés flutuam sem controle
thieves crawl|小偷只能慢爬|चोर रेंगते हैं|los ladrones van a paso de tortuga|les voleurs rampent|اللصوص يزحفون ببطء|চোররা হামা দেয়|os ladrões se arrastam
every attack ready at once|所有攻击立即就绪|हर वार तुरंत तैयार|todos los ataques listos ya|toutes les attaques prêtes|كل الهجمات جاهزة فورًا|সব আক্রমণ একসাথে প্রস্তুত|todos os ataques prontos já
leaves traps as he walks|边走边留陷阱|चलते हुए जाल छोड़ता है|deja trampas al andar|sème des pièges en marchant|يترك الفخاخ وهو يمشي|হাঁটতে হাঁটতে ফাঁদ ফেলে|deixa armadilhas ao andar
reaches far and hits hard|打得又远又重|दूर तक और ज़ोर से मारता है|llega lejos y pega fuerte|frappe loin et fort|يصل بعيدًا ويضرب بقوة|দূরে পৌঁছায় আর জোরে মারে|alcança longe e bate forte
chimp tools go cold|黑猩猩的道具进入冷却|चिम्प के औज़ार ठंडे पड़ते हैं|las herramientas de los chimpancés se enfrían|les outils des chimpanzés se figent|تبرد أدوات الشمبانزي|শিম্পাঞ্জিদের যন্ত্র অচল হয়|as ferramentas dos chimpanzés esfriam
snatches bananas home|把香蕉抓回去|केले छीनकर वापस ले जाता है|arrebata bananas y las devuelve|arrache les bananes et les ramène|ينتزع الموز ويعيده|কলা ছিনিয়ে ফিরিয়ে নেয়|arranca bananas de volta
BANANA RUSH|香蕉冲刺|केला दौड़|FIEBRE DE BANANAS|RUÉE AUX BANANES|سباق الموز|কলার দৌড়|CORRIDA DAS BANANAS
Ninety seconds. Bank ten or more to win.|九十秒。运回十根以上获胜。|नब्बे सेकंड। दस या ज़्यादा जमा करो।|Noventa segundos. Guarda diez o más.|Quatre-vingt-dix secondes. Rapportes-en dix ou plus.|تسعون ثانية. أودع عشرًا أو أكثر.|নব্বই সেকেন্ড। দশ বা বেশি জমা দিলে জয়।|Noventa segundos. Guarde dez ou mais.
GIANT GORILLA|巨型大猩猩|विशाल गोरिल्ला|GORILA GIGANTE|GORILLE GÉANT|الغوريلا العملاقة|দানব গরিলা|GORILA GIGANTE
He reaches further and hits much harder.|他打得更远、更重。|वो दूर तक और बहुत ज़ोर से मारता है।|Llega más lejos y pega mucho más fuerte.|Il frappe plus loin et bien plus fort.|يصل أبعد ويضرب أقوى بكثير.|সে দূরে পৌঁছায় আর অনেক জোরে মারে।|Ele alcança mais longe e bate muito mais forte.
ALL GOLD|全是金蕉|सब सोना|TODO ORO|TOUT EN OR|كله ذهب|সবই সোনা|TUDO OURO
Every banana is golden and worth three. Get to 30.|每根香蕉都是金的，值三根。达到30。|हर केला सुनहरा, तीन के बराबर। 30 तक पहुँचो।|Cada banana es de oro y vale tres. Llega a 30.|Chaque banane est en or et vaut trois. Atteins 30.|كل موزة ذهبية وتساوي ثلاثًا. صل إلى 30.|প্রতিটি কলা সোনার, তিনটির সমান। ৩০ করো।|Toda banana é de ouro e vale três. Chegue a 30.
BLACKOUT|大停电|घुप अँधेरा|APAGÓN|PANNE DE COURANT|ظلام دامس|ঘোর অন্ধকার|APAGÃO
Pitch dark. He cannot see far, and neither can you.|一片漆黑。他看不远，你也是。|घना अँधेरा। उसे दूर नहीं दिखता, तुम्हें भी नहीं।|Oscuridad total. Él no ve lejos, y tú tampoco.|Noir complet. Il ne voit pas loin, toi non plus.|ظلام تام. لا يرى بعيدًا، ولا أنت.|ঘোর অন্ধকার। সে দূরে দেখে না, তুমিও না।|Escuridão total. Ele não vê longe, nem você.
ONE LIFE|一条命|एक जान|UNA VIDA|UNE VIE|حياة واحدة|একটাই জীবন|UMA VIDA
No coming back. Eight bananas.|不能复活。八根香蕉。|वापसी नहीं। आठ केले।|Sin reaparecer. Ocho bananas.|Pas de retour. Huit bananes.|لا عودة. ثماني موزات.|আর ফেরা নেই। আটটি কলা।|Sem volta. Oito bananas.
CRATE CHAOS|宝箱大乱斗|क्रेट का हंगामा|CAOS DE CAJAS|CHAOS DE CAISSES|فوضى الصناديق|বাক্সের হুল্লোড়|CAOS DE CAIXAS
Crates everywhere, every few seconds.|每隔几秒就到处掉箱子。|हर कुछ सेकंड में हर तरफ़ क्रेट।|Cajas por todas partes cada pocos segundos.|Des caisses partout, toutes les quelques secondes.|صناديق في كل مكان كل بضع ثوانٍ.|কয়েক সেকেন্ড পরপর সব জায়গায় বাক্স।|Caixas por toda parte a cada poucos segundos.
You banked {0}.|你运回了 {0} 根。|तुमने {0} जमा किए।|Guardaste {0}.|Tu en as rapporté {0}.|أودعت {0}.|তুমি {0}টি জমা দিয়েছ।|Você guardou {0}.
HOW TO PLAY|玩法|कैसे खेलें|CÓMO JUGAR|COMMENT JOUER|طريقة اللعب|কীভাবে খেলবেন|COMO JOGAR
LANGUAGE|语言|भाषा|IDIOMA|LANGUE|اللغة|ভাষা|IDIOMA
Wins {0} · Losses {1}|胜 {0} · 负 {1}|जीत {0} · हार {1}|Victorias {0} · Derrotas {1}|Victoires {0} · Défaites {1}|الفوز {0} · الخسارة {1}|জয় {0} · হার {1}|Vitórias {0} · Derrotas {1}
Looking for the room…|正在寻找房间…|कमरा ढूँढा जा रहा है…|Buscando la sala…|Recherche du salon…|جارٍ البحث عن الغرفة…|রুম খোঁজা হচ্ছে…|Procurando a sala…
CANCEL|取消|रद्द करें|CANCELAR|ANNULER|إلغاء|বাতিল|CANCELAR
CREATE ROOM|创建房间|कमरा बनाएँ|CREAR SALA|CRÉER UN SALON|إنشاء غرفة|রুম তৈরি করুন|CRIAR SALA
or type a friend's room code|或输入朋友的房间代码|या दोस्त का रूम कोड लिखें|o escribe el código de un amigo|ou tapez le code d'un ami|أو اكتب رمز غرفة صديقك|অথবা বন্ধুর রুম কোড লিখুন|ou digite o código de um amigo
CODE|代码|कोड|CÓDIGO|CODE|الرمز|কোড|CÓDIGO
JOIN|加入|जुड़ें|UNIRSE|REJOINDRE|انضم|যোগ দিন|ENTRAR
BACK|返回|वापस|ATRÁS|RETOUR|رجوع|পিছনে|VOLTAR
ROOM CODE|房间代码|रूम कोड|CÓDIGO DE SALA|CODE DU SALON|رمز الغرفة|রুম কোড|CÓDIGO DA SALA
WAITING FOR PLAYERS {0}/5|等待玩家 {0}/5|खिलाड़ियों का इंतज़ार {0}/5|ESPERANDO JUGADORES {0}/5|EN ATTENTE DE JOUEURS {0}/5|في انتظار اللاعبين {0}/5|খেলোয়াড়ের অপেক্ষা {0}/5|AGUARDANDO JOGADORES {0}/5
(you)|（你）|(आप)|(tú)|(vous)|(أنت)|(আপনি)|(você)
waiting…|等待中…|इंतज़ार…|esperando…|en attente…|بانتظار…|অপেক্ষা…|aguardando…
Start when everyone is in. Computer players fill the rest, and one player is drawn as the gorilla.|所有人到齐后开始。空位由电脑填补，并抽一位玩家当大猩猩。|सबके आने पर शुरू करें। बाकी जगह कंप्यूटर भरेगा, और एक खिलाड़ी गोरिल्ला चुना जाएगा।|Empieza cuando estén todos. La máquina ocupa los huecos y se sortea quién es el gorila.|Lancez quand tout le monde est là. L'ordinateur complète, et un joueur est tiré au sort pour être le gorille.|ابدأ عندما ينضم الجميع. يملأ الكمبيوتر الباقي، ويُختار لاعب بالقرعة ليكون الغوريلا.|সবাই এলে শুরু করুন। বাকি জায়গা কম্পিউটার নেবে, আর একজনকে গরিলা হিসেবে বাছা হবে।|Comece quando todos entrarem. O computador completa as vagas e um jogador é sorteado como gorila.
START|开始|शुरू करें|EMPEZAR|LANCER|ابدأ|শুরু|COMEÇAR
Waiting for the host to start…|等待房主开始…|होस्ट के शुरू करने का इंतज़ार…|Esperando a que empiece el anfitrión…|En attente de l'hôte…|في انتظار المضيف ليبدأ…|হোস্টের শুরুর অপেক্ষা…|Esperando o anfitrião começar…
COPY INVITE|复制邀请|न्योता कॉपी करें|COPIAR INVITACIÓN|COPIER L'INVITATION|انسخ الدعوة|আমন্ত্রণ কপি করুন|COPIAR CONVITE
LEAVE|离开|निकलें|SALIR|QUITTER|مغادرة|বেরিয়ে যান|SAIR
Invite link copied|邀请链接已复制|न्योते का लिंक कॉपी हो गया|Enlace copiado|Lien copié|تم نسخ رابط الدعوة|আমন্ত্রণ লিংক কপি হয়েছে|Link copiado
Signed in as {0}|已登录：{0}|{0} के रूप में साइन इन|Sesión iniciada: {0}|Connecté : {0}|مسجّل باسم {0}|{0} নামে সাইন ইন|Conectado como {0}
Friends see this name in your room.|朋友在房间里会看到这个名字。|कमरे में दोस्तों को यही नाम दिखेगा।|Tus amigos ven este nombre en la sala.|Vos amis voient ce nom dans le salon.|يرى أصدقاؤك هذا الاسم في غرفتك.|রুমে বন্ধুরা এই নাম দেখবে।|Os amigos veem este nome na sala.
SIGN OUT|退出登录|साइन आउट|CERRAR SESIÓN|SE DÉCONNECTER|تسجيل الخروج|সাইন আউট|SAIR DA CONTA
NAME|名字|नाम|NOMBRE|NOM|الاسم|নাম|NOME
PASSWORD|密码|पासवर्ड|CONTRASEÑA|MOT DE PASSE|كلمة المرور|পাসওয়ার্ড|SENHA
I accept the|我同意|मैं स्वीकार करता हूँ|Acepto la|J'accepte la|أوافق على|আমি মেনে নিচ্ছি|Aceito a
privacy page|隐私页面|निजता पेज|página de privacidad|page de confidentialité|صفحة الخصوصية|গোপনীয়তা পাতা|página de privacidade
(to sign up)|（注册时需要）|(साइन अप के लिए)|(para crear la cuenta)|(pour s'inscrire)|(للتسجيل)|(সাইন আপের জন্য)|(para criar a conta)
SIGN UP|注册|साइन अप|CREAR CUENTA|S'INSCRIRE|إنشاء حساب|সাইন আপ|CRIAR CONTA
SIGN IN|登录|साइन इन|ENTRAR|SE CONNECTER|دخول|সাইন ইন|ENTRAR
One player is drawn as the giant gorilla. The chimps steal 10 bananas and carry them to their flag. The longer you go without being the gorilla, the better your odds.|抽一位玩家当巨型大猩猩。黑猩猩要偷 10 根香蕉带回自己的旗子。越久没当大猩猩，抽中的几率越高。|एक खिलाड़ी विशाल गोरिल्ला चुना जाता है। चिंपांज़ी 10 केले चुराकर अपने झंडे तक ले जाते हैं। जितने समय से आप गोरिल्ला नहीं बने, मौका उतना ज़्यादा।|Se sortea quién es el gorila gigante. Los chimpancés roban 10 plátanos y los llevan a su bandera. Cuanto más tiempo sin ser gorila, más probabilidades.|Un joueur est tiré au sort pour être le gorille géant. Les chimpanzés volent 10 bananes et les rapportent à leur drapeau. Plus vous attendez, plus vos chances montent.|يُختار لاعب بالقرعة ليكون الغوريلا العملاقة. تسرق الشمبانزي 10 موزات وتحملها إلى رايتها. كلما طال انتظارك زادت فرصتك.|একজন খেলোয়াড় বিশাল গরিলা হয়। শিম্পাঞ্জিরা ১০টি কলা চুরি করে নিজেদের পতাকায় নিয়ে যায়। যত বেশি দিন গরিলা হননি, সুযোগ তত বেশি।|Um jogador é sorteado como o gorila gigante. Os chimpanzés roubam 10 bananas e levam até a bandeira. Quanto mais tempo sem ser o gorila, maior a chance.
Red on the ground means move. Roll to dodge, jump a shockwave, slide between his legs.|地面变红就快跑。翻滚躲避，跳过冲击波，从他胯下滑过。|ज़मीन लाल हो तो हटें। लुढ़ककर बचें, झटके की लहर कूदें, उसकी टाँगों के बीच से फिसलें।|Si el suelo está rojo, muévete. Rueda para esquivar, salta la onda y deslízate entre sus piernas.|Sol rouge : bougez. Roulez pour esquiver, sautez l'onde de choc, glissez entre ses jambes.|الأرض حمراء؟ تحرّك. تدحرج لتفادي الضربة، اقفز فوق الموجة، وانزلق بين ساقيه.|মাটি লাল হলে সরে যান। গড়িয়ে এড়ান, ধাক্কার ঢেউ লাফিয়ে পার হোন, তার পায়ের ফাঁক দিয়ে পিছলে যান।|Chão vermelho: saia daí. Role para desviar, pule a onda de choque e deslize entre as pernas dele.
Left thumb moves (push all the way to sprint). Right thumb looks. Buttons jump, slide, roll and emote.|左手拇指移动（推到底冲刺），右手拇指转视角。按钮可跳跃、滑行、翻滚和做表情。|बाएँ अँगूठे से चलें (पूरा धकेलें तो दौड़ें)। दाएँ से देखें। बटन: कूद, फिसल, लुढ़क, इमोट।|El pulgar izquierdo mueve (a tope para correr). El derecho mira. Botones: saltar, deslizar, rodar y gesto.|Pouce gauche : bouger (à fond pour sprinter). Pouce droit : regarder. Boutons : sauter, glisser, rouler, émote.|الإبهام الأيسر للحركة (ادفع للآخر للعدو). الأيمن للنظر. الأزرار: قفز، انزلاق، تدحرج، حركة.|বাঁ বুড়ো আঙুলে চলুন (পুরো ঠেললে দৌড়)। ডানে তাকান। বোতাম: লাফ, পিছলানো, গড়ানো, ইমোট।|Polegar esquerdo move (até o fim para correr). O direito olha. Botões: pular, deslizar, rolar e emote.
WASD move · SHIFT sprint · SPACE jump · CTRL slide · Q roll · E throw or emote · ENTER chat|WASD 移动 · SHIFT 冲刺 · 空格 跳 · CTRL 滑行 · Q 翻滚 · E 扔或表情 · ENTER 聊天|WASD चलें · SHIFT दौड़ · SPACE कूद · CTRL फिसल · Q लुढ़क · E फेंकें या इमोट · ENTER चैट|WASD mover · SHIFT correr · ESPACIO saltar · CTRL deslizar · Q rodar · E lanzar o gesto · ENTER chat|ZQSD/WASD bouger · SHIFT sprint · ESPACE sauter · CTRL glisser · Q rouler · E lancer ou émote · ENTRÉE chat|WASD للحركة · SHIFT عدو · SPACE قفز · CTRL انزلاق · Q تدحرج · E رمي أو حركة · ENTER دردشة|WASD চলুন · SHIFT দৌড় · SPACE লাফ · CTRL পিছলান · Q গড়ান · E ছুড়ুন বা ইমোট · ENTER চ্যাট|WASD mover · SHIFT correr · ESPAÇO pular · CTRL deslizar · Q rolar · E jogar ou emote · ENTER chat
Name: 3-16 letters, numbers or _|名字：3-16 个字母、数字或 _|नाम: 3-16 अक्षर, अंक या _|Nombre: 3-16 letras, números o _|Nom : 3 à 16 lettres, chiffres ou _|الاسم: من 3 إلى 16 حرفًا أو رقمًا أو _|নাম: ৩-১৬টি অক্ষর, সংখ্যা বা _|Nome: 3-16 letras, números ou _
Password: at least 6 characters|密码：至少 6 个字符|पासवर्ड: कम से कम 6 अक्षर|Contraseña: mínimo 6 caracteres|Mot de passe : 6 caractères minimum|كلمة المرور: 6 أحرف على الأقل|পাসওয়ার্ড: অন্তত ৬টি অক্ষর|Senha: pelo menos 6 caracteres
Tick the box to accept the privacy page|请勾选同意隐私页面|निजता पेज मानने के लिए बॉक्स पर टिक करें|Marca la casilla para aceptar la privacidad|Cochez la case pour accepter la confidentialité|ضع علامة للموافقة على صفحة الخصوصية|গোপনীয়তা পাতা মানতে বাক্সে টিক দিন|Marque a caixa para aceitar a privacidade
No internet connection|没有网络连接|इंटरनेट कनेक्शन नहीं है|Sin conexión a internet|Pas de connexion internet|لا يوجد اتصال بالإنترنت|ইন্টারনেট সংযোগ নেই|Sem conexão com a internet
That name is already taken|这个名字已被使用|यह नाम पहले से लिया जा चुका है|Ese nombre ya está en uso|Ce nom est déjà pris|هذا الاسم مستخدم بالفعل|এই নাম আগেই নেওয়া হয়েছে|Esse nome já está em uso
Wrong name or password|名字或密码错误|गलत नाम या पासवर्ड|Nombre o contraseña incorrectos|Nom ou mot de passe incorrect|الاسم أو كلمة المرور خطأ|ভুল নাম বা পাসওয়ার্ড|Nome ou senha errados
Sign up is switched off right now|目前暂停注册|अभी साइन अप बंद है|El registro está desactivado ahora|L'inscription est désactivée|التسجيل متوقف حاليًا|এখন সাইন আপ বন্ধ|O cadastro está desativado agora
No party with that code|没有这个代码的房间|इस कोड का कोई कमरा नहीं|No hay sala con ese código|Aucun salon avec ce code|لا توجد غرفة بهذا الرمز|এই কোডের কোনো রুম নেই|Não há sala com esse código
That party is full|房间已满|यह कमरा भर चुका है|La sala está llena|Le salon est complet|الغرفة ممتلئة|রুম ভরে গেছে|A sala está cheia
The host left|房主离开了|होस्ट चला गया|El anfitrión se fue|L'hôte est parti|غادر المضيف|হোস্ট চলে গেছে|O anfitrião saiu
A party code is 5 letters|房间代码是 5 个字符|रूम कोड 5 अक्षरों का होता है|El código tiene 5 letras|Le code fait 5 lettres|رمز الغرفة 5 أحرف|রুম কোড ৫ অক্ষরের|O código tem 5 letras
Could not reach the party servers|无法连接房间服务器|कमरे के सर्वर से संपर्क नहीं हो सका|No se pudo conectar con los servidores|Serveurs de salon injoignables|تعذّر الوصول إلى خوادم الغرف|রুম সার্ভারে পৌঁছানো যায়নি|Não foi possível falar com os servidores
Lost the party servers|与房间服务器断开|कमरे का सर्वर छूट गया|Se perdió la conexión con los servidores|Connexion aux serveurs perdue|انقطع الاتصال بخوادم الغرف|রুম সার্ভারের সংযোগ হারিয়েছে|Conexão com os servidores perdida
STEAL {0} BANANAS!|偷走 {0} 根香蕉！|{0} केले चुराओ!|¡ROBA {0} PLÁTANOS!|VOLEZ {0} BANANES !|اسرق {0} موزات!|{0}টি কলা চুরি করো!|ROUBE {0} BANANAS!
YOU ARE THE GORILLA|你是大猩猩|आप गोरिल्ला हैं|ERES EL GORILA|VOUS ÊTES LE GORILLE|أنت الغوريلا|আপনিই গরিলা|VOCÊ É O GORILA
{0} IS THE GORILLA|{0} 是大猩猩|{0} गोरिल्ला है|{0} ES EL GORILA|{0} EST LE GORILLE|{0} هو الغوريلا|{0} হলো গরিলা|{0} É O GORILA
EVERYONE IS IN|全员到齐|सब आ गए|YA ESTÁN TODOS|TOUT LE MONDE EST LÀ|الجميع هنا|সবাই এসে গেছে|TODOS ENTRARAM
Who is the gorilla?|谁当大猩猩？|गोरिल्ला कौन?|¿Quién es el gorila?|Qui est le gorille ?|من هو الغوريلا؟|কে হবে গরিলা?|Quem é o gorila?
ROAR! YOU CAN SEE THEM|吼！你能看见他们了|दहाड़! अब वे दिख रहे हैं|¡RUGIDO! PUEDES VERLOS|RUGISSEMENT ! VOUS LES VOYEZ|زئير! يمكنك رؤيتهم|গর্জন! ওদের দেখতে পাচ্ছ|RUGIDO! VOCÊ OS VÊ
ROAR! HE CAN SEE YOU|吼！他看见你了|दहाड़! वह आपको देख सकता है|¡RUGIDO! ¡TE VE!|RUGISSEMENT ! IL VOUS VOIT|زئير! إنه يراك|গর্জন! সে তোমাকে দেখছে|RUGIDO! ELE TE VÊ
WHEEE!|哇哦！|वूहू!|¡YUPII!|YOUPI !|ييييه!|উইইই!|IHUUU!
WHEEL|幸运转盘|पहिया|RULETA|ROUE|العجلة|চাকা|ROLETA
PRIZE WHEEL|幸运大转盘|इनाम का पहिया|RULETA DE PREMIOS|ROUE DES PRIX|عجلة الجوائز|পুরস্কার চাকা|ROLETA DE PRÊMIOS
SPIN · {0}|转动 · {0}|घुमाओ · {0}|GIRAR · {0}|TOURNER · {0}|أدر · {0}|ঘোরাও · {0}|GIRAR · {0}
Next spin in {0}|下次转动 {0}|अगली बारी {0} में|Próximo giro en {0}|Prochain tour dans {0}|الدورة القادمة بعد {0}|পরের ঘোরানো {0} পরে|Próximo giro em {0}
{0} more coins to spin|还差 {0} 金币|घुमाने के लिए {0} सिक्के और|Faltan {0} monedas|Encore {0} pièces|تحتاج {0} عملة أخرى|ঘোরাতে আরও {0} কয়েন|Faltam {0} moedas
Every prize is something you do not have yet.|每个奖品都是你还没有的。|हर इनाम ऐसा है जो तुम्हारे पास नहीं है।|Cada premio es algo que aún no tienes.|Chaque prix est quelque chose que vous n’avez pas encore.|كل جائزة شيء لا تملكه بعد.|প্রতিটি পুরস্কার এমন কিছু যা তোমার এখনো নেই।|Todo prêmio é algo que você ainda não tem.
ICY|冰霜|बर्फ़ीला|HELADO|GLACÉ|جليدي|বরফ|GELADO
SHADOW|暗影|छाया|SOMBRA|OMBRE|ظلي|ছায়া|SOMBRA
CANDY|糖果|कैंडी|CARAMELO|BONBON|حلوى|ক্যান্ডি|DOCE
RUSTIC|复古|देसी|RÚSTICO|RUSTIQUE|ريفي|গ্রাম্য|RÚSTICO
METAL|金属|धातु|METAL|MÉTAL|معدني|ধাতব|METAL
SUNSET|日落|सांझ|ATARDECER|CRÉPUSCULE|غروب|সূর্যাস্ত|CREPÚSCULO
TOXIC|剧毒|ज़हरीला|TÓXICO|TOXIQUE|سام|বিষাক্ত|TÓXICO
SLIME|黏液|लिजलिजा|BABA|GELÉE|وحل|স্লাইম|GOSMA
HEART|爱心|दिल|CORAZÓN|COEUR|قلب|হৃদয়|CORAÇÃO
SHUTTER|百叶|पट्टीदार|PERSIANA|PERSIENNE|مخطط|খড়খড়ি|PERSIANA
3D|3D|3D|3D|3D|3D|3D|3D
CLOWN|小丑|जोकर|PAYASO|CLOWN|مهرج|ভাঁড়|PALHAÇO
NOSE|鼻子|नाक|NARIZ|NEZ|أنف|নাক|NARIZ
MOUSTACHE|胡子|मूँछ|BIGOTE|MOUSTACHE|شارب|গোঁফ|BIGODE
LASER|激光|लेज़र|LÁSER|LASER|ليزر|লেজার|LASER
SANTA|圣诞|सांता|NAVIDEÑO|NOËL|بابا نويل|সান্তা|NOEL
VIKING|维京|वाइकिंग|VIKINGO|VIKING|فايكنغ|ভাইকিং|VIKING
HELMET|头盔|हेलमेट|CASCO|CASQUE|خوذة|হেলমেট|CAPACETE
SOMBRERO|宽边帽|सोम्ब्रेरो|SOMBRERO|SOMBRERO|سومبريرو|সোমব্রেরো|SOMBREIRO
FLOWER|花|फूल|FLORES|FLEURS|زهور|ফুল|FLORES
PIRATE|海盗|समुद्री डाकू|PIRATA|PIRATE|قرصان|জলদস্যু|PIRATA
TRAFFIC|交通|ट्रैफ़िक|TRÁFICO|CHANTIER|مرور|ট্রাফিক|TRÂNSITO
CONE|锥桶|कोन|CONO|CÔNE|مخروط|কোন|CONE
SPIKES|尖刺|काँटे|PINCHOS|PIQUES|أشواك|কাঁটা|ESPINHOS
BUCKET|渔夫帽|बकेट टोपी|CUBO|BOB|دلو|বালতি|BALDE
UNICORN|独角兽|यूनिकॉर्न|UNICORNIO|LICORNE|وحيد القرن|ইউনিকর্ন|UNICÓRNIO
HORN|角|सींग|CUERNO|CORNE|قرن|শিং|CHIFRE
CAT|猫|बिल्ली|GATO|CHAT|قط|বিড়াল|GATO
FEZ|非斯帽|फ़ेज़|FEZ|FEZ|طربوش|ফেজ|FEZ
LEI|花环|माला|COLLAR|COLLIER|إكليل|মালা|COLAR
BANDANA|头巾|रूमाल|PAÑUELO|BANDANA|منديل|রুমাল|BANDANA
BELL|铃铛|घंटी|CASCABEL|CLOCHE|جرس|ঘণ্টা|SINO
CAPE|披风|लबादा|CAPA|CAPE|عباءة|আলখাল্লা|CAPA
AMULET|护身符|ताबीज़|AMULETO|AMULETTE|تميمة|তাবিজ|AMULETO
CHARCOAL|炭黑|कोयला|CARBÓN|CHARBON|فحمي|কয়লা|CARVÃO
SNOW|雪白|बर्फ़|NIEVE|NEIGE|ثلجي|তুষার|NEVE
CHESTNUT|栗色|भूरा लाल|CASTAÑO|CHÂTAIGNE|كستنائي|বাদামি লাল|CASTANHO
CRIMSON|绯红|गहरा लाल|CARMESÍ|CRAMOISI|قرمزي|গাঢ় লাল|CARMESIM
SAPPHIRE|蓝宝石|नीलम|ZAFIRO|SAPHIR|ياقوتي|নীলা|SAFIRA
JUNGLE|丛林|जंगल|SELVA|JUNGLE|أدغال|জঙ্গল|SELVA
PLUM|梅紫|आलूबुखारा|CIRUELA|PRUNE|برقوقي|আলুবোখারা|AMEIXA
FROST|霜白|पाला|ESCARCHA|GIVRE|صقيع|হিম|GEADA
BLOSSOM|樱花|मंजरी|FLOR|FLORAISON|زهر|মুকুল|FLORADA
SUNSHINE|阳光|धूप|SOL|SOLEIL|شمسي|রোদ|SOL
HARVEST|丰收|फ़सल|COSECHA|MOISSON|حصاد|ফসল|COLHEITA
BROWN|棕色|भूरा|MARRÓN|BRUN|بني|বাদামি|MARROM
GOLDEN|金色|सुनहरा|DORADO|DORÉ|ذهبي|সোনালি|DOURADO
TEAM|队伍|टीम|EQUIPO|ÉQUIPE|الفريق|দল|EQUIPE
COLOUR|颜色|रंग|COLOR|COULEUR|لون|রং|COR
EYES|眼睛|आँखें|OJOS|YEUX|عيون|চোখ|OLHOS
BARE|原样|सादा|NORMAL|NATUREL|عادي|সাধারণ|NATURAL
NOTHING|无|कुछ नहीं|NADA|RIEN|لا شيء|কিছু না|NADA
VIBE: {0}|气氛：{0}|माहौल: {0}|AMBIENTE: {0}|AMBIANCE : {0}|الأجواء: {0}|আমেজ: {0}|CLIMA: {0}
MIX|混合|मिक्स|MEZCLA|MÉLANGE|مزيج|মিক্স|MISTURA
JUNGLE PARTY|丛林派对|जंगल पार्टी|FIESTA EN LA SELVA|FÊTE DANS LA JUNGLE|حفلة الغابة|জঙ্গল পার্টি|FESTA NA SELVA
STADIUM HYPE|球场狂热|स्टेडियम जोश|FIEBRE DEL ESTADIO|FOLIE DU STADE|حماس الملعب|স্টেডিয়াম উন্মাদনা|GALERA DO ESTÁDIO
SNEAKY HEIST|偷偷劫案|चुपके से चोरी|GOLPE SIGILOSO|CASSE FURTIF|سرقة خفية|চুপিচুপি চুরি|ASSALTO NA SURDINA
YOINK!|顺走啦！|झपट लिया!|¡MÍA!|CHIPÉ !|خطفتها!|ছোঁ মেরে নিলাম!|PEGUEI!
HOME RUN!|全垒打！|होम रन!|¡JONRÓN!|HOME RUN !|ضربة ساحقة!|হোম রান!|HOME RUN!
OOPS!|哎呀！|उफ़!|¡UY!|OUPS !|أوبس!|এই রে!|OPA!
HE'S MAD!|他气疯了！|वह भड़क गया!|¡SE ENFADÓ!|IL EST FURAX !|لقد غضب!|ও খেপে গেছে!|ELE PIROU!
GOTCHA!|抓到啦！|पकड़ लिया!|¡TE TENGO!|JE T'AI EU !|أمسكتك!|ধরেছি!|TE PEGUEI!
SPLAT!|啪叽！|चपट!|¡PLAF!|SPLATCH !|طراخ!|থ্যাপ!|PLOFT!
TO THE MOON!|飞上月球！|चाँद तक!|¡A LA LUNA!|JUSQU'À LA LUNE !|إلى القمر!|সোজা চাঁদে!|RUMO À LUA!
BANANA-RAMA!|香蕉大丰收！|केला धमाल!|¡BANANAZO!|BANANE-TASTIQUE !|يا موز يا موز!|কলার ধামাকা!|BANANADA!
CHAMPIONS!|冠军！|चैंपियन!|¡CAMPEONES!|CHAMPIONS !|أبطال!|চ্যাম্পিয়ন!|CAMPEÕES!
TEAM COLOUR|队伍颜色|टीम का रंग|COLOR DEL EQUIPO|COULEUR D'ÉQUIPE|لون الفريق|দলের রং|COR DO TIME
RED EYES|红眼|लाल आँखें|OJOS ROJOS|YEUX ROUGES|عيون حمراء|লাল চোখ|OLHOS VERMELHOS
GOLD SHADES|金墨镜|सुनहरा चश्मा|GAFAS DE ORO|LUNETTES DORÉES|نظارة ذهبية|সোনালি চশমা|ÓCULOS DOURADOS
BARE EYES|不戴眼镜|खुली आँखें|OJOS AL AIRE|YEUX NUS|بلا نظارة|খালি চোখ|OLHOS LIVRES
NO HAT|不戴帽子|बिना टोपी|SIN GORRO|SANS CHAPEAU|بلا قبعة|টুপি ছাড়া|SEM CHAPÉU
PARTY HAT|派对帽|पार्टी टोपी|GORRO DE FIESTA|CHAPEAU DE FÊTE|قبعة الحفلة|পার্টি টুপি|CHAPÉU DE FESTA
GOLD CHAIN|金链子|सोने की चेन|CADENA DE ORO|CHAÎNE EN OR|سلسلة ذهبية|সোনার চেইন|CORRENTE DE OURO
RED TIE|红领带|लाल टाई|CORBATA ROJA|CRAVATE ROUGE|ربطة عنق حمراء|লাল টাই|GRAVATA VERMELHA
CLICK|点击|क्लिक|CLIC|CLIC|نقرة|ক্লিক|CLIQUE
RIGHT CLICK|右键|दायाँ क्लिक|CLIC DERECHO|CLIC DROIT|نقرة يمين|রাইট ক্লিক|CLIQUE DIREITO
SPACE|空格|स्पेस|ESPACIO|ESPACE|مسافة|স্পেস|ESPAÇO
AAAAH!|啊啊啊！|आआआ!|¡AAAAH!|AAAAH !|آآآآه!|আআআ!|AAAAH!
MY BANANAS!|我的香蕉！|मेरे केले!|¡MIS PLÁTANOS!|MES BANANES !|موزي!|আমার কলা!|MINHAS BANANAS!
NOT THE FACE!|别打脸！|चेहरे पर नहीं!|¡EN LA CARA NO!|PAS LE VISAGE !|ليس الوجه!|মুখে না!|NA CARA NÃO!
I CAN FLY!|我会飞啦！|मैं उड़ रहा हूँ!|¡PUEDO VOLAR!|JE VOLE !|أنا أطير!|আমি উড়ছি!|EU SEI VOAR!
MOMMY!|妈妈呀！|मम्मी!|¡MAMÁ!|MAMAN !|ماما!|মা গো!|MAMÃE!
OW OW OW!|哎哟哟！|आह आह आह!|¡AY AY AY!|AÏE AÏE AÏE !|آخ آخ آخ!|উফ উফ উফ!|AI AI AI!
HA HA HA!|哈哈哈！|हा हा हा!|¡JA JA JA!|HA HA HA !|ها ها ها!|হা হা হা!|HA HA HA!
WHO PUT THAT THERE?|谁放这儿的？|ये किसने रखा?|¿QUIÉN PUSO ESO AHÍ?|QUI A MIS ÇA LÀ ?|مين حط هاد هون؟|এটা কে রাখল?|QUEM PÔS ISSO AÍ?
PFFT!|噗！|पुर्र!|¡PRRT!|PROUT !|بررررط!|পুউউ!|PRUUU!
AH... AH...|啊…啊…|आ... आ...|AH... AH...|AH... AH...|آ... آ...|হ্যাঁ... হ্যাঁ...|AH... AH...
CHOO!|嚏！|छीं!|¡CHÍS!|TCHOUM !|عطسه!|চ্ছি!|TCHIM!
You are already playing somewhere else|你已经在别处玩了|तुम पहले से कहीं और खेल रहे हो|Ya estás jugando en otro sitio|Tu joues déjà ailleurs|أنت تلعب في مكان آخر بالفعل|তুমি আগেই অন্য জায়গায় খেলছো|Você já está jogando em outro lugar
PLAY HERE|在这里玩|यहाँ खेलो|JUGAR AQUÍ|JOUER ICI|العب هنا|এখানে খেলো|JOGAR AQUI
BOING!|弹！|बोइंग!|¡BOING!|BOING !|بوينغ!|বোয়িং!|BOING!
LAST BANANA!|最后一根香蕉！|आख़िरी केला!|¡ÚLTIMO PLÁTANO!|DERNIÈRE BANANE !|آخر موزة!|শেষ কলা!|ÚLTIMA BANANA!
30 SECONDS!|还剩30秒！|30 सेकंड!|¡30 SEGUNDOS!|30 SECONDES !|30 ثانية!|30 সেকেন্ড!|30 SEGUNDOS!
BANANA HERO|香蕉英雄|केला हीरो|HÉROE PLATANERO|HÉROS DE LA BANANE|بطل الموز|কলা হিরো|HERÓI DA BANANA
PUNCHING BAG|人肉沙包|पंचिंग बैग|SACO DE BOXEO|PUNCHING-BALL|كيس الملاكمة|ঘুষির বস্তা|SACO DE PANCADA
PANCAKE|肉饼|चपाती|TORTITA|CRÊPE|فطيرة|চাপটি|PANQUECA
YEET!|飞出去啦！|उड़ गए!|¡A VOLAR!|ET HOP !|طِرت!|উড়ে গেলে!|VOOU!
BONK!|砰！|धप!|¡PUM!|BOUM !|طاخ!|ঠাস!|POW!
YEETED {0}|把 {0} 扔飞了|{0} को उड़ा दिया|¡{0} SALIÓ VOLANDO!|{0} S'ENVOLE !|طيّرت {0}|{0}-কে উড়িয়ে দিলে|VOCÊ ARREMESSOU {0}
BONKED {0}|打中了 {0}|{0} को मारा|LE DISTE A {0}|{0} EST TOUCHÉ|ضربت {0}|{0}-কে ধাক্কা দিলে|VOCÊ ACERTOU {0}
KNOCKED OUT|出局了|आप बाहर|FUERA DE COMBATE|K.O.|خرجت من اللعب|আপনি আউট|NOCAUTE
SMASHED! BACK IN {0}|被砸扁了！{0} 秒后回来|कुचले गए! {0} में वापसी|¡APLASTADO! VUELVES EN {0}|ÉCRASÉ ! RETOUR DANS {0}|سُحقت! تعود بعد {0}|চ্যাপ্টা! {0} পরে ফিরবে|ESMAGADO! VOLTA EM {0}
{0} GOT SMASHED|{0} 被砸扁了|{0} कुचला गया|{0} FUE APLASTADO|{0} S'EST FAIT ÉCRASER|سُحق {0}|{0} চ্যাপ্টা হলো|{0} FOI ESMAGADO
HE SEES YOU!|他看见你了！|उसने देख लिया!|¡TE HA VISTO!|IL VOUS A VU !|لقد رآك!|সে দেখে ফেলেছে!|ELE TE VIU!
HE GOT YOU!|他抓住你了！|उसने पकड़ लिया!|¡TE ATRAPÓ!|IL VOUS TIENT !|أمسك بك!|সে ধরে ফেলেছে!|ELE TE PEGOU!
SLIPPED FREE!|挣脱了！|छूट गए!|¡TE ZAFASTE!|LIBÉRÉ !|أفلتّ!|ছুটে গেলে!|ESCAPOU!
GOT ONE! RUN TO THE FLAG|拿到了！跑向旗子|मिल गया! झंडे की ओर भागो|¡LO TIENES! CORRE A LA BANDERA|UNE DE PRISE ! AU DRAPEAU|حصلت على واحدة! اركض إلى الراية|একটা পেয়েছ! পতাকায় দৌড়াও|PEGOU! CORRA PARA A BANDEIRA
YOU BANKED ONE!|你存入了一根！|आपने एक जमा किया!|¡HAS GUARDADO UNO!|UNE BANANE À L'ABRI !|أوصلت واحدة!|একটা জমা দিলে!|VOCÊ GUARDOU UMA!
{0} BANKED ONE|{0} 存入了一根|{0} ने एक जमा किया|{0} GUARDÓ UNO|{0} EN A MIS UNE À L'ABRI|{0} أوصل واحدة|{0} একটা জমা দিল|{0} GUARDOU UMA
HE TOOK IT BACK|他抢回去了|उसने वापस ले लिया|TE LO HA QUITADO|IL L'A REPRISE|استعادها|সে ফিরিয়ে নিল|ELE PEGOU DE VOLTA
BACK IN!|回来了！|वापस!|¡DE VUELTA!|DE RETOUR !|عدت!|ফিরে এলে!|DE VOLTA!
HEIST COMPLETE!|偷窃成功！|चोरी कामयाब!|¡ROBO COMPLETADO!|CASSE RÉUSSI !|تمت السرقة!|চুরি সফল!|ROUBO COMPLETO!
THE GORILLA WINS|大猩猩赢了|गोरिल्ला जीता|GANA EL GORILA|LE GORILLE GAGNE|فازت الغوريلا|গরিলা জিতল|O GORILA VENCE
BANANAS|香蕉|केले|PLÁTANOS|BANANES|الموز|কলা|BANANAS
HIDEOUT|藏身处|अड्डा|ESCONDITE|PLANQUE|المخبأ|আস্তানা|ESCONDERIJO
GORILLA|大猩猩|गोरिल्ला|GORILA|GORILLE|الغوريلا|গরিলা|GORILA
you|你|आप|tú|vous|أنت|আপনি|você
STUCK TIGHT… {0}|卡住了… {0}|अटका है… {0}|ATASCADO… {0}|COINCÉE… {0}|عالقة… {0}|আটকে আছে… {0}|PRESA… {0}
MASH JUMP!|狂按跳跃！|कूद बटन बार-बार दबाओ!|¡PULSA SALTAR SIN PARAR!|MARTELEZ SAUT !|اضغط القفز بسرعة!|লাফ বারবার চাপো!|APERTE PULAR SEM PARAR!
MASH SPACE!|狂按空格！|SPACE बार-बार दबाओ!|¡PULSA ESPACIO SIN PARAR!|MARTELEZ ESPACE !|اضغط المسافة بسرعة!|SPACE বারবার চাপো!|APERTE ESPAÇO SEM PARAR!
YOU ARE OUT|你出局了|आप बाहर हैं|ESTÁS FUERA|VOUS ÊTES ÉLIMINÉ|لقد خرجت|আপনি আউট|VOCÊ ESTÁ FORA
BACK IN {0}|{0} 秒后回来|{0} में वापसी|VUELVES EN {0}|RETOUR DANS {0}|تعود بعد {0}|{0} পরে ফিরবে|VOLTA EM {0}
watching {0}|正在观看 {0}|{0} को देख रहे हैं|viendo a {0}|vous regardez {0}|تشاهد {0}|{0}-কে দেখছেন|assistindo {0}
YOU WIN|你赢了|आप जीते|GANASTE|GAGNÉ|فزت|আপনি জিতেছেন|VOCÊ VENCEU
YOU LOSE|你输了|आप हारे|PERDISTE|PERDU|خسرت|আপনি হেরেছেন|VOCÊ PERDEU
The bananas are yours.|香蕉归你们了。|केले आपके हुए।|Los plátanos son vuestros.|Les bananes sont à vous.|الموز لكم.|কলাগুলো তোমাদের।|As bananas são suas.
You kept your bananas. They got {0}.|你保住了香蕉。他们只拿到 {0} 根。|आपने केले बचा लिए। उन्हें {0} मिले।|Has guardado tus plátanos. Ellos sacaron {0}.|Vous avez gardé vos bananes. Ils en ont pris {0}.|حافظت على موزك. أخذوا {0}.|কলা বাঁচিয়েছ। ওরা পেল {0}টি।|Você guardou suas bananas. Eles levaram {0}.
They took all your bananas.|他们偷走了所有香蕉。|वे आपके सारे केले ले गए।|Se llevaron todos tus plátanos.|Ils ont pris toutes vos bananes.|أخذوا كل موزك.|ওরা সব কলা নিয়ে গেছে।|Levaram todas as suas bananas.
He kept them: {0} of {1}.|他守住了：{0}/{1}。|उसने बचा लिए: {1} में से {0}।|Se los quedó: {0} de {1}.|Il les a gardées : {0} sur {1}.|احتفظ بها: {0} من {1}.|সে রেখে দিল: {1}টির মধ্যে {0}টি।|Ele ficou com elas: {0} de {1}.
Round {0} · wins {1} · losses {2}|第 {0} 回合 · 胜 {1} · 负 {2}|राउंड {0} · जीत {1} · हार {2}|Ronda {0} · victorias {1} · derrotas {2}|Manche {0} · victoires {1} · défaites {2}|الجولة {0} · فوز {1} · خسارة {2}|রাউন্ড {0} · জয় {1} · হার {2}|Rodada {0} · vitórias {1} · derrotas {2}
bananas|香蕉|केले|plátanos|bananes|الموز|কলা|bananas
smacked|被拍飞|थप्पड़ खाए|golpes|baffes|صفعات|চড় খেয়েছে|tapas
knocked out|出局|बाहर हुए|K.O.|K.O.|خروج|আউট|nocautes
NEXT ROUND|下一回合|अगला राउंड|SIGUIENTE RONDA|MANCHE SUIVANTE|الجولة التالية|পরের রাউন্ড|PRÓXIMA RODADA
WAITING FOR HOST|等待房主|होस्ट का इंतज़ार|ESPERANDO AL ANFITRIÓN|EN ATTENTE DE L'HÔTE|بانتظار المضيف|হোস্টের অপেক্ষা|AGUARDANDO O ANFITRIÃO
MENU|菜单|मेन्यू|MENÚ|MENU|القائمة|মেনু|MENU
ROUND {0}|第 {0} 回合|राउंड {0}|RONDA {0}|MANCHE {0}|الجولة {0}|রাউন্ড {0}|RODADA {0}
KM/H|公里/时|किमी/घं|KM/H|KM/H|كم/س|কিমি/ঘ|KM/H
FLEX|秀肌肉|मसल्स|MÚSCULO|MUSCLES|استعراض|পেশী|MÚSCULOS
HANDSTAND|倒立|हैंडस्टैंड|PINO|ÉQUILIBRE|وقوف على اليدين|হাতে ভর|BANANEIRA
SHADES|墨镜|चश्मा|GAFAS|LUNETTES|النظارة|চশমা|ÓCULOS
DISCO|迪斯科|डिस्को|DISCO|DISCO|ديسكو|ডিস্কো|DISCO
BACKFLIP|后空翻|बैकफ्लिप|VOLTERETA|SALTO ARRIÈRE|شقلبة خلفية|ডিগবাজি|MORTAL
JUNGLE RUINS|丛林遗迹|जंगल के खंडहर|RUINAS DE LA SELVA|RUINES DE LA JUNGLE|أطلال الأدغال|জঙ্গলের ধ্বংসাবশেষ|RUÍNAS DA SELVA
SUNSET DUNES|落日沙丘|सूर्यास्त के टीले|DUNAS AL ATARDECER|DUNES AU COUCHANT|كثبان الغروب|সূর্যাস্তের বালিয়াড়ি|DUNAS DO PÔR DO SOL
FROZEN PEAKS|冰封山峰|जमी चोटियाँ|CUMBRES HELADAS|PICS GELÉS|القمم المتجمدة|বরফের চূড়া|PICOS GELADOS
MOON BASE|月球基地|चाँद का अड्डा|BASE LUNAR|BASE LUNAIRE|قاعدة القمر|চাঁদের ঘাঁটি|BASE LUNAR
LAVA CAVERNS|熔岩洞穴|लावा की गुफाएँ|CAVERNAS DE LAVA|CAVERNES DE LAVE|كهوف الحمم|লাভার গুহা|CAVERNAS DE LAVA
CANDY HILLS|糖果山丘|कैंडी की पहाड़ियाँ|COLINAS DE CARAMELO|COLLINES DE BONBONS|تلال الحلوى|ক্যান্ডি পাহাড়|COLINAS DE DOCES
COCONUT ISLES|椰子群岛|नारियल द्वीप|ISLAS DE COCOS|ÎLES COCOTIERS|جزر جوز الهند|নারকেল দ্বীপ|ILHAS DOS COCOS
HAUNTED GRAVEYARD|闹鬼墓地|भूतिया कब्रिस्तान|CEMENTERIO ENCANTADO|CIMETIÈRE HANTÉ|المقبرة المسكونة|ভূতুড়ে কবরস্থান|CEMITÉRIO ASSOMBRADO
RED CANYON|红色峡谷|लाल घाटी|CAÑÓN ROJO|CANYON ROUGE|الوادي الأحمر|লাল গিরিখাত|CÂNION VERMELHO
NEON ROOFTOPS|霓虹屋顶|नियॉन छतें|AZOTEAS DE NEÓN|TOITS NÉON|أسطح النيون|নিয়ন ছাদ|TELHADOS NEON
Press ENTER to chat...|按 ENTER 聊天…|चैट के लिए ENTER दबाएँ…|Pulsa ENTER para chatear…|ENTRÉE pour discuter…|اضغط ENTER للدردشة…|চ্যাট করতে ENTER চাপুন…|Aperte ENTER para conversar…
SEND|发送|भेजें|ENVIAR|ENVOYER|إرسال|পাঠান|ENVIAR
CHAT|聊天|चैट|CHAT|CHAT|دردشة|চ্যাট|CHAT
JUMP|跳|कूद|SALTAR|SAUTER|قفز|লাফ|PULAR
SLIDE|滑行|फिसल|DESLIZAR|GLISSER|انزلاق|পিছলাও|DESLIZAR
ROLL|翻滚|लुढ़क|RODAR|ROULER|تدحرج|গড়াও|ROLAR
EMOTE|表情|इमोट|GESTO|ÉMOTE|حركة|ইমোট|EMOTE
THROW|扔|फेंक|LANZAR|LANCER|ارمِ|ছোড়ো|JOGAR
LEAP|跳扑|छलाँग|SALTO|BOND|وثبة|ঝাঁপ|SALTO
SLAM|重砸|पटक|GOLPE|ÉCRASER|ضربة|আছাড়|PANCADA
SPIN|旋转|घूम|GIRO|TOUPIE|دوران|ঘূর্ণি|GIRO
GRAB|抓|पकड़|AGARRAR|SAISIR|إمساك|ধরো|AGARRAR
SWAT|拍打|थप्पड़|MANOTAZO|BAFFE|صفعة|চড়|TAPA
ROAR|怒吼|दहाड़|RUGIR|RUGIR|زئير|গর্জন|RUGIR
TURN YOUR PHONE SIDEWAYS|请把手机横过来|अपना फ़ोन आड़ा करें|GIRA EL TELÉFONO|TOURNEZ VOTRE TÉLÉPHONE|أدِر هاتفك بالعرض|ফোনটি আড়াআড়ি ধরুন|VIRE O CELULAR DE LADO
follow me|跟着我|मेरे पीछे आओ|sígueme|suivez-moi|اتبعوني|আমার পিছে এসো|me sigam
distract him|引开他|उसका ध्यान भटकाओ|distraedlo|distrayez-le|شتّتوه|ওর মন সরাও|distraiam ele
go go go|冲冲冲|चलो चलो चलो|vamos vamos|allez allez|هيا هيا هيا|চলো চলো চলো|vai vai vai
wait|等等|रुको|esperad|attendez|انتظروا|থামো|esperem
help|救命|मदद|ayuda|à l'aide|النجدة|বাঁচাও|socorro
lol|哈哈|हाहा|jaja|mdr|ههه|হাহা|kkk
lets get this bread. i mean banana|开工赚钱…我是说赚香蕉|चलो माल कमाएँ, मतलब केला|a por la pasta. digo, el plátano|allons chercher le pognon. enfin, la banane|يلا نجيب الرزق. أقصد الموز|চলো রোজগার করি, মানে কলা|bora pegar a grana. digo, a banana
ok dont die this time|这次别死啊|इस बार मरना मत|vale, esta vez no os muráis|ok, on ne meurt pas cette fois|طيب لا تموتوا هالمرة|এবার কিন্তু মরো না|ok, sem morrer dessa vez
im going left|我走左边|मैं बाएँ जा रहा हूँ|voy por la izquierda|je passe à gauche|أنا رايح يسار|আমি বাঁয়ে যাচ্ছি|vou pela esquerda
who wants to be the bait lol|谁来当诱饵哈哈|चारा कौन बनेगा, हाहा|quién quiere ser el cebo jaja|qui veut faire l'appât mdr|مين بيكون الطُعم ههه|টোপ কে হবে, হাহা|quem quer ser a isca kkk
quiet.. hes right there|嘘…他就在那儿|चुप.. वो वहीं है|shh.. está ahí mismo|chut.. il est juste là|هس.. إنه هناك|চুপ.. ও ওখানেই|shh.. ele tá bem ali
ez bananas|香蕉到手易如反掌|केले तो आसान हैं|plátanos fáciles|bananes faciles|موز سهل|সহজ কলা|banana fácil
bro hes HUGE|兄弟他也太大了|भाई वो तो बहुत बड़ा है|tío es ENORME|frère il est ÉNORME|يا أخي ضخم جدًا|ভাই ও তো বিশাল|mano ele é ENORME
got one|拿到一根|एक मिल गया|tengo uno|j'en ai une|معي واحدة|একটা পেয়েছি|peguei uma
banana secured|香蕉已到手|केला सुरक्षित|plátano asegurado|banane sécurisée|الموزة في الأمان|কলা হাতে|banana garantida
coming home with it|我带回来了|लेकर आ रहा हूँ|voy a casa con él|je la ramène|راجع بها|নিয়ে ফিরছি|tô levando pra casa
got it got it got it|拿到了拿到了|मिल गया मिल गया|lo tengo lo tengo|je l'ai je l'ai|معي معي معي|পেয়েছি পেয়েছি|peguei peguei
cover me|掩护我|मुझे कवर करो|cubridme|couvrez-moi|غطّوني|আমাকে আড়াল দাও|me deem cobertura
dont look at me dont look at me|别看我别看我|मुझे मत देख मुझे मत देख|no me mires no me mires|me regarde pas me regarde pas|لا تطالعني لا تطالعني|আমার দিকে তাকিয়ো না|não olha pra mim não olha
HES ON ME|他盯上我了|वो मेरे पीछे है|¡VIENE A POR MÍ!|IL EST SUR MOI|إنه ورائي|ও আমার পিছনে|ELE TÁ EM MIM
help help help|救命救命|बचाओ बचाओ|ayuda ayuda ayuda|à l'aide à l'aide|النجدة النجدة|বাঁচাও বাঁচাও|socorro socorro
why is it always me|怎么总是我|हमेशा मैं ही क्यों|por qué siempre yo|pourquoi toujours moi|ليش دايمًا أنا|সবসময় আমিই কেন|por que sempre eu
AAAA|啊啊啊啊|आआआआ|AAAA|AAAA|آآآآ|আআআআ|AAAA
get him off me|快把他弄走|इसे हटाओ|quitádmelo de encima|enlevez-le moi|أبعدوه عني|ওকে সরাও|tira ele de mim
he picked me bro|他偏偏选了我|भाई उसने मुझे चुन लिया|me ha elegido a mí tío|il m'a choisi frère|اختارني أنا يا أخي|ভাই ও আমাকেই বাছল|ele me escolheu mano
RUNNING|快跑中|भाग रहा हूँ|CORRIENDO|JE COURS|أنا أركض|দৌড়াচ্ছি|CORRENDO
OW|嗷|आउच|AY|AÏE|آخ|উফ|AI
BRO|兄弟啊|भाई|TÍO|FRÈRE|يا أخي|ভাই|MANO
i can see my house from here|我从这儿能看见我家了|यहाँ से मेरा घर दिख रहा है|desde aquí veo mi casa|je vois ma maison d'ici|أشوف بيتنا من هنا|এখান থেকে আমার বাড়ি দেখা যায়|dá pra ver minha casa daqui
WHEEEE|呜呼~~|व्हीईई|YUJUUU|YOUHOUUU|ويييي|উইইই|UHUUU
that was personal|他是冲我来的|ये निजी दुश्मनी थी|eso fue personal|ça c'était personnel|هذي كانت شخصية|এটা ব্যক্তিগত ছিল|isso foi pessoal
my banana!!|我的香蕉！！|मेरा केला!!|¡mi plátano!|ma banane !!|موزتي!!|আমার কলা!!|minha banana!!
he smacked me into next week|他一巴掌把我拍到下周了|उसने मुझे अगले हफ़्ते पहुँचा दिया|me ha mandado a la semana que viene|il m'a envoyé à la semaine prochaine|صفعني للأسبوع الجاي|এমন চড়, পরের সপ্তাহে পৌঁছে গেলাম|me mandou pra semana que vem
im dead lmao|我死了哈哈哈|मैं मर गया हाहा|estoy muerto jajaja|je suis mort mdr|متّ ههههه|আমি শেষ হাহা|morri kkkk
he sat on me basically|他基本就是坐我身上了|समझो वो मुझ पर बैठ गया|básicamente se me sentó encima|il s'est carrément assis sur moi|تقريبًا قعد عليّ|ও বলতে গেলে আমার ওপর বসল|ele basicamente sentou em mim
rip me|我没了|अलविदा मुझे|ddd por mí|rip moi|الله يرحمني|আমার ইন্তেকাল|rip eu
nah that was lag|不算，刚才卡了|नहीं यार वो लैग था|nah eso fue lag|nan c'était le lag|لا هذا لاق|না ওটা ল্যাগ ছিল|não, isso foi lag
i got flattened|我被拍扁了|मैं पिचक गया|me han aplanado|je suis tout plat|صرت مسطّح|আমি চ্যাপ্টা|virei panqueca
tell my story|记得传颂我的故事|मेरी कहानी सुनाना|contad mi historia|racontez mon histoire|احكوا قصتي|আমার গল্পটা বোলো|contem minha história
ok that one was my fault|好吧这次怪我|ठीक है, ये मेरी गलती थी|vale esa fue culpa mía|ok celle-là c'est ma faute|طيب هذي غلطتي|ঠিক আছে, ওটা আমার দোষ|ok essa foi culpa minha
HES HOLDING ME|他抓着我呢|उसने मुझे पकड़ रखा है|¡ME TIENE AGARRADO!|IL ME TIENT|إنه ماسكني|ও আমাকে ধরে আছে|ELE TÁ ME SEGURANDO
put me DOWN|放我下来|मुझे नीचे उतार|BÁJAME|POSE-MOI|نزّلني|আমাকে নামাও|ME PÕE NO CHÃO
help hes looking at me|救命他在看我|बचाओ वो मुझे घूर रहा है|socorro me está mirando|au secours il me regarde|النجدة يطالعني|বাঁচাও ও আমাকে দেখছে|socorro ele tá me olhando
his breath stinks|他嘴好臭|इसकी साँस बदबूदार है|le apesta el aliento|il pue de la gueule|ريحة فمه قوية|ওর মুখে গন্ধ|que bafo horrível
no no no not the throw|不不不别扔|नहीं नहीं फेंकना मत|no no no que no me tire|non non non pas le lancer|لا لا لا لا ترميني|না না ছুড়ো না|não não não me joga não
im back|我回来了|मैं वापस आ गया|he vuelto|je suis de retour|رجعت|ফিরে এসেছি|voltei
ok round two|好，第二回合|चलो, दूसरा राउंड|venga, segundo asalto|allez, deuxième round|يلا الجولة الثانية|চলো, দ্বিতীয় দফা|beleza, segundo round
did yall miss me|想我了没|मुझे याद किया?|me habéis echado de menos|je vous ai manqué|اشتقتوا لي؟|আমাকে মিস করলে?|sentiram minha falta
revenge time|复仇时间到|बदले का वक्त|hora de vengarse|l'heure de la revanche|وقت الانتقام|প্রতিশোধের সময়|hora da vingança
BANKED|入账|जमा|GUARDADO|À L'ABRI|وصلت|জমা|GUARDADA
thats one more|又一根|एक और|uno más|une de plus|وحدة زيادة|আরও একটা|mais uma
too easy|太简单了|बहुत आसान|demasiado fácil|trop facile|سهلة مرة|খুব সহজ|fácil demais
lets gooo|冲啊啊|चलो चलो|vamooos|allez là|يلاااا|চলোওও|boraaa
yesss|好耶|येस्स|siii|ouiii|أيوااا|ইয়েস|isso aí
W|牛|शानदार|BRUTAL|GG|كفو|দারুণ|BOA
nice one|漂亮|बढ़िया|muy buena|bien joué|حلوة|চমৎকার|mandou bem
ok youre cracked|行你是高手|तू तो उस्ताद है|vale eres un máquina|ok t'es trop fort|أنت وحش|তুমি তো ওস্তাদ|tu é brabo
clutch|关键球|ऐन वक्त पर|clutch|clutch|في وقتها|ঠিক সময়ে|no sufoco
carry us|带我们飞|हमें जिता दो|llévanos a la victoria|porte-nous|شيلنا|আমাদের টেনে নাও|carrega a gente
sheeesh|哇塞|उफ़्फ़|madre mía|woaaah|يا سلام|বাপরে|eitaaa
nooo|不要啊|नहींं|nooo|nooon|لاااا|নাাা|nãooo
bro 💀|兄弟 💀|भाई 💀|tío 💀|frère 💀|يا أخي 💀|ভাই 💀|mano 💀
i saw that|我看见了|मैंने देखा|eso lo he visto|j'ai vu ça|شفتها|আমি দেখেছি|eu vi isso
we lost a good one|我们痛失一员大将|एक अच्छा साथी गया|hemos perdido a uno bueno|on a perdu un brave|فقدنا واحد طيب|একজন ভালো সাথী গেল|perdemos um dos bons
you good?|你没事吧？|तू ठीक है?|estás bien?|ça va ?|أنت بخير؟|ঠিক আছ?|tá bem?
he got you bad|他打得你真狠|बुरा पकड़ा तुझे|te ha dado fuerte|il t'a pas raté|ضربك بقوة|জব্বর মেরেছে|te pegou feio
rip|安息|अलविदा|dep|rip|الله يرحمه|শান্তিতে থাকো|rip
lmaooo|笑死|हाहाहा|jajajaja|mdrrr|ههههههه|হাহাহা|kkkkk
focus up|集中注意|ध्यान दो|concentraos|on se concentre|ركّزوا|মন দাও|foco
not again|又来了|फिर से नहीं|otra vez no|pas encore|مو مرة ثانية|আবার না|de novo não
who fed the gorilla|谁把大猩猩喂饱了|गोरिल्ला को किसने खिलाया|quién alimentó al gorila|qui a nourri le gorille|مين أطعم الغوريلا|গরিলাকে কে খাওয়াল|quem deu comida pro gorila
he sees us|他看见我们了|उसने हमें देख लिया|nos ha visto|il nous voit|شافنا|ও আমাদের দেখছে|ele viu a gente
uh oh|糟了|अरे अरे|uy|oh oh|أوه لا|এই রে|ih
dont move|别动|हिलना मत|no os mováis|bougez pas|لا تتحركوا|নড়ো না|não se mexam
hes mad now|他发火了|अब वो गुस्से में है|ahora está cabreado|là il est énervé|الحين عصّب|এবার ও রেগেছে|agora ele ficou bravo
yeah thats not good|这可不妙|ये अच्छा नहीं है|eso no es bueno|ouais c'est pas bon|هذا مو زين|এটা ভালো না|isso não é bom
hey ugly over here|喂丑八怪看这边|ओए बदसूरत, इधर|eh feo, aquí|hé le moche, par ici|هيه يا قبيح هنا|এই কুৎসিত, এদিকে|ei feioso, aqui
ill distract him, GO|我引开他，快上|मैं इसे भटकाता हूँ, जाओ|yo lo distraigo, YA|je le distrais, FONCEZ|أنا أشغله، انطلقوا|আমি ওকে সামলাই, যাও|eu distraio ele, VAI
come get me big boy|来抓我啊大块头|आजा पकड़ ले, मोटे|ven a por mí grandullón|viens me chercher gros bébé|تعال امسكني يا ضخم|আয় ধর আমাকে, পালোয়ান|vem me pegar grandão
im bait, take the bananas|我当诱饵，快拿香蕉|मैं चारा हूँ, केले ले लो|yo hago de cebo, coged los plátanos|je fais l'appât, prenez les bananes|أنا الطعم، خذوا الموز|আমি টোপ, তোমরা কলা নাও|sou a isca, peguem as bananas
YOO look at me|喂看我啊|ओए मुझे देख|EHH mírame|YO regarde-moi|هييي طالعني|এই আমাকে দেখ|EI olha pra mim
last minute no respawns. dont die|最后一分钟不能复活，别死|आखिरी मिनट, मरना मत|último minuto sin reaparecer. no muráis|dernière minute sans retour. mourez pas|آخر دقيقة بدون رجعة. لا تموتوا|শেষ মিনিট, ফেরা নেই। মরো না|último minuto sem volta. não morram
ONE LIFE now be careful|只剩一条命了小心|अब एक ही जान, सावधान|UNA VIDA, cuidado|UNE SEULE VIE, attention|حياة وحدة بس، انتبهوا|এখন এক জীবন, সাবধান|UMA VIDA só, cuidado
final minute lock in|最后一分钟，认真起来|आखिरी मिनट, पूरा ध्यान|último minuto, a tope|dernière minute, à fond|آخر دقيقة، ركّزوا|শেষ মিনিট, পুরো মন দাও|último minuto, foco total
two more!!|还差两根！！|बस दो और!!|¡¡faltan dos!!|encore deux !!|باقي ثنتين!!|আর দুটো!!|faltam duas!!
we almost got this|我们快赢了|बस जीतने वाले हैं|casi lo tenemos|on y est presque|قربنا نفوز|প্রায় হয়ে গেছে|tá quase nossa
dont choke now|现在别掉链子|अब गड़बड़ मत करना|no la caguéis ahora|craquez pas maintenant|لا تخربونها الحين|এখন গুলিয়ে ফেলো না|não vacilem agora
GGGGG|打得好|शानदार खेल|GGGGG|GGGGG|لعبة حلوة|দারুণ খেলা|GGGGG
WE DID IT|我们做到了|हमने कर दिखाया|LO LOGRAMOS|ON L'A FAIT|سويناها|আমরা পেরেছি|CONSEGUIMOS
ez clap|轻松拿下|आसान जीत|facilísimo|les doigts dans le nez|فوز سهل|সহজ জয়|muito fácil
he can keep the rest|剩下的就留给他吧|बाकी वो रख ले|que se quede el resto|il peut garder le reste|الباقي له|বাকিটা ও রাখুক|ele pode ficar com o resto
best heist ever|史上最强偷窃|अब तक की सबसे अच्छी चोरी|el mejor robo de la historia|le meilleur casse de tous les temps|أحسن سرقة بالتاريخ|সেরা চুরি|o melhor roubo de todos
gg|打得不错|अच्छा खेले|gg|gg|لعب حلو|ভালো খেলা|gg
we were so close|就差一点|बस थोड़ा रह गया|estuvimos tan cerca|on y était presque|كنا قريبين مرة|অল্পের জন্য|foi por pouco
run it back|再来一局|एक बार फिर|otra|on remet ça|نعيدها|আবার হোক|bora de novo
that gorilla is hacking|那猩猩开挂了|ये गोरिल्ला चीटिंग कर रहा है|ese gorila usa hacks|ce gorille triche|الغوريلا يغش|গরিলাটা হ্যাক করছে|esse gorila tá de hack
rematch rn|马上复仇战|अभी दोबारा मैच|revancha ya|revanche tout de suite|مباراة ثانية الحين|এখনই রিম্যাচ|revanche agora
ok following you|好，跟着你|ठीक है, पीछे आ रहा हूँ|vale, te sigo|ok je te suis|تمام وراك|ঠিক আছে, পিছে আছি|beleza, tô te seguindo
right behind you|就在你身后|तेरे ठीक पीछे|justo detrás de ti|juste derrière toi|وراك بالضبط|তোমার ঠিক পিছনে|bem atrás de você
lead the way|你带路|रास्ता दिखाओ|tú primero|ouvre la voie|دلّنا الطريق|পথ দেখাও|vai na frente
say less, im on it|别说了，交给我|बोलो मत, हो गया|ni una palabra más, voy|dis plus rien, je gère|ولا كلمة، عليّ|আর বলতে হবে না|deixa comigo
ok ill bait him|好，我去引他|ठीक है, मैं चारा बनता हूँ|vale, hago de cebo|ok je l'attire|تمام أنا أستدرجه|ঠিক আছে, আমি টোপ|ok, eu atraio ele
watch this|看好了|ये देखो|mirad esto|regardez ça|شوفوا هذا|এটা দেখো|olha isso
GOING|上了|जा रहा हूँ|VOY|J'Y VAIS|رايح|যাচ্ছি|INDO
rushing|冲了|धावा|a saco|je fonce|هجوم|ছুটছি|partindo pra cima
all in!!|全力一搏！！|पूरा दम!!|¡¡a por todas!!|à fond !!|بكل قوتنا!!|সব দিয়ে!!|tudo ou nada!!
ok waiting|好，我等着|ठीक है, रुका हूँ|vale, espero|ok j'attends|تمام منتظر|ঠিক আছে, থামছি|ok, esperando
holding|原地待命|रुका हुआ हूँ|aguanto|je tiens|ثابت|দাঁড়িয়ে আছি|segurando
fine but hurry|行，但快点|ठीक, पर जल्दी|vale pero rápido|ok mais vite|طيب بس بسرعة|ঠিক আছে, তাড়াতাড়ি|tá, mas anda logo
omw|马上到|आ रहा हूँ|voy|j'arrive|جاي|আসছি|tô indo
coming|来了|आया|ya voy|je viens|جايك|এই আসছি|chegando
hang on|撑住|टिके रहो|aguanta|tiens bon|اصبر|একটু ধরে থাকো|segura aí
yo|哟|ओए|ey|yo|هلا|এই|e aí
heyy|嗨|हेय|holaa|coucou|هاي|হেই|oii
sup|咋了|क्या चल रहा|qué tal|quoi de neuf|شلونك|কী খবর|suave?
hi hi|嗨嗨|हाय हाय|holi|salut salut|أهلين|হাই হাই|oi oi
np|不客气|कोई बात नहीं|de nada|de rien|العفو|ব্যাপার না|de boa
ofc|当然|बिलकुल|claro|évidemment|أكيد|অবশ্যই|claro
u owe me a banana|你欠我一根香蕉|तुझ पर एक केला उधार|me debes un plátano|tu me dois une banane|عليك لي موزة|আমার একটা কলা পাওনা|você me deve uma banana
ty ty|谢谢谢谢|शुक्रिया|gracias gracias|merci merci|شكرًا شكرًا|ধন্যবাদ|valeu valeu
i know|我知道|पता है|lo sé|je sais|أدري|জানি|eu sei
aw thx|哎呀谢啦|अरे शुक्रिया|ay gracias|oh merci|يسلمو|আরে ধন্যবাদ|ah valeu
rude|没礼貌|बदतमीज़|qué borde|sympa dis donc|قليل أدب|অভদ্র|grosso
ok buddy|行吧老兄|ठीक है भाई|vale campeón|ok mon gars|طيب يا بطل|আচ্ছা ভাই|tá bom, campeão
you first then|那你先上|तो पहले तू जा|pues tú primero|alors toi d'abord|طيب أنت أول|তাহলে তুমি আগে|então vai você primeiro
LMAO|笑死我了|हाहाहा|JAJAJA|MDR|هههههه|হাহাহা|KKKKK
fr|真的|सच में|de verdad|grave|والله|সত্যি|real
💀💀|💀💀|💀💀|💀💀|💀💀|💀💀|💀💀|💀💀
pile is in the middle, hideout has the flag|香蕉堆在中间，藏身处插着旗|ढेर बीच में है, अड्डे पर झंडा है|el montón está en el centro, el escondite tiene la bandera|le tas est au milieu, la planque a le drapeau|الكومة بالنص، والمخبأ عنده الراية|স্তূপ মাঝখানে, আস্তানায় পতাকা|o monte fica no meio, o esconderijo tem a bandeira
follow the arrows bro|跟着箭头走啊兄弟|भाई तीर देखो|sigue las flechas tío|suis les flèches frère|اتبع الأسهم يا أخي|ভাই তীরচিহ্ন দেখো|segue as setas mano
middle. where the giant angry guy is|中间。那个暴躁巨汉那儿|बीच में, जहाँ गुस्सैल दानव है|en el centro. donde el grandullón cabreado|au milieu. là où y a le géant énervé|بالنص. عند الضخم المعصّب|মাঝখানে, যেখানে রাগী দৈত্যটা|no meio. onde tá o gigante bravo
huh|啊？|हँ?|eh?|hein|هاه؟|অ্যাঁ?|hã?
wdym|啥意思|मतलब?|qué dices|comment ça|وش قصدك|মানে?|como assim
focus on the bananas|专心搞香蕉|केलों पर ध्यान दो|céntrate en los plátanos|concentre-toi sur les bananes|ركّز على الموز|কলায় মন দাও|foca nas bananas
ye|嗯|हाँ|sí|ouais|إيه|হুঁ|aham
idk man just grab bananas|不知道啊拿香蕉就行了|पता नहीं, बस केले उठाओ|ni idea, tú coge plátanos|j'sais pas, prends des bananes|ما أدري، بس خذ موز|জানি না, কলা নাও|sei lá, só pega banana
true|确实|सही|verdad|c'est vrai|صح|ঠিক|verdade
come get us big guy|来抓我们啊大个子|पकड़ो हमें, पहलवान|ven a por nosotros grandullón|viens nous chercher le costaud|تعال امسكنا يا كبير|ধরো আমাদের, পালোয়ান|vem pegar a gente grandão
you cant catch me|你抓不到我|मुझे पकड़ नहीं सकते|no me pillas|tu m'attraperas pas|ما تقدر تمسكني|আমাকে ধরতে পারবে না|você não me pega
nice try|想得美|अच्छी कोशिश|buen intento|bien tenté|محاولة حلوة|ভালো চেষ্টা|boa tentativa
slow monkey detected|发现慢吞吞的猴子|धीमा बंदर पकड़ा गया|mono lento detectado|singe lent détecté|تم رصد قرد بطيء|ধীর বানর ধরা পড়েছে|macaco lento detectado
banana tax|香蕉税到了|केला टैक्स|impuesto platanero|taxe banane|ضريبة الموز|কলা ট্যাক্স|imposto da banana
`;
const INDEX = {}, TABLE = [];
for (const line of ROWS.split('\n')) { if (!line.trim()) continue; const c = line.split('|'); TABLE.push(c); INDEX[c[0]] = c; }
const known = l => LANGS.some(q => q[0] === l);
const I = { LANGS, TABLE, lang: 'en' };
I.tr = function (s, ...args) {
  const row = INDEX[s], k = LANGS.findIndex(q => q[0] === I.lang);
  let out = row && row[k] ? row[k] : String(s);
  return args.length ? out.replace(/\{(\d)\}/g, (m, i) => (args[i] === undefined ? m : args[i])) : out;
};
/* the name of a thing: its own row if it has one, else word by word (the describing word goes after in the Latin languages and Arabic) */
I.name = function (s) {
  s = String(s); if (I.lang === 'en' || INDEX[s]) return I.tr(s);
  const words = s.split(' ').map(w => I.tr(w));
  if (['es', 'fr', 'pt', 'ar'].includes(I.lang)) words.reverse();
  return words.join(I.lang === 'zh' ? '' : ' ');
};
I.set = function (l) {
  I.lang = known(l) ? l : 'en';
  try { localStorage.setItem('bh_lang', I.lang); } catch (e) { /* storage blocked */ }
  if (typeof document !== 'undefined' && document.body) { document.body.classList.toggle('rtl', I.lang === 'ar'); document.body.classList.toggle('sys', ['zh', 'hi', 'ar', 'bn'].includes(I.lang)); document.documentElement.lang = I.lang; }
};
if (typeof module !== 'undefined') module.exports = I;
else {
  root.I18N = I; root.tr = I.tr; root.trName = I.name;
  /* first visit: the language of the phone or browser */
  let want = null; try { want = localStorage.getItem('bh_lang'); } catch (e) { /* storage blocked */ }
  const asked = new URLSearchParams(location.search).get('lang');
  I.set(asked || want || String(navigator.language || 'en').slice(0, 2).toLowerCase());
}
})(typeof window !== 'undefined' ? window : globalThis);
