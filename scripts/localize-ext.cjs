/**
 * 一次性本地化补丁：ko / de / fr / es 全量文案 + 新增 key + 中文「国産→日本产」
 *
 * 用法：node scripts/localize-ext.cjs
 * 幂等：可重复执行，已存在的值会被覆盖为下表内容。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const I18N = path.join(ROOT, 'src', 'i18n');
const MENU = path.join(ROOT, 'src', 'data', 'menu.json');

/* ---------------------------------------------------------------- 新 key（追加到 9 语） */
const NEW_KEYS = {
  'nav.philosophy': {
    ja: '理念', en: 'Philosophy', 'zh-CN': '理念', 'zh-TW': '理念',
    ko: '철학', de: 'Philosophie', fr: 'Philosophie', es: 'Filosofía', ru: 'Философия',
  },
  'philosophy.eyebrow': {
    ja: 'Philosophy', en: 'Philosophy', 'zh-CN': '理念', 'zh-TW': '理念',
    ko: 'Philosophy', de: 'Philosophie', fr: 'Philosophie', es: 'Filosofía', ru: 'Философия',
  },
  'dish.detail': {
    ja: '詳細を見る', en: 'Details', 'zh-CN': '查看详情', 'zh-TW': '查看詳情',
    ko: '상세 보기', de: 'Details', fr: 'Détails', es: 'Detalles', ru: 'Подробнее',
  },
  'dish.ingredients': {
    ja: '材料', en: 'Ingredients', 'zh-CN': '食材', 'zh-TW': '食材',
    ko: '재료', de: 'Zutaten', fr: 'Ingrédients', es: 'Ingredientes', ru: 'Состав',
  },
  'dish.allergens': {
    ja: 'アレルゲン', en: 'Allergens', 'zh-CN': '过敏原', 'zh-TW': '過敏原',
    ko: '알레르기', de: 'Allergene', fr: 'Allergènes', es: 'Alérgenos', ru: 'Аллергены',
  },
  'dish.close': {
    ja: '閉じる', en: 'Close', 'zh-CN': '关闭', 'zh-TW': '關閉',
    ko: '닫기', de: 'Schließen', fr: 'Fermer', es: 'Cerrar', ru: 'Закрыть',
  },
  'menu.all': {
    ja: 'すべて', en: 'All', 'zh-CN': '全部', 'zh-TW': '全部',
    ko: '전체', de: 'Alle', fr: 'Tout', es: 'Todo', ru: 'Все',
  },
  'menu.tabs_label': {
    ja: 'カテゴリ', en: 'Categories', 'zh-CN': '分类', 'zh-TW': '分類',
    ko: '카테고리', de: 'Kategorien', fr: 'Catégories', es: 'Categorías', ru: 'Категории',
  },
  'menu.lead': {
    ja: '雲吞麺、ランチセット、点心、一品料理、デザート、お飲み物まで。お品書きをタップすると、材料とアレルゲンをご覧いただけます。',
    en: 'Wonton noodles, lunch sets, dim sum, à la carte, desserts and drinks at a glance. Tap a dish to see ingredients and allergens.',
    'zh-CN': '云吞面、午间套餐、点心、单点菜品、甜品与饮品一页看完。点开菜品可查看食材与过敏原。',
    'zh-TW': '雲吞麵、午間套餐、點心、單點菜品、甜點與飲品一頁看完。點開菜品可查看食材與過敏原。',
    ko: '완탕면, 점심 세트, 딤섬, 단품 요리, 디저트, 음료까지 한눈에. 항목을 누르면 재료와 알레르기 정보를 볼 수 있습니다.',
    de: 'Wantan-Nudeln, Mittagsmenü, Dim Sum, Einzelgerichte, Desserts und Getränke auf einen Blick. Tippen Sie ein Gericht an, um Zutaten und Allergene zu sehen.',
    fr: 'Nouilles wonton, menu midi, dim sum, plats à la carte, desserts et boissons en un coup d’œil. Touchez un plat pour voir les ingrédients et les allergènes.',
    es: 'Fideos wonton, menú del día, dim sum, platos a la carta, postres y bebidas de un vistazo. Pulse un plato para ver ingredientes y alérgenos.',
    ru: 'Лапша вонтон, обеденные сеты, димсамы, блюда на выбор, десерты и напитки — всё сразу. Нажмите на блюдо, чтобы увидеть состав и аллергены.',
  },
  'menu.updated': {
    ja: '最終更新 {d}', en: 'Updated {d}', 'zh-CN': '更新于 {d}', 'zh-TW': '更新於 {d}',
    ko: '최종 업데이트 {d}', de: 'Stand {d}', fr: 'Mise à jour {d}', es: 'Actualizado {d}', ru: 'Обновлено {d}',
  },
  'store.map_open': {
    ja: 'Google マップで開く', en: 'Open in Google Maps', 'zh-CN': '在 Google 地图中打开', 'zh-TW': '在 Google 地圖中開啟',
    ko: 'Google 지도에서 열기', de: 'In Google Maps öffnen', fr: 'Ouvrir dans Google Maps', es: 'Abrir en Google Maps', ru: 'Открыть в Google Maps',
  },
  'seo.menu_desc': {
    ja: '万葉軒のお品書き。雲吞麺・点心・一品料理・デザート・お飲み物を価格つきでご案内します。',
    en: 'The full menu at 万葉軒: wonton noodles, dim sum, Chinese dishes, desserts and drinks, with prices.',
    'zh-CN': '万葉軒完整菜单：云吞面、点心、单品料理、甜品与饮品，均附价格。',
    'zh-TW': '万葉軒完整菜單：雲吞麵、點心、單品料理、甜點與飲品，均附價格。',
    ko: '万葉軒 전체 메뉴: 완탕면·딤섬·단품 요리·디저트·음료를 가격과 함께 안내합니다.',
    de: 'Die ganze Speisekarte von 万葉軒: Wantan-Nudeln, Dim Sum, chinesische Gerichte, Desserts und Getränke mit Preisen.',
    fr: 'Toute la carte de 万葉軒 : nouilles wonton, dim sum, plats chinois, desserts et boissons, avec les prix.',
    es: 'Toda la carta de 万葉軒: fideos wonton, dim sum, platos chinos, postres y bebidas con precios.',
    ru: 'Полное меню 万葉軒: лапша вонтон, димсамы, китайские блюда, десерты и напитки с ценами.',
  },
  'seo.store_desc': {
    ja: '人形町駅A5出口から徒歩約1分。営業時間・席数・アクセスのご案内。',
    en: 'One minute from Ningyocho Station exit A5. Opening hours, seating and directions.',
    'zh-CN': '从人形町站 A5 出口步行约 1 分钟。营业时间、座位与到店路线。',
    'zh-TW': '從人形町站 A5 出口步行約 1 分鐘。營業時間、座位與到店路線。',
    ko: '닌교초역 A5 출구에서 도보 약 1분. 영업시간·좌석·오시는 길 안내.',
    de: 'Eine Minute vom Ausgang A5 der Station Ningyocho. Öffnungszeiten, Plätze und Anfahrt.',
    fr: 'À une minute de la sortie A5 de la station Ningyocho. Horaires, places et accès.',
    es: 'A un minuto de la salida A5 de la estación Ningyocho. Horario, plazas y acceso.',
    ru: 'Минута от выхода A5 станции Нингитё. Часы работы, места и как добраться.',
  },
};

