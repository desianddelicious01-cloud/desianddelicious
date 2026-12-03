/**
 * Desi & Delicious – Centralized Brand & Menu Data
 * Single source of truth for categories, dishes, exact INR prices,
 * hero showcase slides, special dishes, gallery visuals, and contact config.
 */

window.DD_CONFIG = {
  brandName: "Desi & Delicious",
  shortName: "D&D",
  tagline: "Desi Bhi, Delicious Bhi",
  subtitle: "D&D Restaurant, Pizza & Cafe",
  dietaryBadge: "100% Pure Vegetarian",
  hours: "10:00 AM – 11:00 PM",
  freeDeliveryThreshold: 150,
  phones: [
    { display: "97798-73685", raw: "9779873685", whatsapp: "919779873685" },
    { display: "70870-12344", raw: "7087012344", whatsapp: "917087012344" }
  ],
  location: {
    lines: [
      "Near Golden Gym,",
      "Law Gate, LPU,",
      "Phagwara, Punjab, India"
    ],
    fullAddress: "Near Golden Gym, Law Gate, LPU, Phagwara, Punjab, India",
    mapsQueryUrl: "https://www.google.com/maps/search/?api=1&query=Near+Golden+Gym+Law+Gate+LPU+Phagwara+Punjab+India",
    mapsEmbedUrl: "https://maps.google.com/maps?q=Law+Gate+LPU+Phagwara+Punjab+India&t=&z=15&ie=UTF8&iwloc=&output=embed"
  },
  instagram: {
    handle: "@desindelicious1",
    url: "https://www.instagram.com/desindelicious1/"
  }
};

window.DD_HERO_SLIDES = [
  {
    src: "assets/images/hero-feast.jpg",
    title: "D&D Pure Veg Feast",
    badge: "Indian • Chinese • Pizza • Cafe",
    priceLabel: "100% Pure Veg",
    itemId: null,
    targetCategory: "all"
  },
  {
    src: "assets/images/cat-pizza.jpg",
    title: "D&D Special Pizza",
    badge: "All Toppings • Hand-Tossed",
    priceLabel: "₹200 (M) / ₹320 (L)",
    itemId: "pz-9",
    targetCategory: "pizza"
  },
  {
    src: "assets/images/dish-dosa-brass.jpg",
    title: "Masala Dosa",
    badge: "South Indian Classic",
    priceLabel: "₹80",
    itemId: "si-2",
    targetCategory: "south-indian"
  },
  {
    src: "assets/images/cat-burger-fries.jpg",
    title: "Maharaja Burger & Fries",
    badge: "Cafe Favourite",
    priceLabel: "₹110",
    itemId: "bfg-5",
    targetCategory: "burger-fries"
  },
  {
    src: "assets/images/cat-noodles.jpg",
    title: "Schezwan Noodles",
    badge: "Sizzling Indo-Chinese",
    priceLabel: "₹100",
    itemId: "nd-2",
    targetCategory: "noodles"
  },
  {
    src: "assets/images/dish-chana-bhatura.jpg",
    title: "Chana Bhatura (2 Pcs)",
    badge: "North Indian Breakfast",
    priceLabel: "₹60",
    itemId: "bf-7",
    targetCategory: "breakfast"
  }
];

window.DD_CATEGORIES = [
  { id: "breakfast", name: "Breakfast", shortDesc: "Hot stuffed parathas, veg poha & chana bhatura", image: "assets/images/cat-breakfast.jpg" },
  { id: "maggi", name: "Maggi", shortDesc: "Comforting cafe-style masala, makhni & paneer bowls", image: "assets/images/cat-maggi.jpg" },
  { id: "south-indian", name: "South Indian", shortDesc: "Crisp dosas, soft uttapams, idli, vada & punugullu", image: "assets/images/dish-dosa-brass.jpg" },
  { id: "burger-fries", name: "Burger & Fries", shortDesc: "Loaded veg patty burgers & crispy golden fries", image: "assets/images/cat-burger-fries.jpg" },
  { id: "noodles", name: "Noodles", shortDesc: "Wok-tossed veg, schezwan, hakka & singapore noodles", image: "assets/images/cat-noodles.jpg" },
  { id: "pasta", name: "Pasta", shortDesc: "Creamy white, tangy red, mix sauce & baked pastas", image: "assets/images/cat-pasta.jpg" },
  { id: "sandwich", name: "Sandwich", shortDesc: "Golden grilled, paneer tikka & 3-layer club sandwiches", image: "assets/images/cat-sandwich.jpg" },
  { id: "wraps", name: "Wraps", shortDesc: "Toasted flatbread wraps packed with fresh fillings", image: "assets/images/cat-wraps.jpg" },
  { id: "pizza", name: "Pizza", shortDesc: "Hand-tossed cheesy veg pizzas in Medium & Large", image: "assets/images/cat-pizza.jpg" },
  { id: "fried-rice", name: "Fried Rice", shortDesc: "Aromatic wok-tossed rice with veggies & paneer", image: "assets/images/cat-fried-rice.jpg" },
  { id: "chinese-combos", name: "Chinese Combos", shortDesc: "Complete Indo-Chinese meal pairings & platters", image: "assets/images/cat-chinese-combo.jpg" }
];

