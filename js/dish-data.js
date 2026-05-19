/**
 * 万葉軒 - 共享菜品数据
 *
 * 所有菜品的多语言名称、描述、价格、标签、图片路径。
 * menu.html / index.html / dish.html 共享此数据源。
 *
 * 分类体系（2026-05-15 重构）：
 *   一级分类：set(午市定食), course(预约套餐), staple, dimsum, dish, dessert, beverage
 *   次级分类：dimsum -> steam / pan / deep；beverage -> softdrink / beer / sour / highball / shochu / sake / premium-whisky / world-whisky / wine / umeshu / shaoxing / baijiu / chinese-tea
 *
 * 图片路径约定：
 *   - 已有实拍：assets-source/feedback/user-photos/recommended_img_xxx.jpg
 *   - 素材库：assets-source/dish-images/xxx.jpg
 *   - 占位符：[Placeholder: xxx]
 */

/* ===== 分类元数据 ===== */
const MENU_CATEGORIES = [
  {
    id: 'set',
    name: { ja: 'ランチセット', en: 'Lunch Set', 'zh-CN': '午间定食', 'zh-TW': '午间定食', ru: 'Обеденный сет' },
    note: { ja: '※ランチタイム（平日11:00〜14:00）のみ', en: '* Lunch only (weekdays 11:00-14:00)', 'zh-CN': '* 仅限平日午餐时段（11:00-14:00）', 'zh-TW': '* 僅限平日午餐時段（11:00-14:00）', ru: '* Только обед (будни 11:00-14:00)' },
    subs: []
  },
  {
    id: 'tea-party',
    name: { ja: '茶宴', en: 'Tea Cuisine', 'zh-CN': '茶宴', 'zh-TW': '茶宴', ru: 'Чайная вечеринка' },
    note: { ja: '※要予約', en: '* Reservation required', 'zh-CN': '* 需预约', 'zh-TW': '* 需預約', ru: '* По бронированию' },
    subs: []
  },
  {
    id: 'staple',
    name: { ja: '主食', en: 'Staples', 'zh-CN': '主食', 'zh-TW': '主食', ru: 'Основные блюда' },
    note: null,
    subs: [
      { id: 'noodle', name: { ja: '麺', en: 'Noodles', 'zh-CN': '面', 'zh-TW': '麵', ru: 'Лапша' } },
      { id: 'rice',   name: { ja: 'ご飯', en: 'Rice', 'zh-CN': '饭', 'zh-TW': '飯', ru: 'Рис' } },
      { id: 'congee', name: { ja: 'お粥', en: 'Congee', 'zh-CN': '粥', 'zh-TW': '粥', ru: 'Каша' } }
    ]
  },
  {
    id: 'dimsum',
    name: { ja: '点心', en: 'Dim Sum', 'zh-CN': '点心', 'zh-TW': '點心', ru: 'Димсамы' },
    note: null,
    subs: [
      { id: 'steam', name: { ja: '蒸し', en: 'Steamed', 'zh-CN': '蒸', 'zh-TW': '蒸', ru: 'На пару' } },
      { id: 'pan',   name: { ja: '焼き', en: 'Pan-fried', 'zh-CN': '煎', 'zh-TW': '煎', ru: 'На сковороде' } },
      { id: 'deep',  name: { ja: '揚げ', en: 'Deep-fried', 'zh-CN': '炸', 'zh-TW': '炸', ru: 'Во фритюре' } }
    ]
  },
  {
    id: 'dish',
    name: { ja: '逸品料理', en: 'A La Carte', 'zh-CN': '精选单品', 'zh-TW': '精選料理', ru: 'А-ля карт' },
    note: null,
    subs: []
  },
  {
    id: 'dessert',
    name: { ja: 'デザート', en: 'Dessert', 'zh-CN': '甜品', 'zh-TW': '甜點', ru: 'Десерты' },
    note: null,
    subs: []
  },
  {
    id: 'beverage',
    name: { ja: 'ドリンク', en: 'Beverages', 'zh-CN': '饮品', 'zh-TW': '飲品', ru: 'Напитки' },
    note: { ja: '※開封済みのボトルは最終ご来店日から半年間、店舗で無償保存いたします。', en: '* Opened bottles can be stored free of charge in-store for up to 6 months from your last visit.', 'zh-CN': '* 未喝完的整瓶酒可在最后入店日起店内无偿保存半年。', 'zh-TW': '* 未喝完的整瓶酒可在最後入店日起店內無償保存半年。', ru: '* Открытые бутылки хранятся бесплатно до 6 месяцев с последнего визита.' },
    subs: [
      { id: 'softdrink',  name: { ja: 'ソフトドリンク', en: 'Soft Drinks', 'zh-CN': '非酒精', 'zh-TW': '非酒精', ru: 'Безалкогольные' } },
      { id: 'beer',       name: { ja: 'ビール', en: 'Beer', 'zh-CN': '啤酒', 'zh-TW': '啤酒', ru: 'Пиво' } },
      { id: 'sour',       name: { ja: 'サワー', en: 'Sour', 'zh-CN': '碳酸割', 'zh-TW': '碳酸割', ru: 'Сауэр' } },
      { id: 'highball',   name: { ja: 'ハイボール', en: 'Highball', 'zh-CN': '嗨棒', 'zh-TW': '嗨棒', ru: 'Хайболл' } },
      { id: 'shochu',     name: { ja: '焼酎', en: 'Shochu', 'zh-CN': '烧酎', 'zh-TW': '燒酎', ru: 'Сётю' } },
      { id: 'sake',       name: { ja: '日本酒', en: 'Sake', 'zh-CN': '日本酒', 'zh-TW': '日本酒', ru: 'Саке' } },
      { id: 'premium-whisky', name: { ja: 'プレミアムウィスキー', en: 'Premium Whisky', 'zh-CN': '高级威士忌', 'zh-TW': '高級威士忌', ru: 'Премиальный виски' } },
      { id: 'world-whisky',   name: { ja: '世界のプレミアムウィスキー', en: 'World Premium Whisky', 'zh-CN': '世界威士忌', 'zh-TW': '世界威士忌', ru: 'Виски мира' } },
      { id: 'wine',       name: { ja: 'ワイン', en: 'Wine', 'zh-CN': '葡萄酒', 'zh-TW': '葡萄酒', ru: 'Вино' } },
      { id: 'umeshu',     name: { ja: '梅酒', en: 'Plum Wine', 'zh-CN': '梅酒', 'zh-TW': '梅酒', ru: 'Сливовое вино' } },
      { id: 'shaoxing',   name: { ja: '紹興酒', en: 'Shaoxing Wine', 'zh-CN': '绍兴酒', 'zh-TW': '紹興酒', ru: 'Вино Шаосин' } },
      { id: 'baijiu',     name: { ja: '白酒', en: 'Baijiu', 'zh-CN': '白酒', 'zh-TW': '白酒', ru: 'Байцзю' } },
      { id: 'chinese-tea', name: { ja: '中国茶', en: 'Chinese Tea', 'zh-CN': '中国茶', 'zh-TW': '中國茶', ru: 'Китайский чай' } }
    ]
  },
  {
    id: 'course',
    name: { ja: 'コース', en: 'Course Menu', 'zh-CN': '套餐', 'zh-TW': '套餐', ru: 'Курсовое меню' },
    note: { ja: '※要予約', en: '* Reservation required', 'zh-CN': '* 需预约', 'zh-TW': '* 需預約', ru: '* По бронированию' },
    subs: []
  }
];