/* ---------------------------------------------------------------- 既存 key 的 4 语（de/ko/fr/es） */
const EXT = {
  ko: {
    'brand.reading': '만요켄',
    'brand.subtitle': '완탕면 & 홍콩 딤섬 다이닝',
    'brand.slogan': '한 그릇에 혼을 담아, 행복과 만족을 전합니다.',
    'brand.slogan_note': '한 접시에 정성을 담아 행복과 만족을 드립니다.',
    'nav.home': '홈',
    'nav.menu': '대표 메뉴',
    'nav.course': '코스·딤섬',
    'nav.store': '매장 안내',
    'nav.language': '언어 전환',
    'nav.open': '메뉴 열기',
    'nav.close': '메뉴 닫기',
    'hero.eyebrow': '니혼바시 닌교초 홍콩 딤섬',
    'hero.subtitle': '완탕면과 홍콩 딤섬을 일본의 정서로.',
    'hero.lead': '닌교초역 A5 출구에서 도보 약 1분. 매일 직접 만드는 완탕면과 수제 딤섬을 준비했습니다. 점심은 가볍게 면 한 그릇, 저녁은 딤섬과 한잔 — 일상의 연장으로 들러 주세요.',
    'hero.cta_menu': '대표 메뉴 보기',
    'hero.cta_store': '매장 안내·오시는 길',
    'hero.lunch_badge': '런치 세트 ¥1,500~',
    'hero.scroll': '스크롤',
    'status.sold_out': '오늘 매진',
    'status.off_hours': '제공 시간 외',
    'status.off_hours_dinner': '저녁만 제공',
    'scene.title': '우리의 철학',
    'scene1.title': '전통',
    'scene1.sub': 'Traditional',
    'scene1.body': '닌교초 골목에 조용히 자리한 홍콩 딤섬 전문점. 전통적인 기법으로 하나하나 정성껏 만든 딤섬과 중식을 일본식 공간에서 제공합니다.',
    'scene2.title': '장인정신',
    'scene2.sub': 'Craftsmanship',
    'scene2.body': '완탕 소, 약선의 진한 수프, 바삭한 춘권 피. 세부에 대한 고집이 진짜 맛을 만듭니다.',
    'scene3.title': '한 잎 사이',
    'scene3.sub': 'A single leaf',
    'scene3.body': '차 한 잎이 물에서 피어나듯, 요리와 시간이 풀려갑니다. 그런 한때를 이곳에 두고 가세요.',
    'lunch.eyebrow': 'Lunch',
    'lunch.title': '점심은 완탕면 한 그릇부터',
    'lunch.body': '평일 11:00~14:00에는 원하는 면에 딤섬 2개와 디저트가 붙은 런치 세트를 준비합니다. 혼자서도, 업무 사이에도 가볍게 즐기세요.',
    'lunch.cta': '런치 세트 보기',
    'lunch.note': '런치 세트는 평일 11:00~14:00에 제공합니다.',
    'course.eyebrow': 'Course',
    'course.title': '저녁은 딤섬을 안주로 한 잔',
    'course.body': '딤섬을 조금씩, 면으로 마무리하고 마지막에 디저트를. 가족·동료와의 식사, 작은 연회에도 쓸 수 있는 코스를 준비했습니다.',
    'course.cta': '코스·딤섬 보기',
    'course.note': '코스는 전날까지 예약을 받습니다.',
    'dimsum.eyebrow': 'Dim Sum',
    'dimsum.title': '수제 딤섬',
    'dimsum.body': '찜·구이·튀김, 각각의 식감을 즐길 수 있도록 하나씩 만듭니다.',
    'dimsum.cta': '딤섬 전체 보기',
    'signature.eyebrow': 'Signatures',
    'signature.title': '대표 요리',
    'signature.body': '개업 이래 변함없이 간판에 오른, 닌교초에서 사랑받아 온 맛.',
    'signature.cta': '전체 메뉴 보기',
    'services.eyebrow': 'Services',
    'services.title': '매장 서비스·시설 안내',
    'store.eyebrow': 'Access',
    'store.title': '매장 안내',
    'store.address': '주소',
    'store.access': '오시는 길',
    'store.hours': '영업시간',
    'store.hours_weekday': '평일 11:00~23:00',
    'store.hours_weekend': '주말·공휴일 11:00~22:00',
    'store.last_order': '라스트 오더: 폐점 30분 전',
    'store.closed': '휴무일',
    'store.closed_tuesday': '화요일',
    'store.seats': '좌석',
    'store.seats_value': '약 34석(카운터 6·테이블 28)',
    'store.smoking': '흡연',
    'store.tel': '전화',
    'store.reservation_note': '예약은 전화 또는 매장 시스템(Air레지)으로 받습니다. 이 사이트에서는 온라인 예약을 하지 않습니다.',
    'store.takeout': '포장은 전화로 주문해 주세요.',
    'store.map_label': '지도 열기',
    'store.call_label': '전화 걸기',
    'common.view_menu': '메뉴 보기',
    'common.learn_more': '자세히 보기',
    'common.back': '뒤로',
    'common.back_home': '홈으로',
    'common.tax_included': '표시 가격은 세금 포함입니다.',
    'common.price_note': '※ 입고 상황에 따라 내용·가격이 달라질 수 있습니다.',
    'common.menu_count': '{n} 품목',
    'footer.note': '万葉軒 ／ 도쿄도 주오구 니혼바시 닌교초 3-7-10 니혼바시 DOLL-3 1F',
    'footer.rights': 'All rights reserved.',
    'a11y.skip': '본문으로 건너뛰기',
    'a11y.lang_switch': '언어 전환',
    'seo.home_title': '万葉軒｜니혼바시 닌교초의 완탕면과 홍콩 딤섬',
    'seo.home_desc': '도쿄 니혼바시 닌교초의 홍콩 딤섬 万葉軒. 매일 만드는 완탕면과 수제 딤섬, 런치 세트 1,500엔부터. 닌교초역 A5 출구 도보 1분.',
  },
  de: {
    'brand.reading': 'MANYOKEN',
    'brand.subtitle': 'Wantanmen & Hongkong Dim Sum Dining',
    'brand.slogan': 'Mit ganzer Hingabe an jedes Gericht – für Glück und Zufriedenheit.',
    'brand.slogan_note': 'Jedes Gericht mit Hingabe zubereitet, um Glück und Zufriedenheit zu schenken.',
    'nav.home': 'Start',
    'nav.menu': 'Speisekarte',
    'nav.course': 'Menüs & Dim Sum',
    'nav.store': 'Anfahrt',
    'nav.language': 'Sprache',
    'nav.open': 'Menü öffnen',
    'nav.close': 'Menü schließen',
    'hero.eyebrow': 'Nihonbashi Ningyocho · Hongkong Dim Sum',
    'hero.subtitle': 'Wantan-Nudeln und Hongkonger Dim Sum in japanischem Ambiente.',
    'hero.lead': 'Etwa eine Minute vom Ausgang A5 der Station Ningyocho. Täglich frisch zubereitete Wantan-Nudeln und handgemachte Dim Sum. Mittags eine Schale Nudeln, abends Dim Sum und ein Glas – kommen Sie einfach vorbei.',
    'hero.cta_menu': 'Zur Speisekarte',
    'hero.cta_store': 'Anfahrt & Lage',
    'hero.lunch_badge': 'Mittagsmenü ab ¥1.500',
    'hero.scroll': 'Scrollen',
    'status.sold_out': 'Heute ausverkauft',
    'status.off_hours': 'Außerhalb der Zeit',
    'status.off_hours_dinner': 'Nur abends',
    'scene.title': 'Unsere Philosophie',
    'scene1.title': 'Tradition',
    'scene1.sub': 'Traditional',
    'scene1.body': 'Ein stilles Hongkonger Dim-Sum-Restaurant in einer Gasse von Ningyocho. Nach traditioneller Technik einzeln gefertigte Dim Sum und chinesische Gerichte in warmem japanischem Ambiente.',
    'scene2.title': 'Handwerk',
    'scene2.sub': 'Craftsmanship',
    'scene2.body': 'Die Füllung der Wantan, kräftige Kräutersuppen, knusprige Frühlingsrollen. Liebe zum Detail schafft echten Geschmack.',
    'scene3.title': 'Im Blatt',
    'scene3.sub': 'A single leaf',
    'scene3.body': 'Wie ein Teeblatt im Wasser aufgeht, lösen sich Gericht und Zeit. Solche Momente möchten wir Ihnen hinterlassen.',
    'lunch.eyebrow': 'Lunch',
    'lunch.title': 'Mittags beginnt es mit einer Schale Wantan',
    'lunch.body': 'Montag bis Freitag, 11:00–14:00: Nudeln nach Wahl mit zwei Dim Sum und Dessert. Ob allein oder in der Mittagspause – ganz unkompliziert.',
    'lunch.cta': 'Mittagsmenü ansehen',
    'lunch.note': 'Das Mittagsmenü gibt es montags bis freitags von 11:00 bis 14:00.',
    'course.eyebrow': 'Course',
    'course.title': 'Abends Dim Sum und ein Glas',
    'course.body': 'Dim Sum zum Teilen, Nudeln zum Schluss, danach etwas Süßes. Menüs für Familie, Kollegen und kleine Feiern.',
    'course.cta': 'Menüs & Dim Sum',
    'course.note': 'Menüs bitte bis einen Tag vorher reservieren.',
    'dimsum.eyebrow': 'Dim Sum',
    'dimsum.title': 'Handgemachte Dim Sum',
    'dimsum.body': 'Gedämpft, gebraten, frittiert – jede Textur wird einzeln gearbeitet.',
    'dimsum.cta': 'Alle Dim Sum',
    'signature.eyebrow': 'Signatures',
    'signature.title': 'Unsere Klassiker',
    'signature.body': 'Seit der Eröffnung auf der Karte – in Ningyocho geliebte Klassiker.',
    'signature.cta': 'Ganze Speisekarte',
    'services.eyebrow': 'Services',
    'services.title': 'Service & Ausstattung',
    'store.eyebrow': 'Access',
    'store.title': 'Anfahrt & Lage',
    'store.address': 'Adresse',
    'store.access': 'Anfahrt',
    'store.hours': 'Öffnungszeiten',
    'store.hours_weekday': 'Mo–Fr 11:00–23:00',
    'store.hours_weekend': 'Sa/So 11:00–22:00',
    'store.last_order': 'Letzte Bestellung: 30 Minuten vor Schluss',
    'store.closed': 'Ruhetag',
    'store.closed_tuesday': 'Dienstag',
    'store.seats': 'Plätze',
    'store.seats_value': 'ca. 34 Plätze (6 an der Theke, 28 am Tisch)',
    'store.smoking': 'Rauchen',
    'store.tel': 'Telefon',
    'store.reservation_note': 'Reservierungen telefonisch oder über das Kassen-System (Air-Regi). Online-Reservierung bieten wir nicht an.',
    'store.takeout': 'Zum Mitnehmen bitte telefonisch bestellen.',
    'store.map_label': 'Karte öffnen',
    'store.call_label': 'Anrufen',
    'common.view_menu': 'Speisekarte ansehen',
    'common.learn_more': 'Mehr erfahren',
    'common.back': 'Zurück',
    'common.back_home': 'Zur Startseite',
    'common.tax_included': 'Alle Preise inkl. Steuer.',
    'common.price_note': '※ Inhalte und Preise können je nach Verfügbarkeit variieren.',
    'common.menu_count': '{n} Gerichte',
    'footer.note': '万葉軒 ／ 3-7-10 Ningyocho, Nihonbashi, Chuo-ku, Tokio, Nihonbashi DOLL-3 1F',
    'footer.rights': 'All rights reserved.',
    'a11y.skip': 'Zum Inhalt springen',
    'a11y.lang_switch': 'Sprache wechseln',
    'seo.home_title': '万葉軒｜Wantan-Nudeln & Hongkong Dim Sum in Ningyocho',
    'seo.home_desc': 'Hongkonger Dim Sum „万葉軒“ in Ningyocho, Tokio. Täglich frische Wantan-Nudeln, handgemachte Dim Sum, Mittagsmenü ab ¥1.500. Eine Minute vom Ausgang A5.',
  },
  fr: {
    'brand.reading': 'MANYOKEN',
    'brand.subtitle': 'Nouilles wonton & dim sum de Hong Kong',
    'brand.slogan': 'Avec toute notre âme dans chaque plat, pour offrir bonheur et satisfaction.',
    'brand.slogan_note': 'Chaque plat préparé avec âme, pour votre plaisir.',
    'nav.home': 'Accueil',
    'nav.menu': 'Carte',
    'nav.course': 'Menus & dim sum',
    'nav.store': 'Accès',
    'nav.language': 'Langue',
    'nav.open': 'Ouvrir le menu',
    'nav.close': 'Fermer le menu',
    'hero.eyebrow': 'Nihonbashi Ningyocho · Dim sum de Hong Kong',
    'hero.subtitle': 'Nouilles wonton et dim sum de Hong Kong, dans un décor japonais.',
    'hero.lead': 'À une minute de la sortie A5 de la station Ningyocho. Nouilles wonton préparées chaque jour et dim sum faits main. Une bolée de nouilles le midi, des dim sum et un verre le soir — entrez comme chez vous.',
    'hero.cta_menu': 'Voir la carte',
    'hero.cta_store': 'Accès & plan',
    'hero.lunch_badge': 'Menu midi dès ¥1 500',
    'hero.scroll': 'Défiler',
    'status.sold_out': 'Épuisé aujourd’hui',
    'status.off_hours': 'Hors horaires',
    'status.off_hours_dinner': 'Le soir seulement',
    'scene.title': 'Notre philosophie',
    'scene1.title': 'Tradition',
    'scene1.sub': 'Traditional',
    'scene1.body': 'Un restaurant de dim sum de Hong Kong, discret dans une ruelle de Ningyocho. Des dim sum façonnés un à un selon les techniques traditionnelles, servis dans un intérieur japonais chaleureux.',
    'scene2.title': 'Savoir-faire',
    'scene2.sub': 'Craftsmanship',
    'scene2.body': 'La farce des wonton, les bouillons médicinaux, la pâte croustillante des rouleaux de printemps. Le souci du détail fait le vrai goût.',
    'scene3.title': 'Dans une feuille',
    'scene3.sub': 'A single leaf',
    'scene3.body': 'Comme une feuille de thé qui s’ouvre dans l’eau, le plat et le temps se déploient. Laissez-nous ce moment.',
    'lunch.eyebrow': 'Lunch',
    'lunch.title': 'Le midi commence par un bol de wonton',
    'lunch.body': 'Du lundi au vendredi, 11h00–14h00 : nouilles au choix avec deux dim sum et un dessert. Seul ou entre deux rendez-vous, en toute simplicité.',
    'lunch.cta': 'Voir le menu midi',
    'lunch.note': 'Le menu midi est servi du lundi au vendredi, de 11h00 à 14h00.',
    'course.eyebrow': 'Course',
    'course.title': 'Le soir, dim sum et un verre',
    'course.body': 'Dim sum à partager, nouilles pour finir, un dessert. Des menus pour la famille, les collègues et les petites réceptions.',
    'course.cta': 'Menus & dim sum',
    'course.note': 'Les menus se réservent la veille au plus tard.',
    'dimsum.eyebrow': 'Dim Sum',
    'dimsum.title': 'Dim sum faits main',
    'dimsum.body': 'Vapeur, poêle, friture : chaque texture est travaillée séparément.',
    'dimsum.cta': 'Tous les dim sum',
    'signature.eyebrow': 'Signatures',
    'signature.title': 'Nos classiques',
    'signature.body': 'À la carte depuis l’ouverture, des saveurs aimées à Ningyocho.',
    'signature.cta': 'Toute la carte',
    'services.eyebrow': 'Services',
    'services.title': 'Services & équipements',
    'store.eyebrow': 'Access',
    'store.title': 'Accès & plan',
    'store.address': 'Adresse',
    'store.access': 'Accès',
    'store.hours': 'Horaires',
    'store.hours_weekday': 'Lun–ven 11h00–23h00',
    'store.hours_weekend': 'Sam/dim 11h00–22h00',
    'store.last_order': 'Dernière commande : 30 minutes avant la fermeture',
    'store.closed': 'Jour de fermeture',
    'store.closed_tuesday': 'Mardi',
    'store.seats': 'Places',
    'store.seats_value': 'Environ 34 places (6 au comptoir, 28 en salle)',
    'store.smoking': 'Tabac',
    'store.tel': 'Téléphone',
    'store.reservation_note': 'Réservation par téléphone ou via la caisse (Air-Regi). Aucune réservation en ligne sur ce site.',
    'store.takeout': 'Pour emporter, commandez par téléphone.',
    'store.map_label': 'Ouvrir le plan',
    'store.call_label': 'Appeler',
    'common.view_menu': 'Voir la carte',
    'common.learn_more': 'En savoir plus',
    'common.back': 'Retour',
    'common.back_home': 'Accueil',
    'common.tax_included': 'Prix TTC.',
    'common.price_note': '※ Selon l’approvisionnement, le contenu et les prix peuvent changer.',
    'common.menu_count': '{n} plats',
    'footer.note': '万葉軒 ／ 3-7-10 Ningyocho, Nihonbashi, Chūō-ku, Tokyo, Nihonbashi DOLL-3 1F',
    'footer.rights': 'All rights reserved.',
    'a11y.skip': 'Aller au contenu',
    'a11y.lang_switch': 'Changer de langue',
    'seo.home_title': '万葉軒｜Nouilles wonton & dim sum de Hong Kong à Ningyocho',
    'seo.home_desc': 'Dim sum de Hong Kong « 万葉軒 » à Ningyocho, Tokyo. Nouilles wonton du jour, dim sum faits main, menu midi dès ¥1 500. À une minute de la sortie A5.',
  },
  es: {
    'brand.reading': 'MANYOKEN',
    'brand.subtitle': 'Fideos wonton y dim sum de Hong Kong',
    'brand.slogan': 'Con toda el alma en cada plato, para ofrecer felicidad y satisfacción.',
    'brand.slogan_note': 'Cada plato preparado con alma, para su disfrute.',
    'nav.home': 'Inicio',
    'nav.menu': 'Carta',
    'nav.course': 'Menús y dim sum',
    'nav.store': 'Cómo llegar',
    'nav.language': 'Idioma',
    'nav.open': 'Abrir menú',
    'nav.close': 'Cerrar menú',
    'hero.eyebrow': 'Nihonbashi Ningyocho · Dim sum de Hong Kong',
    'hero.subtitle': 'Fideos wonton y dim sum de Hong Kong, en un ambiente japonés.',
    'hero.lead': 'A un minuto de la salida A5 de la estación Ningyocho. Fideos wonton preparados cada día y dim sum hechos a mano. Al mediodía un cuenco de fideos; por la noche, dim sum y una copa. Pase sin compromiso.',
    'hero.cta_menu': 'Ver la carta',
    'hero.cta_store': 'Cómo llegar',
    'hero.lunch_badge': 'Menú del día desde ¥1.500',
    'hero.scroll': 'Deslizar',
    'status.sold_out': 'Agotado hoy',
    'status.off_hours': 'Fuera de horario',
    'status.off_hours_dinner': 'Solo cena',
    'scene.title': 'Nuestra filosofía',
    'scene1.title': 'Tradición',
    'scene1.sub': 'Traditional',
    'scene1.body': 'Un restaurante de dim sum de Hong Kong, discreto en un callejón de Ningyocho. Dim sum elaborados uno a uno con técnicas tradicionales, servidos en un cálido ambiente japonés.',
    'scene2.title': 'Artesanía',
    'scene2.sub': 'Craftsmanship',
    'scene2.body': 'El relleno del wonton, los caldos medicinales, la masa crujiente de los rollitos. El cuidado del detalle crea el sabor auténtico.',
    'scene3.title': 'Entre una hoja',
    'scene3.sub': 'A single leaf',
    'scene3.body': 'Como una hoja de té que se abre en el agua, el plato y el tiempo se despliegan. Llévese ese momento.',
    'lunch.eyebrow': 'Lunch',
    'lunch.title': 'El mediodía empieza con un cuenco de wonton',
    'lunch.body': 'De lunes a viernes, 11:00–14:00: fideos a elegir con dos dim sum y postre. Solo o entre tareas, sin complicaciones.',
    'lunch.cta': 'Ver menú del día',
    'lunch.note': 'El menú del día se sirve de lunes a viernes, de 11:00 a 14:00.',
    'course.eyebrow': 'Course',
    'course.title': 'Por la noche, dim sum y una copa',
    'course.body': 'Dim sum para compartir, fideos para terminar y un postre. Menús para familia, compañeros y pequeñas celebraciones.',
    'course.cta': 'Menús y dim sum',
    'course.note': 'Los menús se reservan con un día de antelación.',
    'dimsum.eyebrow': 'Dim Sum',
    'dimsum.title': 'Dim sum hechos a mano',
    'dimsum.body': 'Al vapor, a la plancha y fritos: cada textura se trabaja por separado.',
    'dimsum.cta': 'Todos los dim sum',
    'signature.eyebrow': 'Signatures',
    'signature.title': 'Nuestros clásicos',
    'signature.body': 'En la carta desde la apertura, sabores queridos en Ningyocho.',
    'signature.cta': 'Toda la carta',
    'services.eyebrow': 'Services',
    'services.title': 'Servicios e instalaciones',
    'store.eyebrow': 'Access',
    'store.title': 'Cómo llegar',
    'store.address': 'Dirección',
    'store.access': 'Acceso',
    'store.hours': 'Horario',
    'store.hours_weekday': 'Lun–vie 11:00–23:00',
    'store.hours_weekend': 'Sáb/dom 11:00–22:00',
    'store.last_order': 'Último pedido: 30 minutos antes del cierre',
    'store.closed': 'Día de descanso',
    'store.closed_tuesday': 'Martes',
    'store.seats': 'Plazas',
    'store.seats_value': 'Unas 34 plazas (6 en barra, 28 en mesa)',
    'store.smoking': 'Tabaco',
    'store.tel': 'Teléfono',
    'store.reservation_note': 'Reservas por teléfono o en el sistema de caja (Air-Regi). No ofrecemos reserva online en esta web.',
    'store.takeout': 'Para llevar, pida por teléfono.',
    'store.map_label': 'Abrir mapa',
    'store.call_label': 'Llamar',
    'common.view_menu': 'Ver la carta',
    'common.learn_more': 'Saber más',
    'common.back': 'Volver',
    'common.back_home': 'Inicio',
    'common.tax_included': 'Precios con impuestos incluidos.',
    'common.price_note': '※ Según disponibilidad, el contenido y los precios pueden variar.',
    'common.menu_count': '{n} platos',
    'footer.note': '万葉軒 ／ 3-7-10 Ningyocho, Nihonbashi, Chuo-ku, Tokio, Nihonbashi DOLL-3 1F',
    'footer.rights': 'All rights reserved.',
    'a11y.skip': 'Ir al contenido',
    'a11y.lang_switch': 'Cambiar idioma',
    'seo.home_title': '万葉軒｜Fideos wonton y dim sum de Hong Kong en Ningyocho',
    'seo.home_desc': 'Dim sum de Hong Kong «万葉軒» en Ningyocho, Tokio. Fideos wonton del día, dim sum caseros y menú del día desde ¥1.500. A un minuto de la salida A5.',
  },
};

