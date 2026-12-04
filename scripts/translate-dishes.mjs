/**
 * 菜品名 / 描述 / 材料的四语言补充（ko, de, fr, es）
 *
 * 原则：
 *  - 菜名逐条写，不用机翻硬套（"国産"→"국산/heimisch/du pays/nacional"）
 *  - 专有名词（清酒、威士忌、酒庄、茶）保留拉丁原名，只把修饰语译出来
 *  - 描述只写确实成立的一句，宁缺毋滥；没有把握的就不写（前端会自动隐藏）
 *
 * 用法：node scripts/translate-dishes.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const FILE = path.join(ROOT, 'src', 'data', 'menu.json');
const LANGS = ['ko', 'de', 'fr', 'es'];

/** 菜名：id → [ko, de, fr, es] */
const NAMES = {
  'lunch-set-1': ['대표 간장 새우 완탕면 세트', 'Spezialität: Wantan-Nudelsuppe mit Garnelen, Sojasoße — Menü', 'Spécialité : nouilles wonton aux crevettes, sauce soja — menu', 'Especialidad: fideos wonton con gambas en salsa de soja — menú'],
  'lunch-set-2': ['대표 소금 새우 완탕면 세트', 'Spezialität: Wantan-Nudelsuppe mit Garnelen, Salz — Menü', 'Spécialité : nouilles wonton aux crevettes, sel — menu', 'Especialidad: fideos wonton con gambas a la sal — menú'],
  'lunch-set-3': ['국산 돼지 삼겹조림 국수 세트', 'Menü: Nudelsuppe mit geschmortem Schweinebauch', 'Menu : nouilles et porc braisé', 'Menú: fideos con panceta de cerdo estofada'],
  'lunch-set-4': ['홍콩 전통 소고기 갈비 국수 세트', 'Menü: Nudelsuppe mit Rinderbrust nach Hongkong-Art', 'Menu : nouilles et poitrine de bœuf à la hongkongaise', 'Menú: fideos con falda de ternera al estilo de Hong Kong'],
  'lunch-set-5': ['탄탄면 세트', 'Tantanmen-Menü', 'Menu tantanmen', 'Menú tantanmen'],
  'lunch-set-mushi-tori': ['찐 닭고기 국수 세트', 'Menü: Nudelsuppe mit gedämpftem Huhn', 'Menu : nouilles au poulet vapeur', 'Menú: fideos con pollo al vapor'],
  'lunch-set-kakuni-gohan': ['국산 명품돼지 삼겹조림 덮밥 세트', 'Menü: geschmorter Schweinebauch auf Reis', 'Menu : porc braisé sur riz', 'Menú: panceta estofada con arroz'],
  'lunch-set-gyu-bara-gohan': ['홍콩 전통 소고기 갈비 덮밥 세트', 'Menü: Rinderbrust nach Hongkong-Art auf Reis', 'Menu : bœuf hongkongais sur riz', 'Menú: falda de ternera al estilo de Hong Kong con arroz'],
  'tea-party-premium': ['만요켄 딤섬 연회', 'Manyoken Dim-Sum-Bankett', 'Banquet de dim sum Manyoken', 'Banquete de dim sum Manyoken'],

  'ebi-mushi': ['새우 찐 교자', 'Gedämpfte Teigtaschen mit Garnele', 'Raviolis vapeur aux crevettes', 'Empanadillas al vapor de gambas'],
  'buta-ebi-shumai': ['돼지고기 새우 슈마이', 'Shumai mit Schweinefleisch und Garnele', 'Shumai au porc et aux crevettes', 'Shumai de cerdo y gambas'],
  'kani-mushi': ['게 찐 교자', 'Gedämpfte Teigtaschen mit Krabbenfleisch', 'Raviolis vapeur au crabe', 'Empanadillas al vapor de cangrejo'],
  shoronpo: ['국산 명품돼지 샤오롱바오', 'Xiao-Long-Bao vom heimischen Markenschwein', 'Xiao Long Bao au porc de race locale', 'Xiao Long Bao de cerdo nacional'],
  'fukahire-shoronpo': ['상어지느러미 샤오롱바오', 'Xiao-Long-Bao mit Haifischflosse', 'Xiao Long Bao à l’aileron de requin', 'Xiao Long Bao con aleta de tiburón'],
  'char-siu-man': ['차슈 만두', 'Char-Siu-Bao (Brötchen mit Schweinefleisch)', 'Bao au porc laqué', 'Bao de cerdo asado'],
  spareribs: ['갈비 뼈 콩고추 찜', 'Rippchen gedämpft mit fermentierten Bohnen', 'Travers de porc vapeur aux haricots fermentés', 'Costillas al vapor con alubias fermentadas'],
  'yakusho-mushi': ['새우·돼지 약선 찜', 'Gedämpftes mit Garnele, Schweinefleisch und Kräutern', 'Vapeur de crevettes et porc aux herbes médicinales', 'Vapor de gambas y cerdo con hierbas medicinales'],
  chimaki: ['연잎 찹쌀 쪼개기', 'Klebreis im Lotusblatt gedämpft', 'Riz gluant vapeur en feuille de lotus', 'Arroz glutinoso al vapor en hoja de loto'],
  'nira-ebi-mushi': ['부추 새우 찐 교자', 'Gedämpfte Teigtaschen mit Garnele und Schnittlauch', 'Raviolis vapeur aux crevettes et ciboule', 'Empanadillas al vapor de gambas y cebollino'],
  'daikon-mochi': ['무 케이크', 'Rettichkuchen (Daikon-Mochi)', 'Gâteau de daikon', 'Pastel de rábano (daikon)'],
  'yaki-gyoza': ['군 부추 새우 교자', 'Gebratene Teigtaschen mit Garnele und Schnittlauch', 'Raviolis poêlés aux crevettes et ciboule', 'Empanadillas a la plancha de gambas y cebollino'],
  'age-gyoza': ['튀긴 교자', 'Frittierte Teigtaschen', 'Raviolis frits', 'Empanadillas fritas'],
  'ebi-age-harumaki': ['새우 두부껍질 봄롤', 'Frittierte Frühlingsrollen mit Garnele im Yuba-Teig', 'Rouleaux de printemps frits aux crevettes et yuba', 'Rollitos de primavera fritos con gambas y yuba'],
  'ebi-puri-harumaki': ['쫀득 새우 봄롤', 'Knackige Frühlingsrollen mit Garnele', 'Rouleaux croustillants aux crevettes', 'Rollitos crujientes de gambas'],
  'ensui-gyoza': ['오색 찹쌀 경단 튀김', 'Frittierte Klebreisbällchen mit fünf Zutaten', 'Boulettes de riz gluant frites aux cinq ingrédients', 'Bolitas de arroz glutinoso fritas con cinco ingredientes'],
  harumaki: ['오색 봄롤', 'Frühlingsrollen mit fünf Zutaten', 'Rouleaux de printemps aux cinq ingrédients', 'Rollitos de primavera de cinco ingredientes'],
  'age-wonton': ['대표 튀김 완탕', 'Spezialität: frittierte Wantans', 'Spécialité : wontons frits', 'Especialidad: wontones fritos'],

  'wantan-men-shoyu': ['대표 간장 새우 완탕면', 'Spezialität: Wantan-Nudelsuppe mit Garnelen, Sojasoße', 'Spécialité : nouilles wonton aux crevettes, sauce soja', 'Especialidad: fideos wonton con gambas en salsa de soja'],
  'wantan-men-shio': ['대표 소금 새우 완탕면', 'Spezialität: Wantan-Nudelsuppe mit Garnelen, Salz', 'Spécialité : nouilles wonton aux crevettes, sel', 'Especialidad: fideos wonton con gambas a la sal'],
  'buta-kakuni-men': ['국산 돼지 삼겹조림 국수', 'Nudelsuppe mit geschmortem Schweinebauch', 'Nouilles au porc braisé', 'Fideos con panceta de cerdo estofada'],
  'gyu-bara-men': ['홍콩 전통 소고기 갈비 국수', 'Nudelsuppe mit Rinderbrust nach Hongkong-Art', 'Nouilles à la poitrine de bœuf hongkongaise', 'Fideos con falda de ternera al estilo de Hong Kong'],
  'tantan-men': ['만요켄 탄탄면', 'Manyoken-Tantanmen', 'Tantanmen Manyoken', 'Tantanmen Manyoken'],
  'men-mushi-tori': ['찐 닭고기 국수', 'Nudelsuppe mit gedämpftem Huhn', 'Nouilles au poulet vapeur', 'Fideos con pollo al vapor'],
  'wantan-soup': ['대표 완탕 수프', 'Spezialität: Wantan-Suppe', 'Spécialité : soupe de wontons', 'Especialidad: sopa de wontones'],

  'gyu-bara-gohan': ['홍콩 전통 소고기 갈비 덮밥', 'Rinderbrust nach Hongkong-Art auf Reis', 'Poitrine de bœuf hongkongaise sur riz', 'Falda de ternera al estilo de Hong Kong con arroz'],
  'chashu-chahan': ['차슈 볶음밥', 'Gebratener Reis mit Char-Siu', 'Riz sauté au porc laqué', 'Arroz frito con cerdo asado'],
  'kaisen-chahan': ['해물 볶음밥', 'Gebratener Reis mit Meeresfrüchten', 'Riz sauté aux fruits de mer', 'Arroz frito con marisco'],
  'kaisen-okayu': ['해물 죽', 'Reisbrei mit Meeresfrüchten', 'Congee aux fruits de mer', 'Congee de marisco'],
  'buta-okayu': ['국산 명품돼지 피단 죽', 'Reisbrei mit Markenschwein und Tausendjährigem Ei', 'Congee au porc et à l’œuf de cent ans', 'Congee de cerdo con huevo centenario'],

  zensai: ['전채 모둠', 'Vorspeisenplatte', 'Assiette d’entrées', 'Surtido de entrantes'],
  'mushi-tori': ['찐 닭고기 냉채', 'Gedämpftes Huhn, kalt serviert', 'Poulet vapeur en salade froide', 'Pollo al vapor en ensalada fría'],
  shisentori: ['닭고기와 채소 사천식', 'Huhn mit buntem Gemüse nach Sichuan-Art', 'Poulet et légumes à la sichuanaise', 'Pollo y verduras al estilo de Sichuan'],
  piitan: ['피단', 'Tausendjähriges Ei', 'Œuf de cent ans', 'Huevo centenario'],
  chashu: ['수제 차슈', 'Hausgemachtes Char-Siu', 'Porc laqué maison', 'Cerdo asado casero'],
  zasai: ['자차이 (절임 채소)', 'Zasai (eingelegtes Gemüse)', 'Zasai (légumes marinés)', 'Zasai (verduras encurtidas)'],
  kurage: ['해파리 냉채', 'Quallensalat, knackig', 'Salade de méduse croquante', 'Ensalada de medusa crujiente'],
  buroxtukori: ['브로콜리 게살 소스', 'Brokkoli mit Krabbenfleischsauce', 'Brocoli à la sauce de crabe', 'Brócoli con salsa de cangrejo'],
  yasai: ['제철 중국 채소 볶음', 'Gebratenes Saisongemüse nach chinesischer Art', 'Légumes de saison sautés à la chinoise', 'Verduras de temporada salteadas al estilo chino'],
  ikaitame: ['오징어 채소 매운 볶음', 'Scharf gebratener Tintenfisch mit Gemüse', 'Encornet sauté épicé aux légumes', 'Calamar salteado picante con verduras'],
  'xo-sauce': ['해물 XO소스 볶음', 'Meeresfrüchte in XO-Sauce', 'Fruits de mer à la sauce XO', 'Marisco en salsa XO'],
  mayunezu: ['새우 레몬 마요', 'Garnelen in Zitronen-Mayonnaise', 'Crevettes à la mayonnaise au citron', 'Gambas con mahonesa de limón'],
  ebichiri: ['새우 칠리 소스', 'Garnelen in Chili-Sauce', 'Crevettes à la sauce chili', 'Gambas en salsa de chile'],
  'ebi-tamago': ['새우 계란 볶음', 'Gebratene Garnelen mit Ei', 'Crevettes sautées aux œufs', 'Gambas salteadas con huevo'],
  'gyu-bara': ['홍콩 전통 소고기 갈비', 'Rinderbrust nach Hongkong-Art', 'Poitrine de bœuf hongkongaise', 'Falda de ternera al estilo de Hong Kong'],
  wagyu: ['와규와 채소 굴소스 볶음', 'Wagyu mit Gemüse in Austernsauce', 'Wagyu et légumes à la sauce d’huître', 'Wagyu y verduras en salsa de ostra'],
  'gyu-kosho': ['소고기 흑후추 볶음', 'Rindfleisch mit schwarzem Pfeffer', 'Bœuf sauté au poivre noir', 'Ternera salteada con pimienta negra'],
  'buta-kakuni': ['국산 돼지 삼겹조림', 'Geschmorter Schweinebauch, heimische Rasse', 'Porc braisé de race locale', 'Panceta de cerdo nacional estofada'],
  zubuta: ['국산 명품 돼지 탕수육', 'Süß-saures Schweinefleisch, heimische Rasse', 'Porc aigre-doux de race locale', 'Cerdo agridulce de raza nacional'],
  fukahire: ['왕 상어지느러미 통조림', 'Große Haifischflosse, ganz geschmort', 'Grand aileron de requin braisé', 'Aleta de tiburón entera estofada'],
  awabi: ['전복 버섯 조림', 'Geschmorte Abalone mit Pilzen', 'Ormeau braisé aux champignons', 'Abulón estofado con setas'],
  fukahiresuupu: ['상어지느러미 수프 (1인분)', 'Haifischflossensuppe (pro Person)', 'Soupe d’aileron de requin (par personne)', 'Sopa de aleta de tiburón (por persona)'],
  umisuupu: ['해물 수프', 'Meeresfrüchtesuppe', 'Soupe de fruits de mer', 'Sopa de marisco'],
  menma: ['최상급 죽순 조림', 'Premium-Menma (Bambussprossen)', 'Menma premium (pousses de bambou)', 'Menma premium (brotes de bambú)'],
  'mabo-tofu': ['왕 셰프의 마파두부', 'Mapo-Tofu nach Art von Herrn Wang', 'Mapo tofu de M. Wang', 'Mapo tofu de Wang'],
  'ebi-yasai-shisen': ['새우와 채소 사천풍', 'Garnelen mit Gemüse nach Sichuan-Art', 'Crevettes et légumes à la sichuanaise', 'Gambas y verduras al estilo de Sichuan'],

  'wa-course': ['【와】코스', 'Menü »Wa«', 'Menu « Wa »', 'Menú « Wa »'],
  'shin-course': ['【진】코스', 'Menü »Shin«', 'Menu « Shin »', 'Menú « Shin »'],
  'hana-course': ['【화】코스', 'Menü »Hana«', 'Menu « Hana »', 'Menú « Hana »'],

  'annin-tofu': ['집에서 만든 부드러운 안닌두부', 'Hausgemachter Mandelpudding', 'Pudding aux amandes maison', 'Pudín de almendras casero'],
  'mango-pudding': ['과육 들어간 망고 푸딩', 'Mangopudding mit Fruchtstücken', 'Pudding à la mangue avec morceaux', 'Pudín de mango con trozos de fruta'],
  coconut: ['코코넛 밀크 타피오카', 'Kokosmilch mit Tapioka', 'Lait de coco au tapioca', 'Leche de coco con tapioca'],
  'goma-dango': ['흑임자 앙금 참깨 경단', 'Sesambällchen mit schwarzer Sesamfüllung', 'Boulettes de sésame fourrées', 'Bolitas de sésamo rellenas'],
  'custard-man': ['튀김 커스터드 만두', 'Frittierte Custard-Brötchen', 'Brioches frites à la crème', 'Bollos fritos de crema'],

  oolong: ['우롱차', 'Oolong-Tee', 'Thé oolong', 'Té oolong'],
  'green-tea': ['녹차', 'Grüner Tee', 'Thé vert', 'Té verde'],
  'jasmine-cold': ['자가제 냉 자스민차', 'Hausgemachter kalter Jasmintee', 'Thé au jasmin glacé maison', 'Té de jazmín frío casero'],
  'ginger-ale': ['진저에일', 'Ginger Ale', 'Ginger ale', 'Ginger ale'],
  cola: ['콜라', 'Cola', 'Cola', 'Cola'],
  'orange-juice': ['오렌지 주스', 'Orangensaft', 'Jus d’orange', 'Zumo de naranja'],

  'premium-malts': ['프리미엄 몰츠 향기 에일 생중', 'The Premium Malts Aroma Ale, frisch gezapft', 'The Premium Malts Aroma Ale, pression', 'The Premium Malts Aroma Ale, de barril'],
  tsingtao: ['칭다오 맥주', 'Tsingtao-Bier', 'Bière Tsingtao', 'Cerveza Tsingtao'],
  'all-free': ['올프리 (무알코올)', 'All-Free (alkoholfrei)', 'All-Free (sans alcool)', 'All-Free (sin alcohol)'],

  'lemon-sour': ['레몬 사워', 'Zitronen-Sour', 'Sour au citron', 'Sour de limón'],
  'mega-lemon-sour': ['메가 레몬 사워', 'Mega-Zitronen-Sour', 'Mega sour au citron', 'Mega sour de limón'],
  'tomato-sour': ['토마토 사워', 'Tomaten-Sour', 'Sour à la tomate', 'Sour de tomate'],
  'kyoho-sour': ['거봉 사워', 'Kyoho-Trauben-Sour', 'Sour au raisin Kyoho', 'Sour de uva Kyoho'],
  'oolong-hi': ['우롱하이', 'Oolong-Highball', 'Highball au oolong', 'Highball de oolong'],
  'green-tea-hi': ['녹차하이', 'Grüntee-Highball', 'Highball au thé vert', 'Highball de té verde'],
  'shekwasha-sour': ['시크와사 사워', 'Shikwasa-Sour', 'Sour au shikwasa', 'Sour de shikwasa'],
  'jasmine-soda': ['자스민 소다', 'Jasmin-Soda', 'Soda au jasmin', 'Soda de jazmín'],
  'jasmine-hi': ['자가제 자스민차 하이', 'Hausgemachter Jasmintee-Highball', 'Highball au jasmin maison', 'Highball de jazmín casero'],
  'sui-gin-soda': ['스이 진 소다', 'Sui Gin Soda', 'Sui Gin Soda', 'Sui Gin Soda'],

  'kaku-highball': ['가쿠 하이볼', 'Kaku-Highball', 'Highball Kaku', 'Highball Kaku'],
  'mega-kaku-highball': ['메가 가쿠 하이볼', 'Mega-Kaku-Highball', 'Mega highball Kaku', 'Mega highball Kaku'],
  'jim-beam-highball': ['짐빔 하이볼', 'Jim-Beam-Highball', 'Highball Jim Beam', 'Highball Jim Beam'],
  'chita-highball': ['치타 향 하이볼', 'Chita-Highball', 'Highball Chita', 'Highball Chita'],
  'ao-highball': ['아오 하이볼', 'Ao-Highball', 'Highball Ao', 'Highball Ao'],
  'hakushu-highball': ['하쿠슈 하이볼', 'Hakushu-Highball', 'Highball Hakushu', 'Highball Hakushu'],
  'yamazaki-highball': ['야마자키 하이볼', 'Yamazaki-Highball', 'Highball Yamazaki', 'Highball Yamazaki'],
  'hibiki-highball': ['히비키 하이볼', 'Hibiki-Highball', 'Highball Hibiki', 'Highball Hibiki'],

  'daiso-shochu': ['오스미 (보리·고구마)', 'Osumi (Gerste / Süßkartoffel)', 'Osumi (orge / patate douce)', 'Osumi (cebada / boniato)'],
  'ichiryu-no-mugi': ['이치류노무기 (보리)', 'Ichiryu no Mugi (Gerste)', 'Ichiryu no Mugi (orge)', 'Ichiryu no Mugi (cebada)'],
  'kuro-kirishima': ['구로키리시마 (고구마)', 'Kuro-Kirishima (Süßkartoffel)', 'Kuro-Kirishima (patate douce)', 'Kuro-Kirishima (boniato)'],
  'tominoho-zan': ['토미노호잔 (고구마)', 'Tominoho-zan (Süßkartoffel)', 'Tominoho-zan (patate douce)', 'Tominoho-zan (boniato)'],

  yoshinogawa: ['요시노가와 준마이', 'Yoshinogawa, trocken', 'Yoshinogawa, sec', 'Yoshinogawa, seco'],
  urasaka: ['우라사카 준마이', 'Urasaka Junmai', 'Urasaka Junmai', 'Urasaka Junmai'],
  kokuryu: ['고쿠류 준마이긴조', 'Kokuryu Junmai Ginjo', 'Kokuryu Junmai Ginjo', 'Kokuryu Junmai Ginjo'],
  hakkaisan: ['핫카이산 다이긴조', 'Hakkaisan Daiginjo', 'Hakkaisan Daiginjo', 'Hakkaisan Daiginjo'],

  'hakushu-bottle': ['하쿠슈 (병)', 'Hakushu (Flasche)', 'Hakushu (bouteille)', 'Hakushu (botella)'],
  'yamazaki-bottle': ['야마자키 (병)', 'Yamazaki (Flasche)', 'Yamazaki (bouteille)', 'Yamazaki (botella)'],
  'hibiki-bottle': ['히비키 (병)', 'Hibiki (Flasche)', 'Hibiki (bouteille)', 'Hibiki (botella)'],

  'chivas-nara': ['시바스 미즈나라 12년', 'Chivas Mizunara 12 Jahre', 'Chivas Mizunara 12 ans', 'Chivas Mizunara 12 años'],
  'iw-barrel': ['IW 하퍼 12년', 'IW Harper 12 Jahre', 'IW Harper 12 ans', 'IW Harper 12 años'],
  'macallan-dc': ['맥캘란 더블캐스크 12년', 'Macallan Double Cask 12 Jahre', 'Macallan Double Cask 12 ans', 'Macallan Double Cask 12 años'],
  ballantines: ['발렌타인', 'Ballantine’s', 'Ballantine’s', 'Ballantine’s'],

  'nanko-umeshu': ['기슈산 난코 우메슈', 'Nanko-Umeshu aus Kishu', 'Umeshu Nanko de Kishu', 'Umeshu Nanko de Kishu'],
  'yamazaki-umeshu': ['야마자키 증류소 저장 우메슈', 'Umeshu aus dem Yamazaki-Lager', 'Umeshu vieilli à Yamazaki', 'Umeshu envejecido en Yamazaki'],

  'guyue-5yr': ['구웨룽산 5년', 'Guyuelongshan, 5 Jahre', 'Guyuelongshan, 5 ans', 'Guyuelongshan, 5 años'],
  'guyue-8yr': ['구웨룽산 8년', 'Guyuelongshan, 8 Jahre', 'Guyuelongshan, 8 ans', 'Guyuelongshan, 8 años'],
  'guyue-10yr': ['구웨룽산 10년', 'Guyuelongshan, 10 Jahre', 'Guyuelongshan, 10 ans', 'Guyuelongshan, 10 años'],
  'guyue-chenglong': ['구웨룽산 청룡', 'Guyuelongshan Chenglong', 'Guyuelongshan Chenglong', 'Guyuelongshan Chenglong'],
  'tangsong-shaofeng': ['당송 소봉 청호화조 10년', 'Tangsong Shaofeng, Huadiao 10 Jahre', 'Tangsong Shaofeng, Huadiao 10 ans', 'Tangsong Shaofeng, Huadiao 10 años'],

  'mingjiang-baijiu': ['명장 사천 백주 45도', 'Mingjiang Sichuan-Baijiu, 45 %', 'Baijiu Mingjiang du Sichuan, 45 %', 'Baijiu Mingjiang de Sichuan, 45 %'],
  'gujing-gongjiu': ['구정공주 (용병) 38도', 'Gujing Gongjiu (Drachenflasche), 38 %', 'Gujing Gongjiu (bouteille dragon), 38 %', 'Gujing Gongjiu (botella dragón), 38 %'],
  'site-baijiu': ['쓰터주 52도', 'Site-Baijiu, 52 %', 'Baijiu Site, 52 %', 'Baijiu Site, 52 %'],

  'bourgogne-pinot': ['부샤르 페르 에 피스 부르고뉴 피노누아', 'Bouchard Père & Fils, Bourgogne Pinot Noir', 'Bouchard Père & Fils, Bourgogne Pinot Noir', 'Bouchard Père & Fils, Bourgogne Pinot Noir'],
  'bordeaux-blanc': ['비냐 라 로사 파비용 뒤 라크 보르도 화이트', 'Viña La Rosa, Pavillon du Lac, Bordeaux Blanc', 'Viña La Rosa, Pavillon du Lac, Bordeaux blanc', 'Viña La Rosa, Pavillon du Lac, Bordeaux blanco'],
  'chablis-william': ['윌리엄 페브르 샤블리', 'William Fèvre, Chablis', 'William Fèvre, Chablis', 'William Fèvre, Chablis'],
  'chablis-premier': ['샤블리 프르미에 크뤼', 'Chablis Premier Cru', 'Chablis Premier Cru', 'Chablis Premier Cru'],
  'house-red': ['하우스 와인 (레드)', 'Hauswein, rot', 'Vin de la maison, rouge', 'Vino de la casa, tinto'],
  'house-white': ['하우스 와인 (화이트)', 'Hauswein, weiß', 'Vin de la maison, blanc', 'Vino de la casa, blanco'],
  'anjou-brut': ['앙주에르 브뤼트', 'Anjouères Brut', 'Anjouères Brut', 'Anjouères Brut'],
  'laurent-perrier': ['로랑 페리에 라 퀴베', 'Laurent-Perrier, La Cuvée', 'Laurent-Perrier, La Cuvée', 'Laurent-Perrier, La Cuvée'],
  'veuve-cliquot': ['뵈브 클리코 옐로 라벨', 'Veuve Clicquot, Yellow Label', 'Veuve Clicquot, Yellow Label', 'Veuve Clicquot, Yellow Label'],
  'red-cabernet-chile': ['비냐 라 로사 시엔 이 세로 카베르네 (칠레)', 'Viña La Rosa, Cien y Cerro, Cabernet (Chile)', 'Viña La Rosa, Cien y Cerro, Cabernet (Chili)', 'Viña La Rosa, Cien y Cerro, Cabernet (Chile)'],
  'bordeaux-rouge': ['도멘 바롱 드 도트시르스트 파비용', 'Domaine Barons de Rothschild, Pavillon', 'Domaine Barons de Rothschild, Pavillon', 'Domaine Barons de Rothschild, Pavillon'],

  tieguanyin: ['철관음', 'Tieguanyin', 'Tieguanyin', 'Tieguanyin'],
  'wuyi-rock': ['우이 암차', 'Wuyi-Felsentee', 'Thé des rochers Wuyi', 'Té de roca Wuyi'],
  'zhengshan-xiaozhong': ['정산소종', 'Zhengshan Xiaozhong', 'Zhengshan Xiaozhong', 'Zhengshan Xiaozhong'],
  'rose-tea': ['장미차', 'Rosentee', 'Thé à la rose', 'Té de rosa'],
  'bitong-lu-cha': ['비통 녹차', 'Bitong-Grüntee', 'Thé vert Bitong', 'Té verde Bitong'],
  chrysanthemum: ['국화차', 'Chrysanthementee', 'Thé au chrysanthème', 'Té de crisantemo'],
};