window.DD_MENU_ITEMS = [
  // CATEGORY 1: BREAKFAST
  { id: "bf-1", categoryId: "breakfast", name: "Aloo Prantha", price: 30, image: "assets/images/dish-paratha.jpg" },
  { id: "bf-2", categoryId: "breakfast", name: "Gobhi Prantha", price: 30, image: "assets/images/cat-breakfast.jpg" },
  { id: "bf-3", categoryId: "breakfast", name: "Muli Prantha (Seasonal)", price: 30, image: "assets/images/dish-paratha.jpg" },
  { id: "bf-4", categoryId: "breakfast", name: "Mix Prantha", price: 35, image: "assets/images/cat-breakfast.jpg" },
  { id: "bf-5", categoryId: "breakfast", name: "Paneer Prantha", price: 50, image: "assets/images/dish-paratha.jpg" },
  { id: "bf-6", categoryId: "breakfast", name: "Veg Poha", price: 60, image: "assets/images/dish-poha.jpg" },
  { id: "bf-7", categoryId: "breakfast", name: "Chana Bhatura (2 Pcs)", price: 60, image: "assets/images/dish-chana-bhatura.jpg" },

  // CATEGORY 2: MAGGI
  { id: "mg-1", categoryId: "maggi", name: "Plain Maggi", price: 25, image: "assets/images/cat-maggi.jpg" },
  { id: "mg-2", categoryId: "maggi", name: "Veggie Masala Maggi", price: 35, image: "assets/images/cat-maggi.jpg" },
  { id: "mg-3", categoryId: "maggi", name: "Makhni Maggi", price: 45, image: "assets/images/cat-maggi.jpg" },
  { id: "mg-4", categoryId: "maggi", name: "Paneer Maggi", price: 60, image: "assets/images/cat-maggi.jpg" },

  // CATEGORY 3: SOUTH INDIAN
  { id: "si-1", categoryId: "south-indian", name: "Paper Dosa", price: 50, image: "assets/images/dish-dosa-paper.jpg" },
  { id: "si-2", categoryId: "south-indian", name: "Masala Dosa", price: 80, image: "assets/images/dish-dosa-brass.jpg" },
  { id: "si-3", categoryId: "south-indian", name: "Onion Dosa", price: 80, image: "assets/images/cat-south-indian.jpg" },
  { id: "si-4", categoryId: "south-indian", name: "Onion Masala Dosa", price: 90, image: "assets/images/dish-dosa-brass.jpg" },
  { id: "si-5", categoryId: "south-indian", name: "Ghee Masala Dosa", price: 100, image: "assets/images/dish-dosa-paper.jpg" },
  { id: "si-6", categoryId: "south-indian", name: "Paneer Dosa", price: 110, image: "assets/images/cat-south-indian.jpg" },
  { id: "si-7", categoryId: "south-indian", name: "Rava Dosa", price: 110, image: "assets/images/dish-dosa-paper.jpg" },
  { id: "si-8", categoryId: "south-indian", name: "Mix Veg Uttapam", price: 70, image: "assets/images/dish-uttapam.jpg" },
  { id: "si-9", categoryId: "south-indian", name: "Paneer Uttapam", price: 100, image: "assets/images/dish-uttapam.jpg" },
  { id: "si-10", categoryId: "south-indian", name: "Vada Sambar (2 Pcs)", price: 70, image: "assets/images/dish-idli-sambar.jpg" },
  { id: "si-11", categoryId: "south-indian", name: "Idli Sambar (4 Pcs)", price: 70, image: "assets/images/dish-idli-sambar.jpg" },
  { id: "si-12", categoryId: "south-indian", name: "Sambar Rice", price: 70, image: "assets/images/cat-south-indian.jpg" },
  { id: "si-13", categoryId: "south-indian", name: "Punugullu (12 Pcs)", price: 70, image: "assets/images/dish-idli-sambar.jpg" },

  // CATEGORY 4: BURGER & FRIES
  { id: "bfg-1", categoryId: "burger-fries", name: "Aloo Patty Burger", price: 50, image: "assets/images/cat-burger-fries.jpg" },
  { id: "bfg-2", categoryId: "burger-fries", name: "Cheese Burger", price: 60, image: "assets/images/cat-burger-fries.jpg" },
  { id: "bfg-3", categoryId: "burger-fries", name: "Super Veggie Burger", price: 70, image: "assets/images/cat-burger-fries.jpg" },
  { id: "bfg-4", categoryId: "burger-fries", name: "Paneer Patty Burger", price: 90, image: "assets/images/cat-burger-fries.jpg" },
  { id: "bfg-5", categoryId: "burger-fries", name: "Maharaja Burger", price: 110, image: "assets/images/cat-burger-fries.jpg" },
  { id: "bfg-6", categoryId: "burger-fries", name: "Salted Fries", price: 70, image: "assets/images/cat-burger-fries.jpg" },
  { id: "bfg-7", categoryId: "burger-fries", name: "Masala Fries", price: 70, image: "assets/images/cat-burger-fries.jpg" },
  { id: "bfg-8", categoryId: "burger-fries", name: "Peri Peri Fries", price: 80, image: "assets/images/cat-burger-fries.jpg" },
  { id: "bfg-9", categoryId: "burger-fries", name: "Cheesy Fries", price: 100, image: "assets/images/cat-burger-fries.jpg" },

  // CATEGORY 5: NOODLES
  { id: "nd-1", categoryId: "noodles", name: "Veggie Noodles", price: 90, image: "assets/images/dish-hakka-noodles.jpg" },
  { id: "nd-2", categoryId: "noodles", name: "Schezwan Noodles", price: 100, image: "assets/images/cat-noodles.jpg" },
  { id: "nd-3", categoryId: "noodles", name: "Chilli Garlic Noodles", price: 100, image: "assets/images/dish-hakka-noodles.jpg" },
  { id: "nd-4", categoryId: "noodles", name: "Hakka Noodles", price: 120, image: "assets/images/dish-hakka-noodles.jpg" },
  { id: "nd-5", categoryId: "noodles", name: "Singapore Noodles", price: 130, image: "assets/images/cat-noodles.jpg" },

  // CATEGORY 6: PASTA
  { id: "ps-1", categoryId: "pasta", name: "White Sauce Pasta", price: 80, image: "assets/images/cat-pasta.jpg" },
  { id: "ps-2", categoryId: "pasta", name: "Red Sauce Pasta", price: 80, image: "assets/images/dish-pasta-red.jpg" },
  { id: "ps-3", categoryId: "pasta", name: "Mix Sauce Pasta", price: 90, image: "assets/images/dish-pasta-mix.jpg" },
  { id: "ps-4", categoryId: "pasta", name: "Baked White Sauce Pasta", price: 120, image: "assets/images/cat-pasta.jpg" },
  { id: "ps-5", categoryId: "pasta", name: "Baked Red Sauce Pasta", price: 120, image: "assets/images/dish-pasta-red.jpg" },
  { id: "ps-6", categoryId: "pasta", name: "Baked Mix Sauce Pasta", price: 130, image: "assets/images/dish-pasta-mix.jpg" },

  // CATEGORY 7: SANDWICH
  { id: "sw-1", categoryId: "sandwich", name: "Veggie Grilled Sandwich", price: 80, image: "assets/images/cat-sandwich.jpg" },
  { id: "sw-2", categoryId: "sandwich", name: "Cheese Corn Sandwich", price: 90, image: "assets/images/dish-sandwich-club.jpg" },
  { id: "sw-3", categoryId: "sandwich", name: "Paneer Tikka Sandwich", price: 100, image: "assets/images/cat-sandwich.jpg" },
  { id: "sw-4", categoryId: "sandwich", name: "Mushroom Sandwich", price: 100, image: "assets/images/dish-sandwich-club.jpg" },
  { id: "sw-5", categoryId: "sandwich", name: "Club Sandwich (3 Layers)", price: 120, image: "assets/images/dish-sandwich-club.jpg" },

  // CATEGORY 8: WRAPS
  { id: "wr-1", categoryId: "wraps", name: "Veggie Wrap", price: 70, image: "assets/images/cat-wraps.jpg" },
  { id: "wr-2", categoryId: "wraps", name: "Cheese Corn Wrap", price: 80, image: "assets/images/cat-wraps.jpg" },
  { id: "wr-3", categoryId: "wraps", name: "Paneer Tikka Wrap", price: 90, image: "assets/images/cat-wraps.jpg" },
  { id: "wr-4", categoryId: "wraps", name: "Paneer Patty Wrap", price: 100, image: "assets/images/cat-wraps.jpg" },
  { id: "wr-5", categoryId: "wraps", name: "Mushroom Cheese Wrap", price: 100, image: "assets/images/cat-wraps.jpg" },
  { id: "wr-6", categoryId: "wraps", name: "Super Veggie Wrap", price: 110, image: "assets/images/cat-wraps.jpg" },

  // CATEGORY 9: PIZZA (Medium & Large)
  {
    id: "pz-1",
    categoryId: "pizza",
    name: "Margherita Pizza",
    description: "Only Cheese",
    sizes: { M: 130, L: 250 },
    image: "assets/images/dish-pizza-cheese.jpg"
  },
  {
    id: "pz-2",
    categoryId: "pizza",
    name: "Cheese and Tomato Pizza",
    sizes: { M: 140, L: 260 },
    image: "assets/images/dish-pizza-overhead.jpg"
  },
  {
    id: "pz-3",
    categoryId: "pizza",
    name: "Cheese and Corn Pizza",
    sizes: { M: 140, L: 260 },
    image: "assets/images/dish-pizza-cheese.jpg"
  },
  {
    id: "pz-4",
    categoryId: "pizza",
    name: "Onion Capsicum Pizza",
    sizes: { M: 140, L: 260 },
    image: "assets/images/dish-pizza-overhead.jpg"
  },
  {
    id: "pz-5",
    categoryId: "pizza",
    name: "Tandoori Paneer Pizza",
    description: "Onion, Red Bell Pepper, Paneer, Tandoori Sauce",
    sizes: { M: 170, L: 270 },
    image: "assets/images/dish-pizza-slice.jpg"
  },
  {
    id: "pz-6",
    categoryId: "pizza",
    name: "Makhni Paneer Pizza",
    description: "Capsicum, Paneer, Makhni Sauce",
    sizes: { M: 170, L: 270 },
    image: "assets/images/dish-pizza-overhead.jpg"
  },
  {
    id: "pz-7",
    categoryId: "pizza",
    name: "Fully Loaded Pizza",
    description: "Onion, Capsicum, Tomato, Mushroom, Corn, Black Olives, Jalapeno & Extra Cheese",
    sizes: { M: 190, L: 290 },
    image: "assets/images/cat-pizza.jpg"
  },
  {
    id: "pz-8",
    categoryId: "pizza",
    name: "Farm House Pizza",
    description: "Capsicum, Mushroom, Corn, Paneer, Red Bell Pepper, Jalapeno & Extra Cheese",
    sizes: { M: 190, L: 290 },
    image: "assets/images/dish-pizza-slice.jpg"
  },
  {
    id: "pz-9",
    categoryId: "pizza",
    name: "D&D Special Pizza",
    description: "All Toppings",
    sizes: { M: 200, L: 320 },
    image: "assets/images/cat-pizza.jpg"
  },

  // CATEGORY 10: FRIED RICE
  { id: "fr-1", categoryId: "fried-rice", name: "Mix Veg Fried Rice", price: 70, image: "assets/images/cat-fried-rice.jpg" },
  { id: "fr-2", categoryId: "fried-rice", name: "Chilli Garlic Fried Rice", price: 80, image: "assets/images/cat-fried-rice.jpg" },
  { id: "fr-3", categoryId: "fried-rice", name: "Paneer Fried Rice", price: 100, image: "assets/images/cat-fried-rice.jpg" },
  { id: "fr-4", categoryId: "fried-rice", name: "Mushroom Fried Rice", price: 100, image: "assets/images/cat-fried-rice.jpg" },
  { id: "fr-5", categoryId: "fried-rice", name: "Veggie Singapore Rice", price: 110, image: "assets/images/cat-fried-rice.jpg" },
  { id: "fr-6", categoryId: "fried-rice", name: "D&D Special Fried Rice", price: 120, image: "assets/images/cat-fried-rice.jpg" },

  // CATEGORY 11: CHINESE COMBOS
  { id: "cc-1", categoryId: "chinese-combos", name: "Honey Chilli Potato + Noodles/Fried Rice", price: 120, image: "assets/images/cat-chinese-combo.jpg" },
  { id: "cc-2", categoryId: "chinese-combos", name: "Manchurian + Noodles/Fried Rice", price: 120, image: "assets/images/cat-chinese-combo.jpg" },
  { id: "cc-3", categoryId: "chinese-combos", name: "Cheese Chilli + Noodles/Fried Rice", price: 150, image: "assets/images/cat-chinese-combo.jpg" },
  {
    id: "cc-4",
    categoryId: "chinese-combos",
    name: "Regular Chinese Platter",
    description: "Includes Manchurian, fried rice, noodles, veg momos (2 pcs) and honey chilli potato.",
    price: 200,
    image: "assets/images/cat-chinese-combo.jpg"
  },
  {
    id: "cc-5",
    categoryId: "chinese-combos",
    name: "Special Chinese Platter",
    description: "Includes cheese chilli, Manchurian, fried rice, noodles, veg momos (2 pcs) and honey chilli potato.",
    price: 250,
    image: "assets/images/cat-chinese-combo.jpg"
  }
];