/* ---------------------------------------------------------------- 日语把「想い」改为「理念」 */
const JA_FIX = { 'scene.title': '私たちの理念' };

/* ---------------------------------------------------------------- zh 国産 → 日本产（逐条） */
const ZH_NAMES = {
  'lunch-set-3': ['日本产猪角煮面套餐', '日本產豬角煮麵套餐'],
  shoronpo: ['日本产名牌猪肉小笼包', '日本產名牌豬肉小籠包'],
  'buta-kakuni-men': ['日本产猪角煮面', '日本產豬角煮麵'],
  'buta-okayu': ['日本产猪肉皮蛋粥', '日本產豬肉皮蛋粥'],
  'buta-kakuni': ['日本产猪角煮', '日本產豬角煮'],
  zubuta: ['日本产名牌咕咾肉', '日本產名牌咕咾肉'],
  'lunch-set-kakuni-gohan': ['日本产名牌猪角煮盖饭套餐', '日本產名牌豬角煮蓋飯套餐'],
};

/* ---------------------------------------------------------------- 分类／子分类 4 语 */
const CAT_EXT = {
  set: { ko: '런치 세트', de: 'Mittagsmenü', fr: 'Menu midi', es: 'Menú del día' },
  'tea-party': { ko: '딤섬 정찬', de: 'Dim-Sum-Menü', fr: 'Menu dim sum', es: 'Menú dim sum' },
  staple: { ko: '면·밥·죽', de: 'Nudeln, Reis, Congee', fr: 'Nouilles, riz, congee', es: 'Fideos, arroz, congee' },
  dimsum: { ko: '딤섬', de: 'Dim Sum', fr: 'Dim sum', es: 'Dim sum' },
  dish: { ko: '단품 요리', de: 'Einzelgerichte', fr: 'Plats à la carte', es: 'Platos a la carta' },
  dessert: { ko: '디저트', de: 'Desserts', fr: 'Desserts', es: 'Postres' },
  beverage: { ko: '음료', de: 'Getränke', fr: 'Boissons', es: 'Bebidas' },
  course: { ko: '코스', de: 'Menüs', fr: 'Menus', es: 'Menús' },
};

