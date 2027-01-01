'use strict';
/* The Deep in the eight most spoken languages. The English on screen is the key: whatever text turns up in the page is
   looked up here and swapped. '#' stands for any number, '@' for any word or name (translated too if it is known).
   Each line: English | Chinese | Hindi | Spanish | French | Arabic | Bengali | Portuguese. */
(function (root) {
const LANGS = [['en', 'English'], ['zh', '中文'], ['hi', 'हिन्दी'], ['es', 'Español'], ['fr', 'Français'], ['ar', 'العربية'], ['bn', 'বাংলা'], ['pt', 'Português']];
const TEXT = `
GAME OVER|游戏结束|खेल खत्म|FIN DEL JUEGO|PARTIE TERMINÉE|انتهت اللعبة|খেলা শেষ|FIM DE JOGO
All three lives are gone|三条命都用完了|तीनों जीवन खत्म|Has perdido las tres vidas|Les trois vies sont perdues|انتهت الأرواح الثلاثة|তিনটি জীবনই শেষ|As três vidas acabaram
LAST LIFE!|最后一条命！|आखिरी जीवन!|¡ÚLTIMA VIDA!|DERNIÈRE VIE !|آخر روح!|শেষ জীবন!|ÚLTIMA VIDA!
2 LIVES LEFT|还剩 2 条命|2 जीवन बाकी|QUEDAN 2 VIDAS|IL RESTE 2 VIES|بقيت روحان|২টি জীবন বাকি|RESTAM 2 VIDAS
LIVES|生命|जीवन|VIDAS|VIES|الأرواح|জীবন|VIDAS
three to a climb, then it is over|每次下降三条命，用完就结束|हर उतराई में तीन, फिर खत्म|tres por descenso, luego se acabó|trois par descente, puis c'est fini|ثلاثة لكل نزول ثم تنتهي|প্রতি অভিযানে তিনটি, তারপর শেষ|três por descida, depois acabou
THIS WAY|走这边|इधर|POR AQUÍ|PAR ICI|من هنا|এদিকে|POR AQUI
DIVE: hold C|下潜：按住 C|गोता: C दबाए रखें|BUCEA: mantén C|PLONGEZ : maintenez C|اغطس: اضغط مطولاً C|ডুব দিন: C ধরে রাখুন|MERGULHE: segure C
DIVE: hold DIVE|下潜：按住 DIVE|गोता: DIVE दबाए रखें|BUCEA: mantén DIVE|PLONGEZ : maintenez DIVE|اغطس: اضغط مطولاً DIVE|ডুব দিন: DIVE ধরে রাখুন|MERGULHE: segure DIVE
GRAB THE VINE: E|抓住藤蔓：E|बेल पकड़ें: E|AGARRA LA LIANA: E|SAISISSEZ LA LIANE : E|أمسك الكرمة: E|লতা ধরুন: E|PEGUE O CIPÓ: E
GRAB THE VINE: ROPE|抓住藤蔓：ROPE|बेल पकड़ें: ROPE|AGARRA LA LIANA: ROPE|SAISISSEZ LA LIANE : ROPE|أمسك الكرمة: ROPE|লতা ধরুন: ROPE|PEGUE O CIPÓ: ROPE
CLIMB: hold SPACE|攀爬：按住空格|चढ़ें: SPACE दबाए रखें|TREPA: mantén ESPACIO|GRIMPEZ : maintenez ESPACE|تسلق: اضغط مطولاً SPACE|বেয়ে উঠুন: SPACE ধরে রাখুন|ESCALE: segure ESPAÇO
CLIMB: hold JUMP|攀爬：按住 JUMP|चढ़ें: JUMP दबाए रखें|TREPA: mantén JUMP|GRIMPEZ : maintenez JUMP|تسلق: اضغط مطولاً JUMP|বেয়ে উঠুন: JUMP ধরে রাখুন|ESCALE: segure JUMP
HOP DOWN|跳下去|नीचे कूदें|SALTA ABAJO|SAUTEZ EN BAS|اقفز للأسفل|নিচে লাফান|PULE PARA BAIXO
YELLOW ARROWS|黄色箭头|पीले तीर|FLECHAS AMARILLAS|FLÈCHES JAUNES|الأسهم الصفراء|হলুদ তীর|SETAS AMARELAS
the way down|下去的路|नीचे का रास्ता|el camino abajo|le chemin vers le bas|الطريق للأسفل|নিচে যাওয়ার পথ|o caminho para baixo
a new cave every day|每天一个新洞穴|हर दिन नई गुफा|una cueva nueva cada día|une nouvelle grotte chaque jour|كهف جديد كل يوم|প্রতিদিন নতুন গুহা|uma caverna nova por dia
YOUR MISSION|你的任务|आपका मिशन|TU MISIÓN|VOTRE MISSION|مهمتك|আপনার মিশন|SUA MISSÃO
Walk into the floating @ to grab it|走进漂浮的@把它拿起|तैरते @ तक चलकर उसे उठाएँ|Camina hasta @ flotante para cogerlo|Marchez dans @ qui flotte pour l'attraper|امشِ إلى @ العائم لتأخذه|ভাসমান @ ধরতে তার ভেতরে হাঁটুন|Ande até @ flutuante para pegar
Go to the @ and press Z to dance|走到@旁按 Z 跳舞|@ के पास जाकर Z दबाकर नाचें|Ve a @ y pulsa Z para bailar|Allez à @ et appuyez sur Z pour danser|اذهب إلى @ واضغط Z للرقص|@ এর কাছে গিয়ে Z চেপে নাচুন|Vá até @ e aperte Z para dançar
Go to the @ and press Y to hoot|走到@旁按 Y 叫一声|@ के पास जाकर Y दबाकर हूट करें|Ve a @ y pulsa Y para ulular|Allez à @ et appuyez sur Y pour hululer|اذهب إلى @ واضغط Y للصياح|@ এর কাছে গিয়ে Y চেপে ডাক দিন|Vá até @ e aperte Y para gritar
Go to the @ and hold C to crouch|走到@旁按住 C 蹲下|@ के पास जाकर C दबाए रखकर झुकें|Ve a @ y mantén C para agacharte|Allez à @ et maintenez C pour vous baisser|اذهب إلى @ واضغط مطولاً C للانحناء|@ এর কাছে গিয়ে C ধরে রেখে নিচু হোন|Vá até @ e segure C para agachar
Go to the @ and jump 3 times|走到@旁跳3次|@ के पास जाकर 3 बार कूदें|Ve a @ y salta 3 veces|Allez à @ et sautez 3 fois|اذهب إلى @ واقفز 3 مرات|@ এর কাছে গিয়ে ৩ বার লাফান|Vá até @ e pule 3 vezes
Go to the @ and stand still|走到@旁站着不动|@ के पास जाकर स्थिर खड़े रहें|Ve a @ y quédate quieto|Allez à @ et restez immobile|اذهب إلى @ وقف ساكناً|@ এর কাছে গিয়ে স্থির থাকুন|Vá até @ e fique parado
By the @: jump, then press C in the air|在@旁：先跳，再在空中按 C|@ के पास: कूदें, फिर हवा में C दबाएँ|Junto a @: salta y pulsa C en el aire|Près de @ : sautez, puis C en l'air|قرب @: اقفز ثم اضغط C في الهواء|@ এর পাশে: লাফিয়ে শূন্যে C চাপুন|Perto de @: pule e aperte C no ar
Take the @ back to the campfire|把@带回营火|@ को अलाव तक वापस ले जाएँ|Lleva @ de vuelta a la hoguera|Rapportez @ au feu de camp|أعد @ إلى نار المخيم|@ ক্যাম্পফায়ারে ফিরিয়ে নিন|Leve @ de volta à fogueira
Go to the @ and tap DANCE|走到@旁点“跳舞”|@ के पास जाकर DANCE दबाएँ|Ve a @ y toca DANCE|Allez à @ et touchez DANCE|اذهب إلى @ واضغط DANCE|@ এর কাছে গিয়ে DANCE চাপুন|Vá até @ e toque DANCE
Go to the @ and tap HOOT|走到@旁点 HOOT|@ के पास जाकर HOOT दबाएँ|Ve a @ y toca HOOT|Allez à @ et touchez HOOT|اذهب إلى @ واضغط HOOT|@ এর কাছে গিয়ে HOOT চাপুন|Vá até @ e toque HOOT
Go to the @ and hold DIVE to crouch|走到@旁按住 DIVE 蹲下|@ के पास जाकर DIVE दबाए रखकर झुकें|Ve a @ y mantén DIVE para agacharte|Allez à @ et maintenez DIVE pour vous baisser|اذهب إلى @ واضغط مطولاً DIVE للانحناء|@ এর কাছে গিয়ে DIVE ধরে রাখুন|Vá até @ e segure DIVE para agachar
By the @: tap JUMP, then DIVE in the air|在@旁：点 JUMP，再在空中点 DIVE|@ के पास: JUMP, फिर हवा में DIVE दबाएँ|Junto a @: toca JUMP y luego DIVE en el aire|Près de @ : JUMP, puis DIVE en l'air|قرب @: اضغط JUMP ثم DIVE في الهواء|@ এর পাশে: JUMP, তারপর শূন্যে DIVE|Perto de @: toque JUMP e depois DIVE no ar
Follow the green arrow: # m|跟着绿色箭头：# 米|हरे तीर का पीछा करें: # मी|Sigue la flecha verde: # m|Suivez la flèche verte : # m|اتبع السهم الأخضر: # م|সবুজ তীর ধরে যান: # মি|Siga a seta verde: # m
Follow the green arrow: # m, higher up|跟着绿色箭头：# 米，在高处|हरे तीर का पीछा करें: # मी, ऊपर|Sigue la flecha verde: # m, más arriba|Suivez la flèche verte : # m, plus haut|اتبع السهم الأخضر: # م، في الأعلى|সবুজ তীর ধরে যান: # মি, উপরে|Siga a seta verde: # m, mais acima
Follow the green arrow: # m, lower down|跟着绿色箭头：# 米，在低处|हरे तीर का पीछा करें: # मी, नीचे|Sigue la flecha verde: # m, más abajo|Suivez la flèche verte : # m, plus bas|اتبع السهم الأخضر: # م، في الأسفل|সবুজ তীর ধরে যান: # মি, নিচে|Siga a seta verde: # m, mais abaixo
You are there! Do it now|到了！现在做|आप पहुँच गए! अब करें|¡Ya estás! Hazlo ahora|Vous y êtes ! Faites-le|لقد وصلت! افعلها الآن|পৌঁছে গেছেন! এখন করুন|Chegou! Faça agora
Jumps: # of 3|跳跃：#/3|छलाँग: 3 में से #|Saltos: # de 3|Sauts : # sur 3|القفزات: # من 3|লাফ: ৩ এর #|Pulos: # de 3
Step # of #|第 # 步，共 # 步|चरण # / #|Paso # de #|Étape # sur #|الخطوة # من #|ধাপ # / #|Passo # de #
bandage yourself or a friend|给自己或朋友包扎|खुद या दोस्त को पट्टी बाँधें|vendarte o vendar a un amigo|se soigner ou soigner un ami|ضمّد نفسك أو صديقاً|নিজে বা বন্ধুকে ব্যান্ডেজ|curar você ou um amigo
CONTINUE|继续|जारी रखें|CONTINUAR|CONTINUER|متابعة|চালিয়ে যান|CONTINUAR
your climb|你的攀爬|आपकी चढ़ाई|tu descenso|votre descente|نزولك|আপনার অভিযান|sua descida
CLIMB DOWN|向下攀爬|नीचे उतरें|BAJAR|DESCENDRE|انزل|নিচে নামুন|DESCER
a new cave every time|每次都是新洞穴|हर बार नई गुफा|una cueva nueva cada vez|une nouvelle grotte à chaque fois|كهف جديد كل مرة|প্রতিবার নতুন গুহা|uma caverna nova a cada vez
SANDBOX|沙盒|सैंडबॉक्स|LIBRE|BAC À SABLE|وضع حر|মুক্ত খেলা|LIVRE
mess about|随便玩|मनचाहा खेलें|juega a tu aire|amusez-vous|العب بحرية|ইচ্ছেমতো খেলুন|brinque à vontade
FRIENDS|好友|दोस्त|AMIGOS|AMIS|الأصدقاء|বন্ধুরা|AMIGOS
up to four of you|最多四人|चार लोग तक|hasta cuatro|jusqu'à quatre|حتى أربعة لاعبين|চারজন পর্যন্ত|até quatro
HOW TO|玩法|कैसे खेलें|CÓMO JUGAR|COMMENT JOUER|طريقة اللعب|কীভাবে খেলবেন|COMO JOGAR
every button|所有按键|सभी बटन|todos los botones|toutes les touches|كل الأزرار|সব বোতাম|todos os botões
# m down, # min in|深 # 米，已玩 # 分钟|# मी नीचे, # मिनट|# m abajo, # min|# m de profondeur, # min|على عمق # م، # دقيقة|# মি নিচে, # মিনিট|# m abaixo, # min
FIELD NOTES|探险笔记|फ़ील्ड नोट्स|NOTAS|CARNET|ملاحظات|নোট|NOTAS
BACK|返回|वापस|VOLVER|RETOUR|رجوع|পিছনে|VOLTAR
follow him down, do not lose him|跟着他向下，别跟丢|उसके पीछे चलें, उसे खोएँ नहीं|síguelo, no lo pierdas|suivez-le, ne le perdez pas|اتبعه ولا تضيّعه|তার পিছু নিন, হারাবেন না|siga-o, não o perca
GUIDE|向导|गाइड|GUÍA|GUIDE|المرشد|গাইড|GUIA
E BY HIM|在他旁按 E|उसके पास E|E JUNTO A ÉL|E PRÈS DE LUI|E بجانبه|তার পাশে E|E PERTO DELE
hold to make him wait|按住让他等你|रोकने के लिए दबाए रखें|mantén para que espere|maintenez pour qu'il attende|اضغط مطولاً لينتظر|অপেক্ষা করাতে ধরে রাখুন|segure para ele esperar
walk|行走|चलना|andar|marcher|المشي|হাঁটা|andar
run|奔跑|दौड़ना|correr|courir|الجري|দৌড়|correr
jump, hold on a wall to climb|跳跃，在墙上按住攀爬|कूदें, दीवार पर दबाकर चढ़ें|saltar, mantén en una pared para trepar|sauter, maintenez contre un mur pour grimper|اقفز، واضغط مطولاً على الجدار للتسلق|লাফ, দেয়ালে ধরে রেখে চড়ুন|pular, segure na parede para escalar
crouch, slide, dive|下蹲、滑行、下潜|झुकना, फिसलना, गोता|agacharse, deslizarse, bucear|s'accroupir, glisser, plonger|الانحناء والانزلاق والغوص|বসা, পিছলানো, ডুব|agachar, deslizar, mergulhar
SQUISHED!|压扁了！|पिचक गए!|¡APLASTADO!|ÉCRABOUILLÉ !|انسحقت!|চ্যাপ্টা হলেন!|AMASSADO!
ONE LIGHT LEFT!|只剩一盏灯！|बस एक बत्ती बची!|¡QUEDA UNA LUZ!|PLUS QU'UNE LUMIÈRE !|بقي ضوء واحد!|আর একটি আলো!|SÓ RESTA UMA LUZ!
LANDING|落地|उतरते समय|ATERRIZAJE|ATTERRISSAGE|الهبوط|নামার সময়|POUSO
hold SPACE to catch a wall or vine|按住空格抓住墙或藤蔓|दीवार या बेल पकड़ने को SPACE दबाए रखें|mantén SPACE para agarrar pared o liana|maintenez SPACE pour saisir mur ou liane|اضغط SPACE للتشبث بجدار أو كرمة|দেয়াল বা লতা ধরতে SPACE ধরে রাখুন|segure SPACE para agarrar parede ou cipó
tap SPACE just before the ground to bounce|落地前按空格弹跳缓冲|ज़मीन से ठीक पहले SPACE दबाकर उछलें|pulsa SPACE justo antes del suelo para rebotar|appuyez sur SPACE juste avant le sol pour rebondir|اضغط SPACE قبيل الأرض لترتد|মাটিতে পড়ার আগে SPACE চাপলে লাফিয়ে ওঠেন|aperte SPACE antes do chão para quicar
LAMP|头灯|दीया|LÁMPARA|LAMPE|المصباح|বাতি|LÂMPADA
three lights: knocks put them out|三盏灯：受伤会熄灭|तीन बत्तियाँ: चोट से बुझती हैं|tres luces: los golpes las apagan|trois lumières : les chocs les éteignent|ثلاثة أضواء تطفئها الصدمات|তিনটি আলো: আঘাতে নেভে|três luzes: as pancadas apagam
FALLING|坠落时|गिरते समय|AL CAER|EN CHUTE|عند السقوط|পড়ার সময়|AO CAIR
face a wall and hold SPACE to catch it|面向墙壁按住空格抓住|दीवार की ओर SPACE दबाकर पकड़ें|mira la pared y mantén SPACE para agarrarte|face au mur, maintenez SPACE pour vous rattraper|واجه الجدار واضغط SPACE للتشبث|দেয়ালের দিকে SPACE ধরে রাখুন|olhe a parede e segure SPACE para agarrar
DANGER|危险|खतरा|PELIGRO|DANGER|خطر|বিপদ|PERIGO
lava, spikes, loose rock, long drops|岩浆、尖刺、落石、高处坠落|लावा, काँटे, गिरती चट्टानें, गहरी खाई|lava, pinchos, rocas sueltas, caídas|lave, pics, rochers, grandes chutes|الحمم والأشواك والصخور والسقوط العالي|লাভা, কাঁটা, আলগা পাথর, উঁচু পতন|lava, espinhos, pedras soltas, quedas
pick up, open, grab rope|拾取、打开、抓绳|उठाना, खोलना, रस्सी पकड़ना|coger, abrir, agarrar cuerda|ramasser, ouvrir, saisir la corde|التقاط وفتح ومسك الحبل|তোলা, খোলা, দড়ি ধরা|pegar, abrir, agarrar corda
HOLD CLICK|按住鼠标|क्लिक दबाए रखें|MANTÉN CLIC|CLIC MAINTENU|اضغط مطولاً|ক্লিক ধরে রাখুন|SEGURE O CLIQUE
wind up and throw|蓄力投掷|ज़ोर लगाकर फेंकें|cargar y lanzar|prendre de l'élan et lancer|اشحن وارمِ|জোর দিয়ে ছুড়ুন|carregar e arremessar
drop|丢下|गिराना|soltar|lâcher|إسقاط|ফেলে দেওয়া|largar
eat, light, hammer, rope, bandage|吃、点燃、打钉、挂绳、包扎|खाना, जलाना, कील, रस्सी, पट्टी|comer, encender, clavar, cuerda, venda|manger, allumer, planter, corde, bandage|أكل وإشعال ودق وحبل وضمادة|খাওয়া, জ্বালানো, গজাল, দড়ি, ব্যান্ডেজ|comer, acender, fincar, corda, curativo
backpack|背包|बस्ता|mochila|sac à dos|حقيبة الظهر|ব্যাগ|mochila
look at yourself|查看自己|खुद को देखें|verte a ti mismo|vous regarder|انظر إلى نفسك|নিজেকে দেখুন|ver a si mesmo
friends|好友|दोस्त|amigos|amis|الأصدقاء|বন্ধুরা|amigos
sound|声音|आवाज़|sonido|son|الصوت|শব্দ|som
HOLD E|按住 E|E दबाए रखें|MANTÉN E|MAINTENEZ E|اضغط E مطولاً|E ধরে রাখুন|SEGURE E
WAITING|等待中|इंतज़ार में|ESPERANDO|EN ATTENTE|ينتظر|অপেক্ষায়|ESPERANDO
✚ HURT|✚ 受伤|✚ घायल|✚ HERIDO|✚ BLESSÉ|✚ مصاب|✚ আহত|✚ FERIDO
MENU|菜单|मेनू|MENÚ|MENU|القائمة|মেনু|MENU
FOLLOW YOUR GUIDE|跟着向导|अपने गाइड के पीछे चलें|SIGUE A TU GUÍA|SUIVEZ VOTRE GUIDE|اتبع مرشدك|গাইডকে অনুসরণ করুন|SIGA SEU GUIA
WELCOME BACK|欢迎回来|वापसी पर स्वागत है|BIENVENIDO DE NUEVO|BON RETOUR|أهلاً بعودتك|আবার স্বাগতম|BEM-VINDO DE VOLTA
HE WAITS|他在等你|वह रुका है|TE ESPERA|IL ATTEND|إنه ينتظر|সে অপেক্ষা করছে|ELE ESPERA
A FRIEND!|有朋友来了！|एक दोस्त!|¡UN AMIGO!|UN AMI !|صديق!|এক বন্ধু!|UM AMIGO!
BANDAGED THEM|已为队友包扎|पट्टी बाँध दी|VENDADO|SOIGNÉ|تم التضميد|ব্যান্ডেজ করা হলো|CURATIVO FEITO
BONK!|咚！|धम!|¡PUM!|BOUM !|طخ!|ধুম!|PÁ!
CAMP REACHED|到达营地|कैंप पहुँच गए|CAMPAMENTO ALCANZADO|CAMP ATTEINT|وصلت المخيم|ক্যাম্পে পৌঁছেছেন|ACAMPAMENTO ALCANÇADO
CHOMP!|咔嚓！|चबा लिया!|¡ÑAM!|CROC !|قضم!|কামড়!|NHAC!
CRUSHED!|被砸中！|कुचले गए!|¡APLASTADO!|ÉCRASÉ !|سُحقت!|চাপা পড়লেন!|ESMAGADO!
OOF!|哎呀！|उफ़!|¡UF!|OUF !|أوف!|উফ!|UFA!
OUCH!|好痛！|आह!|¡AY!|AÏE !|آخ!|আহ!|AI!
PATCHED UP|已包扎好|ठीक हो गए|CURADO|SOIGNÉ|تمت المعالجة|সেরে উঠলেন|CURADO
THE SHARK GOT YOU|你被鲨鱼吃了|शार्क ने पकड़ लिया|TE ATRAPÓ EL TIBURÓN|LE REQUIN VOUS A EU|نال منك القرش|হাঙর আপনাকে ধরেছে|O TUBARÃO TE PEGOU
THE SPIKES GOT YOU|你掉进了尖刺坑|काँटों में फँस गए|LOS PINCHOS TE ATRAPARON|LES PICS VOUS ONT EU|أصابتك الأشواك|কাঁটায় বিঁধলেন|OS ESPINHOS TE PEGARAM
TREASURE!|宝藏！|खज़ाना!|¡TESORO!|TRÉSOR !|كنز!|গুপ্তধন!|TESOURO!
TRY AGAIN|再试一次|फिर कोशिश करें|INTÉNTALO DE NUEVO|RÉESSAYEZ|حاول مرة أخرى|আবার চেষ্টা করুন|TENTE DE NOVO
YOU FELL IN THE LAVA|你掉进了岩浆|आप लावा में गिर गए|CAÍSTE EN LA LAVA|TOMBÉ DANS LA LAVE|سقطت في الحمم|আপনি লাভায় পড়লেন|VOCÊ CAIU NA LAVA
YOU PASSED OUT|你昏过去了|आप बेहोश हो गए|TE DESMAYASTE|ÉVANOUI|أغمي عليك|আপনি জ্ঞান হারালেন|VOCÊ DESMAIOU
AIR TANK ON|已背上气瓶|एयर टैंक लगा लिया|BOTELLA PUESTA|BOUTEILLE ENFILÉE|أسطوانة الهواء جاهزة|এয়ার ট্যাঙ্ক পরা হলো|CILINDRO EQUIPADO
FINS ON|已穿上脚蹼|फ़िन पहन लिए|ALETAS PUESTAS|PALMES ENFILÉES|ارتديت الزعانف|ফিন পরা হলো|NADADEIRAS CALÇADAS
You can stay under three times as long|潜水时间延长三倍|पानी में तीन गुना देर रह सकते हैं|Aguantas el triple bajo el agua|Vous tenez trois fois plus sous l'eau|تبقى تحت الماء ثلاثة أضعاف|তিনগুণ বেশি সময় ডুবে থাকতে পারবেন|Você fica submerso três vezes mais
You swim much faster|游泳快多了|आप बहुत तेज़ तैरते हैं|Nadas mucho más rápido|Vous nagez bien plus vite|تسبح أسرع بكثير|অনেক দ্রুত সাঁতার কাটেন|Você nada muito mais rápido
Winding the bandage on…|正在包扎…|पट्टी बाँध रहे हैं…|Poniéndote la venda…|Pose du bandage…|جارٍ لف الضمادة…|ব্যান্ডেজ বাঁধা হচ্ছে…|Enrolando o curativo…
Aim at rock high up|瞄准高处的岩石|ऊँची चट्टान पर निशाना लगाएँ|Apunta a una roca alta|Visez la roche en hauteur|صوّب على صخرة عالية|উঁচু পাথরে তাক করুন|Mire numa rocha alta
Look at a wall close by|看向近处的墙|पास की दीवार को देखें|Mira una pared cercana|Regardez un mur proche|انظر إلى جدار قريب|কাছের দেয়ালে তাকান|Olhe para uma parede próxima
Nobody needs bandaging|没有人需要包扎|किसी को पट्टी नहीं चाहिए|Nadie necesita vendas|Personne n'a besoin de bandage|لا أحد يحتاج ضمادة|কারও ব্যান্ডেজ লাগবে না|Ninguém precisa de curativo
Pitons only go in walls|岩钉只能钉在墙上|कील सिर्फ़ दीवार में लगती है|Los pitones solo van en paredes|Les pitons vont dans les murs|المسامير للجدران فقط|গজাল শুধু দেয়ালে বসে|Pitões só em paredes
Too big for the backpack|太大，放不进背包|बस्ते के लिए बहुत बड़ा|Demasiado grande para la mochila|Trop grand pour le sac|أكبر من الحقيبة|ব্যাগের জন্য অনেক বড়|Grande demais para a mochila
Too low to hang a rope there|太低，无法挂绳|रस्सी के लिए बहुत नीचा|Muy bajo para colgar una cuerda|Trop bas pour une corde|منخفض جداً لتعليق حبل|দড়ি ঝোলাতে খুব নিচু|Baixo demais para pendurar corda
Air tank|气瓶|एयर टैंक|Botella de aire|Bouteille d'air|أسطوانة هواء|এয়ার ট্যাঙ্ক|Cilindro de ar
Bandage|绷带|पट्टी|Venda|Bandage|ضمادة|ব্যান্ডেজ|Curativo
Beach ball|沙滩球|बीच बॉल|Pelota de playa|Ballon de plage|كرة شاطئ|বিচ বল|Bola de praia
Big rock|大石头|बड़ा पत्थर|Roca grande|Gros rocher|صخرة كبيرة|বড় পাথর|Pedra grande
Cave apple|洞穴苹果|गुफा सेब|Manzana de cueva|Pomme de grotte|تفاحة الكهف|গুহার আপেল|Maçã de caverna
Chest|宝箱|संदूक|Cofre|Coffre|صندوق|সিন্দুক|Baú
Crate|木箱|पेटी|Caja|Caisse|صندوق خشبي|কাঠের বাক্স|Caixote
Crystal|水晶|क्रिस्टल|Cristal|Cristal|بلورة|স্ফটিক|Cristal
Flare|信号棒|मशाल|Bengala|Torche|شعلة|ফ্লেয়ার|Sinalizador
Glow shroom|发光蘑菇|चमकता मशरूम|Seta brillante|Champignon luisant|فطر مضيء|জ্বলজ্বলে ছত্রাক|Cogumelo brilhante
Gold idol|黄金神像|सोने की मूर्ति|Ídolo de oro|Idole en or|تمثال ذهبي|সোনার মূর্তি|Ídolo de ouro
Lantern|提灯|लालटेन|Farol|Lanterne|فانوس|লণ্ঠন|Lanterna
Piton|岩钉|कील|Pitón|Piton|مسمار تسلق|গজাল|Pitão
Rock|石头|पत्थर|Piedra|Pierre|حجر|পাথর|Pedra
Rope coil|绳卷|रस्सी का गुच्छा|Cuerda|Corde enroulée|لفة حبل|দড়ির কুণ্ডলী|Rolo de corda
Swim fins|脚蹼|तैराकी फ़िन|Aletas|Palmes|زعانف|সাঁতারের ফিন|Nadadeiras
Your buddy|你的伙伴|आपका साथी|Tu compañero|Votre copain|رفيقك|আপনার সঙ্গী|Seu parceiro
Your friend|你的朋友|आपका दोस्त|Tu amigo|Votre ami|صديقك|আপনার বন্ধু|Seu amigo
pick up @|拾取 @|उठाएँ: @|coger @|ramasser @|التقط @|তুলুন: @|pegar @
open @|打开 @|खोलें: @|abrir @|ouvrir @|افتح @|খুলুন: @|abrir @
hold click: throw|按住鼠标：投掷|क्लिक दबाएँ: फेंकें|mantén clic: lanzar|clic maintenu : lancer|اضغط مطولاً: رمي|ক্লিক ধরে: ছুড়ুন|segure o clique: jogar
F eat|F 吃|F खाएँ|F comer|F manger|F أكل|F খান|F comer
F light|F 点燃|F जलाएँ|F encender|F allumer|F إشعال|F জ্বালান|F acender
F bandage yourself or a friend|F 给自己或朋友包扎|F खुद या दोस्त को पट्टी|F vendarte o vendar a un amigo|F soigner vous ou un ami|F ضمّد نفسك أو صديقاً|F নিজে বা বন্ধুকে ব্যান্ডেজ|F curar você ou um amigo
F hammer into wall|F 钉进墙里|F दीवार में ठोकें|F clavar en la pared|F planter dans le mur|F دق في الجدار|F দেয়ালে বসান|F fincar na parede
look up|抬头|ऊपर देखें|mira arriba|levez les yeux|انظر للأعلى|উপরে তাকান|olhe para cima
F to hang a rope|按 F 挂绳|F से रस्सी टाँगें|F para colgar una cuerda|F pour pendre une corde|F لتعليق حبل|দড়ি ঝোলাতে F|F para pendurar corda
look up, F to hang a rope|抬头按 F 挂绳|ऊपर देखें, F से रस्सी टाँगें|mira arriba, F para colgar cuerda|levez les yeux, F pour la corde|انظر للأعلى و F لتعليق الحبل|উপরে তাকিয়ে F দিয়ে দড়ি|olhe para cima, F para a corda
Q drop|Q 丢下|Q गिराएँ|Q soltar|Q lâcher|Q إسقاط|Q ফেলুন|Q largar
SPACE up|空格 上|SPACE ऊपर|SPACE subir|SPACE monter|SPACE صعود|SPACE উপরে|SPACE subir
C down|C 下|C नीचे|C bajar|C descendre|C نزول|C নিচে|C descer
WASD swing|WASD 摆荡|WASD झूलें|WASD columpiarse|WASD balancer|WASD تأرجح|WASD দোল|WASD balançar
E let go|E 松手|E छोड़ें|E soltar|E lâcher|E اترك|E ছাড়ুন|E soltar
E  grab the vine|E 抓藤蔓|E बेल पकड़ें|E agarrar la liana|E saisir la liane|E أمسك الكرمة|E লতা ধরুন|E agarrar o cipó
E  grab the rope|E 抓绳子|E रस्सी पकड़ें|E agarrar la cuerda|E saisir la corde|E أمسك الحبل|E দড়ি ধরুন|E agarrar a corda
W A S D climb|WASD 攀爬|WASD चढ़ें|WASD trepar|WASD grimper|WASD تسلق|WASD চড়ুন|WASD escalar
SPACE jump off|空格 跳离|SPACE कूद जाएँ|SPACE saltar|SPACE sauter|SPACE اقفز|SPACE লাফিয়ে নামুন|SPACE pular
Swim gently. It hears splashing.|轻轻游，它听得见水声。|धीरे तैरें। वह छपाक सुनती है।|Nada suave. Oye los chapoteos.|Nagez doucement. Il entend les éclaboussures.|اسبح بهدوء، فهو يسمع الرش.|আস্তে সাঁতার কাটুন। সে জলের শব্দ শোনে।|Nade devagar. Ele ouve a água.
C dive|C 下潜|C गोता|C bucear|C plonger|C غوص|C ডুব|C mergulhar
SHIFT swim fast|SHIFT 快速游|SHIFT तेज़ तैरें|SHIFT nadar rápido|SHIFT nager vite|SHIFT سباحة سريعة|SHIFT দ্রুত সাঁতার|SHIFT nadar rápido
WASD move|WASD 移动|WASD चलें|WASD moverse|WASD bouger|WASD تحرك|WASD চলুন|WASD mover
SHIFT run|SHIFT 奔跑|SHIFT दौड़ें|SHIFT correr|SHIFT courir|SHIFT جري|SHIFT দৌড়|SHIFT correr
C crouch|C 下蹲|C झुकें|C agacharse|C s'accroupir|C انحناء|C বসুন|C agachar
SPACE jump and climb|空格 跳跃攀爬|SPACE कूदें और चढ़ें|SPACE saltar y trepar|SPACE sauter et grimper|SPACE قفز وتسلق|SPACE লাফ ও চড়া|SPACE pular e escalar
V view|V 视角|V दृश्य|V cámara|V vue|V المنظور|V দৃশ্য|V visão
Z|Z|Z|Z|Z|Z|Z|Z
MIC OFF|麦克风关|माइक बंद|MICRO APAGADO|MICRO COUPÉ|الميكروفون مغلق|মাইক বন্ধ|MIC DESLIGADO
MIC ON|麦克风开|माइक चालू|MICRO ENCENDIDO|MICRO ACTIVÉ|الميكروفون يعمل|মাইক চালু|MIC LIGADO
Turn mic on|打开麦克风|माइक चालू करें|Encender micro|Activer le micro|شغّل الميكروفون|মাইক চালু করুন|Ligar o mic
Turn mic off|关闭麦克风|माइक बंद करें|Apagar micro|Couper le micro|أغلق الميكروفون|মাইক বন্ধ করুন|Desligar o mic
Mute|静音|म्यूट|Silenciar|Muet|كتم|মিউট|Silenciar
Unmute|取消静音|अनम्यूट|Activar|Réactiver|إلغاء الكتم|আনমিউট|Reativar
Report|举报|रिपोर्ट|Denunciar|Signaler|إبلاغ|রিপোর্ট|Denunciar
Reported|已举报|रिपोर्ट हो गई|Denunciado|Signalé|تم الإبلاغ|রিপোর্ট হয়েছে|Denunciado
Sure?|确定？|पक्का?|¿Seguro?|Sûr ?|متأكد؟|নিশ্চিত?|Tem certeza?
Friend #|好友 #|दोस्त #|Amigo #|Ami #|صديق #|বন্ধু #|Amigo #
Reported. They are muted for you|已举报，并已将其静音|रिपोर्ट हो गई। आपके लिए म्यूट है|Denunciado. Lo has silenciado|Signalé. Cette personne est muette pour vous|تم الإبلاغ وكتم الصوت لديك|রিপোর্ট হয়েছে। আপনার জন্য মিউট করা হয়েছে|Denunciado. Silenciado para você
Could not send the report. They are still muted|举报发送失败，对方仍处于静音|रिपोर्ट नहीं भेजी जा सकी। म्यूट बना है|No se pudo enviar. Sigue en silencio|Envoi impossible. Toujours muet|تعذر الإرسال، والكتم باقٍ|রিপোর্ট পাঠানো যায়নি। মিউট রয়েছে|Não foi possível enviar. Continua silenciado
The microphone is not allowed|未允许使用麦克风|माइक की अनुमति नहीं है|No se permite el micrófono|Micro non autorisé|الميكروفون غير مسموح|মাইক্রোফোন অনুমোদিত নয়|Microfone não permitido
Voice could not connect|语音连接失败|वॉइस कनेक्ट नहीं हुआ|La voz no pudo conectar|La voix n’a pas pu se connecter|تعذر الاتصال الصوتي|ভয়েস সংযোগ হয়নি|A voz não conectou
Voice chat does not work in this browser|此浏览器不支持语音|इस ब्राउज़र में वॉइस काम नहीं करता|La voz no funciona en este navegador|La voix ne fonctionne pas sur ce navigateur|الدردشة الصوتية لا تعمل في هذا المتصفح|এই ব্রাউজারে ভয়েস কাজ করে না|A voz não funciona neste navegador
Only share your code with people you know. Up to 4 players. Voice chat is only with the friends in your room.|只把代码分享给认识的人。最多4人。语音仅限房间里的好友。|कोड सिर्फ़ जान-पहचान वालों को दें। अधिकतम 4 खिलाड़ी। वॉइस चैट सिर्फ़ कमरे के दोस्तों के साथ।|Comparte tu código solo con gente que conozcas. Hasta 4 jugadores. La voz es solo con los amigos de tu sala.|Ne partagez votre code qu’avec des gens que vous connaissez. 4 joueurs max. La voix reste entre les amis de votre salle.|شارك الرمز مع من تعرفهم فقط. حتى 4 لاعبين. الصوت مع أصدقاء غرفتك فقط.|শুধু চেনা লোকদের কোড দিন। সর্বোচ্চ ৪ জন। ভয়েস চ্যাট শুধু আপনার ঘরের বন্ধুদের সাথে।|Compartilhe o código só com quem você conhece. Até 4 jogadores. A voz é só com os amigos da sua sala.
DOWNLOAD|下载|डाउनलोड|DESCARGAR|TÉLÉCHARGER|تنزيل|ডাউনলোড|BAIXAR
DOWNLOAD THE DEEP|下载 THE DEEP|THE DEEP डाउनलोड करें|DESCARGA THE DEEP|TÉLÉCHARGER THE DEEP|نزّل THE DEEP|THE DEEP ডাউনলোড করুন|BAIXE THE DEEP
Tap the Share button in Safari, then Add to Home Screen.|在 Safari 中点分享按钮，再选“添加到主屏幕”。|Safari में शेयर बटन दबाएँ, फिर होम स्क्रीन में जोड़ें।|Toca Compartir en Safari y luego Añadir a pantalla de inicio.|Dans Safari, touchez Partager puis Sur l’écran d’accueil.|اضغط زر المشاركة في Safari ثم أضف إلى الشاشة الرئيسية.|Safari-তে শেয়ার বোতাম চাপুন, তারপর হোম স্ক্রিনে যোগ করুন।|Toque em Compartilhar no Safari e depois em Adicionar à Tela de Início.
Open your browser menu (the three dots), then choose Install app or Add to Home screen.|打开浏览器菜单（三个点），选择“安装应用”或“添加到主屏幕”。|ब्राउज़र मेनू (तीन बिंदु) खोलें, फिर ऐप इंस्टॉल करें या होम स्क्रीन में जोड़ें चुनें।|Abre el menú del navegador (tres puntos) y elige Instalar app o Añadir a pantalla de inicio.|Ouvrez le menu du navigateur (trois points), puis Installer l’application ou Ajouter à l’écran d’accueil.|افتح قائمة المتصفح (النقاط الثلاث) ثم اختر تثبيت التطبيق أو الإضافة إلى الشاشة الرئيسية.|ব্রাউজার মেনু (তিন বিন্দু) খুলে অ্যাপ ইনস্টল বা হোম স্ক্রিনে যোগ করুন বেছে নিন।|Abra o menu do navegador (três pontos) e escolha Instalar app ou Adicionar à tela inicial.
mic on and off (in a room)|开关麦克风（在房间里）|माइक चालू/बंद (कमरे में)|micro sí/no (en sala)|micro oui/non (en salle)|تشغيل/إيقاف الميكروفون (في غرفة)|মাইক চালু/বন্ধ (ঘরে)|ligar/desligar mic (na sala)
CONTROLLER|手柄|कंट्रोलर|MANDO|MANETTE|ذراع التحكم|কন্ট্রোলার|CONTROLE
sticks move and look, A jump, X pick up, RT throw, LT run|摇杆移动和视角，A 跳，X 拾取，RT 投掷，LT 跑|स्टिक से चलें और देखें, A कूद, X उठाएँ, RT फेंकें, LT दौड़|sticks mueven y miran, A saltar, X coger, RT lanzar, LT correr|sticks pour bouger et regarder, A sauter, X ramasser, RT lancer, LT courir|العصوان للحركة والنظر، A قفز، X التقاط، RT رمي، LT جري|স্টিকে চলুন ও দেখুন, A লাফ, X তুলুন, RT ছুড়ুন, LT দৌড়|alavancas movem e olham, A pular, X pegar, RT jogar, LT correr
NEW MISSION|新任务|नया मिशन|NUEVA MISIÓN|NOUVELLE MISSION|مهمة جديدة|নতুন মিশন|NOVA MISSÃO
MISSION COMPLETE|任务完成|मिशन पूरा|MISIÓN CUMPLIDA|MISSION ACCOMPLIE|اكتملت المهمة|মিশন সম্পন্ন|MISSÃO CUMPRIDA
OUT OF TIME: TRY AGAIN|时间到：再试一次|समय खत्म: फिर कोशिश करें|SIN TIEMPO: OTRA VEZ|TEMPS ÉCOULÉ : RECOMMENCEZ|انتهى الوقت: حاول مجددًا|সময় শেষ: আবার চেষ্টা করুন|ACABOU O TEMPO: DE NOVO
Done!|完成！|हो गया!|¡Hecho!|Terminé !|تم!|সম্পন্ন!|Feito!
Time left: # s|剩余 # 秒|बचा समय: # से|Quedan # s|Reste # s|الوقت المتبقي: # ث|বাকি সময়: # সে|Faltam # s
Time limit: # s|限时 # 秒|समय सीमा: # से|Límite: # s|Limite : # s|المهلة: # ث|সময়সীমা: # সে|Limite: # s
Grab the @|拿起@|@ उठाएँ|Coge: @|Attrapez : @|أمسك @|@ ধরুন|Pegue: @
Dance by the @ (Z)|在@旁跳舞 (Z)|@ के पास नाचें (Z)|Baila junto a: @ (Z)|Dansez près de : @ (Z)|ارقص قرب @ (Z)|@ এর পাশে নাচুন (Z)|Dance perto de: @ (Z)
Hoot at the @ (Y)|对着@吼叫 (Y)|@ पर हूट करें (Y)|Grita a: @ (Y)|Criez vers : @ (Y)|صِح عند @ (Y)|@ এর দিকে ডাক দিন (Y)|Grite para: @ (Y)
Crouch by the @ (C)|在@旁蹲下 (C)|@ के पास झुकें (C)|Agáchate junto a: @ (C)|Accroupissez-vous près de : @ (C)|انحنِ قرب @ (C)|@ এর পাশে বসুন (C)|Agache perto de: @ (C)
Jump 3 times by the @|在@旁跳3次|@ के पास 3 बार कूदें|Salta 3 veces junto a: @|Sautez 3 fois près de : @|اقفز 3 مرات قرب @|@ এর পাশে ৩ বার লাফান|Pule 3 vezes perto de: @
Stand still by the @|在@旁站着不动|@ के पास स्थिर रहें|Quédate quieto junto a: @|Restez immobile près de : @|قف ساكنًا قرب @|@ এর পাশে স্থির থাকুন|Fique parado perto de: @
Jump and slam down by the @ (C in the air)|在@旁跳起重踏 (空中按 C)|@ के पास कूदकर पटकें (हवा में C)|Salta y golpea junto a: @ (C en el aire)|Sautez et frappez le sol près de : @ (C en l’air)|اقفز واضرب الأرض قرب @ (C في الهواء)|@ এর পাশে লাফিয়ে আঘাত করুন (শূন্যে C)|Pule e bata no chão perto de: @ (C no ar)
Take it to the campfire|带到营火旁|इसे अलाव तक ले जाएँ|Llévalo a la hoguera|Rapportez-le au feu de camp|خذه إلى نار المخيم|এটি আগুনের কাছে নিন|Leve até a fogueira
Find the @|找到@|@ खोजें|Encuentra: @|Trouvez : @|اعثر على @|@ খুঁজুন|Encontre: @
@ Party|@派对|@ पार्टी|Fiesta: @|Fête : @|حفلة @|@ পার্টি|Festa: @
Wake the @|唤醒@|@ को जगाएँ|Despierta: @|Réveillez : @|أيقظ @|@ জাগান|Acorde: @
Sneak up on the @|悄悄靠近@|@ तक चुपके से जाएँ|Acércate a: @|Approchez en douce : @|تسلل إلى @|@ এর কাছে চুপিচুপি যান|Chegue de mansinho: @
@ Bounce|@蹦跳|@ उछाल|Brincos: @|Rebonds : @|قفزات @|@ লাফ|Pulos: @
Guard the @|守护@|@ की रखवाली|Vigila: @|Gardez : @|احرس @|@ পাহারা দিন|Vigie: @
Slam the @|震动@|@ पर धमाका|Golpetazo: @|Choc : @|ضربة @|@ আঘাত|Pancada: @
Bring the @ home|把@带回家|@ घर लाएँ|Trae a casa: @|Rapportez : @|أعد @|@ ঘরে আনুন|Traga para casa: @
@ Race|@竞速|@ दौड़|Carrera: @|Course : @|سباق @|@ দৌড়|Corrida: @
@ Trail|@踪迹|@ की राह|Rastro: @|Piste : @|أثر @|@ পথ|Trilha: @
Song of the @|@之歌|@ का गीत|Canto: @|Chant : @|أغنية @|@ গান|Canção: @
Secret of the @|@的秘密|@ का रहस्य|Secreto: @|Secret : @|سر @|@ রহস্য|Segredo: @
@ Festival|@节|@ उत्सव|Festival: @|Festival : @|مهرجان @|@ উৎসব|Festival: @
The quiet @|安静的@|शांत @|Silencio: @|Silence : @|@ الهادئ|শান্ত @|Silêncio: @
@ Thunder|@雷鸣|@ गर्जना|Trueno: @|Tonnerre : @|رعد @|@ বজ্র|Trovão: @
Campfire @|营火@|अलाव @|Hoguera: @|Feu de camp : @|@ المخيم|আগুনের @|Fogueira: @
Speedy @|飞速@|तेज़ @|Veloz: @|Rapide : @|@ السريع|দ্রুত @|Veloz: @
@ Hunt|@狩猎|@ की खोज|Caza: @|Chasse : @|صيد @|@ শিকার|Caça: @
Three calls of the @|@的三声呼唤|@ की तीन पुकार|Tres llamadas: @|Trois appels : @|ثلاث نداءات @|@ তিন ডাক|Três chamados: @
The great @|伟大的@|महान @|El gran: @|Le grand : @|@ العظيم|মহান @|O grande: @
Banana|香蕉|केला|Plátano|Banane|موزة|কলা|Banana
Shell|贝壳|सीप|Concha|Coquillage|صدفة|ঝিনুক|Concha
Feather|羽毛|पंख|Pluma|Plume|ريشة|পালক|Pena
Coin|硬币|सिक्का|Moneda|Pièce|عملة|মুদ্রা|Moeda
Mushroom|蘑菇|मशरूम|Seta|Champignon|فطر|মাশরুম|Cogumelo
Bone|骨头|हड्डी|Hueso|Os|عظمة|হাড়|Osso
Ruby|红宝石|माणिक|Rubí|Rubis|ياقوتة|চুনি|Rubi
Map Scrap|地图碎片|नक्शे का टुकड़ा|Trozo de mapa|Bout de carte|قطعة خريطة|মানচিত্রের টুকরো|Pedaço de mapa
Drum|鼓|ढोल|Tambor|Tambour|طبل|ঢোল|Tambor
Bell|铃铛|घंटी|Campana|Cloche|جرس|ঘণ্টা|Sino
Key|钥匙|चाबी|Llave|Clé|مفتاح|চাবি|Chave
Acorn|橡子|बलूत|Bellota|Gland|بلوطة|ওক ফল|Bolota
Pearl|珍珠|मोती|Perla|Perle|لؤلؤة|মুক্তা|Pérola
Compass|指南针|कम्पास|Brújula|Boussole|بوصلة|কম্পাস|Bússola
Flower|花|फूल|Flor|Fleur|زهرة|ফুল|Flor
Fossil|化石|जीवाश्म|Fósil|Fossile|أحفورة|জীবাশ্ম|Fóssil
Egg|蛋|अंडा|Huevo|Œuf|بيضة|ডিম|Ovo
Mask|面具|मुखौटा|Máscara|Masque|قناع|মুখোশ|Máscara
Hammer Charm|锤子护符|हथौड़ा ताबीज़|Amuleto martillo|Amulette marteau|تميمة المطرقة|হাতুড়ি তাবিজ|Amuleto martelo
Star Stone|星石|तारा पत्थर|Piedra estelar|Pierre étoile|حجر النجمة|তারা পাথর|Pedra estrela
Frog Statue|青蛙雕像|मेंढक मूर्ति|Estatua de rana|Statue de grenouille|تمثال ضفدع|ব্যাঙের মূর্তি|Estátua de sapo
Rope Knot|绳结|रस्सी की गाँठ|Nudo de cuerda|Nœud de corde|عقدة حبل|দড়ির গিঁট|Nó de corda
Top Hat|高礼帽|टॉप हैट|Sombrero de copa|Haut-de-forme|قبعة عالية|টপ হ্যাট|Cartola
MISSION|任务|मिशन|MISIÓN|MISSION|المهمة|মিশন|MISSÃO
one in every cavern: follow the green arrow|每个洞穴一个：跟着绿色箭头|हर गुफा में एक: हरे तीर का पीछा करें|una en cada caverna: sigue la flecha verde|une par caverne : suivez la flèche verte|واحدة في كل كهف: اتبع السهم الأخضر|প্রতি গুহায় একটি: সবুজ তীর ধরে যান|uma em cada caverna: siga a seta verde
KEEP EXPLORING|继续探索|खोज जारी रखें|SEGUIR EXPLORANDO|CONTINUER À EXPLORER|واصل الاستكشاف|ঘুরে দেখতে থাকুন|CONTINUAR EXPLORANDO
C IN THE AIR|空中按 C|हवा में C|C EN EL AIRE|C EN L’AIR|C في الهواء|শূন্যে C|C NO AR
ground pound|重踏|ज़मीन पर धमाका|golpe al suelo|coup au sol|ضربة أرضية|মাটিতে আঘাত|pancada no chão
SHIFT + SPACE|SHIFT + 空格|SHIFT + SPACE|SHIFT + SPACE|SHIFT + ESPACE|SHIFT + SPACE|SHIFT + SPACE|SHIFT + SPACE
leap while climbing|攀爬时跃起|चढ़ते समय छलांग|salto al trepar|bond en grimpant|قفزة أثناء التسلق|চড়ার সময় লাফ|salto ao escalar
BREAKDANCE|霹雳舞|ब्रेकडांस|BREAKDANCE|BREAKDANCE|بريك دانس|ব্রেকড্যান্স|BREAKDANCE
Y|Y|Y|Y|Y|Y|Y|Y
hoot|吼叫|हूट|grito|cri|صيحة|ডাক|grito
BELLY DRUM|拍肚鼓|पेट का ढोल|TAMBOR DE PANZA|TAMBOUR DU VENTRE|طبل البطن|পেটের ঢোল|TAMBOR NA BARRIGA
STAR JUMPS|开合跳|स्टार जंप|SALTOS DE TIJERA|SAUTS ÉTOILE|قفزات النجمة|স্টার জাম্প|POLICHINELOS
ROBOT|机器人舞|रोबोट|ROBOT|ROBOT|الروبوت|রোবট|ROBÔ
DANCE|跳舞|नाचें|BAILAR|DANSER|رقص|নাচ|DANÇAR
Z dance|Z 跳舞|Z नाचें|Z bailar|Z danser|Z ارقص|Z নাচ|Z dançar
dance|跳舞|नाचें|bailar|danser|رقص|নাচ|dançar
FLEX|秀肌肉|मांसपेशी|MÚSCULOS|MUSCLES|استعراض|পেশী|MÚSCULOS
DISCO|迪斯科|डिस्को|DISCO|DISCO|ديسكو|ডিস্কো|DISCO
FLOSS|甩臂舞|फ्लॉस|FLOSS|FLOSS|فلوس|ফ্লস|FLOSS
THE WAVE|人浪|लहर|LA OLA|LA VAGUE|الموجة|ঢেউ|A ONDA
BACKFLIP|后空翻|बैकफ्लिप|VOLTERETA|SALTO ARRIÈRE|شقلبة خلفية|ব্যাকফ্লিপ|MORTAL
▼ # m|▼ # 米|▼ # मी|▼ # m|▼ # m|▼ # م|▼ # মি|▼ # m
gold at # m|黄金在 # 米|सोना # मी पर|oro a # m|or à # m|الذهب على عمق # م|সোনা # মিটারে|ouro a # m
guide # m away|向导距离 # 米|गाइड # मी दूर|guía a # m|guide à # m|المرشد على بعد # م|গাইড # মি দূরে|guia a # m
air tank|气瓶|एयर टैंक|botella|bouteille|أسطوانة هواء|এয়ার ট্যাঙ্ক|cilindro
fins|脚蹼|फ़िन|aletas|palmes|زعانف|ফিন|nadadeiras
YOU'RE HURT|你受伤了|आप घायल हैं|ESTÁS HERIDO|VOUS ÊTES BLESSÉ|أنت مصاب|আপনি আহত|VOCÊ SE FERIU
Press F to bandage yourself (slow), or get a friend to|按 F 给自己包扎（较慢），或让朋友帮忙|F से खुद पट्टी बाँधें (धीमा), या दोस्त से बँधवाएँ|Pulsa F para vendarte (lento) o pide a un amigo|F pour vous soigner (lent), ou demandez à un ami|اضغط F لتضميد نفسك (ببطء) أو اطلب من صديق|F চেপে নিজে ব্যান্ডেজ করুন (ধীরে), বা বন্ধুকে বলুন|Aperte F para se curar (lento) ou peça a um amigo
Get a friend with a bandage, or crawl to a campfire|找带绷带的朋友，或爬到营火旁|पट्टी वाले दोस्त को बुलाएँ, या अलाव तक रेंगें|Busca un amigo con venda o gatea hasta una hoguera|Trouvez un ami avec un bandage, ou rampez jusqu'à un feu|ابحث عن صديق معه ضمادة أو ازحف إلى النار|ব্যান্ডেজওয়ালা বন্ধু ডাকুন, বা আগুনের কাছে হামাগুড়ি দিন|Chame um amigo com curativo ou rasteje até a fogueira
Crawl to a campfire or find a bandage|爬到营火旁或找绷带|अलाव तक रेंगें या पट्टी खोजें|Gatea hasta una hoguera o busca una venda|Rampez jusqu'à un feu ou trouvez un bandage|ازحف إلى النار أو جد ضمادة|আগুনের কাছে যান বা ব্যান্ডেজ খুঁজুন|Rasteje até a fogueira ou ache um curativo
YOU MADE IT DOWN|你到达了底部|आप नीचे पहुँच गए|¡LLEGASTE AL FONDO!|VOUS ÊTES ARRIVÉ EN BAS|وصلت إلى القاع|আপনি নিচে পৌঁছেছেন|VOCÊ CHEGOU AO FUNDO
You reached the gold in #:#.|你用 #:# 找到了黄金。|आपने #:# में सोना पाया।|Llegaste al oro en #:#.|Vous avez atteint l'or en #:#.|وصلت إلى الذهب في #:#.|আপনি #:# সময়ে সোনা পেলেন।|Você chegou ao ouro em #:#.
CLIMB AGAIN|再爬一次|फिर उतरें|BAJAR OTRA VEZ|REDESCENDRE|انزل مجدداً|আবার নামুন|DESCER DE NOVO
PLAY WITH FRIENDS|和朋友一起玩|दोस्तों के साथ खेलें|JUGAR CON AMIGOS|JOUER ENTRE AMIS|العب مع الأصدقاء|বন্ধুদের সাথে খেলুন|JOGAR COM AMIGOS
Make a room|创建房间|कमरा बनाएँ|Crear sala|Créer un salon|أنشئ غرفة|ঘর বানান|Criar sala
or type a friend's code|或输入朋友的代码|या दोस्त का कोड लिखें|o escribe el código de un amigo|ou tapez le code d'un ami|أو اكتب رمز صديق|অথবা বন্ধুর কোড লিখুন|ou digite o código de um amigo
CODE|代码|कोड|CÓDIGO|CODE|الرمز|কোড|CÓDIGO
Join|加入|जुड़ें|Unirse|Rejoindre|انضم|যোগ দিন|Entrar
Copy invite link|复制邀请链接|आमंत्रण लिंक कॉपी करें|Copiar enlace|Copier le lien|انسخ رابط الدعوة|আমন্ত্রণ লিংক কপি করুন|Copiar convite
Leave|离开|छोड़ें|Salir|Quitter|مغادرة|বেরিয়ে যান|Sair
Only share your code with people you know. Up to 4 players.|只把代码分享给认识的人。最多 4 人。|कोड सिर्फ़ पहचान वालों को दें। 4 खिलाड़ी तक।|Comparte tu código solo con conocidos. Hasta 4 jugadores.|Partagez votre code seulement avec vos proches. 4 joueurs max.|شارك رمزك مع من تعرفهم فقط. حتى 4 لاعبين.|শুধু চেনা লোককে কোড দিন। ৪ জন পর্যন্ত।|Só compartilhe o código com quem conhece. Até 4 jogadores.
Close|关闭|बंद करें|Cerrar|Fermer|إغلاق|বন্ধ করুন|Fechar
Connecting…|连接中…|जुड़ रहा है…|Conectando…|Connexion…|جارٍ الاتصال…|সংযোগ হচ্ছে…|Conectando…
Link copied!|链接已复制！|लिंक कॉपी हुआ!|¡Enlace copiado!|Lien copié !|تم نسخ الرابط!|লিংক কপি হয়েছে!|Link copiado!
Looking for the room…|正在寻找房间…|कमरा खोज रहे हैं…|Buscando la sala…|Recherche du salon…|جارٍ البحث عن الغرفة…|ঘর খোঁজা হচ্ছে…|Procurando a sala…
# player: waiting for friends|# 名玩家：等待好友|# खिलाड़ी: दोस्तों का इंतज़ार|# jugador: esperando amigos|# joueur : en attente d'amis|# لاعب: بانتظار الأصدقاء|# জন: বন্ধুদের অপেক্ষা|# jogador: esperando amigos
# players|# 名玩家|# खिलाड़ी|# jugadores|# joueurs|# لاعبين|# জন খেলোয়াড়|# jogadores
no answer|没有回应|कोई जवाब नहीं|sin respuesta|pas de réponse|لا رد|কোনো সাড়া নেই|sem resposta
Could not reach the room servers|无法连接房间服务器|रूम सर्वर से संपर्क नहीं हुआ|No se pudo conectar al servidor|Serveurs de salon injoignables|تعذر الوصول إلى خوادم الغرف|রুম সার্ভারে পৌঁছানো গেল না|Não foi possível alcançar os servidores
A room code is 5 letters|房间代码是 5 个字母|कमरे का कोड 5 अक्षर का है|El código tiene 5 letras|Le code a 5 lettres|رمز الغرفة 5 أحرف|রুম কোড ৫ অক্ষরের|O código tem 5 letras
Lost the connection|连接已断开|कनेक्शन टूट गया|Se perdió la conexión|Connexion perdue|انقطع الاتصال|সংযোগ বিচ্ছিন্ন|Conexão perdida
No room with that code|没有这个代码的房间|इस कोड का कोई कमरा नहीं|No hay sala con ese código|Aucun salon avec ce code|لا توجد غرفة بهذا الرمز|এই কোডের কোনো ঘর নেই|Nenhuma sala com esse código
That room is full|房间已满|वह कमरा भरा है|Esa sala está llena|Ce salon est plein|الغرفة ممتلئة|ঘরটি ভর্তি|A sala está cheia
The host left|房主已离开|होस्ट चला गया|El anfitrión se fue|L'hôte est parti|غادر المضيف|হোস্ট চলে গেছে|O anfitrião saiu
Carving the cave…|正在开凿洞穴…|गुफा बन रही है…|Tallando la cueva…|Creusement de la grotte…|جارٍ نحت الكهف…|গুহা তৈরি হচ্ছে…|Escavando a caverna…
This needs WebGL 2.|需要 WebGL 2。|इसके लिए WebGL 2 चाहिए।|Necesita WebGL 2.|WebGL 2 requis.|يتطلب WebGL 2.|এর জন্য WebGL 2 দরকার।|Requer WebGL 2.
VIEW|视角|दृश्य|VISTA|VUE|منظر|দৃশ্য|VISÃO
HOOT|吼叫|हूट|GRITO|CRI|صيحة|ডাক|GRITO
hold JUMP to catch a wall or vine|按住跳抓住墙或藤蔓|दीवार या बेल पकड़ने को कूद दबाए रखें|mantén SALTO para agarrar pared o liana|maintenez SAUT pour saisir mur ou liane|اضغط قفز للإمساك بالجدار أو الكرمة|দেয়াল বা লতা ধরতে লাফ চেপে রাখুন|segure PULAR para agarrar parede ou cipó
tap JUMP just before the ground to bounce|落地前按跳弹跳缓冲|ज़मीन से ठीक पहले कूद दबाकर उछलें|pulsa SALTO justo antes del suelo para rebotar|appuyez sur SAUT juste avant le sol pour rebondir|اضغط قفز قبل الأرض مباشرة للارتداد|মাটিতে পড়ার ঠিক আগে লাফ চাপুন|toque PULAR logo antes do chão para quicar
Press USE to bandage yourself (slow), or get a friend to|按“用”给自己包扎（较慢），或让朋友帮忙|खुद पट्टी बाँधने को उपयोग दबाएँ (धीमा), या दोस्त से बँधवाएँ|Pulsa USAR para vendarte (lento), o pide a un amigo|Appuyez sur UTILISER pour vous panser (lent), ou demandez à un ami|اضغط استخدم لتضميد نفسك (ببطء)، أو اطلب من صديق|নিজে ব্যান্ডেজ করতে ব্যবহার চাপুন (ধীর), বা বন্ধুকে বলুন|Toque USAR para se enfaixar (lento), ou peça a um amigo
JUMP|跳|कूदें|SALTO|SAUT|قفز|লাফ|PULAR
DIVE|潜|गोता|BUCEO|PLONGER|غوص|ডুব|MERGULHO
ROPE|绳|रस्सी|CUERDA|CORDE|حبل|দড়ি|CORDA
RUN|跑|दौड़|CORRER|COURIR|جري|দৌড়|CORRER
PICK|拾|उठाएँ|COGER|PRENDRE|التقط|তুলুন|PEGAR
THROW|扔|फेंकें|LANZAR|LANCER|ارمِ|ছুড়ুন|JOGAR
USE|用|उपयोग|USAR|UTILISER|استخدم|ব্যবহার|USAR
DROP|丢|गिराएँ|SOLTAR|LÂCHER|أسقط|ফেলুন|LARGAR
GUIDE: ON|向导：开|गाइड: चालू|GUÍA: SÍ|GUIDE : OUI|المرشد: مفعّل|গাইড: চালু|GUIA: LIGADO
GUIDE: OFF|向导：关|गाइड: बंद|GUÍA: NO|GUIDE : NON|المرشد: متوقف|গাইড: বন্ধ|GUIA: DESLIGADO
FIND THE WAY DOWN|自己找路下去|नीचे का रास्ता खोजें|BUSCA EL CAMINO ABAJO|TROUVEZ LE CHEMIN|ابحث عن طريقك للأسفل|নিচে যাওয়ার পথ খুঁজুন|ACHE O CAMINHO
ACCOUNT|账户|खाता|CUENTA|COMPTE|الحساب|অ্যাকাউন্ট|CONTA
SIGN IN|登录|साइन इन|INICIAR SESIÓN|CONNEXION|تسجيل الدخول|সাইন ইন|ENTRAR
SIGN UP|注册|साइन अप|REGISTRARSE|S'INSCRIRE|إنشاء حساب|সাইন আপ|CADASTRAR
SIGN OUT|退出登录|साइन आउट|CERRAR SESIÓN|DÉCONNEXION|تسجيل الخروج|সাইন আউট|SAIR DA CONTA
PLAY WITHOUT AN ACCOUNT|不登录直接玩|बिना खाते के खेलें|JUGAR SIN CUENTA|JOUER SANS COMPTE|العب بدون حساب|অ্যাকাউন্ট ছাড়াই খেলুন|JOGAR SEM CONTA
Username|用户名|यूज़रनेम|Nombre de usuario|Pseudo|اسم المستخدم|ইউজারনেম|Nome de usuário
Password|密码|पासवर्ड|Contraseña|Mot de passe|كلمة المرور|পাসওয়ার্ড|Senha
Language|语言|भाषा|Idioma|Langue|اللغة|ভাষা|Idioma
Make up a name. Do not use your real one.|起个昵称，不要用真名。|कोई नया नाम रखें, असली नहीं।|Inventa un nombre. No uses el real.|Inventez un pseudo, pas votre vrai nom.|اختر اسماً مستعاراً وليس اسمك الحقيقي.|একটি বানানো নাম দিন, আসল নাম নয়।|Invente um nome. Não use o verdadeiro.
I have read the privacy page|我已阅读隐私说明|मैंने गोपनीयता पेज पढ़ लिया|He leído la página de privacidad|J'ai lu la page de confidentialité|قرأت صفحة الخصوصية|আমি গোপনীয়তা পাতা পড়েছি|Li a página de privacidade
Privacy|隐私|गोपनीयता|Privacidad|Confidentialité|الخصوصية|গোপনীয়তা|Privacidade
Signed in as|当前账户|साइन इन है:|Sesión de|Connecté :|مسجل باسم|সাইন ইন আছেন:|Conectado como
Your climb is saved to your account.|你的攀爬进度保存在账户中。|आपकी चढ़ाई खाते में सेव होती है।|Tu descenso se guarda en tu cuenta.|Votre descente est sauvegardée sur votre compte.|يُحفظ نزولك في حسابك.|আপনার অভিযান অ্যাকাউন্টে সেভ হয়।|Sua descida é salva na sua conta.
DELETE ACCOUNT|删除账户|खाता मिटाएँ|BORRAR CUENTA|SUPPRIMER LE COMPTE|حذف الحساب|অ্যাকাউন্ট মুছুন|EXCLUIR CONTA
PRESS AGAIN TO DELETE FOR GOOD|再按一次永久删除|हमेशा के लिए मिटाने को फिर दबाएँ|PULSA OTRA VEZ PARA BORRAR|APPUYEZ ENCORE POUR SUPPRIMER|اضغط مجدداً للحذف النهائي|চিরতরে মুছতে আবার চাপুন|APERTE DE NOVO PARA EXCLUIR
This deletes your account in all our games.|这会删除你在我们所有游戏中的账户。|इससे हमारे सभी खेलों का खाता मिट जाएगा।|Borra tu cuenta en todos nuestros juegos.|Cela supprime votre compte dans tous nos jeux.|يحذف حسابك من كل ألعابنا.|এতে আমাদের সব গেমের অ্যাকাউন্ট মুছে যাবে।|Isso exclui sua conta em todos os nossos jogos.
One moment…|请稍候…|एक पल…|Un momento…|Un instant…|لحظة…|এক মুহূর্ত…|Um momento…
Names are 3 to 16 letters, numbers or _|用户名为 3-16 个字母、数字或 _|नाम 3-16 अक्षर, अंक या _ हो|El nombre: 3 a 16 letras, números o _|Pseudo : 3 à 16 lettres, chiffres ou _|الاسم من 3 إلى 16 حرفاً أو رقماً أو _|নাম ৩-১৬ অক্ষর, সংখ্যা বা _|Nome: 3 a 16 letras, números ou _
That name is not allowed|该名称不可用|यह नाम मान्य नहीं|Ese nombre no está permitido|Ce pseudo n'est pas autorisé|هذا الاسم غير مسموح|এই নাম চলবে না|Esse nome não é permitido
Passwords need at least 6 characters|密码至少 6 位|पासवर्ड कम से कम 6 अक्षर का हो|La contraseña necesita 6 caracteres|Le mot de passe doit avoir 6 caractères|كلمة المرور 6 أحرف على الأقل|পাসওয়ার্ড অন্তত ৬ অক্ষরের|A senha precisa de 6 caracteres
Tick the privacy box first|请先勾选隐私说明|पहले गोपनीयता बॉक्स चुनें|Marca primero la casilla de privacidad|Cochez d'abord la case|ضع علامة على مربع الخصوصية أولاً|আগে গোপনীয়তার বাক্সে টিক দিন|Marque a caixa de privacidade
That name is taken|该名称已被使用|यह नाम लिया जा चुका है|Ese nombre ya existe|Ce pseudo est pris|هذا الاسم مستخدم|নামটি নেওয়া হয়ে গেছে|Esse nome já existe
Wrong name or password|用户名或密码错误|नाम या पासवर्ड गलत|Nombre o contraseña incorrectos|Pseudo ou mot de passe incorrect|الاسم أو كلمة المرور خطأ|নাম বা পাসওয়ার্ড ভুল|Nome ou senha incorretos
Wait a minute, then try again|请等一分钟再试|एक मिनट रुककर फिर कोशिश करें|Espera un minuto e inténtalo|Attendez une minute|انتظر دقيقة ثم حاول|এক মিনিট পর আবার চেষ্টা করুন|Espere um minuto e tente de novo
No internet connection|没有网络连接|इंटरनेट कनेक्शन नहीं|Sin conexión a internet|Pas de connexion internet|لا يوجد اتصال بالإنترنت|ইন্টারনেট সংযোগ নেই|Sem conexão com a internet
Something went wrong. Try again.|出错了，请重试。|कुछ गड़बड़ हुई। फिर कोशिश करें।|Algo falló. Inténtalo de nuevo.|Une erreur est survenue. Réessayez.|حدث خطأ. حاول مرة أخرى.|কিছু ভুল হয়েছে। আবার চেষ্টা করুন।|Algo deu errado. Tente de novo.
GLOW LAKE|荧光湖|चमकती झील|LAGO LUMINOSO|LAC LUISANT|البحيرة المتوهجة|দীপ্ত হ্রদ|LAGO LUMINOSO
FROZEN CATHEDRAL|冰封大教堂|जमा हुआ गिरजा|CATEDRAL HELADA|CATHÉDRALE GELÉE|الكاتدرائية المتجمدة|হিমায়িত গির্জা|CATEDRAL CONGELADA
CRYSTAL HALL|水晶大厅|क्रिस्टल महल|SALA DE CRISTAL|SALLE DE CRISTAL|قاعة البلور|স্ফটিক কক্ষ|SALÃO DE CRISTAL
MUSHROOM FOREST|蘑菇森林|मशरूम वन|BOSQUE DE SETAS|FORÊT DE CHAMPIGNONS|غابة الفطر|ছত্রাক বন|FLORESTA DE COGUMELOS
DROWNED RUINS|沉没遗迹|डूबे खंडहर|RUINAS HUNDIDAS|RUINES ENGLOUTIES|الأطلال الغارقة|ডুবন্ত ধ্বংসস্তূপ|RUÍNAS SUBMERSAS
CORAL GROTTO|珊瑚洞|मूँगा गुफा|GRUTA DE CORAL|GROTTE DE CORAIL|مغارة المرجان|প্রবাল গুহা|GRUTA DE CORAL
BONE LAKE|白骨湖|हड्डी झील|LAGO DE HUESOS|LAC DES OS|بحيرة العظام|হাড়ের হ্রদ|LAGO DOS OSSOS
ROOT GARDEN|树根花园|जड़ों का बाग|JARDÍN DE RAÍCES|JARDIN DES RACINES|حديقة الجذور|শিকড় বাগান|JARDIM DE RAÍZES
FLOWER MEADOW|鲜花草地|फूलों का मैदान|PRADO DE FLORES|PRÉ FLEURI|مرج الزهور|ফুলের মাঠ|CAMPO DE FLORES
GOLDEN HALL|黄金大厅|स्वर्ण महल|SALA DORADA|SALLE DORÉE|القاعة الذهبية|স্বর্ণ কক্ষ|SALÃO DOURADO
MIDNIGHT POOL|午夜水潭|आधी रात का कुंड|POZA DE MEDIANOCHE|BASSIN DE MINUIT|بركة منتصف الليل|মধ্যরাতের জলাশয়|LAGOA DA MEIA-NOITE
RED CANYON|红色峡谷|लाल घाटी|CAÑÓN ROJO|CANYON ROUGE|الوادي الأحمر|লাল গিরিখাত|CÂNION VERMELHO
MOSS ARCHES|苔藓拱门|काई के मेहराब|ARCOS DE MUSGO|ARCHES DE MOUSSE|أقواس الطحلب|শ্যাওলা খিলান|ARCOS DE MUSGO
BAMBOO SPRING|竹林泉|बाँस का झरना|MANANTIAL DE BAMBÚ|SOURCE DES BAMBOUS|ينبوع الخيزران|বাঁশঝর্ণা|FONTE DOS BAMBUS
SALT CAVES|盐洞|नमक की गुफाएँ|CUEVAS DE SAL|GROTTES DE SEL|كهوف الملح|লবণ গুহা|CAVERNAS DE SAL
JELLY LAGOON|水母潟湖|जेलीफ़िश लगून|LAGUNA DE MEDUSAS|LAGON DES MÉDUSES|بحيرة القناديل|জেলিফিশ উপহ্রদ|LAGOA DAS ÁGUAS-VIVAS
OLD MINE|废弃矿井|पुरानी खान|MINA VIEJA|VIEILLE MINE|المنجم القديم|পুরোনো খনি|MINA VELHA
SPIDER NEST|蜘蛛巢穴|मकड़ी का अड्डा|NIDO DE ARAÑAS|NID D'ARAIGNÉES|عش العناكب|মাকড়সার বাসা|NINHO DE ARANHAS
SUNSET STEPS|落日阶地|सूर्यास्त सीढ़ियाँ|GRADAS DEL OCASO|MARCHES DU COUCHANT|درجات الغروب|গোধূলির সিঁড়ি|DEGRAUS DO POENTE
EMERALD DEEP|翡翠深渊|पन्ना गहराई|ABISMO ESMERALDA|GOUFFRE D'ÉMERAUDE|أعماق الزمرد|পান্না গভীর|ABISMO ESMERALDA
ICE SHELF|冰架|बर्फ़ की पट्टी|PLATAFORMA DE HIELO|PLATEAU DE GLACE|رف الجليد|বরফ তাক|PLATAFORMA DE GELO
LAVA FORGE|熔岩熔炉|लावा भट्ठी|FORJA DE LAVA|FORGE DE LAVE|مصهر الحمم|লাভার কামারশালা|FORJA DE LAVA
MAGMA HALLS|岩浆大厅|मैग्मा महल|SALAS DE MAGMA|SALLES DE MAGMA|قاعات الصهارة|ম্যাগমা কক্ষ|SALÕES DE MAGMA
ASH CROSSING|灰烬渡口|राख का रास्ता|PASO DE CENIZA|PASSAGE DES CENDRES|معبر الرماد|ছাইয়ের পারাপার|TRAVESSIA DAS CINZAS
OBSIDIAN BRIDGE|黑曜石桥|ओब्सीडियन पुल|PUENTE DE OBSIDIANA|PONT D'OBSIDIENNE|جسر السبج|অবসিডিয়ান সেতু|PONTE DE OBSIDIANA
SPIKE PIT|尖刺深坑|काँटों का गड्ढा|FOSO DE PINCHOS|FOSSE AUX PICS|حفرة الأشواك|কাঁটার গর্ত|FOSSO DE ESPINHOS
BONE CHASM|白骨深渊|हड्डियों की खाई|SIMA DE HUESOS|GOUFFRE DES OS|هاوية العظام|হাড়ের খাদ|ABISMO DOS OSSOS
WEB ABYSS|蛛网深渊|जाले की खाई|ABISMO DE TELARAÑAS|ABÎME DES TOILES|هاوية الشباك|জালের অতল|ABISMO DAS TEIAS
STEPPING ISLES|踏脚小岛|पत्थर के टापू|ISLAS DE PASO|ÎLOTS DE GUÉ|جزر العبور|ধাপের দ্বীপ|ILHAS DE PASSAGEM
FUNGUS ISLES|菌菇群岛|फफूंद टापू|ISLAS FÚNGICAS|ÎLES AUX CHAMPIGNONS|جزر الفطريات|ছত্রাক দ্বীপ|ILHAS DE FUNGOS
LANTERN RIVER|灯笼河|लालटेन नदी|RÍO DE FAROLES|RIVIÈRE AUX LANTERNES|نهر الفوانيس|লণ্ঠন নদী|RIO DAS LANTERNAS
ROSE RIVER|玫瑰河|गुलाबी नदी|RÍO ROSA|RIVIÈRE ROSE|النهر الوردي|গোলাপি নদী|RIO ROSA
`;
const table = new Map(), patterns = [];
for (const line of TEXT.split('\n')) {
  if (!line) continue; const cells = line.split('|'); const key = cells[0].toLowerCase();
  if (/[#@]/.test(key)) patterns.push({ re: new RegExp('^' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/#/g, '(\\d+)').replace(/@/g, '(.+)') + '$', 'i'), marks: key.match(/[#@]/g), cells });
  else table.set(key, cells);
}
let lang = 'en';
const column = () => Math.max(0, LANGS.findIndex(l => l[0] === lang));
/* one piece of English into the chosen language; anything unknown (names, codes) is left as it is */
function one(text) {
  const at = column(), cells = table.get(text.toLowerCase());
  if (cells) return cells[at] || text;
  for (const p of patterns) {
    const m = p.re.exec(text); if (!m) continue;
    let n = 1; const got = p.marks.map(mark => ({ mark, value: m[n++] })), out = p.cells[at];
    return out.replace(/[#@]/g, mark => { const k = got.findIndex(g => g.mark === mark); if (k < 0) return mark; const g = got.splice(k, 1)[0]; return mark === '@' ? tr(g.value) : g.value; });
  }
  return null;
}
function tr(source) {
  if (lang === 'en' || !source) return source;
  const lead = source.match(/^\s*/)[0], text = source.trim(), tail = source.slice(lead.length + text.length); if (!text) return source;
  let out = one(text);
  if (out === null && /\s·\s|^·\s|\s·$/.test(text)) out = text.split(/\s*·\s*/).map(part => (part ? (one(part) === null ? part : one(part)) : part)).join(' · ').trim();
  return lead + (out === null ? text : out) + tail;
}

/* watch the page and translate whatever turns up in it */
function node(n) {
  if (n.nodeType === 3) {
    if (n.parentElement && n.parentElement.closest('[translate="no"], script, style')) return;
    if (n.nodeValue !== n.__out) n.__en = n.nodeValue;
    const out = tr(n.__en); n.__out = out; if (out !== n.nodeValue) n.nodeValue = out;
  } else if (n.nodeType === 1) {
    if (n.placeholder !== undefined && n.placeholder !== '') { if (n.__ph === undefined) n.__ph = n.placeholder; n.placeholder = tr(n.__ph); }
    for (const c of n.childNodes) node(c);
  }
}
function set(to, quiet) {
  lang = LANGS.some(l => l[0] === to) ? to : 'en';
  if (!quiet) try { root.localStorage.setItem('deep_lang', lang); } catch (e) { /* not kept */ }          /* (only a choice you made is kept) */
  if (root.document) { root.document.documentElement.lang = lang; node(root.document.body); }
}
function start() {
  let saved = null; try { saved = root.localStorage.getItem('deep_lang'); } catch (e) { /* none */ }
  const guess = ((root.navigator && root.navigator.language) || 'en').slice(0, 2).toLowerCase();
  new root.MutationObserver(list => { for (const m of list) { if (m.type === 'characterData') node(m.target); else if (m.type === 'attributes') node(m.target); else for (const n of m.addedNodes) node(n); } }).observe(root.document.body, { childList: true, characterData: true, subtree: true });
  set(saved || (LANGS.some(l => l[0] === guess) ? guess : 'en'), !saved);
}
const I18n = { LANGS, tr, set, start, table, patterns, get lang() { return lang; }, get chosen() { try { return !!root.localStorage.getItem('deep_lang'); } catch (e) { return false; } } };
if (typeof module !== 'undefined' && module.exports) module.exports = I18n; else root.DeepI18n = I18n;
})(this);