const DISH_DATA = [
  // ===== 午间定食 (lunch set) =====
  {
    id: 'lunch-set-1',
    cat: 'set',
    price: '¥1,500',
    img: 'assets-source\course\shioset.jpg',
    tags: ['ランチセット', '麺セット'],
    name: { ja: '名物醤油海老入りワンタン麺セット', en: 'Lunch Set ① - Specialty Soy Wonton Noodles with Shrimp', 'zh-CN': '招牌酱油虾仁云吞面套餐', 'zh-TW': '招牌醬油蝦仁雲吞麵套餐', ru: 'Ланч-сет ① - Фирменная лапша вонтон с креветками' },
    desc: { ja: '名物の醤油ベースワンタン麺に新鮮な海老を加えた一品。あっさりながら奥深い味わい。', en: 'Signature soy-based wonton noodles with fresh shrimp. Light yet deeply flavored.', 'zh-CN': '招牌酱油云吞面加新鲜虾仁，清淡而层次感十足。', 'zh-TW': '招牌醬油雲吞麵加新鮮蝦仁，清淡而層次感十足。', ru: 'Фирменная лапша с вонтоном и свежими креветками. Легкий, но глубокий вкус.' },
    ingredients: { ja: '醤油ワンタン麺、海老ワンタン、チンゲン菜、スープ', en: 'Soy wonton noodles, shrimp wonton, bok choy, soup', 'zh-CN': '酱油云吞面、虾仁云吞、小白菜、汤', 'zh-TW': '醬油雲吞麵、蝦仁雲吞、小白菜、湯', ru: 'Лапша вонтон, крокеты с креветками, пак-чой, суп' }
  },
  {
    id: 'lunch-set-2',
    cat: 'set',
    price: '¥1,500',
    img: '[Placeholder: 午间定食2]',
    tags: ['ランチセット', '麺セット', '塩'],
    name: { ja: '名物塩海老入りワンタン麺セット', en: 'Lunch Set ② - Specialty Salted Shrimp Wonton Noodles', 'zh-CN': '招牌盐味虾仁云吞面套餐', 'zh-TW': '招牌鹽味蝦仁雲吞麵套餐 ', ru: 'Ланч-сет ② - Фирменная соленая лапша с креветками' },
    desc: { ja: '塩ベースの上品なワンタン麺に海老を加えた一品。素材の味が引き立つ逸品。', en: 'Elegant salt-based wonton noodles with shrimp. A dish that highlights the natural flavors.', 'zh-CN': '盐味云吞面加虾仁，清爽而素材本味突出。', 'zh-TW': '鹽味雲吞麵加蝦仁，清爽而素材本味突出。', ru: 'Лапша с солью и креветками. Блюдо, подчеркивающее естественные вкусы.' },
    ingredients: { ja: '塩ワンタン麺、海老ワンタン、ザーサイ、スープ', en: 'Salted wonton noodles, shrimp wonton, preserved mustard greens, soup', 'zh-CN': '盐味云吞面、虾仁云吞、榨菜、汤', 'zh-TW': '鹽味雲吞麵、蝦仁雲吞、榨菜、湯', ru: 'Лапша с солью, крокеты с креветками, маринованная капуста, суп' }
  },
  {
    id: 'lunch-set-3',
    cat: 'set',
    price: '¥1,500',
    img: '[Placeholder: 午间定食3]',
    tags: ['ランチセット', '麺セット', '豚'],
    name: { ja: '国産豚角煮麺セット', en: 'Lunch Set ③ - Japanese Pork Cube Noodle Set', 'zh-CN': '红烧猪肉面套餐', 'zh-TW': '紅燒豬肉麵套餐', ru: 'Ланч-сет ③ - Лапша с японской свининой' },
    desc: { ja: '国産豚の角煮を使用したこだわりの一品。とろけるような柔らかさと深い味わいが特徴。', en: 'Premium noodles with Japanese pork cubes. Characterizes melt-in-mouth tenderness and deep flavor.', 'zh-CN': '采用国产猪角煮的讲究一品。入口即化的柔软感和深厚的味道是特色。', 'zh-TW': '採用國產豬角煮的講究一品。入口即化的柔軟感和深厚的味道是特色。', ru: 'Качественное блюдо с японской свининой. Характеризуется нежностью и глубоким вкусом.' },
    ingredients: { ja: '国産豚角煮、ワンタン麺、青ネギ、スープ', en: 'Japanese pork cubes, wonton noodles, green onion, soup', 'zh-CN': '国产猪角煮、云吞面、葱段、汤', 'zh-TW': '國產豬角煮、雲吞麵、蔥段、湯', ru: 'Японская свинина, лапша вонтон, зеленый лук, суп' }
  },
  {
    id: 'lunch-set-4',
    cat: 'set',
    price: '¥1,500',
    img: '[Placeholder: 午间定食4]',
    tags: ['ランチセット', '麺セット', '香港'],
    name: { ja: '香港伝統牛バラ麺セット', en: 'Lunch Set ④ - Hong Kong Traditional Beef Belly Noodles', 'zh-CN': '午间定食④ - 香港传统牛腩面', 'zh-TW': '午間定食④ - 香港傳統牛腩麵', ru: 'Ланч-сет ④ - Гонконгская традиционная лапша с говядиной' },
    desc: { ja: '香港の伝統的な調理法で作る牛バラ麺。煮込まれた牛肉の香りと深い味わいが特徴。', en: 'Beef belly noodles prepared in traditional Hong Kong style. Rich aroma and deep flavor.', 'zh-CN': '采用香港传统烹饪方法制作的牛腩面。煮制牛肉的香气和深厚味道是特色。', 'zh-TW': '採用香港傳統烹飪方法製作的牛腩麵。煮製牛肉的香氣和深厚味道是特色。', ru: 'Лапша с говядиной, приготовленная в традиционном гонконгском стиле. Богатый аромат и глубокий вкус.' },
    ingredients: { ja: '牛バラ肉、ワンタン麺、八角・シナモンの香り、スープ', en: 'Beef belly, wonton noodles, star anise and cinnamon aroma, soup', 'zh-CN': '牛腩、云吞面、八角肉桂香气、汤', 'zh-TW': '牛腩、雲吞麵、八角肉桂香氣、湯', ru: 'Говядина, лапша вонтон, ароматизированная анисом и корицей, суп' }
  },
  {
    id: 'lunch-set-5',
    cat: 'set',
    price: '¥1,500',
    img: '[Placeholder: 午间定食5]',
    tags: ['ランチセット', '麺セット', '担々麺'],
    name: { ja: '担々麺セット', en: 'Lunch Set ⑤ - Tantanmen Noodle Set', 'zh-CN': '午间定食⑤ - 担担面套餐', 'zh-TW': '午間定食⑤ - 擔擔麵套餐', ru: 'Ланч-сет ⑤ - Набор лапши Тантан' },
    desc: { ja: 'ごま油とラー油の香りが特徴の四川麻辣担々麺。辛さの中にも奥深い味わいがあります。', en: 'Sichuan-style spicy tantan noodles with sesame and chili oil. Complex flavor beneath the heat.', 'zh-CN': '具有芝麻油和辣油香气的四川麻辣担担面。辣味中蕴含深厚的味道。', 'zh-TW': '具有芝麻油和辣油香氣的四川麻辣擔擔麵。辣味中蘊含深厚的味道。', ru: 'Сычуаньская острая лапша тантан с ароматом кунжутного и чилийского масла. Сложный вкус под жаром.' },
    ingredients: { ja: 'ラー油・ごま油・挽肉・ピーナッツバター、麺、スープ', en: 'Chili oil, sesame oil, ground meat, peanut butter, noodles, soup', 'zh-CN': '辣油、芝麻油、肉末、花生酱、面条、汤', 'zh-TW': '辣油、芝麻油、肉末、花生醬、麵條、湯', ru: 'Масло чили, кунжутное масло, фарш, арахисовое масло, лапша, суп' }
  },

  // ===== 茶宴 (tea party) =====
  {
    id: 'tea-party-premium',
    cat: 'tea-party',
    price: '¥1,950',
    img: '[Placeholder: 万葉軒飲茶宴]',
    tags: ['茶宴', 'セット', '点心5品', '麺6選1'],
    name: { ja: '万葉軒飲茶宴 ', en: 'Manyoken Yumcha Banquet ', 'zh-CN': '万叶轩饮茶宴 ', 'zh-TW': '萬葉軒飲茶宴 ', ru: 'Банкет Мандзёкэн ' },
    desc: { ja: '人気の5種類の点心と、選べる6種類の麺から1つを選べるお得なセットコース。海老蒸し餃子、豚肉と海老焼売、国産豚小籠包、揚げ五目もち、揚げ五目春巻の厳選点心5品と、名物ワンタン麺や担々麺など自慢の麺をお選びください。', en: 'Value set course featuring 5 popular dim sum and your choice of 1 from 6 noodle varieties. Steamed shrimp dumpling, pork & shrimp dumpling, juicy pork bun, fried sticky rice cake, fried spring roll - combined with signature wonton noodles or tantan noodles.', 'zh-CN': '精选5种点心搭配6选1面条的优惠套餐。海虾蒸饺、猪肉虾烧卖、国产猪小笼包、炸五目糯米糕、炸五目春卷，配搭招牌云吞面或担担面等招牌面条。', 'zh-TW': '精選5種點心搭配6選1麵條的優惠套餐。海蝦蒸餃、豬肉蝦燒賣、國產豬小籠包、炸五目糯米糕、炸五目春卷，搭配招牌雲吞麵或擔擔麵等招牌麵條。', ru: 'Выгодный набор из 5 популярных тим-самов и выбора 1 из 6 видов лапши. Паровые креветочные клецки, жареные пельмени с свининой, булочки с фаршем, жареный рисовый пирог, жареные рулеты весна - в сочетании с фирменной лапшой вонтон или тантан.' },
    ingredients: { ja: '海老蒸し餃子・豚肉と海老焼売・国産豚小籠包・揚げ五目もち・揚げ五目春巻 + 名物えびワンタン麺(塩/醤油)/国産豚角煮麺/香港伝統牛バラ麺/担々麺から1つ選択', en: 'Steamed shrimp dumpling, pork & shrimp dumpling, juicy pork bun, fried sticky rice cake, fried spring roll + choice of: Shrimp Wonton Noodles (salt/soy), Japanese Pork Belly Noodles, Hong Kong Beef Belly Noodles, or Tantan Noodles', 'zh-CN': '海虾蒸饺、猪肉虾烧卖、国产猪小笼包、炸五目糯米糕、炸五目春卷 + 招牌虾云吞面(盐/酱油)/国产猪角煮面/香港传统牛腩面/担担面 (选1种)', 'zh-TW': '海蝦蒸餃、豬肉蝦燒賣、國產豬小籠包、炸五目糯米糕、炸五目春卷 + 招牌蝦雲吞麵(鹽/醬油)/國產豬角煮麵/香港傳統牛腩麵/擔擔麵 (選1種)', ru: 'Паровые креветочные клецки, жареные пельмени, булочки с фаршем, жареный рисовый пирог, жареные рулеты + выбор одного: Лапша с креветочным вонтон (соль/соевый соус), японская лапша с беллем, гонконгская лапша с говядиной или лапша тантан' }
  },

  // ===== 点心 - 蒸 (steam) =====
  {
    id: 'ebi-mushi',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥550',
    priceNote: '(2個)',
    img: '[Placeholder: 海老蒸し餃子]',
    tags: ['蒸し点心', '手作り', '海老'],
    name: { ja: '海老の蒸し餃子', en: 'Steamed Shrimp Dumplings', 'zh-CN': '鲜虾蒸饺', 'zh-TW': '鮮蝦蒸餃', ru: 'Паровые пельмени с креветками' },
    desc: { ja: 'ぷりぷりの海老を閉じ込めた手作り蒸し餃子。薄い皮の中に海老の旨味がぎっしり詰まっています。', en: 'Handmade steamed shrimp dumplings. Plump shrimp wrapped in thin, delicate skin.', 'zh-CN': '手工制作的鲜虾蒸饺。薄皮中包裹着饱满的虾仁。', 'zh-TW': '手工製作的鮮蝦蒸餃。薄皮中包裹著飽滿的蝦仁。', ru: 'Ручные паровые пельмени с креветками.' },
    ingredients: { ja: '海老、豚肉、片栗粉', en: 'Shrimp, pork, potato starch', 'zh-CN': '虾仁、猪肉、淀粉', 'zh-TW': '蝦仁、豬肉、澱粉', ru: 'Креветки, свинина, крахмал' }
  },
  {
    id: 'buta-ebi-shumai',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥550',
    priceNote: '(2個)',
    img: '[Placeholder: 焼売]',
    tags: ['蒸し点心', '手作り', '豚肉・海老'],
    name: { ja: '豚肉と海老の焼売', en: 'Pork & Shrimp Shumai', 'zh-CN': '猪肉虾仁烧卖', 'zh-TW': '豬肉蝦仁燒賣', ru: 'Сумай со свининой и креветками' },
    desc: { ja: '国産豚肉と海老を黄金比でブレンドした焼売。しっかりとした食感と、口の中で広がる肉汁が特徴です。', en: 'Pork and shrimp blended in a golden ratio. Known for its moist texture and savory juices.', 'zh-CN': '日产猪肉与虾仁以黄金比例混合制作的烧卖。口感湿润细嫩，入口肉汁四溢。', 'zh-TW': '日產豬肉與蝦仁以黃金比例混合製作的燒賣。口感濕潤細嫩，入口肉汁四溢。', ru: 'Свинина и креветки в золотой пропорции.' },
    ingredients: { ja: '国産豚肉、海老', en: 'Domestic pork, shrimp', 'zh-CN': '国产猪肉、虾仁', 'zh-TW': '國產豬肉、蝦仁', ru: 'Свинина, креветки' }
  },
  {
    id: 'kani-mushi',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥600',
    priceNote: '(2個)',
    img: '[Placeholder: 蟹蒸し餃子]',
    tags: ['蒸し点心', '蟹'],
    name: { ja: '蟹蒸し餃子', en: 'Crab Dumplings', 'zh-CN': '蟹肉蒸饺', 'zh-TW': '蟹肉蒸餃', ru: 'Паровые пельмени с крабом' },
    desc: { ja: '蟹の旨味が詰まった贅沢な蒸し餃子。', en: 'Luxurious steamed crab dumplings.', 'zh-CN': '蟹肉蒸饺，鲜美无比。', 'zh-TW': '蟹肉蒸餃，鮮美無比。', ru: 'Паровые пельмени с крабом.' },
    ingredients: { ja: '蟹肉、豚肉、片栗粉', en: 'Crab meat, pork, potato starch', 'zh-CN': '蟹肉、猪肉、淀粉', 'zh-TW': '蟹肉、豬肉、澱粉', ru: 'Краб, свинина, крахмал' }
  },
  {
    id: 'kani-miso-shumai',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥600',
    priceNote: '(2個)',
    img: 'assets-source/feedback/user-photos/recommended_img_007_640x640_rect_63b8f5b65b495af1f0a62e1a9a86a00b.jpg',
    tags: ['蒸し点心', '蟹味噌', '海老'],
    name: { ja: '蟹味噌入り海老の焼売', en: 'Shrimp Shumai with Crab Miso', 'zh-CN': '蟹黄豆浸虾仁烧卖', 'zh-TW': '蟹黃豆浸蝦仁燒賣', ru: 'Сумай с креветками и крабовым мисо' },
    desc: { ja: '蟹味噌が香る特製焼売。', en: 'Special shumai with crab miso flavor.', 'zh-CN': '蟹黄豆特制烧卖。', 'zh-TW': '蟹黃豆特製燒賣。', ru: 'Сумай с крабовым мисо.' },
    ingredients: { ja: '海老、蟹味噌、豚肉', en: 'Shrimp, crab miso, pork', 'zh-CN': '虾仁、蟹黄、猪肉', 'zh-TW': '蝦仁、蟹黃、豬肉', ru: 'Креветки, крабовый мисо, свинина' }
  },
  {
    id: 'shoronpo',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥600',
    priceNote: '(2個)',
    img: 'assets-source/feedback/user-photos/recommended_img_049_640x640_rect_075ca72d99970b815e5e49f502a2d40d.jpg',
    tags: ['蒸し点心', '手作り', '国産豚'],
    name: { ja: '国産銘柄豚小籠包', en: 'Domestic Pork Xiaolongbao', 'zh-CN': '国产猪肉小笼包', 'zh-TW': '國產豬肉小籠包', ru: 'Сяолунбао с домашней свининой' },
    desc: { ja: '国産銘柄豚の肉汁が溢れる手作り小籠包。薄い皮の中にたっぷりのスープが詰まっています。', en: 'Handmade xiaolongbao bursting with savory soup inside thin wrappers.', 'zh-CN': '国产猪肉小笼包，肉汁四溢。', 'zh-TW': '國產豬肉小籠包，肉汁四溢。', ru: 'Сяолунбао с сочной свининой.' },
    ingredients: { ja: '国産銘柄豚、片栗粉', en: 'Premium domestic pork, potato starch', 'zh-CN': '国产猪肉、淀粉', 'zh-TW': '國產豬肉、澱粉', ru: 'Премиальная свинина, крахмал' }
  },
  {
    id: 'fukahire-shoronpo',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥900',
    priceNote: '(2個)',
    img: '[Placeholder: ふかひれ小籠包]',
    tags: ['蒸し点心', '高級', 'ふかひれ'],
    name: { ja: 'ふかひれ入り小籠包', en: "Shark's Fin Xiaolongbao", 'zh-CN': '鱼翅汤小笼包', 'zh-TW': '魚翅湯小籠包', ru: 'Сяолунбао с акульим плавником' },
    desc: { ja: '高級ふかひれを贅沢に使った小籠包。', en: "Luxurious xiaolongbao with shark's fin.", 'zh-CN': '鱼翅汤小笼包，奢华之选。', 'zh-TW': '魚翅湯小籠包，奢華之選。', ru: 'Сяолунбао с акульим плавником.' },
    ingredients: { ja: 'ふかひれ、豚肉、スープ', en: "Shark's fin, pork, soup stock", 'zh-CN': '鱼翅、猪肉、高汤', 'zh-TW': '魚翅、豬肉、高湯', ru: 'Акульий плавник, свинина, бульон' }
  },
  {
    id: 'char-siu-man',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥650',
    priceNote: '(2個)',
    img: '[Placeholder: チャーシューまん]',
    tags: ['蒸し点心', 'チャーシュー'],
    name: { ja: 'チャーシューまん', en: 'Char Siu Bao', 'zh-CN': '叉烧包', 'zh-TW': '叉燒包', ru: 'Паровая булочка с ча сиу' },
    desc: { ja: '甘じょっぱい自家製チャーシューを包んだ包子。', en: 'Steamed bun filled with sweet and savory homemade char siu.', 'zh-CN': '叉烧包，甜咸适口。', 'zh-TW': '叉燒包，甜鹹適口。', ru: 'Паровая булочка с ча сиу.' },
    ingredients: { ja: '自家製チャーシュー、中力粉、砂糖', en: 'Homemade char siu, flour, sugar', 'zh-CN': '秘制叉烧、中筋面粉、糖', 'zh-TW': '秘制叉燒、中筋麵粉、糖', ru: 'Домашний ча сиу, мука, сахар' }
  },
  {
    id: 'spareribs',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥1,000',
    img: '[Placeholder: スペアリブ]',
    tags: ['蒸し点心', '豆鼓'],
    name: { ja: '骨付きスペアリブの豆鼓蒸し', en: 'Black Bean Spareribs', 'zh-CN': '豉汁蒸排骨', 'zh-TW': '豉汁蒸排骨', ru: 'Рёбрышки на пару с чёрными бобами' },
    desc: { ja: '豆鼓の風味が香る骨付きスペアリブ。', en: 'Spareribs steamed with black bean sauce.', 'zh-CN': '豉汁蒸排骨。', 'zh-TW': '豉汁蒸排骨。', ru: 'Рёбрышки на пару с соусом из чёрных бобов.' },
    ingredients: { ja: '豚スペアリブ、豆鼓', en: 'Pork spareribs, black bean', 'zh-CN': '猪排骨、豆豉', 'zh-TW': '豬排骨、豆豉', ru: 'Свиные рёбра, чёрные бобы' }
  },
  {
    id: 'yakusho-mushi',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥1,100',
    img: '[Placeholder: 薬膳蒸し]',
    tags: ['蒸し点心', '薬膳，林さんのおすすめ'],
    name: { ja: '海老と豚肉の薬膳蒸し', en: 'Herbal Shrimp & Pork', 'zh-CN': '虾仁猪肉药膳蒸', 'zh-TW': '蝦仁豬肉藥膳蒸', ru: 'Паровые креветки с травами' },
    desc: { ja: '林さんのおすすめ。薬膳の香りが漂う一品。', en: "Chef's recommendation. Steamed with medicinal herbs.", 'zh-CN': '林师傅推荐。药膳蒸制。', 'zh-TW': '林師傅推薦。藥膳蒸製。', ru: 'Рекомендация шефа. На пару с травами.' },
    ingredients: { ja: '海老、豚肉、虫草花、党参', en: 'shrimp, pork, cordyceps flowers, codonopsis root', 'zh-CN': '虾仁、猪肉、虫草花、党参', 'zh-TW': '蝦仁、豬肉、蟲草花、黨參', ru: 'креветки, свинина, цветки кордицепса, корень даншэнь' }
  },
  {
    id: 'chimaki',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥900',
    img: '[Placeholder: ちまき]',
    tags: ['蒸し点心', '蓮の葉'],
    name: { ja: '蓮の葉ちまき', en: 'Lotus Leaf Rice', 'zh-CN': '荷叶糯米鸡', 'zh-TW': '荷葉糯米雞', ru: 'Липкий рис в листе лотоса' },
    desc: { ja: '蓮の葉の香りが移ったもちもちのちまき。', en: 'Sticky rice wrapped in lotus leaf.', 'zh-CN': '荷叶糯米鸡。', 'zh-TW': '荷葉糯米雞。', ru: 'Липкий рис в листе лотоса.' },
    ingredients: { ja: 'もち米、鶏肉、蓮の葉', en: 'Sticky rice, chicken, lotus leaf', 'zh-CN': '糯米、鸡肉、荷叶', 'zh-TW': '糯米、雞肉、荷葉', ru: 'Липкий рис, курица, лист лотоса' }
  },

  {
    id: 'nira-ebi-mushi',
    cat: 'dimsum',
    subcat: 'steam',
    price: '¥550',
    priceNote: '(2個)',
    img: '[Placeholder: ニラ海老蒸し餃子]',
    tags: ['蒸し点心', '手作り', 'ニラ', '海老'],
    name: { ja: 'ニラ海老蒸し餃子', en: 'Steamed Chive & Shrimp Dumplings', 'zh-CN': '韭菜鲜虾饺', 'zh-TW': '韭菜鮮蝦餃', ru: 'Паровые пельмени с чесночным луком и креветками' },
    desc: { ja: 'ニラと海老の旨味が詰まった手作り蒸し餃子。', en: 'Handmade steamed dumplings with chives and shrimp.', 'zh-CN': '韭菜虾仁手工蒸饺。', 'zh-TW': '韭菜蝦仁手工蒸餃。', ru: 'Ручные паровые пельмени с луком и креветками.' },
    ingredients: { ja: '海老、ニラ、片栗粉', en: 'Shrimp, chives, potato starch', 'zh-CN': '虾仁、韭菜、淀粉', 'zh-TW': '蝦仁、韭菜、澱粉', ru: 'Креветки, лук-батун, крахмал' }
  },

  // ===== 点心 - 煎 (pan) =====
  {
    id: 'daikon-mochi',
    cat: 'dimsum',
    subcat: 'pan',
    price: '¥550',
    priceNote: '(2個)',
    img: 'assets-source/feedback/user-photos/recommended_img_032_640x640_rect_339e129a5c68d4151527ed4e6b001248.jpg',
    tags: ['焼き点心', '大根'],
    name: { ja: '大根餅', en: 'Turnip Cake', 'zh-CN': '萝卜糕', 'zh-TW': '蘿蔔糕', ru: 'Пирог с редькой' },
    desc: { ja: '外はカリッと中はもちもちの大根餅。', en: 'Turnip cake, crispy outside and chewy inside.', 'zh-CN': '萝卜糕，外酥内糯。', 'zh-TW': '蘿蔔糕，外酥內糯。', ru: 'Пирог с редькой, хрустящий снаружи.' },
    ingredients: { ja: '大根、干し海老、中力粉', en: 'Daikon radish, dried shrimp, flour', 'zh-CN': '白萝卜、干虾、面粉', 'zh-TW': '白蘿蔔、乾蝦、麵粉', ru: 'Дайкон, сушёные креветки, мука' }
  },
  {
    id: 'yaki-gyoza',
    cat: 'dimsum',
    subcat: 'pan',
    price: '¥550',
    priceNote: '(2個)',
    img: '[Placeholder: 焼き餃子]',
    tags: ['焼き点心', 'ニラ', '海老'],
    name: { ja: '焼きニラ海老餃子', en: 'Pan-fried Chive Shrimp Gyoza', 'zh-CN': '煎韭菜虾饺', 'zh-TW': '煎韭菜蝦粿', ru: 'Жареные пельмени с луком и креветками' },
    desc: { ja: 'ニラと海老の香ばしい焼き餃子。', en: 'Pan-fried chives and shrimp dumplings.', 'zh-CN': '煎韭菜虾饺。', 'zh-TW': '煎韭菜蝦粿。', ru: 'Жареные пельмени с луком и креветками.' },
    ingredients: { ja: '海老、ニラ、餃子の皮', en: 'Shrimp, chives, gyoza wrappers', 'zh-CN': '虾仁、韭菜、饺子皮', 'zh-TW': '蝦仁、韭菜、餃子皮', ru: 'Креветки, лук-батун, оболочки' }
  },

  // ===== 点心 - 炸 (deep) =====
  {
    id: 'age-gyoza',
    cat: 'dimsum',
    subcat: 'deep',
    price: '¥550',
    priceNote: '(2個)',
    img: '[Placeholder: 揚げ餃子]',
    tags: ['揚げ点心', '手作り'],
    name: { ja: '揚げ餃子', en: 'Fried Gyoza', 'zh-CN': '炸饺子', 'zh-TW': '炸餃子', ru: 'Жареные гёдза' },
    desc: { ja: 'サクサクの衣に包まれた手作り揚げ餃子。', en: 'Crispy handmade fried gyoza.', 'zh-CN': '手工炸饺子，外酥里嫩。', 'zh-TW': '手工炸餃子，外酥裡嫩。', ru: 'Хрустящие ручные жареные гёдза.' },
    ingredients: { ja: '豚肉、海老、餃子の皮', en: 'Pork, shrimp, gyoza wrappers', 'zh-CN': '猪肉、虾仁、饺子皮', 'zh-TW': '豬肉、蝦仁、餃子皮', ru: 'Свинина, креветки, оболочки' }
  },
  {
    id: 'ebi-age-harumaki',
    cat: 'dimsum',
    subcat: 'deep',
    price: '¥600',
    priceNote: '(2本)',
    img: '[Placeholder: 海老湯葉春巻]',
    tags: ['揚げ点心', '海老', '湯葉'],
    name: { ja: '海老湯葉春巻', en: 'Shrimp & Beancurd Roll', 'zh-CN': '腐皮芫荽春卷', 'zh-TW': '腐皮蕪荽春卷', ru: 'Спринг-ролл с креветками и тофу-супой' },
    desc: { ja: '湯葉で海老を包み揚げた春巻。外はサクサク、中はぷりぷり。', en: 'Shrimp wrapped in yuba sheets and deep-fried. Crispy outside, plump inside.', 'zh-CN': '腐皮包裹虾仁炸制，外酥里弹。', 'zh-TW': '腐皮包裹蝦仁炸制，外酥裡彈。', ru: 'Креветки в тофу-супе, обжаренные во фритюре.' },
    ingredients: { ja: '海老、湯葉、パクチー、春巻の皮', en: 'Shrimp, yuba (beancurd sheet), cilantro, spring roll wrappers', 'zh-CN': '虾仁、腐皮、芫荽、春卷皮', 'zh-TW': '蝦仁、腐皮、蕪荽、春卷皮', ru: 'Креветки, тофу-супа, кинза, оболочки' }
  },
  {
    id: 'ebi-puri-harumaki',
    cat: 'dimsum',
    subcat: 'deep',
    price: '¥600',
    priceNote: '(2本)',
    img: '[Placeholder: エビぷりぷり春巻]',
    tags: ['揚げ点心', '海老', '名物'],
    name: { ja: 'エビぷりぷり春巻', en: 'Plump Shrimp Spring Rolls', 'zh-CN': '弹牙虾春卷', 'zh-TW': '彈牙蝦春卷', ru: 'Спринг-роллы с упругими креветками' },
    desc: { ja: 'えびえびの食感がたまらない春巻。', en: 'Spring rolls with irresistible bouncy shrimp texture.', 'zh-CN': '弹牙虾肉春卷，口感绝佳。', 'zh-TW': '彈牙蝦肉春卷，口感絕佳。', ru: 'Спринг-роллы с нежными креветками.' },
    ingredients: { ja: '海老、豚肉、春巻の皮', en: 'Shrimp, pork, spring roll wrappers', 'zh-CN': '虾仁、猪肉、春卷皮', 'zh-TW': '蝦仁、豬肉、春卷皮', ru: 'Креветки, свинина, оболочки' }
  },
  {
    id: 'ensui-gyoza',
    cat: 'dimsum',
    subcat: 'deep',
    price: '¥550',
    priceNote: '(2個)',
    img: '[Placeholder: 揚げ五目もち]',
    tags: ['揚げ点心', '五目', 'もち'],
    name: { ja: '揚げ五目もち', en: 'Fried Five-Flavor Mochi', 'zh-CN': '咸水饺', 'zh-TW': '咸水餃', ru: 'Жареные рисовые клецки с пятью вкусами' },
    desc: { ja: 'もちもちの皮の中に五目具材が入った揚げ餃子。', en: 'Chewy fried dumplings with five kinds of filling.', 'zh-CN': '外糯内鲜的五味炸饺。', 'zh-TW': '外糯內鮮的五味炸餃。', ru: 'Жареные жевательные пельмени с пятью начинками.' },
    ingredients: { ja: 'もち米粉、砂糖、ピーナッツ', en: 'Glutinous rice flour, sugar, peanuts', 'zh-CN': '糯米粉、糖、花生', 'zh-TW': '糯米粉、糖、花生', ru: 'Клейкий рис, сахар, арахис' }
  },
  {
    id: 'harumaki',
    cat: 'dimsum',
    subcat: 'deep',
    price: '¥550',
    priceNote: '(2本)',
    img: 'assets-source/feedback/user-photos/recommended_img_015_640x640_rect_a9efca7a657963481a4a5137969195de.jpg',
    tags: ['揚げ点心', '五目'],
    name: { ja: '五目揚げ春巻', en: 'Spring Rolls', 'zh-CN': '什锦炸春卷', 'zh-TW': '什錦炸春卷', ru: 'Спринг-роллы' },
    desc: { ja: 'サクサクの衣に五目具材が詰まった春巻。', en: 'Crispy spring rolls with five kinds of filling.', 'zh-CN': '什锦炸春卷，酥脆可口。', 'zh-TW': '什錦炸春卷，酥脆可口。', ru: 'Хрустящие спринг-роллы.' },
    ingredients: { ja: '豚肉、エビ、筍、 春巻の皮', en: 'Pork, shrimp, dried shiitake, glass noodles, spring roll wrappers', 'zh-CN': '猪肉、虾仁、竹笋、春卷皮', 'zh-TW': '豬肉、蝦仁、筍、春卷皮', ru: 'Свинина, креветки, шиитаке, стеклянная лапша, оболочки' }  },
  {
    id: 'age-wonton',
    cat: 'dimsum',
    subcat: 'deep',
    price: '¥700',
    priceNote: '(5個)',
    img: '[Placeholder: 揚げワンタン]',
    tags: ['揚げ点心', '名物'],
    name: { ja: '名物揚げワンタン', en: 'Signature Fried Wontons', 'zh-CN': '招牌炸云吞', 'zh-TW': '招牌炸雲吞', ru: 'Фирменные жареные вонтон' },
    desc: { ja: '名物のサクサク揚げワンタン。', en: 'Our signature crispy fried wontons.', 'zh-CN': '招牌炸云吞，酥脆美味。', 'zh-TW': '招牌炸雲吞，酥脆美味。', ru: 'Фирменные хрустящие жареные вонтоны.' },
    ingredients: { ja: '豚肉、海老、ワンタンの皮', en: 'Pork, shrimp, wonton wrappers', 'zh-CN': '猪肉、虾仁、云吞皮', 'zh-TW': '豬肉、蝦仁、雲吞皮', ru: 'Свинина, креветки, оболочки вонтон' }
  },

  // ===== 主食 - 面 (staple) =====
  {
    id: 'wantan-men-shoyu',
    cat: 'staple',
    subcat: 'noodle',
    price: '¥1,000',
    img: 'assets-source/feedback/user-photos/recommended_img_046_640x640_rect_640986c3c1a065be4889a9f1f3a2c72a.jpg',
    tags: ['看板商品', '麺類', '醤油'],
    name: { ja: '名物醤油海老ワンタン麺', en: 'Signature Shoyu Wonton Noodles', 'zh-CN': '招牌酱油鲜虾云吞面', 'zh-TW': '招牌醬油鮮蝦雲吞麵', ru: 'Вонтон с креветками в соевом бульоне' },
    desc: { ja: '看板商品。店主手作りの海老ワンタンが自慢。醤油ベースの本格スープ。', en: 'Our signature dish. Handmade shrimp wontons in soy sauce broth.', 'zh-CN': '万叶轩招牌。手工鲜虾云吞配酱油汤底。', 'zh-TW': '萬葉軒招牌。手工鮮蝦雲吞配醬油湯底。', ru: 'Фирменное блюдо. Вонтон с креветками в соевом бульоне.' },
    ingredients: { ja: '海老ワンタン、中華麺、醤油スープ、チャーシュー、ネギ', en: 'Shrimp wontons, Chinese noodles, soy broth, char siu, scallion', 'zh-CN': '鲜虾云吞、中式面条、酱油汤底、叉烧、葱', 'zh-TW': '鮮蝦雲吞、中式麵條、醬油湯底、叉燒、蔥', ru: 'Вонтон с креветками, лапша, соевый бульон, ча сиу, лук' }
  },
  {
    id: 'wantan-men-shio',
    cat: 'staple',
    subcat: 'noodle',
    price: '¥1,000',
    img: 'assets-source/feedback/user-photos/recommended_img_011_640x640_rect_b843746ccad9357c03dd2cc6b510700e.jpg',
    tags: ['看板商品', '麺類', '塩'],
    name: { ja: '名物塩海老ワンタン麺', en: 'Signature Shio Wonton Noodles', 'zh-CN': '招牌盐味鲜虾云吞面', 'zh-TW': '招牌鹹味鮮蝦雲吞麵', ru: 'Вонтон с креветками в солёном бульоне' },
    desc: { ja: '澄んだ塩スープで海老の旨味を堪能。', en: 'Clear salt broth to enjoy the shrimp flavor.', 'zh-CN': '清澈盐汤，尽享虾鲜。', 'zh-TW': '清澈鹽湯，盡享蝦鮮。', ru: 'Прозрачный солёный бульон с креветками.' },
    ingredients: { ja: '海老ワンタン、中華麺、塩スープ、三つ葉', en: 'Shrimp wontons, Chinese noodles, salt broth, mitsuba', 'zh-CN': '鲜虾云吞、中式面条、盐汤、三叶芹', 'zh-TW': '鮮蝦雲吞、中式麵條、鹽湯、三葉芹', ru: 'Вонтон с креветками, лапша, солёный бульон, мицуба' }
  },
  {
    id: 'buta-kakuni-men',
    cat: 'staple',
    subcat: 'noodle',
    price: '¥1,100',
    img: 'assets-source/feedback/user-photos/recommended_img_038_640x640_rect_bd576618cdbbeec0b804c81b7b2d5210.jpg',
    tags: ['麺類', '国産豚'],
    name: { ja: '国産豚角煮麺', en: 'Pork Belly Noodles', 'zh-CN': '日式红烧肉面', 'zh-TW': '日式紅燒肉麵', ru: 'Лапша с томлёной свининой' },
    desc: { ja: 'とろとろの国産豚角煮がのった一杯。', en: 'Noodles topped with melt-in-your-mouth domestic pork belly.', 'zh-CN': '国产猪肉角煮面，入口即化。', 'zh-TW': '國產豬肉角煮麵，入口即化。', ru: 'Лапша с тающей во рту свининой.' },
    ingredients: { ja: '国産豚角煮、中華麺、醤油ダレ', en: 'Domestic pork belly, Chinese noodles, soy sauce', 'zh-CN': '国产猪肉角煮、中式面条、酱油汁', 'zh-TW': '國產豬肉角煮、中式麵條、醬油汁', ru: 'Томлёная свинина, лапша, соевый соус' }
  },
  {
    id: 'gyu-bara-men',
    cat: 'staple',
    subcat: 'noodle',
    price: '¥1,100',
    img: 'assets-source/feedback/user-photos/recommended_img_022_640x640_rect_7e2512a7f4ef3510e5e3011511e07226.jpg',
    tags: ['麺類', '香港伝統'],
    name: { ja: '香港伝統牛バラ麺', en: 'HK-style Beef Brisket Noodles', 'zh-CN': '香港传统牛腩面', 'zh-TW': '香港傳統牛腩麵', ru: 'Традиционная гонконгская лапша с говядиной' },
    desc: { ja: '香港伝統の牛バラ煮込み麺。', en: 'Traditional Hong Kong beef brisket noodles.', 'zh-CN': '香港传统牛腩面。', 'zh-TW': '香港傳統牛腩麵。', ru: 'Традиционная гонконгская лапша с говядиной.' },
    ingredients: { ja: '牛バラ、中華麺、ダイスの葉、牛バラ煮込みスープ', en: 'Beef brisket, Chinese noodles, radish leaves, brisket broth', 'zh-CN': '牛腩、中式面条、萝卜叶、牛腩汤', 'zh-TW': '牛腩、中式麵條、蘿蔔葉、牛腩湯', ru: 'Говяжья грудинка, лапша, ботва редиса, бульон' }
  },
  {
    id: 'tantan-men',
    cat: 'staple',
    subcat: 'noodle',
    price: '¥1,000',
    img: 'assets-source/feedback/user-photos/recommended_img_001_640x640_rect_d83008777c76a16321bd436f733d4302.jpg',
    tags: ['麺類', '胡麻'],
    name: { ja: '担々麺', en: 'Tantan Noodles', 'zh-CN': '担担面', 'zh-TW': '擔擔麵', ru: 'Тантан лапша' },
    desc: { ja: '胡麻香る濃厚な担々麺。', en: 'Rich tantan  noodles with sesame aroma.', 'zh-CN': '芝麻香浓的担担面。', 'zh-TW': '芝麻香濃的擔擔麵。', ru: 'Тантан лапша с ароматом кунжута.' },
    ingredients: { ja: '豚挽肉、中華麺、胡麻ペースト、ラー油、チャーシュー', en: 'Ground pork, Chinese noodles, sesame paste, chili oil, char siu', 'zh-CN': '日式红烧肉、细面、芝麻酱、辣椒油、叉烧', 'zh-TW': '日式紅燒肉、細麵、芝麻醬、辣椒油、叉燒', ru: 'Фарш, лапша, кунжутная паста, масло чили, ча сиу' }
  },

  // ===== 主食 - 饭・粥 (staple) =====
  {
    id: 'gyu-bara-gohan',
    cat: 'staple',
    subcat: 'rice',
    price: '¥1,100',
    img: 'assets-source/feedback/user-photos/recommended_img_048_640x640_rect_075ca72d99970b815e5e49f502a2d40d.jpg',
    tags: ['ご飯', 'ワンタンスープ付き'],
    name: { ja: '香港伝統牛バラご飯', en: 'HK-style Beef Brisket Rice', 'zh-CN': '香港传统牛腩饭', 'zh-TW': '香港傳統牛腩飯', ru: 'Традиционный гонконгский рис с говядиной' },
    desc: { ja: 'ワンタンスープ付き。香港伝統の牛バラ飯。', en: 'With wonton soup. Traditional Hong Kong beef brisket rice.', 'zh-CN': '附云吞汤。香港传统牛腩饭。', 'zh-TW': '附雲吞湯。香港傳統牛腩飯。', ru: 'С супом вонтон. Традиционный рис с говядиной.' },
    ingredients: { ja: '牛バラ煮込み、白飯、ワンタンスープ', en: 'Braised beef brisket, white rice, wonton soup', 'zh-CN': '牛腩、白饭、云吞汤', 'zh-TW': '牛腩、白飯、雲吞湯', ru: 'Томлёная говядина, рис, суп вонтон' }
  },
  {
    id: 'chashu-chahan',
    cat: 'staple',
    subcat: 'rice',
    price: '¥1,100',
    img: 'assets-source/feedback/user-photos/recommended_img_005_640x640_rect_cb52fa5df39b350ce06990c76077acd4.jpg',
    tags: ['ご飯', '夕食のみ'],
    name: { ja: 'チャーシュー炒飯', en: 'Char Siu Fried Rice', 'zh-CN': '叉烧炒饭', 'zh-TW': '叉燒炒飯', ru: 'Жареный рис с ча сиу' },
    desc: { ja: '自家製チャーシュー入り炒飯。（夕食のみ）', en: 'Fried rice with homemade char siu. (Dinner only)', 'zh-CN': '自制叉烧炒饭。（仅晚餐）', 'zh-TW': '自製叉燒炒飯。（僅晚餐）', ru: 'Жареный рис с домашним ча сиу. (Только ужин)' },
    ingredients: { ja: '自家製チャーシュー、卵、ネギ、白飯', en: 'Homemade char siu, egg, scallion, white rice', 'zh-CN': '自制叉烧丁、鸡蛋、葱、白饭', 'zh-TW': '自製叉燒丁、雞蛋、蔥、白飯', ru: 'Домашний ча сиу, яйцо, лук, рис' }
  },
  {
    id: 'kaisen-chahan',
    cat: 'staple',
    subcat: 'rice',
    price: '¥1,300',
    img: 'assets-source/feedback/user-photos/recommended_img_020_640x640_rect_9e8c4e2a0a15551b89b70c25dd52b0c9.jpg',
    tags: ['ご飯', '夕食のみ'],
    name: { ja: '海鮮炒飯', en: 'Seafood Fried Rice', 'zh-CN': '海鲜炒饭', 'zh-TW': '海鮮炒飯', ru: 'Жареный рис с морепродуктами' },
    desc: { ja: '海鮮の旨味が詰まった炒飯。', en: 'Seafood fried rice. ', 'zh-CN': '海鲜炒饭。', 'zh-TW': '海鮮炒飯。', ru: 'Жареный рис с морепродуктами. ' },
    ingredients: { ja: '海老、イカ、卵、ネギ、白飯', en: 'Shrimp, squid, egg, scallion, white rice', 'zh-CN': '虾仁、鱿鱼、鸡蛋、葱、白饭', 'zh-TW': '蝦仁、魷魚、雞蛋、蔥、白飯', ru: 'Креветки, кальмар, яйцо, лук, рис' }
  },
  {
    id: 'kaisen-okayu',
    cat: 'staple',
    subcat: 'congee',
    price: '¥1,100',
    img: '[Placeholder: 海鮮粥]',
    tags: ['お粥', '夕食のみ'],
    name: { ja: '海鮮お粥', en: 'Seafood Congee', 'zh-CN': '海鲜粥', 'zh-TW': '海鮮粥', ru: 'Рыбная каша' },
    desc: { ja: '海鮮のダシが染み込んだお粥。（夕食のみ）', en: 'Seafood congee. (Dinner only)', 'zh-CN': '海鲜粥。（仅晚餐）', 'zh-TW': '海鮮粥。（僅晚餐）', ru: 'Рыбная каша. (Только ужин)' },
    ingredients: { ja: '海老、イカ、白粥、生姜', en: 'Shrimp, squid, white congee, ginger', 'zh-CN': '虾仁、鱿鱼、白粥、姜', 'zh-TW': '蝦仁、魷魚、白粥、薑', ru: 'Креветки, кальмар, рисовая каша, имбирь' }
  },
  {
    id: 'buta-okayu',
    cat: 'staple',
    subcat: 'congee',
    price: '¥900',
    img: '[Placeholder: 豚粥]',
    tags: ['お粥', '夕食のみ'],
    name: { ja: '国産銘柄豚のピータン入りお粥', en: 'Pork & Century Egg Congee', 'zh-CN': '皮蛋瘦肉粥', 'zh-TW': '皮蛋瘦肉粥', ru: 'Свиная каша с столетним яйцом' },
    desc: { ja: 'ピータンがアクセントの豚肉粥。', en: 'Pork congee with preserved egg. ', 'zh-CN': '皮蛋瘦肉粥。', 'zh-TW': '皮蛋瘦肉粥。', ru: 'Свиная каша с вековым яйцом. ' },
    ingredients: { ja: '国産豚、ピータン、白粥、ネギ', en: 'Domestic pork, century egg, white congee, scallion', 'zh-CN': '日产猪肉、皮蛋、白粥、葱', 'zh-TW': '日產豬肉、皮蛋、白粥、蔥', ru: 'Свинина, столетнее яйцо, рисовая каша, лук' }
  },

  // ===== 菜品 (dish) =====
   {
    id: 'zensai',
    cat: 'dish',
    price: '¥1650',
    img: '[Placeholder: 前菜]',
    tags: ['逸品料理', '冷菜'],
    name: { ja: '前菜の盛り合わせ', en: 'Assorted Cold Dishes', 'zh-CN': '冷盘拼盘', 'zh-TW': '冷盤拼盤', ru: 'Разнообразные холодные блюда' },
    desc: { ja: '塩気の香ばしさと甘みが溶け合い、万葉軒ならではの味わい', en: 'The perfect balance of saltiness and sweetness, a unique flavor of Manyoken', 'zh-CN': '盐香与甘甜完美融合，体验万叶轩的独特风味', 'zh-TW': '鹽香與甘甜完美融合，體驗萬葉軒的獨特風味', ru: 'Идеальный баланс солености и сладости, уникальный вкус Manyoken' },
    ingredients: { ja: '鶏むね肉、長ネギ、生姜、ごま油', en: 'Chicken breast, scallion, ginger, sesame oil', 'zh-CN': '鸡胸肉、大葱、姜、芝麻油', 'zh-TW': '雞胸肉、大蔥、薑、芝麻油', ru: 'Куриная грудка, лук, имбирь, кунжутное масло' }
  },
  {
    id: 'mushi-tori',
    cat: 'dish',
    price: '¥900',
    img: '[Placeholder: 蒸し鶏]',
    tags: ['逸品料理', '冷菜'],
    name: { ja: '蒸し鶏の冷菜', en: 'Poached Chicken', 'zh-CN': '葱油白切鸡', 'zh-TW': '蔥油白切雞', ru: 'Паровая курица с луковым соусом' },
    desc: { ja: '柔らかく脂っこくなく、葱油が染み込み、広東料理の定番を味わう', en: 'Tender and non-greasy, infused with scallion oil, taste the classic Cantonese cuisine.', 'zh-CN': '嫩滑不腻，葱油浸润，品尝粤菜经典。', 'zh-TW': '嫩滑不膩，蔥油浸潤，品嚐粵菜經典。', ru: 'Нежное и нежирное, пропитано луковым маслом, вкусите классику кантонской кухни' },
    ingredients: { ja: '鶏むね肉、長ネギ、生姜、ごま油', en: 'Chicken breast, scallion, ginger, sesame oil', 'zh-CN': '鸡胸肉、大葱、姜、芝麻油', 'zh-TW': '雞胸肉、大蔥、薑、芝麻油', ru: 'Куриная грудка, лук, имбирь, кунжутное масло' }
  },
  {
    id: 'shisentori',
    cat: 'dish',
    price: '¥1300',
    img: '[Placeholder: 前菜]',
    tags: ['逸品料理', '四川料理'],
    name: { ja: '鶏肉と彩野菜の四川仕立て', en: 'chicken and colourful vegetables in Sichuan style', 'zh-CN': '辣子鸡', 'zh-TW': '四川辣子雞', ru: 'Курица и овощи в сичуанском стиле' },
    desc: { ja: 'ピリッと辛い四川風鶏肉料理。香ばしくてご飯がすすむ一品', en: 'Spicy Sichuan-style chicken dish. Aromatic and delicious, perfect for rice.', 'zh-CN': '麻辣鲜香的四川风味鸡肉料理，香气扑鼻，是搭配米饭的绝佳选择。', 'zh-TW': '麻辣鮮香的四川風味雞肉料理，香氣撲鼻，是搭配米飯的絕佳選擇。', ru: 'Острое блюдо в сичуанском стиле. Ароматное и вкусное, идеально подходит для риса.' },
    ingredients: { ja: '鶏むね肉、長ネギ、生姜、ごま油', en: 'Chicken breast, scallion, ginger, sesame oil', 'zh-CN': '鸡胸肉、大葱、姜、芝麻油', 'zh-TW': '雞胸肉、大蔥、薑、芝麻油', ru: 'Куриная грудка, лук, имбирь, кунжутное масло' }
  },
   {
    id: 'piitan',
    cat: 'dish',
    price: '¥850',
    img: '[Placeholder: ピータン]',
    tags: ['逸品料理', '冷菜'],
    name: { ja: 'ピータン', en: 'p’i-tan', 'zh-CN': '皮蛋', 'zh-TW': '皮蛋', ru: 'Пидан' },
    desc: { ja: '独特な製法によって生まれる特有の色と風味が魅力のピータン。味わい深く、貴重な美味体験。', en: 'Unique color and flavor created by a special manufacturing process. A deep and precious culinary experience.', 'zh-CN': '独特的制作工艺造就了其特有的色泽和风味，带来深邃而珍贵的美食体验。', 'zh-TW': '獨特的製作工藝造就了其特有的色泽和風味，帶來深邃而珍貴的美食體驗。', ru: 'Уникальный цвет и вкус, созданные специальным способом производства. Глубокий и ценный кулинарный опыт.' },
    ingredients: { ja: 'ピータン、ごま油', en: 'Preserved egg, sesame oil', 'zh-CN': '皮蛋、香油', 'zh-TW': '皮蛋、香油', ru: 'Консервированное яйцо, кунжутное масло' }
  },
  {
    id: 'chashu',
    cat: 'dish',
    price: '¥1,100',
    img: '[Placeholder: チャーシュー]',
    tags: ['逸品料理', '自家製'],
    name: { ja: '自家製チャーシュー', en: 'Homemade Char Siu', 'zh-CN': '自制叉烧', 'zh-TW': '自製叉燒', ru: 'Домашний ча сиу' },
    desc: { ja: '店主が丹精込めて作る自家製チャーシュー。', en: 'Homemade char siu by our chef.', 'zh-CN': '店主精心制作的自制叉烧。', 'zh-TW': '店主精心製作的自製叉燒。', ru: 'Домашний ча сиу от шефа.' },
    ingredients: { ja: '国産豚肩ロース、醤油、オイスターソース、蜂蜜', en: 'Domestic pork shoulder, soy sauce, oyster sauce, honey', 'zh-CN': '国产猪肩肉、酱油、蚝油、蜂蜜', 'zh-TW': '國產豬肩肉、醬油、蠔油、蜂蜜', ru: 'Свиная лопатка, соевый соус, устричный соус, мёд' }
  },
  {
    id: 'zasai',
    cat: 'dish',
    price: '¥550',
    img: '[Placeholder: 搾菜]',
    tags: ['逸品料理'],
    name: { ja: 'ザーサイ', en: 'Sichuan Zhacai', 'zh-CN': '榨菜', 'zh-TW': '榨菜', ru: 'Сычуаньская закуска' },
    desc: { ja: 'シャキシャキとした食感がクセになる定番の料理です。', en: 'A classic dish with addictive crispy texture.', 'zh-CN': '口感爽脆、让人回味无穷的经典小菜。', 'zh-TW': '口感爽脆、讓人回味無窮的經典小菜。', ru: 'Классическая закуска с хрустящей текстурой.' },
    ingredients: { ja: '搾菜、調味料', en: 'Mustard tuber, seasonings', 'zh-CN': '榨菜、调味料', 'zh-TW': '榨菜、調味料', ru: 'Клубни горчицы, приправы' }
  },
  {
    id: 'kurage',
    cat: 'dish',
    price: '¥1000',
    img: '[Placeholder: 僠儍乕僔儏乕]',
    tags: ['逸品料理', '冷菜'],
    name: { ja: 'クラゲのコリコリ冷菜', en: 'Crispy Jellyfish Salad', 'zh-CN': '凉拌海蜇', 'zh-TW': '涼拌海蜇', ru: 'Хрустящий салат из медуз' },
    desc: { ja: 'シャキシャキとした食感とさっぱりとした味わいが人気の冷菜', en: 'Crispy jellyfish salad with a refreshing taste.', 'zh-CN': '口感爽脆、风味清淡的凉菜', 'zh-TW': '口感爽脆、風味清淡的涼菜', ru: 'Хрустящий салат из медуз с освежающим вкусом' },
    ingredients: { ja: 'クラゲ、ごま油', en: 'Jellyfish, sesame oil', 'zh-CN': '海蜇、香油', 'zh-TW': '海蜇、香油', ru: 'Медуза, кунжутное масло' }
  },
  {
    id: 'buroxtukori',
    cat: 'dish',
    price: '¥1600',
    img: '[Placeholder: 僠儍乕僔儏乕]',
    tags: ['逸品料理'],
    name: { ja: 'ブロッコリーの蟹肉あんあけ', en: 'Broccoli with Crab Meat', 'zh-CN': '西兰花蟹肉', 'zh-TW': '西蘭花蟹肉', ru: 'Брокколи с крабовыми яйцами' },
    desc: { ja: '濃厚な蟹肉のあんがブロッコリーによく合う、絶品の煮込み料理', en: 'A delicious stir-fried dish with a rich crab meat sauce.', 'zh-CN': '浓郁的蟹肉酱与西兰花完美搭配，是一道绝品煮制料理。', 'zh-TW': '濃郁的蟹肉醬與西蘭花完美搭配，是一道絕品煮制料理。', ru: 'Богатый крабовый соус, хорошо сочетающийся с брокколи, - это изысканное тушёное блюдо.' },
    ingredients: { ja: 'ブロッコリー、蟹肉、醤油', en: 'Broccoli, crab meat, soy sauce', 'zh-CN': '西兰花、蟹肉、酱油', 'zh-TW': '西蘭花、蟹肉、醬油', ru: 'Брокколи, крабовые яйца, соевый соус' }
  },
  {
    id: 'yasai',
    cat: 'dish',
    price: '¥1200',
    img: '[Placeholder: 僠儍乕僔儏乕]',
    tags: ['逸品料理'],
    name: { ja: '中国季節野菜の炒め物', en: 'Stir-fried Seasonal Vegetables', 'zh-CN': '时蔬小炒', 'zh-TW': '時蔬小炒', ru: 'Жареные сезонные овощи' },
    desc: { ja: 'コリコリのイカと野菜を炒めた風味豊かな一品', en: 'A flavorful stir-fried dish with crispy squid and seasonal vegetables.', 'zh-CN': '爽嫩劲道的鱿鱼搭配时蔬翻炒，风味独特。', 'zh-TW': '爽嫩勁道的鯊魚搭配時蔬翻炒，風味獨特。', ru: 'Вкусное жареное блюдо с хрустящим кальмаром и сезонными овощами.' },
    ingredients: { ja: '季節の野菜、油、塩', en: 'Seasonal vegetables, oil, salt', 'zh-CN': '时令蔬菜、油、盐', 'zh-TW': '時令蔬菜、油、鹽', ru: 'Сезонные овощи, масло, соль' }
  },
  {
    id: 'ikaitame',
    cat: 'dish',
    price: '¥1500',
    img: '[Placeholder: 僠儍乕僔儏乕]',
    tags: ['逸品料理'],
    name: { ja: 'イカと彩野菜のピリ辛炒め', en: 'Spicy Stir-fried Squid with Seasonal Vegetables', 'zh-CN': '辣炒鱿鱼配时蔬', 'zh-TW': '辣炒鯊魚配時蔬', ru: 'Острый жареный кальмар с сезонными овощами' },
    desc: { ja: '季節の野菜を使ったさっぱりとした炒め物', en: 'A refreshing stir-fried dish made with seasonal vegetables.', 'zh-CN': '用时令蔬菜制作的清爽小炒。', 'zh-TW': '用時令蔬菜製作的清爽小炒。', ru: 'Освежающее жареное блюдо из сезонных овощей.' },
    ingredients: { ja: '季節の野菜、油、塩', en: 'Seasonal vegetables, oil, salt', 'zh-CN': '时令蔬菜、油、盐', 'zh-TW': '時令蔬菜、油、鹽', ru: 'Сезонные овощи, масло, соль' }
  },
  {
    id: 'xo-sauce',
    cat: 'dish',
    price: '¥2,200',
    img: '[Placeholder: XO醤]',
    tags: ['逸品料理', '海鮮', 'XO醤'],
    name: { ja: '海の幸XO醤仕上げ', en: 'XO Sauce Seafood', 'zh-CN': 'XO酱炒海鲜', 'zh-TW': 'XO醬炒海鮮', ru: 'Морепродукты с соусом XO' },
    desc: { ja: 'XO醤で仕上げた海鮮炒め。', en: 'Seafood stir-fry with XO sauce.', 'zh-CN': 'XO酱海鲜炒。', 'zh-TW': 'XO醬海鮮炒。', ru: 'Морепродукты с соусом XO.' },
    ingredients: { ja: '海老、イカ、干し貝柱、XO醤', en: 'Shrimp, squid, dried scallop, XO sauce', 'zh-CN': '虾仁、鱿鱼、干贝、XO酱', 'zh-TW': '蝦仁、魷魚、乾貝、XO醬', ru: 'Креветки, кальмар, сушёный гребешок, соус XO' }
  },
  {
    id: 'mayunezu',
    cat: 'dish',
    price: '¥1500',
    img: '[Placeholder: XO醤]',
    tags: ['逸品料理', '玉子', 'マヨネーズ'],
    name: { ja: 'エビレモン風味マヨネーズ', en: 'Shrimp Lemon Mayonnaise', 'zh-CN': '虾仁柠檬蛋黄酱', 'zh-TW': '蝦仁檸檬蛋黃醬', ru: 'Креветки с лимонным майонезом' },
    desc: { ja: 'エビと玉子の絶品炒め。', en: 'A delicious stir-fry of shrimp and eggs.', 'zh-CN': '虾仁和鸡蛋的绝妙炒制。', 'zh-TW': '蝦仁和雞蛋的絕妙炒製。', ru: 'Вкусное жареное блюдо из креветок и яиц.' },
    ingredients: { ja: '海老、玉子、レモン、マヨネーズ', en: 'Shrimp, egg, lemon, mayonnaise', 'zh-CN': '虾仁、鸡蛋、柠檬、蛋黄酱', 'zh-TW': '蝦仁、雞蛋、檸檬、蛋黃醬', ru: 'Креветки, яйцо, лимон, майонез' }
  },
  {
    id: 'ebichiri',
    cat: 'dish',
    price: '¥1500',
    img: '[Placeholder: XO醤]',
    tags: ['逸品料理', '玉子', 'チリソース'],
    name: { ja: 'エビのチリソース煮', en: 'Shrimp Chili Sauce', 'zh-CN': '虾仁辣酱', 'zh-TW': '蝦仁辣醬', ru: 'Креветки с чили соусом' },
    desc: { ja: 'チリソースで仕上げたエビの煮物。', en: 'Shrimp braised in chili sauce.', 'zh-CN': '用辣酱炖煮的虾仁。', 'zh-TW': '用辣醬燉煮的蝦仁。', ru: 'Креветки тушёные в чили соусе.' },
    ingredients: { ja: 'エビ、チリソース、玉子', en: 'Shrimp, chili sauce, egg', 'zh-CN': '虾仁、辣酱、鸡蛋', 'zh-TW': '蝦仁、辣醬、雞蛋', ru: 'Креветки, чили соус, яйцо' }
  },
  {
    id: 'ebi-tamago',
    cat: 'dish',
    price: '¥1,500',
    img: '[Placeholder: 海老玉子]',
    tags: ['逸品料理', '海老'],
    name: { ja: '海老と玉子の炒め', en: 'Shrimp & Egg Stir-fry', 'zh-CN': '虾仁滑蛋', 'zh-TW': '滑蛋蝦仁', ru: 'Яичница с креветками' },
    desc: { ja: 'プリプリのエビとふわふわ卵、香り豊かな広東風定番料理。', en: 'Tender shrimp with silky scrambled eggs, rich in flavor, classic Cantonese home dish.', 'zh-CN': '嫩滑虾仁配丝绸蛋花，风味浓郁，经典粤菜家常菜。', 'zh-TW': '嫩滑蝦仁配絲滑蛋花，風味濃郁，經典粵菜家常菜。', ru: 'Нежные креветки с нежной яичницей, богатый вкус, классическое блюдо кантонской кухни.' },
    ingredients: { ja: '海老、卵、ネギ、塩、胡椒', en: 'Shrimp, egg, scallion, salt, pepper', 'zh-CN': '虾仁、鸡蛋、葱、盐、胡椒', 'zh-TW': '蝦仁、雞蛋、蔥、鹽、胡椒', ru: 'Креветки, яйцо, лук, соль, перец' }
  },
  {
    id: 'gyu-bara',
    cat: 'dish',
    price: '¥1,300',
    img: '[Placeholder: 牛バラ]',
    tags: ['逸品料理', '香港伝統'],
    name: { ja: '香港伝統牛バラ', en: 'HK-style Beef Brisket', 'zh-CN': '港式牛腩', 'zh-TW': '港式牛腩', ru: 'Традиционная гонконгская говядина' },
    desc: { ja: '香港伝統の煮込み牛バラ肉。', en: 'Traditional Hong Kong braised beef belly.', 'zh-CN': '香港传统做法的鲜香牛腩。', 'zh-TW': '香港傳統做法的鮮香牛腩。', ru: 'Традиционная томлёная говядина.' },
    ingredients: { ja: '牛バラ、大根、八角、醤油', en: 'Beef brisket, daikon, star anise, soy sauce', 'zh-CN': '牛腩、白萝卜、八角、酱油', 'zh-TW': '牛腩、白蘿蔔、八角、醬油', ru: 'Говяжья грудинка, дайкон, бадьян, соевый соус' }
  },
  {
    id: 'wagyu',
    cat: 'dish',
    price: '¥3,200',
    img: '[Placeholder: 和牛]',
    tags: ['逸品料理', '和牛', '高級'],
    name: { ja: '和牛と彩り野菜のオイスターソース炒め', en: 'Wagyu & Vegetable Oyster Sauce', 'zh-CN': '和牛彩蔬蚝油炒', 'zh-TW': '和牛彩蔬蠔油炒', ru: 'Вагю с овощами в устричном соусе' },
    desc: { ja: '厳選和牛と彩り野菜の贅沢炒め。', en: 'Stir-fried wagyu with mixed vegetables in oyster sauce', 'zh-CN': '鲜嫩和牛搭配缤纷时蔬，蚝油鲜醇入味，鲜香爽口超下饭', 'zh-TW': '鮮嫩和牛搭配繽紛時蔬，蠔油鮮醇入味，鮮香爽口超下飯', ru: 'Говядина вагю с овощами в устричном соусе' },
    ingredients: { ja: '厳選和牛、アスパラ、しいたけ、オイスターソース', en: 'Premium wagyu, asparagus, shiitake, oyster sauce', 'zh-CN': '精选和牛、芦笋、香菇、蚝油', 'zh-TW': '精選和牛、蘆筍、香菇、蠔油', ru: 'Премиальный вагю, спаржа, шиитаке, устричный соус' }
  },
  {
    id: 'gyu-kosho',
    cat: 'dish',
    price: '¥1,800',
    img: '[Placeholder: 牛肉胡椒]',
    tags: ['逸品料理', '牛肉'],
    name: { ja: '牛肉の黒胡椒炒め', en: 'Black Pepper Beef', 'zh-CN': '黑椒牛柳', 'zh-TW': '黑椒牛柳', ru: 'Говядина с чёрным перцем' },
    desc: { ja: '黒胡椒の香りが食欲をそそる一品。', en: 'Beef stir-fried with black pepper.', 'zh-CN': '黑椒牛柳。', 'zh-TW': '黑椒牛柳。', ru: 'Говядина с чёрным перцем.' },
    ingredients: { ja: '牛肉、黒胡椒、玉ねぎ、ピーマン、オイスターソース', en: 'Beef, black pepper, onion, bell pepper, oyster sauce', 'zh-CN': '牛肉、黑胡椒、洋葱、青椒、蚝油', 'zh-TW': '牛肉、黑胡椒、洋蔥、青椒、蠔油', ru: 'Говядина, чёрный перец, лук, перец, устричный соус' }
  },
  {
    id: 'buta-kakuni',
    cat: 'dish',
    price: '¥1,300',
    img: '[Placeholder: 豚角煮]',
    tags: ['逸品料理', '国産豚'],
    name: { ja: '国産豚角煮', en: 'Domestic Pork Kakuni', 'zh-CN': '日式红烧肉', 'zh-TW': '日式紅燒肉', ru: 'Томлёная свинина' },
    desc: { ja: 'とろとろに煮込んだ国産豚の角煮。', en: 'Melt-in-your-mouth domestic pork belly.', 'zh-CN': '入口即化的日式红烧肉。', 'zh-TW': '入口即化的日式紅燒肉。', ru: 'Тающая во рту томлёная свинина.' },
    ingredients: { ja: '国産豚バラ、醤油、味醂、日本酒、砂糖', en: 'Domestic pork belly, soy sauce, mirin, sake, sugar', 'zh-CN': '日产五花肉、酱油、味醂、清酒、糖', 'zh-TW': '日產五花肉、醬油、味醂、清酒、糖', ru: 'Свиная грудинка, соевый соус, мирин, саке, сахар' }
  },
  {
    id: 'zubuta',
    cat: 'dish',
    price: '¥1,750',
    img: '[Placeholder: 豚角煮]',
    tags: ['逸品料理', '国産豚'],
    name: { ja: '国産銘柄酢豚', en: 'Domestic Pork Zubuta', 'zh-CN': '日式咕嚕肉', 'zh-TW': '日式咕嚕肉', ru: 'Томлёная свинина' },
    desc: { ja: '甘酸っぱいタレがクセになる、人気の酢豚', en: 'Popular vinegar pork with a sweet and sour sauce that gets addictive.', 'zh-CN': '入口即化的日式醋烧肉。', 'zh-TW': '入口即化的日式醋燒肉。', ru: 'Тающая во рту томлёная свинина.' },
    ingredients: { ja: '国産豚バラ、醤油、黒酢/白酢、日本酒、砂糖', en: 'Domestic pork belly, soy sauce, black vinegar/white vinegar, sake, sugar', 'zh-CN': '日产五花肉、酱油、黑醋/白醋、清酒、糖', 'zh-TW': '日產五花肉、醬油、黑醋/白醋、清酒、糖', ru: 'Свиная грудинка, соевый соус, черный уксус/белый уксус, саке, сахар' }
  },
  {
    id: 'fukahire',
    cat: 'dish',
    price: '¥8800',
    img: '[Placeholder: フカヒレ]',
    tags: ['逸品料理', 'ふかひれ'],
      name: { ja: '特大ふかひれ姿煮込み', en: 'Extra-large braised shark fin', 'zh-CN': '豪华鱼翅汤', 'zh-TW': '豪華魚翅湯', ru: 'Богатый суп из рыбьих плавников' },
    desc: { ja: '濃厚な旨みが広がる高級ふかひれスープ', en: 'Luxurious shark fin soup with rich umami flavor.', 'zh-CN': '醇厚鲜美、口感浓郁的高级鱼翅汤。', 'zh-TW': '醇厚鮮美、口感濃郁的高級魚翅湯。', ru: 'Роскошный суп из акульих плавников с богатым вкусом' },
    ingredients: { ja: '海老、卵、ネギ、塩、胡椒', en: 'Shrimp, egg, scallion, salt, pepper', 'zh-CN': '虾仁、鸡蛋、葱、盐、胡椒', 'zh-TW': '蝦仁、雞蛋、蔥、鹽、胡椒', ru: 'Креветки, яйцо, лук, соль, перец' }
  },
  {
    id: 'awabi',
    cat: 'dish',
    price: '¥5800',
    img: '[Placeholder: アワビ]',
    tags: ['逸品料理', 'アワビ'],
      name: { ja: 'アワビとキノコうま煮', en: 'Braised Abalone with Mushrooms', 'zh-CN': '鲍鱼蘑菇煲', 'zh-TW': '鮑魚蘑菇煲', ru: 'Богатый суп из устриц' },
    desc: { ja: 'アワビとキノコの旨い煮物。', en: 'A delicious braised abalone and mushroom dish.', 'zh-CN': '鲍鱼与蘑菇的美味炖菜。', 'zh-TW': '鮑魚與蘑菇的美味燉菜。', ru: 'Вкусное тушёное блюдо из устриц и грибов.' },
    ingredients: { ja: 'アワビ、キノコ、塩', en: 'Abalone, mushrooms, salt', 'zh-CN': '鲍鱼、蘑菇、盐', 'zh-TW': '鮑魚、蘑菇、鹽', ru: 'Устрицы, грибы, соль' }
  },
  {
    id: 'fukahiresuupu',
    cat: 'dish',
    price: '¥1300',
    img: '[Placeholder: フカヒレ]',
    tags: ['逸品料理', 'ふかひれ'],
      name: { ja: 'ふかひれスープ（一人前）', en: 'Shark Fin Soup (Single Serving)', 'zh-CN': '鱼翅汤（一份）', 'zh-TW': '魚翅湯（一份）', ru: 'Суп из рыбьих плавников (одна порция)' },
    desc: { ja: '素材の旨みが活きた定番の魚翅スープ', en: 'A classic shark fin soup with rich umami flavor.', 'zh-CN': '素材的鲜美充分展现的经典鱼翅汤', 'zh-TW': '素材的鮮美充分展現的经典魚翅湯', ru: 'Классический суп из рыбьих плавников с богатым вкусом' },
    ingredients: { ja: 'ふかひれ', en: 'Shark fin', 'zh-CN': '鱼翅', 'zh-TW': '魚翅', ru: 'Рыбьи плавники' }
  },
  {
    id: 'umisuupu',
    cat: 'dish',
    price: '¥980',
    img: '[Placeholder: フカヒレ]',
    tags: ['逸品料理', 'ふかひれ'],
      name: { ja: '海の幸スープ', en: 'Seafood Soup', 'zh-CN': '海鲜荟萃汤', 'zh-TW': '海鲜荟萃汤', ru: 'Суп из морепродуктов' },
    desc: { ja: '素材の旨みが活きた定番の海鲜スープ', en: 'A classic seafood soup with rich umami flavor.', 'zh-CN': '素材的鲜美充分展现的经典海鲜汤', 'zh-TW': '素材的鮮美充分展現的经典海鲜湯', ru: 'Классический суп из морепродуктов с богатым вкусом' },
    ingredients: { ja: '海の幸', en: 'Seafood', 'zh-CN': '海鲜', 'zh-TW': '海鲜', ru: 'Морепродукты' }
  },
 
  

  // ===== コース (course) =====
  {
    id: 'wa-course',
    cat: 'course',
    price: '¥4,200',
    img: 'assets-source/feedback/user-photos/recommended_img_027_640x640_rect_9bbf56457f8b97bfa67b5330b44a6b94.jpg',
    tags: ['コース', '11品', '飲み放題追加可', '予約専用'],
    name: { ja: '【和】コース', en: '[He] Course', 'zh-CN': '【和】套餐', 'zh-TW': '【和】套餐', ru: 'Новый курс сбора "Ва"' },
    desc: { ja: '当店自慢の手作り点心と季節の逸品を組み合わせた11品のお得なコース。蒸し鳥ネギソースからはじまり、厳選点心と香り高い炒め物、名物ワンタン麺で締めくくる充実の内容です。+¥1,800で飲み放題も追加可能です。（予約制）', en: 'An 11-dish value course combining our signature handmade dim sum with seasonal specialties. From steamed chicken with green onion sauce, through carefully selected dim sum and aromatic stir-fries, to our signature wonton noodles. +¥1,800 for all-you-can-drink. (Reservation required)', 'zh-CN': '将本店自豪的手工点心与季节特色相结合的11品优惠套餐。从蒸鸡葱油酱开始，经过精选点心和香气十足的炒菜，最后以招牌虾云吞面结束。+¥1,800可追加畅饮。（需预约）', 'zh-TW': '將本店自豪的手工點心與季節特色相結合的11品優惠套餐。從蒸雞蔥油醬開始，經過精選點心和香氣十足的炒菜，最後以招牌蝦雲吞麵結束。+¥1,800可追加暢飲。（需預約）', ru: 'Выгодный курс из 11 блюд, сочетающий фирменные ручные тим-сам с сезонными деликатесами. От паровой курицы с луковым соусом через отборные тим-сам и ароматный жареный рис к фирменной лапше вонтон. +¥1,800 — напитки. (Бронь)' },
    ingredients: { ja: '11品：蒸し鳥ネギソース・海老蒸し餃子・国産豚肉と海老の焼売・五目揚げ春巻・豚肉と彩野菜の四川風仕立て・イカの塩ソース炒め・名物海老ワンタン麺', en: '11 dishes: Steamed chicken with green onion sauce, shrimp steamed dumpling, Japanese pork & shrimp baked dumpling, five-color fried spring roll, pork with colorful vegetables in Sichuan style, squid with salted sauce stir-fry, signature shrimp wonton noodles', 'zh-CN': '11品：蒸鸡葱油酱、海虾蒸饺、国产猪肉虾烧卖、五目炸春卷、猪肉彩菜四川风、鱿鱼盐油炒、招牌虾云吞面', 'zh-TW': '11品：蒸雞蔥油醬、海蝦蒸餃、國產豬肉蝦燒賣、五目炸春卷、豬肉彩菜四川風、魷魚鹽油炒、招牌蝦雲吞麵', ru: '11 блюд: курица на пару с луком, креветочные клецки на пару, жареные пельмени, ролет весна, свинина в сычуаньском стиле, кальмар жареный, лапша с креветками' }
  },
  {
    id: 'shin-course',
    cat: 'course',
    price: '¥5,200',
    img: 'assets-source/feedback/user-photos/recommended_img_035_640x640_rect_65308781034bf5b2725933e0ec8c8bc4.jpg',
    tags: ['コース', '17品', '飲み放題追加可', '予約専用'],
    name: { ja: '【真】コース', en: '[Chen] Course', 'zh-CN': '【真】套餐', 'zh-TW': '【真】套餐', ru: 'Комплекс «Ва»' },
    desc: { ja: '前菜から主食までバランス良く組み合わせた17品の充実コース。蒸し鳥ネギソース、香港風チャーシュー、厳選点心3種、揚げ春巻など当店こだわりの逸品が詰まっています。豚肉自家製XO醤仕立てや季節野菜炒めなど、香り高い炒め物も随所に。名物海老ワンタン麺で締めくくる充実の内容です。+¥1,800で飲み放題追加可能。（予約制）', en: 'A 17-dish comprehensive course with well-balanced selections from appetizer to main course. Features steamed chicken with green onion sauce, Hong Kong-style char siu, 3 varieties of carefully selected dim sum, fried spring rolls, and more of our specialties. Includes fragrant stir-fries like pork with house-made XO sauce and seasonal vegetables. Concluded with our signature shrimp wonton noodles. +¥1,800 for all-you-can-drink. (Reservation required)', 'zh-CN': '从前菜到主食均衡搭配的17品丰盛套餐。蒸鸡葱油酱、香港风叉烧、精选点心3种、炸春卷等本店特色逸品应有尽有。猪肉自家制XO酱仕立、季节蔬菜炒等香气十足的炒菜随处可见。以招牌虾云吞面结尾。+¥1,800可追加畅饮。（需预约）', 'zh-TW': '從前菜到主食均衡搭配的17品豐盛套餐。蒸雞蔥油醬、香港風叉燒、精選點心3種、炸春卷等本店特色逸品應有盡有。豬肉自家製XO醬仕立、季節蔬菜炒等香氣十足的炒菜隨處可見。以招牌蝦雲吞麵結尾。+¥1,800可追加暢飲。（需預約）', ru: 'Комплект из 17 блюд со сбалансированным выбором от закуски до основного блюда. Включает паровую курицу с луком, гонконгский чар сю, 3 вида отборных тим-самов, жареные рулеты и многое другое из наших фирменных блюд. Ароматные жареные блюда, такие как свинина с домашним соусом XO и сезонные овощи. Завершается фирменной лапшой с креветками. +¥1,800 — напитки. (Бронь)' },
    ingredients: { ja: '13品：前菜3点盛り（蒸し鳥ネギソース・香港風チャーシュー・極上メンマ）蒸し手作り3種点心（ショーロンポー・海老蒸餃子・国産豚肉と海老の焼売）・揚げ手作り2種点心（五目揚げ春巻・揚げ海老餃子）・豚肉自家製XO醤仕立て・季節青菜炒め・国産豚肉・名物海老ワンタン麺', en: '13 dishes: Assorted premium appetizers (steamed chicken with scallion sauce, Hong Kong-style sliced char siu, premium bamboo shoots), selected steamed dim sum (soup dumplings, steamed shrimp dumplings, homemade pork and shrimp siu mai), selected fried dim sum (assorted fried spring rolls, fried shrimp dumplings), seafood stir-fried with spicy seafood sauce, stir-fried seasonal vegetables, Japanese pork sweet and sour meat, signature shrimp wonton noodles, desserts', 'zh-CN': '13品：精品前菜拼盘（蒸鸡葱油酱、香港风味叉烧切、上品笋条）精选蒸点心（小笼包、海虾蒸饺、国产猪肉虾烧卖）、精选炸点心（五目炸春卷、炸海虾饺）、海鲜辣肉酱炒海鲜、时蔬小炒、日产猪肉咕噜肉、招牌虾云吞面、甜品', 'zh-TW': '13品：精品前菜拼盤（蒸雞蔥油醬、香港風味叉燒切、上品筍條）精選蒸點心（小籠包、海蝦蒸餃、國產豬肉蝦燒賣）、精選炸點心（五目炸春捲、炸海蝦餃）、海鮮辣肉醬炒海鮮、時蔬小炒、日產豬肉咕嚕肉、招牌蝦雲吞麵、甜點', ru: 'ассорти изысканных закусок (паровая курица в луковом соусе, нарезанная гонконгская чарсю, элитные побеги бамбука), отборные паровые димсамы (паровые булочки с бульоном, паровые креветочные пельмени, сиумай со свининой и креветками), отборные жареные димсамы (жареные весенние рулеты, жареные креветочные пельмени), морепродукты в остром соусе из морепродуктов, жареные сезонные овощи, кисло-сладкая свинина японского производства, фирменная лапша с креветочными вонтонами, десерты' }
  },
  {
    id: 'hana-course',
    cat: 'course',
    price: '¥6,200',
    img: 'assets-source/feedback/user-photos/recommended_img_041_640x640_rect_caa651a4780d1d9109f534518c6542c3.jpg',
    tags: ['コース', '19品', '高級', '飲み放題追加可', '予約専用'],
    name: { ja: '【華】コース', en: '[Hua] Course', 'zh-CN': '【華】套餐', 'zh-TW': '【華】套餐', ru: 'Комплект "Хана"' },
    desc: { ja: 'ふかひれスープから始まる19品の豪華コース。前菜・蒸し鳥ネギソース・香港風チャーシュー・極上メンマなどの厳選逸品に加え、和牛と青椒、アサリなどの高級食材を使った特別仕立てが随所に。ふかひれスープで幕開け、名物海老ワンタン麺で締めくくる、圧倒的充実の内容です。+¥1,800で飲み放題追加可能。（予約制）', en: 'A 19-dish luxury course beginning with shark\'s fin soup. Features premium appetizers, steamed chicken with green onion sauce, Hong Kong-style char siu, bamboo shoots with pickled plum, and special preparations using premium ingredients like Wagyu beef with green pepper and clams. Opens with shark\'s fin soup and concludes with our signature shrimp wonton noodles. +¥1,800 for all-you-can-drink. (Reservation required)', 'zh-CN': '从鱼翅汤开场的19品豪华套餐。前菜、蒸鸡葱油酱、香港风叉烧、梅上笋等精选逸品，加上采用和牛青椒、蛤蜊等高级食材的特别仕立。以鱼翅汤开幕，以招牌虾云吞面收尾，内容充实得让人叹为观止。+¥1,800可追加畅饮。（需预约）', 'zh-TW': '從魚翅湯開場的19品豪華套餐。前菜、蒸雞蔥油醬、香港風叉燒、梅上筍等精選逸品，加上採用和牛青椒、蛤蜊等高級食材的特別仕立。以魚翅湯開幕，以招牌蝦雲吞麵收尾，內容充實得讓人嘆為觀止。+¥1,800可追加暢飲。（需預約）', ru: 'Роскошный комплект из 19 блюд, начинающийся с супа из акульего плавника. Включает премиум-закуски, паровую курицу с луком, гонконгский чар сю, бамбук с маринованной сливой, и специальные блюда с премиум-ингредиентами, такими как говядина Вагю с зеленым перцем и моллюски. Открывается супом из акульего плавника и завершается фирменной лапшой с креветками. +¥1,800 — напитки. (Бронь)' },
    ingredients: { ja: '14品：ふかひれスープ・前菜3点盛り合わせ（蒸し鳥ねぎソース・香港風チャーシュー・極上メンマ）蒸し手作り3種点心（ショーロンボー・海老蒸し餃子・国産豚肉と海老の焼売）・揚げ手作り2種点心（海黒揚げ春巻・揚げ海老餃子）・イカの塩ソース炒め・梅上和牛青椒肉仕立て・アサリ白合仕立て・名物海老ワンタン麺・デザート', en: '14 dishes: Shark\'s fin soup, 3-piece appetizer assortment, steamed chicken with green onion sauce, Hong Kong-style char siu, bamboo shoots with pickled plum, 3 varieties of steamed handmade dim sum (xiaolongbao, shrimp dumpling, pork & shrimp baked dumpling), 2 varieties of fried handmade dim sum (five-color fried spring roll, fried shrimp dumpling), squid with salted sauce stir-fry, Wagyu with green pepper, clams in white sauce, signature shrimp wonton noodles, dessert', 'zh-CN': '14品：鱼翅汤、前菜3点盛合、蒸鸡葱油酱、香港风叉烧、梅上笋、蒸手工3种点心（小笼包、海虾蒸饺、国产猪肉虾烧卖）、炸手工2种点心（五目炸春卷、炸海虾饺）、鱿鱼盐油炒、梅上和牛青椒肉仕立、蛤蜊白汤仕立、招牌虾云吞面、甜点', 'zh-TW': '14品：魚翅湯、前菜3點盛合、蒸雞蔥油醬、香港風叉燒、梅上筍、蒸手工3種點心（小籠包、海蝦蒸餃、國產豬肉蝦燒賣）、炸手工2種點心（五目炸春卷、炸海蝦餃）、魷魚鹽油炒、梅上和牛青椒肉仕立、蛤蜊白湯仕立、招牌蝦雲吞麵、甜點', ru: '14 блюд: суп из акульего плавника, ассортимент из 3 закусок, курица на пару с луком, гонконгский чар сю, бамбук с маринованной сливой, 3 вида паровых ручных тим-самов (сяолунбао, креветочные клецки, жареные пельмени), 2 вида жареных ручных тим-самов (рулет весна, жареные креветочные клецки), кальмар с солью, говядина Вагю с зеленым перцем, моллюски в белом соусе, фирменная лапша с креветками, десерт' }
  },

  // ===== 甜品 (dessert) =====
  {
    id: 'annin-tofu',
    cat: 'dessert',
    price: '¥650',
    img: '[Placeholder: 杏仁豆腐]',
    tags: ['デザート', '手作り'],
    name: { ja: '当店自慢のやわらか杏仁豆腐', en: 'Almond Tofu', 'zh-CN': '杏仁豆腐', 'zh-TW': '杏仁豆腐', ru: 'Миндальный тофу' },
    desc: { ja: '当店自慢のなめらかな手作り杏仁豆腐。', en: 'Our signature smooth handmade almond tofu.', 'zh-CN': '本店自豪的软滑杏仁豆腐。', 'zh-TW': '本店自豪的軟滑杏仁豆腐。', ru: 'Фирменный миндальный тофу.' },
    ingredients: { ja: '杏仁霜、牛乳、粉ゼラチン', en: 'Almond extract, milk, gelatin', 'zh-CN': '杏仁霜、牛奶、吉利丁', 'zh-TW': '杏仁霜、牛奶、吉利丁', ru: 'Миндальный экстракт, молоко, желатин' }
  },
  {
    id: 'mango-pudding',
    cat: 'dessert',
    price: '¥650',
    img: '[Placeholder: マンゴープリン]',
    tags: ['デザート', 'マンゴー'],
    name: { ja: '果肉入りフレッシュマンゴーのプリン', en: 'Mango Pudding', 'zh-CN': '鲜芒果果布丁', 'zh-TW': '鮮芒果果布丁', ru: 'Пудинг с манго' },
    desc: { ja: '果肉たっぷりのフレッシュマンゴープリン。', en: 'Fresh mango pudding with real fruit.', 'zh-CN': '果肉丰富的鲜芒果果布丁。', 'zh-TW': '果肉豐富的鮮芒果果布丁。', ru: 'Пудинг с манго и настоящими фруктами.' },
    ingredients: { ja: 'マンゴー、牛乳、卵、砂糖', en: 'Mango, milk, egg, sugar', 'zh-CN': '芒果、牛奶、鸡蛋、糖', 'zh-TW': '芒果、牛奶、雞蛋、糖', ru: 'Манго, молоко, яйцо, сахар' }
  },
  {
    id: 'coconut',
    cat: 'dessert',
    price: '¥500',
    img: '[Placeholder: ココナッツ]',
    tags: ['デザート', 'タピオカ'],
    name: { ja: 'ココナッツミルクタピオカ入り', en: 'Coconut Milk Tapioca', 'zh-CN': '椰奶西米露', 'zh-TW': '椰奶西米露', ru: 'Кокосовое молоко с тапиокой' },
    desc: { ja: 'タピオカ入りココナッツミルク。', en: 'Coconut milk with tapioca pearls.', 'zh-CN': '椰奶西米露。', 'zh-TW': '椰奶西米露。', ru: 'Кокосовое молоко с тапиокой.' },
    ingredients: { ja: 'ココナッツミルク、タピオカ', en: 'Coconut milk, tapioca', 'zh-CN': '椰奶、西米', 'zh-TW': '椰奶、西米', ru: 'Кокосовое молоко, тапиока' }
  },
  {
    id: 'goma-dango',
    cat: 'dessert',
    price: '¥780',
    priceNote: '(2個)',
    img: '[Placeholder: ごま団子]',
    tags: ['デザート', 'ごま'],
    name: { ja: '黒ゴマ餡白ごま団子', en: 'Sesame Dumplings', 'zh-CN': '黑芝麻馅白芝麻团子', 'zh-TW': '黑芝麻餡白芝麻團子', ru: 'Клецки с кунжутом' },
    desc: { ja: '黒ゴマ餡の白ごま団子。', en: 'White sesame dumplings with black sesame filling.', 'zh-CN': '黑芝麻馅白芝麻团子。', 'zh-TW': '黑芝麻餡白芝麻團子。', ru: 'Белые клецки с черной кунжутной начинкой.' },
    ingredients: { ja: '白ごま、黒ごま、砂糖、片栗粉', en: 'White sesame, black sesame, sugar, potato starch', 'zh-CN': '白芝麻、黑芝麻、糖、淀粉', 'zh-TW': '白芝麻、黑芝麻、糖、澱粉', ru: 'Белый кунжут, чёрный кунжут, сахар, крахмал' }
  },
  {
    id: 'custard-man',
    cat: 'dessert',
    price: '¥650',
    priceNote: '(2個)',
    img: '[Placeholder: カスタード饅頭]',
    tags: ['デザート', '揚げ'],
    name: { ja: '揚げカスタード饅頭', en: 'Fried Custard Buns', 'zh-CN': '油炸奶黄包', 'zh-TW': '油炸奶黃包', ru: 'Жареные булочки с кастардом' },
    desc: { ja: 'カリッと揚げたカスタード饅頭。', en: 'Crispy fried custard buns.', 'zh-CN': '外酥里嫩的油炸奶黄包，令人惊喜的多层次风味体验。', 'zh-TW': '外酥里嫩的油炸奶黃包，令人惊喜的多层次风味体验。', ru: 'Хрустящие жареные булочки с кастардом.' },
    ingredients: { ja: 'カスタードクリーム、中力粉、揚げ油', en: 'Custard cream, flour, frying oil', 'zh-CN': '奶黄馅、中筋面粉、油炸', 'zh-TW': '奶黃餡、中筋麵粉、油炸', ru: 'Заварной крем, мука, масло для фритюра' }
  },

  // ===== 饮品 - ソフトドリンク (beverage / softdrink) =====
  {
    id: 'oolong',
    cat: 'beverage',
    subcat: 'softdrink',
    price: '¥550',
    img: '[Placeholder: 烏龍茶]',
    tags: ['ドリンク', '中国茶'],
    name: { ja: '烏龍茶', en: 'Oolong Tea', 'zh-CN': '乌龙茶', 'zh-TW': '烏龍茶', ru: 'Улун' },
    desc: { ja: '香り高い烏龍茶。', en: 'Aromatic oolong tea.', 'zh-CN': '香气高扬的乌龙茶。', 'zh-TW': '香氣高揚的烏龍茶。', ru: 'Ароматный улун.' },
    ingredients: null
  },
  {
    id: 'green-tea',
    cat: 'beverage',
    subcat: 'softdrink',
    price: '¥550',
    img: '[Placeholder: 緑茶]',
    tags: ['ドリンク', '日本茶'],
    name: { ja: '緑茶', en: 'Green Tea', 'zh-CN': '绿茶', 'zh-TW': '綠茶', ru: 'Зелёный чай' },
    desc: { ja: 'さっぱりとした緑茶。', en: 'Refreshing green tea.', 'zh-CN': '清爽的绿茶。', 'zh-TW': '清爽的綠茶。', ru: 'Освежающий зелёный чай.' },
    ingredients: null
  },
  {
    id: 'jasmine-cold',
    cat: 'beverage',
    subcat: 'softdrink',
    price: '¥550',
    img: '[Placeholder: 冷製ジャスミン茶]',
    tags: ['ドリンク', '自家製'],
    name: { ja: '自家製冷製ジャスミン茶', en: 'House Cold Brew Jasmine Tea', 'zh-CN': '自制冷泡茉莉花茶', 'zh-TW': '自製冷泡茉莉花茶', ru: 'Домашний холодный жасминовый чай' },
    desc: { ja: '自家製の冷たいジャスミン茶。', en: 'House-made cold jasmine tea.', 'zh-CN': '自制冷泡茉莉花茶。', 'zh-TW': '自製冷泡茉莉花茶。', ru: 'Домашний холодный жасминовый чай.' },
    ingredients: null
  },
  {
    id: 'ginger-ale',
    cat: 'beverage',
    subcat: 'softdrink',
    price: '¥550',
    img: '[Placeholder: ジンジャーエール]',
    tags: ['ドリンク'],
    name: { ja: 'ジンジャーエール', en: 'Ginger Ale', 'zh-CN': '姜汁汽水', 'zh-TW': '薑汁汽水', ru: 'Имбирный эль' },
    desc: { ja: '清涼感のあるジンジャーエール。', en: 'Refreshing ginger ale.', 'zh-CN': '清爽姜汁汽水。', 'zh-TW': '清爽薑汁汽水。', ru: 'Освежающий имбирный эль.' },
    ingredients: null
  },
  {
    id: 'cola',
    cat: 'beverage',
    subcat: 'softdrink',
    price: '¥550',
    img: '[Placeholder: コーラ]',
    tags: ['ドリンク'],
    name: { ja: 'コーラ', en: 'Cola', 'zh-CN': '可乐', 'zh-TW': '可樂', ru: 'Кола' },
    desc: { ja: 'コーラ、炭酸飲料の定番', en: 'A classic carbonated drink.', 'zh-CN': '汽水的经典之选。', 'zh-TW': '汽水的经典之选。', ru: 'Классический газированный напиток.' },
    ingredients: null
  },
  {
    id: 'orange-juice',
    cat: 'beverage',
    subcat: 'softdrink',
    price: '¥550',
    img: '[Placeholder: オレンジジュース]',
    tags: ['ドリンク'],
    name: { ja: 'オレンジジュース', en: 'Orange Juice', 'zh-CN': '橙汁', 'zh-TW': '橙汁', ru: 'Апельсиновый сок' },
    desc: { ja: '旨み豊かでまろやかなオレンジジュース、美味しさと健康を両立する逸品', en: 'A delicious and healthy orange juice that combines great taste with health benefits.', 'zh-CN': '口感丰富、风味独特的橙汁，美味与健康兼得。', 'zh-TW': '口感豐富、風味獨特的橙汁，美味與健康兼得。', ru: 'Вкусный и полезный апельсиновый сок, сочетающийся с пользой для здоровья.' },
    ingredients: null
  },

  // ===== 饮品 - ビール (beverage / beer) =====
  {
    id: 'premium-malts',
    cat: 'beverage',
    subcat: 'beer',
    price: '¥650',
    img: '[Placeholder: プレミアムモルツ]',
    tags: ['お酒', 'ビール'],
    name: { ja: 'ザ・プレミアム・モルツ 香るエール生中', en: 'Premium Malts Ale Draft', 'zh-CN': 'Premium Malts 香气生啤', 'zh-TW': 'Premium Malts 香氣生啤', ru: 'Premium Malts разливное' },
    desc: { ja: '香り豊かなプレミアムモルツ生中。', en: 'Premium Malts draft beer with rich aroma.', 'zh-CN': '香气丰富的生啤。', 'zh-TW': '香氣豐富的生啤。', ru: 'Премиальное разливное пиво.' },
    ingredients: null
  },
  {
    id: 'tsingtao',
    cat: 'beverage',
    subcat: 'beer',
    price: '¥720',
    priceNote: '(瓶)',
    img: '[Placeholder: 青島ビール]',
    tags: ['お酒', 'ビール'],
    name: { ja: '青島ビール', en: 'Tsingtao Beer', 'zh-CN': '青岛啤酒', 'zh-TW': '青島啤酒', ru: 'Пиво Циндао' },
    desc: { ja: '中国の代表的なビール。（瓶）', en: "China's representative beer. (Bottle)", 'zh-CN': '经典啤酒。（瓶装）', 'zh-TW': '經典啤酒。（瓶裝）', ru: 'Классическое китайское пиво. (Бутылка)' },
    ingredients: null
  },
  {
    id: 'all-free',
    cat: 'beverage',
    subcat: 'beer',
    price: '¥550',
    img: '[Placeholder: オールフリー]',
    tags: ['ドリンク', 'ノンアルコール'],
    name: { ja: 'オールフリー', en: 'All-Free (Non-Alcohol)', 'zh-CN': 'All-Free 零酒精', 'zh-TW': 'All-Free 零酒精', ru: 'All-Free (безалкогольное)' },
    desc: { ja: 'カロリーゼロ・アルコールゼロ、体に負担なく安心してお飲みいただけます（小瓶）', en: 'Zero calories, zero alcohol. Enjoy safely without the burden on your body. (Small bottle)', 'zh-CN': '零卡零酒精，无负担放心喝。（小瓶）', 'zh-TW': '零卡零酒精，无负担放心喝。（小瓶）', ru: 'Нулевые калории, нулевой алкоголь. Наслаждайтесь безопасно, не создавая нагрузки на организм. (Маленькая бутылка)' },
    ingredients: null
  },

  // ===== 饮品 - サワー (beverage / sour) =====
  {
    id: 'lemon-sour',
    cat: 'beverage',
    subcat: 'sour',
    price: '¥600',
    img: '[Placeholder: レモンサワー]',
    tags: ['お酒', 'サワー'],
    name: { ja: 'こだわりレモンサワー', en: 'Premium Lemon Sour', 'zh-CN': '特制柠檬气泡酒', 'zh-TW': '特製檸檬气泡酒', ru: 'Лимонный сауэр' },
    desc: { ja: 'レモンと炭酸水の絶妙な組み合わせ、爽やかさを食事のひと時に届けます', en: 'A perfect combination of lemon and carbonated water, delivering a refreshing taste with every sip.', 'zh-CN': '柠檬与碳酸水的完美结合，为您的用餐时光带来清爽口感。', 'zh-TW': '柠檬与碳酸水的完美结合，为您的用餐时光带来清爽口感。', ru: 'Идеальное сочетание лимона и газированной воды, приносящее освежающий вкус с каждым глотком.' },
    ingredients: null
  },
  {
    id: 'mega-lemon-sour',
    cat: 'beverage',
    subcat: 'sour',
    price: '¥1,000',
    img: '[Placeholder: メガレモンサワー]',
    tags: ['お酒', 'サワー'],
    name: { ja: 'メガレモンサワー', en: 'Mega Lemon Sour', 'zh-CN': '大杯柠檬气泡酒', 'zh-TW': '大杯檸檬气泡酒', ru: 'Мега лимонный сауэр' },
    desc: { ja: '大サイズで、たっぷり爽快。', en: 'Large size, full of refreshment.', 'zh-CN': '大杯装，满满清爽。', 'zh-TW': '大杯裝，滿滿清爽。', ru: 'Большой размер, полный освежения.' },
    ingredients: null
  },
  {
    id: 'tomato-sour',
    cat: 'beverage',
    subcat: 'sour',
    price: '¥550',
    img: '[Placeholder: トマトサワー]',
    tags: ['お酒', 'サワー'],
    name: { ja: 'トマトサワー', en: 'Tomato Sour', 'zh-CN': '番茄气泡酒', 'zh-TW': '番茄气泡酒', ru: 'Томатный сауэр' },
    desc: { ja: 'まろやかなトマト風味、新しい飲み心地', en: 'A smooth tomato flavor with a refreshing taste.', 'zh-CN': '顺滑的番茄风味，带来全新的饮用体验。', 'zh-TW': '順滑的番茄風味，帶來全新的飲用體驗。', ru: 'Плавный томатный вкус, приносящий освежающий эффект.' },
    ingredients: null
  },
  {
    id: 'kyoho-sour',
    cat: 'beverage',
    subcat: 'sour',
    price: '¥550',
    img: '[Placeholder: 巨峰サワー]',
    tags: ['お酒', 'サワー'],
    name: { ja: '巨峰サワー', en: 'Kyoho Grape Sour', 'zh-CN': '葡萄气泡酒', 'zh-TW': '葡萄气泡酒', ru: 'Сауэр с виноградом кёхо' },
    desc: { ja: '爽やかなぶどうの甘い香りが口いっぱいに広がり、優雅なひと時をお過ごしください', en: 'A refreshing grape flavor that fills your mouth with a sweet aroma, perfect for a graceful moment.', 'zh-CN': '清爽的葡萄甜香在口中弥漫，为您带来优雅的时光。', 'zh-TW': '清爽的葡萄甜香在口中蔓延，為您帶來優雅的時光。', ru: 'Освежающий виноградный аромат, наполняющий ваш рот сладостью, идеально подходит для грациозного момента.' },
    ingredients: null
  },
  {
    id: 'oolong-hi',
    cat: 'beverage',
    subcat: 'sour',
    price: '¥550',
    img: '[Placeholder: ウーロンハイ]',
    tags: ['お酒', 'ハイボール'],
    name: { ja: 'ウーロンハイ', en: 'Oolong Highball', 'zh-CN': '乌龙嗨棒', 'zh-TW': '烏龍嗨棒', ru: 'Улун хайболл' },
    desc: { ja: '烏龍茶と焼酎の出会い、渋みと爽快感が交わる', en: 'The meeting of oolong tea and shochu, where astringency and refreshment intertwine.', 'zh-CN': '乌龙茶与烧酎的邂逅，涩味与清爽感交织。', 'zh-TW': '烏龍茶與燒酎的邂逅，澀味與清爽感交織。', ru: 'Встреча улунового чая и сётю, где терпкость и освежение переплетаются.' },
    ingredients: null
  },
  {
    id: 'green-tea-hi',
    cat: 'beverage',
    subcat: 'sour',
    price: '¥550',
    img: '[Placeholder: 緑茶ハイ]',
    tags: ['お酒', 'ハイボール'],
    name: { ja: '緑茶ハイ', en: 'Green Tea Highball', 'zh-CN': '绿茶嗨棒', 'zh-TW': '綠茶嗨棒', ru: 'Зелёный чай хайболл' },
    desc: { ja: '緑茶の清らかな香りと焼酎のまろやかな旨みが調和し、夏夜にぴったりの逸品', en: 'A harmonious blend of green tea aroma and shochu flavor, perfect for a summer night.', 'zh-CN': '绿茶的清香与烧酎的醇厚完美融合，是夏日夜晚的绝佳选择。', 'zh-TW': '綠茶的清香與燒酎的醇厚完美融合，是夏日夜晚的絕佳選擇。', ru: 'Гармоничное сочетание аромата зеленого чая и вкуса сётю, идеально подходящее для летнего вечера.' },
    ingredients: null
  },
  {
    id: 'shekwasha-sour',
    cat: 'beverage',
    subcat: 'sour',
    price: '¥550',
    img: '[Placeholder: シークワーサーサワー]',
    tags: ['お酒', 'サワー'],
    name: { ja: 'シークワーサーサワー', en: 'Shekwasha Sour', 'zh-CN': '青柠气泡酒', 'zh-TW': '青柠气泡酒', ru: 'Сауэр с шикуаса' },
    desc: { ja: '沖縄産シークワーサーのサワー。', en: 'Okinawan shekwasha sour.', 'zh-CN': '冲绳产西克瓦夏气泡酒，绝无仅有的奇妙体验。', 'zh-TW': '沖繩產西克瓦夏气泡酒，絕無僅有的奇妙體驗。', ru: 'Сауэр с окинавским шикуаса.' },
    ingredients: null
  },
  {
    id: 'jasmine-soda',
    cat: 'beverage',
    subcat: 'sour',
    price: '¥600',
    img: '[Placeholder: ジャスミンソーダ]',
    tags: ['お酒', 'サワー'],
    name: { ja: 'ジャスミンソーダ', en: 'Jasmine Soda', 'zh-CN': '茉莉气泡酒', 'zh-TW': '茉莉氣泡酒', ru: 'Жасминовый совер' },
    desc: { ja: 'ジャスミンの香るソーダ割り。', en: 'Fragrant jasmine soda mix.', 'zh-CN': '茉莉香气的烧酒随着气泡的上升充斥口腔，带来独特的味觉体验。', 'zh-TW': '茉莉香氣的燒酒隨著氣泡的上升充斥口腔，帶來獨特的味覺體驗。', ru: 'Жасминовый совер.' },
    ingredients: null
  },
  {
    id: 'jasmine-hi',
    cat: 'beverage',
    subcat: 'sour',
    price: '¥650',
    img: '[Placeholder: ジャスミン茶割り]',
    tags: ['お酒', 'サワー', '自家製'],
    name: { ja: '自家製ジャスミン茶割り', en: 'House Jasmine Tea High', 'zh-CN': '自制茉莉茶割', 'zh-TW': '自製茉莉茶割', ru: 'Домашний жасминовый хайболл' },
    desc: { ja: '自家製ジャスミンティーとジャスミン焼酎をブレンドした逸品、まるでジャスミン畑にいるような幻想的な味わい', en: 'A exquisite blend of house-made jasmine tea and jasmine shochu, offering a fantasy-like taste as if you were in a jasmine field.', 'zh-CN': '自制茉莉花茶与茉莉花烧酒调制的精品，仿佛置身茉莉花田的梦幻之中。', 'zh-TW': '用自製茉莉花茶調製的嗨棒。', ru: 'Изысканное сочетание домашнего жасминового чая и жасминового сётю, предлагающее фантазийный вкус, как будто вы находитесь в жасминовом поле.' },
    ingredients: null
  },
  {
    id: 'sui-gin-soda',
    cat: 'beverage',
    subcat: 'sour',
    price: '¥480',
    img: '[Placeholder: 翠ジンソーダ]',
    tags: ['お酒', 'サワー'],
    name: { ja: '翠ジンソーダ', en: 'Sui Gin Soda', 'zh-CN': '翠金酒汽水', 'zh-TW': '翠金酒汽水', ru: 'Джин-совер Суй' },
    desc: { ja: '翠ジンのソーダ割り。', en: 'Sui gin with soda water.', 'zh-CN': '翠金酒配苏打水。', 'zh-TW': '翠金酒配蘇打水。', ru: 'Джин Суй с содовой.' },
    ingredients: null
  },

  // ===== 饮品 - ハイボール (beverage / highball) =====
  {
    id: 'kaku-highball',
    cat: 'beverage',
    subcat: 'highball',
    price: '¥720',
    img: '[Placeholder: 角ハイボール]',
    tags: ['お酒', 'ハイボール'],
    name: { ja: '角ハイボール', en: 'Kaku Highball', 'zh-CN': '角酎嗨棒', 'zh-TW': '角酎嗨棒', ru: 'Хайболл Каку' },
    desc: { ja: '爽やかな角ハイボール。', en: 'Refreshing Kaku highball.', 'zh-CN': '清爽的角酎嗨棒，体会威士忌的醇厚。', 'zh-TW': '清爽的角酎嗨棒。', ru: 'Освежающий хайболл Каку.' },
    ingredients: null
  },
  {
    id: 'mega-kaku-highball',
    cat: 'beverage',
    subcat: 'highball',
    price: '¥1,200',
    img: '[Placeholder: メガ角ハイボール]',
    tags: ['お酒', 'ハイボール'],
    name: { ja: 'メガ角ハイボール', en: 'Mega Kaku Highball', 'zh-CN': '大杯角酎嗨棒', 'zh-TW': '大杯角酎嗨棒', ru: 'Мега хайболл Каку' },
    desc: { ja: 'ボリューム満点のメガ角ハイボール。', en: 'Large volume mega Kaku highball.', 'zh-CN': '大杯角酎嗨棒。', 'zh-TW': '大杯角酎嗨棒。', ru: 'Мега хайболл Каку.' },
    ingredients: null
  },
  {
    id: 'jim-beam-highball',
    cat: 'beverage',
    subcat: 'highball',
    price: '¥620',
    img: '[Placeholder: ジムビームハイボール]',
    tags: ['お酒', 'ハイボール'],
    name: { ja: 'ジムビームハイボール', en: 'Jim Beam Highball', 'zh-CN': '金宾嗨棒', 'zh-TW': '金賓嗨棒', ru: 'Хайболл Джим Бим' },
    desc: { ja: 'ジムビームのハイボール。', en: 'Jim Beam highball.', 'zh-CN': '金宾威士忌嗨棒。', 'zh-TW': '金賓威士忌嗨棒。', ru: 'Хайболл Джим Бим.' },
    ingredients: null
  },
  {
    id: 'chita-highball',
    cat: 'beverage',
    subcat: 'highball',
    price: '¥850',
    img: '[Placeholder: 知多ハイボール]',
    tags: ['お酒', 'ハイボール'],
    name: { ja: '知多風香るハイボール', en: 'Chita Highball', 'zh-CN': '知多香醇嗨棒', 'zh-TW': '知多香醇嗨棒', ru: 'Хайболл Чита' },
    desc: { ja: '知多シングルグレーンの風香るハイボール。', en: 'Chita single grain highball with elegant aroma.', 'zh-CN': '知多单一谷物威士忌嗨棒，香气优雅。', 'zh-TW': '知多單一穀物威士忌嗨棒，香氣優雅。', ru: 'Хайболл из однозернового виски Чита.' },
    ingredients: null
  },
  {
    id: 'ao-highball',
    cat: 'beverage',
    subcat: 'highball',
    price: '¥850',
    img: '[Placeholder: 碧ハイボール]',
    tags: ['お酒', 'ハイボール'],
    name: { ja: '碧ハイボール', en: 'Ao Highball', 'zh-CN': '碧嗨棒', 'zh-TW': '碧嗨棒', ru: 'Хайболл Ао' },
    desc: { ja: '碧のハイボール。', en: 'Ao highball.', 'zh-CN': '碧嗨棒。', 'zh-TW': '碧嗨棒。', ru: 'Хайболл Ао.' },
    ingredients: null
  },
  {
    id: 'hakushu-highball',
    cat: 'beverage',
    subcat: 'highball',
    price: '¥1,100',
    priceNote: '(グラス)',
    img: '[Placeholder: 白州ハイボール]',
    tags: ['お酒', 'ハイボール', 'プレミアム'],
    name: { ja: '白州ハイボール', en: 'Hakushu Highball', 'zh-CN': '白州嗨棒', 'zh-TW': '白州嗨棒', ru: 'Хайболл Хакусю' },
    desc: { ja: 'サントリー白州のハイボール。ボトル¥19,800。', en: 'Suntory Hakushu highball. Bottle ¥19,800.', 'zh-CN': '三得利白州嗨棒。整瓶¥19,800。', 'zh-TW': '三得利白州嗨棒。整瓶¥19,800。', ru: 'Хайболл Сантори Хакусю. Бутылка ¥19,800.' },
    ingredients: null
  },
  {
    id: 'yamazaki-highball',
    cat: 'beverage',
    subcat: 'highball',
    price: '¥1,100',
    priceNote: '(グラス)',
    img: '[Placeholder: 山崎ハイボール]',
    tags: ['お酒', 'ハイボール', 'プレミアム'],
    name: { ja: '山崎ハイボール', en: 'Yamazaki Highball', 'zh-CN': '山崎嗨棒', 'zh-TW': '山崎嗨棒', ru: 'Хайболл Ямадзаки' },
    desc: { ja: 'サントリー山崎のハイボール。ボトル¥19,800。', en: 'Suntory Yamazaki highball. Bottle ¥19,800.', 'zh-CN': '三得利山崎嗨棒。整瓶¥19,800。', 'zh-TW': '三得利山崎嗨棒。整瓶¥19,800。', ru: 'Хайболл Сантори Ямадзаки. Бутылка ¥19,800.' },
    ingredients: null
  },
  {
    id: 'hibiki-highball',
    cat: 'beverage',
    subcat: 'highball',
    price: '¥1,200',
    priceNote: '(グラス)',
    img: '[Placeholder: 響ハイボール]',
    tags: ['お酒', 'ハイボール', 'プレミアム'],
    name: { ja: '響ハイボール', en: 'Hibiki Highball', 'zh-CN': '响嗨棒', 'zh-TW': '響嗨棒', ru: 'Хайболл Хибики' },
    desc: { ja: 'サントリー響のハイボール。ボトル¥22,500。', en: 'Suntory Hibiki highball. Bottle ¥22,500.', 'zh-CN': '三得利响嗨棒。整瓶¥22,500。', 'zh-TW': '三得利響嗨棒。整瓶¥22,500。', ru: 'Хайболл Сантори Хибики. Бутылка ¥22,500.' },
    ingredients: null
  },

  // ===== 饮品 - 焼酎 (beverage / shochu) =====
  {
    id: 'daiso-shochu',
    cat: 'beverage',
    subcat: 'shochu',
    price: '¥600',
    priceNote: '(グラス)',
    img: '[Placeholder: 大隅焼酎]',
    tags: ['お酒', '焼酎'],
    name: { ja: '大隅（麦・芋）', en: 'Daiso (Barley & Sweet Potato)', 'zh-CN': '大隅（麦・芋）', 'zh-TW': '大隅（麥・芋）', ru: 'Дайсо (ячмень и батат)' },
    desc: { ja: '麦と芋のブレンド焼酎。ロック・水割り・炭酸・お湯割り。900ml¥3,900。', en: 'Barley and sweet potato shochu. On the rocks / mizuwari / soda / oyuwari. 900ml ¥3,900.', 'zh-CN': '麦芋混合烧酎。直饮/水割/碳酸/热水割。900ml¥3,900。', 'zh-TW': '麥芋混合燒酎。直飲/水割/碳酸/熱水割。900ml¥3,900。', ru: 'Сётю из ячменя и батата. Рокс / мидзувари / содовая / горячая вода. 900мл ¥3,900.' },
    ingredients: null
  },
  {
    id: 'ichiryu-no-mugi',
    cat: 'beverage',
    subcat: 'shochu',
    price: '¥650',
    priceNote: '(グラス)',
    img: '[Placeholder: 一粒の麦]',
    tags: ['お酒', '焼酎'],
    name: { ja: '一粒の麦', en: 'Ichiryu no Mugi', 'zh-CN': '一粒之麦', 'zh-TW': '一粒之麥', ru: 'Итирю но Муги' },
    desc: { ja: '麦焼酎の逸品。ロック・水割り・炭酸・お湯割り。720ml¥4,200。', en: 'Premium barley shochu. On the rocks / mizuwari / soda / oyuwari. 720ml ¥4,200.', 'zh-CN': '优质麦烧酎。直饮/水割/碳酸/热水割。720ml¥4,200。', 'zh-TW': '優質麥燒酎。直飲/水割/碳酸/熱水割。720ml¥4,200。', ru: 'Премиальный ячменный сётю. Рокс / мидзувари / содовая / горячая вода. 720мл ¥4,200.' },
    ingredients: null
  },
  {
    id: 'kuro-kirishima',
    cat: 'beverage',
    subcat: 'shochu',
    price: '¥650',
    priceNote: '(グラス)',
    img: '[Placeholder: 黒霧島]',
    tags: ['お酒', '焼酎', '芋'],
    name: { ja: '黒霧島（芋）', en: 'Kuro Kirishima (Sweet Potato)', 'zh-CN': '黑雾岛（芋）', 'zh-TW': '黑霧島（芋）', ru: 'Куро Кирисима (батат)' },
    desc: { ja: '薩摩の芋焼酎。ロック・水割り・炭酸・お湯割り。900ml¥4,500。', en: 'Satsuma sweet potato shochu. On the rocks / mizuwari / soda / oyuwari. 900ml ¥4,500.', 'zh-CN': '萨摩芋烧酎。直饮/水割/碳酸/热水割。900ml¥4,500。', 'zh-TW': '薩摩芋燒酎。直飲/水割/碳酸/熱水割。900ml¥4,500。', ru: 'Бататовый сётю Сацума. Рокс / мидзувари / содовая / горячая вода. 900мл ¥4,500.' },
    ingredients: null
  },
  {
    id: 'tominoho-zan',
    cat: 'beverage',
    subcat: 'shochu',
    price: '¥700',
    priceNote: '(グラス)',
    img: '[Placeholder: 富乃宝山]',
    tags: ['お酒', '焼酎', '芋'],
    name: { ja: '富乃宝山（芋）', en: 'Tominohozan (Sweet Potato)', 'zh-CN': '富乃宝山（芋）', 'zh-TW': '富乃寶山（芋）', ru: 'Томиноходзан (батат)' },
    desc: { ja: '鹿児島の芋焼酎。ロック・水割り・炭酸・お湯割り。720ml¥5,500。', en: 'Kagoshima sweet potato shochu. On the rocks / mizuwari / soda / oyuwari. 720ml ¥5,500.', 'zh-CN': '鹿儿岛芋烧酎。直饮/水割/碳酸/热水割。720ml¥5,500。', 'zh-TW': '鹿兒島芋燒酎。直飲/水割/碳酸/熱水割。720ml¥5,500。', ru: 'Бататовый сётю Кагосима. Рокс / мидзувари / содовая / горячая вода. 720мл ¥5,500.' },
    ingredients: null
  },

  // ===== 饮品 - 日本酒 (beverage / sake) =====
  {
    id: 'yoshinogawa',
    cat: 'beverage',
    subcat: 'sake',
    price: '¥800',
    priceNote: '(一合)',
    img: '[Placeholder: 吉乃川]',
    tags: ['お酒', '日本酒'],
    name: { ja: '吉乃川 厳選辛口', en: 'Yoshinogawa Dry Sake', 'zh-CN': '严选吉乃川清酒', 'zh-TW': '嚴選吉乃川清酒', ru: 'Саке Ёсиногава сухое' },
    desc: { ja: '厳選された辛口日本酒。（一合）', en: 'Selected dry sake. (1 go)', 'zh-CN': '严选日本清酒。', 'zh-TW': '嚴選日本清酒。', ru: 'Отборное сухое саке. (1 го)' },
    ingredients: null
  },
  {
    id: 'urasaka',
    cat: 'beverage',
    subcat: 'sake',
    price: '¥900',
    priceNote: '(一合)',
    img: '[Placeholder: 浦霞]',
    tags: ['お酒', '日本酒'],
    name: { ja: '浦霞 純米', en: 'Urasaka Junmai', 'zh-CN': '浦霞纯米', 'zh-TW': '浦霞純米', ru: 'Урасака Дзюммай' },
    desc: { ja: '浦霞の純米酒。（一合）', en: 'Urasaka junmai sake. (1 go)', 'zh-CN': '浦霞纯米酒。', 'zh-TW': '浦霞純米酒。', ru: 'Саке Урасака дзюммай. (1 го)' },
    ingredients: null
  },
  {
    id: 'kokuryu',
    cat: 'beverage',
    subcat: 'sake',
    price: '¥1,000',
    priceNote: '(一合)',
    img: '[Placeholder: 黒龍]',
    tags: ['お酒', '日本酒'],
    name: { ja: '黒龍 純米吟醸', en: 'Kokuryu Junmai Ginjo', 'zh-CN': '黑龙纯米吟酿', 'zh-TW': '黑龍純米吟釀', ru: 'Кокурю Дзюммай Гиндзё' },
    desc: { ja: '黒龍の純米吟醸。（一合）', en: 'Kokuryu junmai ginjo sake. (1 go)', 'zh-CN': '黑龙纯米吟酿酒。', 'zh-TW': '黑龍純米吟釀酒。', ru: 'Саке Кокурю дзюммай гиндзё. (1 го)' },
    ingredients: null
  },
  {
    id: 'hakkaisan',
    cat: 'beverage',
    subcat: 'sake',
    price: '¥1,200',
    priceNote: '(一合)',
    img: '[Placeholder: 八海山]',
    tags: ['お酒', '日本酒'],
    name: { ja: '八海山 大吟醸', en: 'Hakkaisan Daiginjo', 'zh-CN': '八海山大吟酿', 'zh-TW': '八海山大吟釀', ru: 'Хаккайсан Дайгиндзё' },
    desc: { ja: '八海山の大吟醸。（一合）', en: 'Hakkaisan daiginjo sake. (1 go)', 'zh-CN': '八海山大吟酿酒。', 'zh-TW': '八海山大吟釀酒。', ru: 'Саке Хаккайсан дайгиндзё. (1 го)' },
    ingredients: null
  },

  // ===== 饮品 - プレミアムウィスキー (beverage / premium-whisky) =====
  {
    id: 'hakushu-bottle',
    cat: 'beverage',
    subcat: 'premium-whisky',
    price: '¥1,100',
    priceNote: '(グラス)',
    img: '[Placeholder: 白州]',
    tags: ['お酒', 'ウィスキー', 'プレミアム'],
    name: { ja: '白州', en: 'Hakushu', 'zh-CN': '白州', 'zh-TW': '白州', ru: 'Хакусю' },
    desc: { ja: 'サントリー白州。グラス¥1,100 / ボトル¥19,800。', en: 'Suntory Hakushu. Glass ¥1,100 / Bottle ¥19,800.', 'zh-CN': '三得利白州。杯¥1,100 / 整瓶¥19,800。', 'zh-TW': '三得利白州。杯¥1,100 / 整瓶¥19,800。', ru: 'Сантори Хакусю. Стакан ¥1,100 / Бутылка ¥19,800.' },
    ingredients: null
  },
  {
    id: 'yamazaki-bottle',
    cat: 'beverage',
    subcat: 'premium-whisky',
    price: '¥1,100',
    priceNote: '(グラス)',
    img: '[Placeholder: 山崎]',
    tags: ['お酒', 'ウィスキー', 'プレミアム'],
    name: { ja: '山崎', en: 'Yamazaki', 'zh-CN': '山崎', 'zh-TW': '山崎', ru: 'Ямадзаки' },
    desc: { ja: 'サントリー山崎。グラス¥1,100 / ボトル¥19,800。', en: 'Suntory Yamazaki. Glass ¥1,100 / Bottle ¥19,800.', 'zh-CN': '三得利山崎。杯¥1,100 / 整瓶¥19,800。', 'zh-TW': '三得利山崎。杯¥1,100 / 整瓶¥19,800。', ru: 'Сантори Ямадзаки. Стакан ¥1,100 / Бутылка ¥19,800.' },
    ingredients: null
  },
  {
    id: 'hibiki-bottle',
    cat: 'beverage',
    subcat: 'premium-whisky',
    price: '¥1,200',
    priceNote: '(グラス)',
    img: '[Placeholder: 響]',
    tags: ['お酒', 'ウィスキー', 'プレミアム'],
    name: { ja: '響', en: 'Hibiki', 'zh-CN': '响', 'zh-TW': '響', ru: 'Хибики' },
    desc: { ja: 'サントリー響。グラス¥1,200 / ボトル¥22,500。', en: 'Suntory Hibiki. Glass ¥1,200 / Bottle ¥22,500.', 'zh-CN': '三得利响。杯¥1,200 / 整瓶¥22,500。', 'zh-TW': '三得利響。杯¥1,200 / 整瓶¥22,500。', ru: 'Сантори Хибики. Стакан ¥1,200 / Бутылка ¥22,500.' },
    ingredients: null
  },

  // ===== 饮品 - 世界のプレミアムウィスキー (beverage / world-whisky) =====
  {
    id: 'chivas-nara',
    cat: 'beverage',
    subcat: 'world-whisky',
    price: '¥880',
    priceNote: '(グラス)',
    img: '[Placeholder: シーバスミズナラ]',
    tags: ['お酒', 'ウィスキー', '世界'],
    name: { ja: 'シーバス・ミズナラ12年', en: 'Chivas Mizunara 12yr', 'zh-CN': '芝华士水楢12年', 'zh-TW': '芝華士水楢12年', ru: 'Чивас Мизунара 12 лет' },
    desc: { ja: '日本のミズナラ樽で熟成。グラス¥880 / ボトル¥17,000。ストレート・ロック・ソーダ割対応。', en: 'Aged in Japanese Mizunara oak. Glass ¥880 / Bottle ¥17,000. Neat / on the rocks / soda available.', 'zh-CN': '日本水楢橡木桶熟成。杯¥880 / 整瓶¥17,000。可直饮/冰饮/苏打割。', 'zh-TW': '日本水楢橡木桶熟成。杯¥880 / 整瓶¥17,000。可直飲/冰飲/蘇打割。', ru: 'Выдержка в японском дубе мизунара. Стакан ¥880 / Бутылка ¥17,000. Пьюр / рокс / содовая.' },
    ingredients: null
  },
  {
    id: 'iw-barrel',
    cat: 'beverage',
    subcat: 'world-whisky',
    price: '¥880',
    priceNote: '(グラス)',
    img: '[Placeholder: IWハーパー]',
    tags: ['お酒', 'ウィスキー', '世界'],
    name: { ja: 'IW.ハーパー 12年', en: 'Iwaki Harper 12yr', 'zh-CN': 'IW桶装12年', 'zh-TW': 'IW桶裝12年', ru: 'Iwaki Harper 12 лет' },
    desc: { ja: 'グラス¥880 / ボトル¥17,000。ストレート・ロック・ソーダ割対応。', en: 'Glass ¥880 / Bottle ¥17,000. Neat / on the rocks / soda available.', 'zh-CN': '杯¥880 / 整瓶¥17,000。可直饮/冰饮/苏打割。', 'zh-TW': '杯¥880 / 整瓶¥17,000。可直飲/冰飲/蘇打割。', ru: 'Стакан ¥880 / Бутылка ¥17,000. Пьюр / рокс / содовая.' },
    ingredients: null
  },
  {
    id: 'macallan-dc',
    cat: 'beverage',
    subcat: 'world-whisky',
    price: '¥1,200',
    priceNote: '(グラス)',
    img: '[Placeholder: マッカラン]',
    tags: ['お酒', 'ウィスキー', '世界'],
    name: { ja: 'マッカラン ダブルカスク 12年', en: 'Macallan Double Cask 12yr', 'zh-CN': '麦卡伦双桶12年', 'zh-TW': '麥卡倫雙桶12年', ru: 'Макаллан Дабл Каск 12 лет' },
    desc: { ja: 'グラス¥1,200 / ボトル¥19,800。ストレート・ロック・ソーダ割対応。', en: 'Glass ¥1,200 / Bottle ¥19,800. Neat / on the rocks / soda available.', 'zh-CN': '杯¥1,200 / 整瓶¥19,800。可直饮/冰饮/苏打割。', 'zh-TW': '杯¥1,200 / 整瓶¥19,800。可直飲/冰飲/蘇打割。', ru: 'Стакан ¥1,200 / Бутылка ¥19,800. Пьюр / рокс / содовая.' },
    ingredients: null
  },
  {
    id: 'ballantines',
    cat: 'beverage',
    subcat: 'world-whisky',
    price: '¥1,100',
    priceNote: '(グラス)',
    img: '[Placeholder: バランタイン]',
    tags: ['お酒', 'ウィスキー', '世界'],
    name: { ja: "バランタイン", en: "Ballantine's", 'zh-CN': '百龄坛', 'zh-TW': '百齡壇', ru: 'Баллантайнс' },
    desc: { ja: 'グラス¥1,100 / ボトル¥19,800。ストレート・ロック・ソーダ割対応。', en: 'Glass ¥1,100 / Bottle ¥19,800. Neat / on the rocks / soda available.', 'zh-CN': '杯¥1,100 / 整瓶¥19,800。可直饮/冰饮/苏打割。', 'zh-TW': '杯¥1,100 / 整瓶¥19,800。可直飲/冰飲/蘇打割。', ru: 'Стакан ¥1,100 / Бутылка ¥19,800. Пьюр / рокс / содовая.' },
    ingredients: null
  },

  // ===== 饮品 - 梅酒 (beverage / umeshu) =====
  {
    id: 'nanko-umeshu',
    cat: 'beverage',
    subcat: 'umeshu',
    price: '¥600',
    img: '[Placeholder: 南高梅酒]',
    tags: ['お酒', '梅酒'],
    name: { ja: '紀州産 南高梅酒', en: 'Kishu Nanko Plum Wine', 'zh-CN': '纪州产南高梅酒', 'zh-TW': '紀州產南高梅酒', ru: 'Сливовое вино Нанко' },
    desc: { ja: '紀州産南高梅の芳醇な梅酒。', en: 'Plum wine from Kishu Nanko plums.', 'zh-CN': '纪州产南高梅酒。', 'zh-TW': '紀州產南高梅酒。', ru: 'Сливовое вино из Нанко.' },
    ingredients: null
  },
  {
    id: 'yamazaki-umeshu',
    cat: 'beverage',
    subcat: 'umeshu',
    price: '¥650',
    img: '[Placeholder: 山崎梅酒]',
    tags: ['お酒', '梅酒'],
    name: { ja: '山崎蒸溜所貯蔵梅酒 ブレンド', en: 'Yamazaki Distillery Aged Plum Wine', 'zh-CN': '山崎蒸馏所贮藏梅酒Blend', 'zh-TW': '山崎蒸餾所貯藏梅酒Blend', ru: 'Сливовое вино выдержки Ямадзаки' },
    desc: { ja: '山崎蒸溜所で貯蔵した梅酒のブレンド。', en: 'Plum wine aged at Yamazaki distillery.', 'zh-CN': '山崎蒸馏所贮藏梅酒混合版。', 'zh-TW': '山崎蒸餾所貯藏梅酒混合版。', ru: 'Сливовое вино, выдержанное на дистиллерии Ямадзаки.' },
    ingredients: null
  },

  // ===== 饮品 - 紹興酒 (beverage / shaoxing) =====
  {
    id: 'guyue-5yr',
    cat: 'beverage',
    subcat: 'shaoxing',
    price: '¥650',
    priceNote: '(500ml)',
    img: '[Placeholder: 古越龍山5年]',
    tags: ['お酒', '紹興酒'],
    name: { ja: '古越龍山陳年 5年', en: 'Guyue Longshan 5yr', 'zh-CN': '古越龙山陈年5年', 'zh-TW': '古越龍山陳年5年', ru: 'Гуюэ Луншань 5 лет' },
    desc: { ja: '500mlグラス¥650 / ボトル¥3,200。ストレート・ロック・ソーダ割対応。', en: '500ml glass ¥650 / bottle ¥3,200. Neat / on the rocks / soda available.', 'zh-CN': '500ml杯¥650 / 整瓶¥3,200。可直饮/冰饮/苏打割。', 'zh-TW': '500ml杯¥650 / 整瓶¥3,200。可直飲/冰飲/蘇打割。', ru: '500мл стакан ¥650 / бутылка ¥3,200. Пьюр / рокс / содовая.' },
    ingredients: null
  },
  {
    id: 'guyue-8yr',
    cat: 'beverage',
    subcat: 'shaoxing',
    price: '¥750',
    priceNote: '(640ml)',
    img: '[Placeholder: 古越龍山8年]',
    tags: ['お酒', '紹興酒'],
    name: { ja: '古越龍山陳年 8年', en: 'Guyue Longshan 8yr', 'zh-CN': '古越龙山陈年8年', 'zh-TW': '古越龍山陳年8年', ru: 'Гуюэ Луншань 8 лет' },
    desc: { ja: '640mlグラス¥750 / ボトル¥4,800。ストレート・ロック・ソーダ割対応。', en: '640ml glass ¥750 / bottle ¥4,800. Neat / on the rocks / soda available.', 'zh-CN': '640ml杯¥750 / 整瓶¥4,800。可直饮/冰饮/苏打割。', 'zh-TW': '640ml杯¥750 / 整瓶¥4,800。可直飲/冰飲/蘇打割。', ru: '640мл стакан ¥750 / бутылка ¥4,800. Пьюр / рокс / содовая.' },
    ingredients: null
  },
  {
    id: 'guyue-10yr',
    cat: 'beverage',
    subcat: 'shaoxing',
    price: '¥1,000',
    priceNote: '(700ml)',
    img: '[Placeholder: 古越龍山10年]',
    tags: ['お酒', '紹興酒'],
    name: { ja: '古越龍山陳年 10年', en: 'Guyue Longshan 10yr', 'zh-CN': '古越龙山陈年10年', 'zh-TW': '古越龍山陳年10年', ru: 'Гуюэ Луншань 10 лет' },
    desc: { ja: '700mlグラス¥1,000 / ボトル¥6,800。ストレート・ロック・ソーダ割対応。', en: '700ml glass ¥1,000 / bottle ¥6,800. Neat / on the rocks / soda available.', 'zh-CN': '700ml杯¥1,000 / 整瓶¥6,800。可直饮/冰饮/苏打割。', 'zh-TW': '700ml杯¥1,000 / 整瓶¥6,800。可直飲/冰飲/蘇打割。', ru: '700мл стакан ¥1,000 / бутылка ¥6,800. Пьюр / рокс / содовая.' },
    ingredients: null
  },
  {
    id: 'guyue-chenglong',
    cat: 'beverage',
    subcat: 'shaoxing',
    price: '¥1,000',
    priceNote: '(500ml)',
    img: '[Placeholder: 古越龍山澄龍]',
    tags: ['お酒', '紹興酒'],
    name: { ja: '古越龍山澄龍', en: 'Guyue Longshan Chenglong', 'zh-CN': '古越龙山澄龙', 'zh-TW': '古越龍山澄龍', ru: 'Гуюэ Луншань Чэнлун' },
    desc: { ja: '500mlグラス¥1,000 / ボトル¥6,200。ストレート・ロック・ソーダ割対応。', en: '500ml glass ¥1,000 / bottle ¥6,200. Neat / on the rocks / soda available.', 'zh-CN': '500ml杯¥1,000 / 整瓶¥6,200。可直饮/冰饮/苏打割。', 'zh-TW': '500ml杯¥1,000 / 整瓶¥6,200。可直飲/冰飲/蘇打割。', ru: '500мл стакан ¥1,000 / бутылка ¥6,200. Пьюр / рокс / содовая.' },
    ingredients: null
  },
  {
    id: 'tangsong-shaofeng',
    cat: 'beverage',
    subcat: 'shaoxing',
    price: '¥980',
    priceNote: '(500ml)',
    img: '[Placeholder: 唐宋紹峰]',
    tags: ['お酒', '紹興酒'],
    name: { ja: '唐宋紹峰 青壺花雕10年陳', en: 'Tang Song Shaofeng 10yr', 'zh-CN': '唐宋绍峰青壶花雕10年陈', 'zh-TW': '唐宋紹峰青壺花雕10年陳', ru: 'Тан Сун Шаофэн 10 лет' },
    desc: { ja: '500mlグラス¥980 / ボトル¥5,800。ストレート・ロック・ソーダ割対応。', en: '500ml glass ¥980 / bottle ¥5,800. Neat / on the rocks / soda available.', 'zh-CN': '500ml杯¥980 / 整瓶¥5,800。可直饮/冰饮/苏打割。', 'zh-TW': '500ml杯¥980 / 整瓶¥5,800。可直飲/冰飲/蘇打割。', ru: '500мл стакан ¥980 / бутылка ¥5,800. Пьюр / рокс / содовая.' },
    ingredients: null
  },

  // ===== 饮品 - 白酒 (beverage / baijiu) =====
  {
    id: 'mingjiang-baijiu',
    cat: 'beverage',
    subcat: 'baijiu',
    price: '¥880',
    priceNote: '(700ml)',
    img: '[Placeholder: 明江白酒]',
    tags: ['お酒', '白酒'],
    name: { ja: '明江四川白酒 45\u00B0', en: 'Mingjiang Sichuan Baijiu 45\u00B0', 'zh-CN': '明江四川白酒 45\u00B0', 'zh-TW': '明江四川白酒 45\u00B0', ru: '\u0411\u0430\u0439\u0446\u0437\u044E \u041C\u0438\u043D\u044C\u0446\u0437\u044F\u043D 45\u00B0' },
    desc: { ja: '四川産の本格白酒。700mlグラス¥880 / ボトル¥8,800。', en: 'Authentic Sichuan baijiu. 700ml glass ¥880 / bottle ¥8,800.', 'zh-CN': '四川产正宗白酒。700ml杯¥880 / 整瓶¥8,800。', 'zh-TW': '四川產正宗白酒。700ml杯¥880 / 整瓶¥8,800。', ru: '\u0410\u0443\u0442\u0435\u043D\u0442\u0438\u0447\u043D\u044B\u0439 \u0431\u0430\u0439\u0446\u0437\u044E. 700\u043C\u043B ¥880 / \u0431\u0443\u0442\u044B\u043B\u043A\u0430 ¥8,800.' },
    ingredients: null
  },
  {
    id: 'gujing-gongjiu',
    cat: 'beverage',
    subcat: 'baijiu',
    price: '¥850',
    priceNote: '(500ml)',
    img: '[Placeholder: 古井貢酒]',
    tags: ['お酒', '白酒'],
    name: { ja: '古井貢酒（龍瓶）38\u00B0', en: 'Gujing Gongjiu 38\u00B0', 'zh-CN': '古井贡酒（龙瓶）38\u00B0', 'zh-TW': '古井貢酒（龍瓶）38\u00B0', ru: '\u0413\u0443\u0446\u0437\u0438\u043D \u0413\u0443\u043D\u0446\u0437\u044E 38\u00B0' },
    desc: { ja: '500mlグラス¥850 / ボトル¥7,200。', en: '500ml glass ¥850 / bottle ¥7,200.', 'zh-CN': '500ml杯¥850 / 整瓶¥7,200。', 'zh-TW': '500ml杯¥850 / 整瓶¥7,200。', ru: '500\u043C\u043B ¥850 / \u0431\u0443\u0442\u044B\u043B\u043A\u0430 ¥7,200.' },
    ingredients: null
  },
  {
    id: 'site-baijiu',
    cat: 'beverage',
    subcat: 'baijiu',
    price: '¥980',
    priceNote: '(500ml)',
    img: '[Placeholder: 四特酒]',
    tags: ['お酒', '白酒'],
    name: { ja: '四特酒 52\u00B0', en: 'Site Baijiu 52\u00B0', 'zh-CN': '四特酒 52\u00B0', 'zh-TW': '四特酒 52\u00B0', ru: '\u0421\u044B\u0442\u044D \u0411\u0430\u0439\u0446\u0437\u044E 52\u00B0' },
    desc: { ja: '500mlグラス¥980 / ボトル¥8,500。', en: '500ml glass ¥980 / bottle ¥8,500.', 'zh-CN': '500ml杯¥980 / 整瓶¥8,500。', 'zh-TW': '500ml杯¥980 / 整瓶¥8,500。', ru: '500\u043C\u043B ¥980 / \u0431\u0443\u0442\u044B\u043B\u043A\u0430 ¥8,500.' },
    ingredients: null
  },

  // ===== 饮品 - ワイン (beverage / wine) =====
  {
    id: 'bourgogne-pinot',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥6,200',
    priceNote: '(ボトル)',
    img: '[Placeholder: ブルゴーニュ]',
    tags: ['お酒', 'ワイン', '赤'],
    name: { ja: 'ブシャール・ペール・エ・フィス ブルゴーニュ・ピノ・ノワール "ラ・ブィニェ"', en: 'Bouchard Bourgogne Pinot Noir', 'zh-CN': 'Bouchard Bourgogne Pinot Noir', 'zh-TW': 'Bouchard Bourgogne Pinot Noir', ru: 'Бушар Бургундия Пино Нуар' },
    desc: { ja: 'フランス産の赤ワイン。ボトル¥6,200。', en: 'French red wine. Bottle ¥6,200.', 'zh-CN': '法国勃艮第红酒。整瓶¥6,200。', 'zh-TW': '法國勃艮第紅酒。整瓶¥6,200。', ru: 'Французское красное вино. Бутылка ¥6,200.' },
    ingredients: null
  },
  {
    id: 'bordeaux-blanc',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥5,200',
    priceNote: '(ボトル)',
    img: '[Placeholder: ボルドーブラン]',
    tags: ['お酒', 'ワイン', '白'],
    name: { ja: 'ヴィーニャ・ラ・ロサ・ド・ロートミルト パウィヨン・デュ・ラック ボルドー・ブラン', en: 'Bordeaux Blanc', 'zh-CN': '波尔多白葡萄酒', 'zh-TW': '波爾多白葡萄酒', ru: 'Бордо Блан' },
    desc: { ja: 'フランス産の白ワイン。ボトル¥5,200。', en: 'French white wine. Bottle ¥5,200.', 'zh-CN': '法国波尔多白葡萄酒。整瓶¥5,200。', 'zh-TW': '法國波爾多白葡萄酒。整瓶¥5,200。', ru: 'Французское белое вино. Бутылка ¥5,200.' },
    ingredients: null
  },
  {
    id: 'chablis-william',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥6,200',
    priceNote: '(ボトル)',
    img: '[Placeholder: シャブリ]',
    tags: ['お酒', 'ワイン', '白'],
    name: { ja: 'ウィリアム・フェーブル シャブリ', en: 'William F\u00E8vre Chablis', 'zh-CN': 'William F\u00E8vre Chablis', 'zh-TW': 'William F\u00E8vre Chablis', ru: 'Вильям Февр Шабли' },
    desc: { ja: 'フランス産のシャブリ。ボトル¥6,200。', en: 'French Chablis. Bottle ¥6,200.', 'zh-CN': '法国夏布利白葡萄酒。整瓶¥6,200。', 'zh-TW': '法國夏布利白葡萄酒。整瓶¥6,200。', ru: 'Французское Шабли. Бутылка ¥6,200.' },
    ingredients: null
  },
  {
    id: 'chablis-premier',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥7,200',
    priceNote: '(ボトル)',
    img: '[Placeholder: シャブリプルミエ]',
    tags: ['お酒', 'ワイン', '白'],
    name: { ja: 'シャブリ ラ・ピエレレ / ラ・シャブリ', en: 'Chablis La Pierrel\u00E9e', 'zh-CN': 'Chablis La Pierrel\u00E9e', 'zh-TW': 'Chablis La Pierrel\u00E9e', ru: 'Шабли Ла Пьерле' },
    desc: { ja: 'フランス産のプレミアムシャブリ。ボトル¥7,200。', en: 'Premium French Chablis. Bottle ¥7,200.', 'zh-CN': '法国高级夏布利。整瓶¥7,200。', 'zh-TW': '法國高級夏布利。整瓶¥7,200。', ru: 'Премиальное французское Шабли. Бутылка ¥7,200.' },
    ingredients: null
  },
  {
    id: 'house-red',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥600',
    priceNote: '(グラス)',
    img: '[Placeholder: ハウスワイン赤]',
    tags: ['お酒', 'ワイン', '赤'],
    name: { ja: 'ハウスワイン 赤', en: 'House Red Wine', 'zh-CN': '红酒（杯）', 'zh-TW': '紅酒（杯）', ru: 'Домашнее красное вино' },
    desc: { ja: 'フレッシュフルーティーな赤ワイン。グラス¥600。', en: 'Fresh and fruity red wine. Glass ¥600.', 'zh-CN': '清新果香红酒。杯¥600。', 'zh-TW': '清新果香紅酒。杯¥600。', ru: 'Свежее фруктовое красное. Стакан ¥600.' },
    ingredients: null
  },
  {
    id: 'house-white',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥600',
    priceNote: '(グラス)',
    img: '[Placeholder: ハウスワイン白]',
    tags: ['お酒', 'ワイン', '白'],
    name: { ja: 'ハウスワイン 白', en: 'House White Wine', 'zh-CN': '白葡萄酒（杯）', 'zh-TW': '白葡萄酒（杯）', ru: 'Домашнее белое вино' },
    desc: { ja: 'フレッシュフルーティーな白ワイン。グラス¥600。', en: 'Fresh and fruity white wine. Glass ¥600.', 'zh-CN': '清新果香白葡萄酒。杯¥600。', 'zh-TW': '清新果香白葡萄酒。杯¥600。', ru: 'Свежее фруктовое белое. Стакан ¥600.' },
    ingredients: null
  },
  {
    id: 'anjou-brut',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥3,200',
    priceNote: '(ボトル)',
    img: '[Placeholder: アンジュエール]',
    tags: ['お酒', 'スパークリング'],
    name: { ja: 'アンジュエール ブリュット', en: 'Angeluer Brut', 'zh-CN': 'Angeluer Brut 起泡酒', 'zh-TW': 'Angeluer Brut 起泡酒', ru: 'Анжёле Брют' },
    desc: { ja: 'スペイン産のスパークリングワイン。ボトル¥3,200。', en: 'Spanish sparkling wine. Bottle ¥3,200.', 'zh-CN': '西班牙起泡酒。整瓶¥3,200。', 'zh-TW': '西班牙起泡酒。整瓶¥3,200。', ru: 'Испанское игристое. Бутылка ¥3,200.' },
    ingredients: null
  },
  {
    id: 'laurent-perrier',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥16,500',
    priceNote: '(ボトル)',
    img: '[Placeholder: ローラン・ペリエ]',
    tags: ['お酒', 'シャンパン', '高級'],
    name: { ja: 'ローラン・ペリエ ラ・キュベ', en: 'Laurent-Perrier La Cuv\u00E9e', 'zh-CN': '罗兰百悦特酿', 'zh-TW': '羅蘭百悅特釀', ru: 'Лоран-Перрье Ла Кюве' },
    desc: { ja: 'フランス産のシャンパン。ボトル¥16,500。', en: 'French champagne. Bottle ¥16,500.', 'zh-CN': '法国香槟。整瓶¥16,500。', 'zh-TW': '法國香檳。整瓶¥16,500。', ru: 'Французское шампанское. Бутылка ¥16,500.' },
    ingredients: null
  },
  {
    id: 'veuve-cliquot',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥19,800',
    priceNote: '(ボトル)',
    img: '[Placeholder: ヴーヴ・クリコ]',
    tags: ['お酒', 'シャンパン', '高級'],
    name: { ja: 'ヴーヴ・クリコ イエローラベル', en: 'Veuve Clicquot Yellow Label', 'zh-CN': '酩悦香槟黄牌', 'zh-TW': '酩悅香檳黃牌', ru: 'Вьёв Клико' },
    desc: { ja: 'フランス産の高級シャンパン。ボトル¥19,800。', en: 'Premium French champagne. Bottle ¥19,800.', 'zh-CN': '法国高级香槟。整瓶¥19,800。', 'zh-TW': '法國高級香檳。整瓶¥19,800。', ru: 'Премиальное французское шампанское. Бутылка ¥19,800.' },
    ingredients: null
  },
  {
    id: 'red-cabernet-chile',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥3,900',
    priceNote: '(ボトル)',
    img: '[Placeholder: チリ赤]',
    tags: ['お酒', 'ワイン', '赤'],
    name: { ja: 'ヴィーニャ・ラ・ロサ シエン・イ・セロ カベルネ（チリ）', en: 'Cabernet Sauvignon (Chile)', 'zh-CN': '智利赤霞珠红葡萄酒', 'zh-TW': '智利赤霞珠紅葡萄酒', ru: 'Каберне Чили' },
    desc: { ja: 'チリ産の赤ワイン。ボトル¥3,900。', en: 'Chilean cabernet. Bottle ¥3,900.', 'zh-CN': '智利赤霞珠。整瓶¥3,900。', 'zh-TW': '智利赤霞珠。整瓶¥3,900。', ru: 'Чилийское каберне. Бутылка ¥3,900.' },
    ingredients: null
  },
  {
    id: 'bordeaux-rouge',
    cat: 'beverage',
    subcat: 'wine',
    price: '¥5,200',
    priceNote: '(ボトル)',
    img: '[Placeholder: ボルドー赤]',
    tags: ['お酒', 'ワイン', '赤'],
    name: { ja: 'ドメーヌ・バロン・ド・ドートシルト パウィヨン', en: 'Bordeaux Rouge', 'zh-CN': '波尔多红酒', 'zh-TW': '波爾多紅酒', ru: 'Бордо красное' },
    desc: { ja: 'フランス産の赤ワイン。ボトル¥5,200。', en: 'French Bordeaux red wine. Bottle ¥5,200.', 'zh-CN': '法国波尔多红酒。整瓶¥5,200。', 'zh-TW': '法國波爾多紅酒。整瓶¥5,200。', ru: 'Французское Бордо красное. Бутылка ¥5,200.' },
    ingredients: null
  },

  // ===== 饮品 - 中国茶 (beverage / chinese-tea) =====
  {
    id: 'tieguanyin',
    cat: 'beverage',
    subcat: 'chinese-tea',
    price: '¥700',
    img: '[Placeholder: 鉄観音]',
    tags: ['ドリンク', '中国茶', '烏龍茶'],
    name: { ja: '鉄観音', en: 'Tieguanyin', 'zh-CN': '铁观音', 'zh-TW': '鐵觀音', ru: 'Тегуаньинь' },
    desc: { ja: '1人用¥700 / 2人用¥1,100。', en: '1 person ¥700 / 2 persons ¥1,100.', 'zh-CN': '1人用¥700 / 2人用¥1,100。', 'zh-TW': '1人用¥700 / 2人用¥1,100。', ru: '1 чел. ¥700 / 2 чел. ¥1,100.' },
    ingredients: null
  },
  {
    id: 'wuyi-rock',
    cat: 'beverage',
    subcat: 'chinese-tea',
    price: '¥750',
    img: '[Placeholder: 武夷岩茶]',
    tags: ['ドリンク', '中国茶', '岩茶'],
    name: { ja: '武夷岩茶', en: 'Wuyi Rock Tea', 'zh-CN': '武夷岩茶', 'zh-TW': '武夷岩茶', ru: 'Уишань яньча' },
    desc: { ja: '1人用¥750 / 2人用¥1,200。', en: '1 person ¥750 / 2 persons ¥1,200.', 'zh-CN': '1人用¥750 / 2人用¥1,200。', 'zh-TW': '1人用¥750 / 2人用¥1,200。', ru: '1 чел. ¥750 / 2 чел. ¥1,200.' },
    ingredients: null
  },
  {
    id: 'zhengshan-xiaozhong',
    cat: 'beverage',
    subcat: 'chinese-tea',
    price: '¥700',
    img: '[Placeholder: 正山小種]',
    tags: ['ドリンク', '中国茶', '紅茶'],
    name: { ja: '正山小種', en: 'Lapsang Souchong', 'zh-CN': '正山小种', 'zh-TW': '正山小種', ru: 'Лапсанг Сушонг' },
    desc: { ja: '1人用¥700 / 2人用¥1,100。', en: '1 person ¥700 / 2 persons ¥1,100.', 'zh-CN': '1人用¥700 / 2人用¥1,100。', 'zh-TW': '1人用¥700 / 2人用¥1,100。', ru: '1 чел. ¥700 / 2 чел. ¥1,100.' },
    ingredients: null
  },
  {
    id: 'rose-tea',
    cat: 'beverage',
    subcat: 'chinese-tea',
    price: '¥700',
    img: '[Placeholder: 薔薇茶]',
    tags: ['ドリンク', '中国茶', '花茶'],
    name: { ja: '薔薇茶', en: 'Rose Tea', 'zh-CN': '蔷薇茶', 'zh-TW': '薔薇茶', ru: 'Розовый чай' },
    desc: { ja: '1人用¥700 / 2人用¥1,100。', en: '1 person ¥700 / 2 persons ¥1,100.', 'zh-CN': '1人用¥700 / 2人用¥1,100。', 'zh-TW': '1人用¥700 / 2人用¥1,100。', ru: '1 чел. ¥700 / 2 чел. ¥1,100.' },
    ingredients: null
  },
  {
    id: 'bitong-lu-cha',
    cat: 'beverage',
    subcat: 'chinese-tea',
    price: '¥750',
    img: '[Placeholder: 碧通天緑茶]',
    tags: ['ドリンク', '中国茶', '緑茶'],
    name: { ja: '碧通天緑茶', en: 'Bitongtian Green Tea', 'zh-CN': '碧通天绿茶', 'zh-TW': '碧通天綠茶', ru: 'Битунтянь зелёный чай' },
    desc: { ja: '1人用¥750 / 2人用¥1,200。', en: '1 person ¥750 / 2 persons ¥1,200.', 'zh-CN': '1人用¥750 / 2人用¥1,200。', 'zh-TW': '1人用¥750 / 2人用¥1,200。', ru: '1 чел. ¥750 / 2 чел. ¥1,200.' },
    ingredients: null
  },
  {
    id: 'chrysanthemum',
    cat: 'beverage',
    subcat: 'chinese-tea',
    price: '¥700',
    img: '[Placeholder: 菊茶]',
    tags: ['ドリンク', '中国茶', '花茶'],
    name: { ja: '菊茶', en: 'Chrysanthemum Tea', 'zh-CN': '菊花茶', 'zh-TW': '菊花茶', ru: 'Хризантемовый чай' },
    desc: { ja: '1人用¥700 / 2人用¥1,100。', en: '1 person ¥700 / 2 persons ¥1,100.', 'zh-CN': '1人用¥700 / 2人用¥1,100。', 'zh-TW': '1人用¥700 / 2人用¥1,100。', ru: '1 чел. ¥700 / 2 чел. ¥1,100.' },
    ingredients: null
  }
];