window.DD_CRAVINGS = [
  {
    title: "Indian Breakfast",
    subtitle: "Stuffed parathas, veg poha & hot chana bhatura",
    targetCategory: "breakfast",
    image: "assets/images/cat-breakfast.jpg",
    cta: "Explore Breakfast"
  },
  {
    title: "South Indian",
    subtitle: "Golden dosas, uttapams, idli & vada sambar",
    targetCategory: "south-indian",
    image: "assets/images/dish-dosa-brass.jpg",
    cta: "Explore South Indian"
  },
  {
    title: "Chinese",
    subtitle: "Wok-tossed noodles, fried rice & Chinese platters",
    targetCategory: "noodles",
    image: "assets/images/cat-noodles.jpg",
    cta: "Explore Chinese"
  },
  {
    title: "Pizza",
    subtitle: "Cheesy veg pizzas available in Medium & Large",
    targetCategory: "pizza",
    image: "assets/images/cat-pizza.jpg",
    cta: "Explore Pizza"
  },
  {
    title: "Burgers",
    subtitle: "Crispy patty burgers & golden masala fries",
    targetCategory: "burger-fries",
    image: "assets/images/cat-burger-fries.jpg",
    cta: "Explore Burgers"
  },
  {
    title: "Pasta & Sandwiches",
    subtitle: "Baked cheesy pastas & grilled triple-layer clubs",
    targetCategory: "pasta",
    image: "assets/images/dish-pasta-red.jpg",
    cta: "Explore Cafe Classics"
  }
];