const SUBS_EXT = {
  noodle: { ko: '면', de: 'Nudeln', fr: 'Nouilles', es: 'Fideos' },
  rice: { ko: '밥', de: 'Reis', fr: 'Riz', es: 'Arroz' },
  congee: { ko: '죽', de: 'Reisbrei', fr: 'Congee', es: 'Congee' },
  soup: { ko: '수프', de: 'Suppe', fr: 'Soupe', es: 'Sopa' },
  steam: { ko: '찐', de: 'Gedämpft', fr: 'Vapeur', es: 'Al vapor' },
  pan: { ko: '구이', de: 'Gebraten', fr: 'Poêlé', es: 'A la plancha' },
  deep: { ko: '튀김', de: 'Frittiert', fr: 'Frit', es: 'Frito' },
  softdrink: { ko: '소프트드링크', de: 'Alkoholfrei', fr: 'Sans alcool', es: 'Sin alcohol' },
  beer: { ko: '맥주', de: 'Bier', fr: 'Bière', es: 'Cerveza' },
  sour: { ko: '사워', de: 'Sour', fr: 'Sour', es: 'Sour' },
  highball: { ko: '하이볼', de: 'Highball', fr: 'Highball', es: 'Highball' },
  shochu: { ko: '쇼추', de: 'Shochu', fr: 'Shochu', es: 'Shochu' },
  sake: { ko: '사케', de: 'Sake', fr: 'Saké', es: 'Sake' },
  'premium-whisky': { ko: '프리미엄 위스키', de: 'Premium-Whisky', fr: 'Whisky premium', es: 'Whisky premium' },
  'world-whisky': { ko: '세계 위스키', de: 'Whiskys aus aller Welt', fr: 'Whiskys du monde', es: 'Whiskys del mundo' },
  wine: { ko: '와인', de: 'Wein', fr: 'Vin', es: 'Vino' },
  umeshu: { ko: '우메슈', de: 'Umeshu', fr: 'Umeshu', es: 'Umeshu' },
  shaoxing: { ko: '사오싱주', de: 'Shaoxing-Wein', fr: 'Vin de Shaoxing', es: 'Vino de Shaoxing' },
  baijiu: { ko: '바이주', de: 'Baijiu', fr: 'Baijiu', es: 'Baijiu' },
  'chinese-tea': { ko: '중국차', de: 'Chinesischer Tee', fr: 'Thé chinois', es: 'Té chino' },
};