/* ===== 饮み放題メニュー（セット追加オプション） ===== */
const ALL_YOU_CAN_DRINK = {
  price: '¥1,800',
  duration: { ja: '120分', en: '120 min', 'zh-CN': '120分钟', 'zh-TW': '120分鐘', ru: '120 мин' },
  items: {
    ja: 'ビール・ハイボール・日本酒（一合）・焼酎（グラス）・紹興酒・梅酒・烏龍茶・緑茶・ジャスミン茶・ソフトドリンク各種',
    en: 'Beer, highball, sake (1 go), shochu (glass), shaoxing wine, plum wine, oolong tea, green tea, jasmine tea, various soft drinks',
    'zh-CN': '生啤、酎啤、日本酒（一合）、烧酎（杯）、绍兴酒、梅酒、乌龙茶、绿茶、茉莉花茶、各类软饮',
    'zh-TW': '生啤、酎啤、日本酒（一合）、燒酎（杯）、紹興酒、梅酒、烏龍茶、綠茶、茉莉花茶、各類軟飲',
    ru: 'Пиво, хайболл, саке (1 го), штё (стакан), вино Шаосин, сливовое вино, улун, зелёный чай, жасминовый чай, безалкогольные'
  }
};

/* ===== 工具函数 ===== */

function getDishById(id) {
  return DISH_DATA.find(d => d.id === id);
}

function getDishesByCategory(cat) {
  return DISH_DATA.filter(d => d.cat === cat);
}

function getDishesBySubcategory(cat, subcat) {
  return DISH_DATA.filter(d => d.cat === cat && d.subcat === subcat);
}

function getCatMeta(catId) {
  return MENU_CATEGORIES.find(c => c.id === catId);
}

function getDishName(dish, lang) {
  if (dish.name && dish.name[lang]) return dish.name[lang];
  if (dish.name && dish.name['ja']) return dish.name['ja'];
  return dish.id;
}

function getDishDesc(dish, lang) {
  if (dish.desc && dish.desc[lang]) return dish.desc[lang];
  if (dish.desc && dish.desc['ja']) return dish.desc['ja'];
  return '';
}

function getDishIngredients(dish, lang) {
  if (dish.ingredients && dish.ingredients[lang]) return dish.ingredients[lang];
  if (dish.ingredients && dish.ingredients['ja']) return dish.ingredients['ja'];
  return '';
}

function getDishImgStyle(dish) {
  if (dish.img && !dish.img.startsWith('[Placeholder')) {
    return `style="background-image: url('${dish.img}'); background-size: cover; background-position: center;"`;
  }
  return '';
}