/** 描述：只给确实需要解释的品（其余保持空，前端不显示） */
const DESCS = {
  'lunch-set-1': ['점심 한정. 주먹밥 같은 짜임새로 국수·딤섬 2종·디저트까지 나옵니다.', 'Mittagsmenü: Nudeln, zwei Dim Sum und ein Dessert.', 'Menu du midi : nouilles, deux dim sum et un dessert.', 'Menú del mediodía: fideos, dos dim sum y postre.'],
  'lunch-set-2': ['점심 한정. 국수·딤섬 2종·디저트까지.', 'Mittagsmenü: Nudeln, zwei Dim Sum und ein Dessert.', 'Menu du midi : nouilles, deux dim sum et un dessert.', 'Menú del mediodía: fideos, dos dim sum y postre.'],
  'lunch-set-3': ['국산 돼지 삼겹을 푹 조려 국수에 올렸습니다.', 'Nudeln mit lange geschmortem Schweinebauch.', 'Nouilles au porc longuement braisé.', 'Fideos con panceta estofada a fuego lento.'],
  'lunch-set-4': ['홍콩식으로 조린 소고기 갈비를 곁들인 국수.', 'Nudeln mit Rinderbrust nach Hongkong-Art.', 'Nouilles et poitrine de bœuf hongkongaise.', 'Fideos con falda de ternera al estilo de Hong Kong.'],
  'lunch-set-5': ['고소한 참깨와 향신료의 탄탄면 세트.', 'Tantanmen mit Sesam und Gewürzen.', 'Tantanmen au sésame et aux épices.', 'Tantanmen de sésamo y especias.'],
  'lunch-set-mushi-tori': ['찐 닭고기 국수 세트', 'Menü: Nudelsuppe mit gedämpftem Huhn', 'Menu : nouilles au poulet vapeur', 'Menú: fideos con pollo al vapor'],
  'lunch-set-kakuni-gohan': ['국산 명품돼지 삼겹조림 덮밥 세트', 'Menü: geschmorter Schweinebauch auf Reis', 'Menu : porc braisé sur riz', 'Menú: panceta estofada con arroz'],
  'lunch-set-gyu-bara-gohan': ['홍콩 전통 소고기 갈비 덮밥 세트', 'Menü: Rinderbrust nach Hongkong-Art auf Reis', 'Menu : bœuf hongkongais sur riz', 'Menú: falda de ternera al estilo de Hong Kong con arroz'],
  'tea-party-premium': ['딤섬 5종에 디저트까지. 평일 제공.', 'Fünf Dim Sum mit Dessert, werktags.', 'Cinq dim sum avec dessert, en semaine.', 'Cinco dim sum con postre, entre semana.'],
  'wantan-men-shoyu': ['새우 완탕을 넣은 간장 베이스 국수.', 'Wantans mit Garnele in Sojabrühe.', 'Wontons aux crevettes en bouillon de soja.', 'Wontones de gambas en caldo de soja.'],
  'wantan-men-shio': ['새우 완탕을 넣은 소금 베이스 국수.', 'Wantans mit Garnele in Salzbrühe.', 'Wontons aux crevettes en bouillon salé.', 'Wontones de gambas en caldo de sal.'],
  'buta-kakuni-men': ['국산 돼지 삼겹 조림을 올린 국수.', 'Nudeln mit geschmortem Schweinebauch.', 'Nouilles au porc braisé.', 'Fideos con panceta estofada.'],
  'gyu-bara-men': ['홍콩식 소고기 갈비 조림을 올린 국수.', 'Rinderbrust nach Hongkong-Art auf Nudeln.', 'Poitrine de bœuf hongkongaise sur nouilles.', 'Falda de ternera al estilo de Hong Kong con fideos.'],
  'age-wonton': ['바삭하게 튀긴 완탕. 술안주로도.', 'Knusprig frittierte Wantans.', 'Wontons frits et croustillants.', 'Wontones fritos y crujientes.'],
  shoronpo: ['육즙이 가득한 국산 돼지고기 샤오롱바오.', 'Saftige Teigtaschen mit Brühe gefüllt.', 'Teigtaschen mit Fleischbrühe gefüllt.', 'Empanadillas rellenas de caldo.'],
  'fukahire-shoronpo': ['상어지느러미를 넣은 고급 샤오롱바오.', 'Xiao-Long-Bao mit Haifischflosse.', 'Xiao Long Bao à l’aileron de requin.', 'Xiao Long Bao con aleta de tiburón.'],
  'daikon-mochi': ['쫀득한 무 케이크를 바삭하게 구웠습니다.', 'Gebratener Rettichkuchen.', 'Gâteau de daikon poêlé.', 'Pastel de rábano a la plancha.'],
  fukahire: ['상어지느러미를 통째로 조렸습니다.', 'Haifischflosse, im Ganzen geschmort.', 'Aileron de requin braisé entier.', 'Aleta de tiburón estofada entera.'],
  awabi: ['전복과 버섯을 부드럽게 조렸습니다.', 'Abalone und Pilze, sanft geschmort.', 'Ormeau et champignons braisés.', 'Abulón y setas estofados.'],
  'xo-sauce': ['해물을 XO소스로 볶았습니다.', 'Meeresfrüchte in XO-Sauce.', 'Fruits de mer à la sauce XO.', 'Marisco en salsa XO.'],
  'gyu-bara': ['홍콩 전통 방식으로 조린 소고기 갈비.', 'Rinderbrust nach Hongkong-Art geschmort.', 'Poitrine de bœuf braisée à la hongkongaise.', 'Falda de ternera estofada al estilo de Hong Kong.'],
  wagyu: ['와규와 채소를 굴소스로 볶았습니다.', 'Wagyu mit Gemüse in Austernsauce.', 'Wagyu et légumes à la sauce d’huître.', 'Wagyu y verduras en salsa de ostra.'],
  'annin-tofu': ['부드럽게 만든 집안 맛 안닌두부.', 'Zarter Mandelpudding aus dem Haus.', 'Pudding aux amandes maison.', 'Pudín de almendras casero.'],
  'mango-pudding': ['과육을 넣은 망고 푸딩.', 'Mangopudding mit Fruchtstücken.', 'Pudding à la mangue et ses morceaux.', 'Pudín de mango con trozos.'],
  coconut: ['타피오카를 넣은 코코넛 밀크.', 'Kokosmilch mit Tapioka.', 'Lait de coco au tapioca.', 'Leche de coco con tapioca.'],
  'goma-dango': ['흑임자 앙금을 넣은 참깨 경단.', 'Sesambällchen mit schwarzer Füllung.', 'Boulettes de sésame fourrées.', 'Bolitas de sésamo rellenas.'],
};

function apply(dish, [ko, de, fr, es]) {
  const out = { ...dish.name };
  out.ko = ko; out.de = de; out.fr = fr; out.es = es;
  return out;
}

const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
let named = 0;
let described = 0;

for (const dish of data.items) {
  const n = NAMES[dish.id];
  if (n) {
    dish.name = apply(dish, n);
    named += 1;
  }
  const d = DESCS[dish.id];
  if (d) {
    dish.desc = { ...dish.desc, ko: d[0], de: d[1], fr: d[2], es: d[3] };
    described += 1;
  }
}

fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n', 'utf8');

const missing = data.items.filter((it) => !it.name.ko || !it.name.de || !it.name.fr || !it.name.es);
console.log(`名称补齐 ${named} 项；描述补齐 ${described} 项；仍缺名称 ${missing.length} 项`);
if (missing.length) console.log(missing.map((m) => m.id).join(', '));