const CAT_NOTES_EXT = {
  set: {
    ko: '※평일 11:00~14:00만 / 딤섬 2종·디저트 포함',
    de: '* Nur Mo–Fr 11:00–14:00 / inkl. 2 Dim Sum und Dessert',
    fr: '* Du lundi au vendredi 11h00–14h00 / 2 dim sum et dessert inclus',
    es: '* Solo de lunes a viernes 11:00–14:00 / incluye 2 dim sum y postre',
  },
};

/* ---------------------------------------------------------------- 执行 */
const LANGS = ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'];
const files = Object.fromEntries(LANGS.map((l) => [l, path.join(I18N, `${l}.json`)]));
const dicts = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(fs.readFileSync(files[l], 'utf8'))]));

// 1) 新 key
for (const [key, per] of Object.entries(NEW_KEYS)) {
  for (const l of LANGS) {
    const v = per[l];
    if (typeof v === 'string' && v.trim()) dicts[l][key] = v;
  }
}

// 2) 4 语补全
for (const [l, table] of Object.entries(EXT)) {
  for (const [key, v] of Object.entries(table)) dicts[l][key] = v;
}

// 3) 日语措辞修正
for (const [key, v] of Object.entries(JA_FIX)) dicts.ja[key] = v;

// 4) 写回（key 顺序与 ja 一致，方便 diff）
const jaKeys = Object.keys(dicts.ja).sort();
for (const l of LANGS) {
  const ordered = {};
  for (const k of jaKeys) if (k in dicts[l]) ordered[k] = dicts[l][k];
  // 任何 ja 没有但本语有的 key 也不丢
  for (const k of Object.keys(dicts[l])) if (!(k in ordered)) ordered[k] = dicts[l][k];
  fs.writeFileSync(files[l], JSON.stringify(ordered, null, 2) + '\n', 'utf8');
  const empty = Object.entries(ordered).filter(([, v]) => v === null || v === '').map(([k]) => k);
  console.log(`${l}: ${Object.keys(ordered).length} keys, empty=${empty.length}${empty.length ? ' -> ' + empty.join(',') : ''}`);
}