window.DD_SPECIAL_DISH_IDS = ["bf-7", "si-2", "bfg-5", "pz-9", "nd-2", "fr-3"];

window.DD_GALLERY = [
  { src: "assets/images/hero-feast.jpg", title: "The Desi & Delicious Feast", category: "Full Spread", tall: true },
  { src: "assets/images/dish-dosa-brass.jpg", title: "Masala Dosa with Chutneys & Sambar", category: "South Indian", tall: false },
  { src: "assets/images/dish-chana-bhatura.jpg", title: "Golden Puffed Chana Bhatura", category: "Breakfast", tall: false },
  { src: "assets/images/cat-pizza.jpg", title: "Fresh Vegetable D&D Special Pizza", category: "Pizza", tall: true },
  { src: "assets/images/cat-burger-fries.jpg", title: "Maharaja Veggie Burger & Fries", category: "Burger & Fries", tall: false },
  { src: "assets/images/cat-noodles.jpg", title: "Sizzling Schezwan Noodles", category: "Noodles", tall: true },
  { src: "assets/images/dish-pasta-red.jpg", title: "Red Sauce Penne Pasta", category: "Pasta", tall: false },
  { src: "assets/images/cat-sandwich.jpg", title: "Golden Grilled Cheese Sandwich", category: "Sandwich", tall: false },
  { src: "assets/images/cat-wraps.jpg", title: "Paneer Tikka Kathi Wrap", category: "Wraps", tall: false },
  { src: "assets/images/cat-chinese-combo.jpg", title: "Veg Manchurian Platter", category: "Chinese Combos", tall: true },
  { src: "assets/images/dish-paratha.jpg", title: "Butter-Topped Stuffed Paratha", category: "Breakfast", tall: false },
  { src: "assets/images/cat-maggi.jpg", title: "Paneer Masala Maggi", category: "Maggi", tall: false }
];