// 5) menu.json：分类／子分类 4 语 + zh 名称修正
const menu = JSON.parse(fs.readFileSync(MENU, 'utf8'));
let catTouched = 0;
for (const cat of menu.categories) {
  const ext = CAT_EXT[cat.id];
  if (ext && cat.name) {
    for (const [l, v] of Object.entries(ext)) cat.name[l] = v;
    catTouched++;
  }
  const noteExt = CAT_NOTES_EXT[cat.id];
  if (noteExt && cat.note) for (const [l, v] of Object.entries(noteExt)) cat.note[l] = v;
  for (const sub of cat.subs ?? []) {
    const se = SUBS_EXT[sub.id];
    if (se && sub.name) for (const [l, v] of Object.entries(se)) sub.name[l] = v;
  }
}

let zhTouched = 0;
for (const item of menu.items) {
  const target = ZH_NAMES[item.id];
  if (target) {
    item.name['zh-CN'] = target[0];
    item.name['zh-TW'] = target[1];
    zhTouched++;
  }
  // 描述・材料里如果还出现「国产」也一并改
  for (const field of ['desc', 'ingredients']) {
    const obj = item[field];
    if (!obj) continue;
    if (typeof obj['zh-CN'] === 'string') obj['zh-CN'] = obj['zh-CN'].replace(/国产/g, '日本产');
    if (typeof obj['zh-TW'] === 'string') obj['zh-TW'] = obj['zh-TW'].replace(/國產/g, '日本產').replace(/国产/g, '日本產');
  }
}

fs.writeFileSync(MENU, JSON.stringify(menu, null, 2) + '\n', 'utf8');
console.log(`menu.json: categories localized=${catTouched}, zh names fixed=${zhTouched}`);
