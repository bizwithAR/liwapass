import type { SiteConfig } from "./types";

const IMG = {
  palms: "https://files.manuscdn.com/search-media/310519664052437752/yYIk1VNs3ez5SPFAjfcYyn/5RexqQApTBXkYoWw8uQjVb.jpg",
  food: "https://files.manuscdn.com/search-media/310519664052437752/yYIk1VNs3ez5SPFAjfcYyn/YEixn8HEdbsY6MdZPpGZym.jpg",
  craft: "https://files.manuscdn.com/search-media/310519664052437752/yYIk1VNs3ez5SPFAjfcYyn/YFBVRjANy7bLRBxbDtzQPh.webp",
  landscape: "https://files.manuscdn.com/search-media/310519664052437752/yYIk1VNs3ez5SPFAjfcYyn/htM2qUxe8BSuJwZ8SnrTcD.jpg",
  desert: "https://files.manuscdn.com/search-media/310519664052437752/yYIk1VNs3ez5SPFAjfcYyn/RHvLJFfgnbcmDEWFXKBcgf.jpg",
  palmsLight: "https://files.manuscdn.com/search-media/310519664052437752/yYIk1VNs3ez5SPFAjfcYyn/RDhQLic5nEfAPoUWikYMSn.jpg",
  hero: "https://files.manuscdn.com/search-media/310519664052437752/yYIk1VNs3ez5SPFAjfcYyn/Q6NrPSWhxenKKwUP7uXH8a.jpg",
};

export const CONFIG_VERSION = 1;

export const DEFAULT_CONFIG: SiteConfig = {
  version: CONFIG_VERSION,
  updatedAt: 0,

  site: {
    name: "Liwa Pass",
    tagline: "Explore Al Dhafra",
    region: "Al Dhafra, Abu Dhabi",
    metaDescription: "Meet the people, places and stories behind Al Dhafra.",
    logoUrl: "",
    logoIcon: "leaf",
    footerLeft: "A visitor-to-opportunity platform for Al Dhafra",
    footerRight: "All places and partners shown here are fictional demo content.",
    showDemoBadges: true,
    demoBadgeText: "Demo content",
    contactEmail: "",
    showAdminLink: false,
  },

  appearance: {
    themeId: "oasis",
    followSystem: false,
    darkThemeId: "oasis-night",
    allowVisitorThemes: true,
    visitorThemeIds: ["oasis", "oasis-night", "dune", "midnight", "lagoon", "saffron-rose", "sage-stone", "graphite"],
    customThemes: [],
    fontPreset: "manrope-fraunces",
    radius: "soft",
  },

  effects: {
    smoothScroll: { enabled: true, duration: 1.15, wheelMultiplier: 1 },
    liquidButtons: { enabled: true, metal: "gold", speed: 9 },
    island: { enabled: true, position: "bottom", desktopMode: "expanded", notifications: true, style: "solid" },
    reveal: true,
  },

  language: { rtlToggle: true },

  navigation: [
    { id: "nav-explore", label: "Explore", path: "/", icon: "home", enabled: true, island: true, header: true },
    { id: "nav-producers", label: "Producers", path: "/producers", icon: "store", enabled: true, island: false, header: true },
    { id: "nav-experiences", label: "Experiences", path: "/experiences", icon: "mountain", enabled: true, island: false, header: true },
    { id: "nav-map", label: "Map", path: "/map", icon: "map", enabled: true, island: true, header: false },
    { id: "nav-scan", label: "Scan", path: "/scan", icon: "qr", enabled: true, island: true, header: true },
    { id: "nav-pass", label: "My Pass", path: "/pass", icon: "ticket", enabled: true, island: true, header: false },
    { id: "nav-profile", label: "Profile", path: "/profile", icon: "user", enabled: true, island: true, header: false },
    { id: "nav-about", label: "About", path: "/about", icon: "info", enabled: true, island: false, header: true },
  ],

  home: {
    sections: { intro: true, destinations: true, mapTeaser: true, categories: true, producers: true, experiences: true, seasonal: true },
    hero: {
      badge: "A slower way to discover",
      titleStart: "Discover",
      titleAccent: "Al Dhafra.",
      kicker: "A LIVING LANDSCAPE",
      line: "BEYOND THE",
      word: "KNOWN.",
      text: "Meet the people, places and stories behind the region.",
      searchPlaceholder: "Search producers, products or experiences",
      searchButton: "Explore",
      metaLeft: "LIWA PASS",
      metaRight: "SCROLL TO EXPLORE",
      videoUrl: "/media/liwa-pass-hero-generated.mp4",
      posterImage: "/media/liwa-pass-hero-poster.svg",
      image: IMG.hero,
    },
    intro: {
      eyebrow: "WELCOME TO AL DHAFRA",
      title: "A different side of the UAE.",
      text: "Liwa Pass helps you discover destinations, experiences, local places and quests across Al Dhafra—connecting the open landscape with the people and stories that make it worth exploring.",
      linkLabel: "Start exploring",
      linkPath: "/experiences",
    },
    destinations: {
      eyebrow: "FIND YOUR NEXT DISCOVERY",
      title: "Places worth getting lost in.",
    },
    mapTeaser: {
      eyebrow: "FOLLOW THE LANDSCAPE",
      title: "Find your way through Al Dhafra.",
      text: "See where the places, makers and experiences sit across the region, then choose your next stop.",
      linkLabel: "Open the exploration map",
      overlayLabel: "Explore the map",
      emptyText: "Map locations will appear here as they are added.",
    },
    featured: {
      label: "Featured experience",
      counter: "01 / 04",
      title: "Liwa Heritage & Harvest Trail",
      text: "Follow the rhythm of the oasis, from palm shade to the stories carried home.",
      ctaLabel: "Explore the trail",
      ctaLink: "/experiences",
      image: IMG.hero,
    },
    categoriesStrip: { eyebrow: "Start with what calls you", title: "Explore by category" },
    producers: {
      eyebrow: "Meet the makers",
      title: "Featured producers",
      note: "Local stories, thoughtfully shared",
      linkLabel: "See all producers",
      maxItems: "3",
    },
    experiences: {
      eyebrow: "Make a little time",
      title: "Local experiences",
      linkLabel: "See the seasonal story",
    },
    seasonal: {
      badge: "Season in focus",
      eyebrow: "A seasonal highlight",
      title: "The date harvest is a story best shared slowly.",
      text: "Follow the changing light, taste the season at its sweetest and discover the care held in every palm grove. This editorial feature is fictional demo content for Liwa Pass.",
      image: IMG.palmsLight,
      linkLabel: "Meet the growers",
      linkPath: "/categories/dates-farms",
    },
  },

  types: [
    { key: "dates-farms", label: "Dates & Farms" },
    { key: "food", label: "Food" },
    { key: "crafts", label: "Crafts" },
    { key: "local-products", label: "Local Products" },
    { key: "experiences", label: "Experiences" },
  ],

  categories: [
    {
      id: "dates-farms", slug: "dates-farms", name: "Farms & Dates", eyebrow: "From the oasis",
      description: "Meet fictional growers and discover the patient work behind Al Dhafra's sweetest harvests.",
      image: "", icon: "wheat", typeKeys: ["dates-farms"],
      trailNote: "Palm-lined harvest trails", eventNote: "Seasonal harvest gatherings", showOnHome: true,
    },
    {
      id: "food", slug: "food", name: "Local Food", eyebrow: "At the table",
      description: "Find fictional kitchens and pantry makers turning regional ingredients into generous, memorable food.",
      image: "", icon: "utensils", typeKeys: ["food", "local-products"],
      trailNote: "Tastes of the desert", eventNote: "Small-table tastings", showOnHome: true,
    },
    {
      id: "heritage", slug: "heritage", name: "Heritage", eyebrow: "Stories carried forward",
      description: "Spend time with fictional cultural hosts and the living stories, patterns and memories of the region.",
      image: "", icon: "compass", typeKeys: ["experiences"],
      trailNote: "Stories of the oasis", eventNote: "Fireside story circles", showOnHome: true,
    },
    {
      id: "crafts", slug: "crafts", name: "Crafts", eyebrow: "Made by hand",
      description: "Explore fictional studios where local patterns, patient hands and everyday materials become something lasting.",
      image: "", icon: "palette", typeKeys: ["crafts"],
      trailNote: "Make-and-take workshops", eventNote: "Open studio days", showOnHome: true,
    },
    {
      id: "experiences", slug: "experiences", name: "Experiences", eyebrow: "Make a little time",
      description: "Choose a fictional walk, gathering or trail and see Al Dhafra through a slower, more personal lens.",
      image: "", icon: "mountain", typeKeys: ["experiences"],
      trailNote: "Sunrise and harvest trails", eventNote: "Local gatherings and events", showOnHome: true,
    },
  ],

  producers: [
    {
      id: "palm-and-pearl-dates", slug: "palm-and-pearl-dates", name: "Palm & Pearl Dates", typeKey: "dates-farms",
      description: "A fictional family grove sharing harvest traditions and small-batch date syrup.",
      location: "Liwa Oasis",
      story: "Palm & Pearl Dates is a fictional family grove created for the Liwa Pass demo. Its story follows the quiet rhythm of the oasis: tending palms, welcoming the harvest and finding new ways to share the fruit of the land.",
      image: IMG.palms, logoImage: IMG.palmsLight, tone: "#ead4ad", email: "", lat: 23.1333, lng: 53.7667, published: true,
      products: [
        { id: "p1", name: "Oasis Medjool dates", description: "A fictional harvest selection with a soft, caramel-like finish.", image: IMG.palms },
        { id: "p2", name: "Date syrup", description: "A small-batch fictional pantry staple made for breakfast and baking.", image: IMG.palmsLight },
      ],
      experiences: [{ id: "e1", title: "A morning in the grove", description: "A fictional guided walk through palm shade and harvest stories." }],
    },
    {
      id: "the-dune-table", slug: "the-dune-table", name: "The Dune Table", typeKey: "food",
      description: "A fictional kitchen bringing desert ingredients into warm, generous home cooking.",
      location: "Madinat Zayed",
      story: "The Dune Table is a fictional home kitchen imagined around the generous table. It brings together desert pantry staples, family-style sharing and recipes that make room for a longer conversation.",
      image: IMG.food, logoImage: IMG.landscape, tone: "#efd8c7", email: "", lat: 23.6537, lng: 53.7058, published: true,
      products: [
        { id: "p1", name: "Saffron date loaf", description: "A fictional sweet loaf scented with saffron and warm spice.", image: IMG.food },
        { id: "p2", name: "Desert pantry box", description: "A fictional collection of date, spice and grain essentials.", image: IMG.desert },
      ],
      experiences: [{ id: "e1", title: "A seat at the table", description: "A fictional small-group tasting that follows the ingredients from pantry to plate." }],
    },
    {
      id: "sadu-lines-studio", slug: "sadu-lines-studio", name: "Sadu Lines Studio", typeKey: "crafts",
      description: "A fictional weaving studio exploring bold lines, patient hands and local patterns.",
      location: "Ghayathi",
      story: "Sadu Lines Studio is a fictional craft space where pattern becomes a way to slow down. The studio explores the geometry of desert life through small objects, woven details and patient making.",
      image: IMG.craft, logoImage: IMG.craft, tone: "#d8e1d3", email: "", lat: 23.8419, lng: 52.8052, published: true,
      products: [
        { id: "p1", name: "Woven palm basket", description: "A fictional hand-finished basket inspired by everyday oasis forms.", image: IMG.craft },
        { id: "p2", name: "Desert line wall piece", description: "A fictional woven artwork built around a simple, graphic rhythm.", image: IMG.desert },
      ],
      experiences: [{ id: "e1", title: "Make a small weave", description: "A fictional hands-on introduction to pattern, fibre and patient making." }],
    },
    {
      id: "sand-and-salt-provisions", slug: "sand-and-salt-provisions", name: "Sand & Salt Provisions", typeKey: "local-products",
      description: "A fictional pantry label pairing regional ingredients with thoughtful everyday goods.",
      location: "Ruwais",
      story: "Sand & Salt Provisions is a fictional local-products label for the Liwa Pass demo. It celebrates the small rituals around stocking a pantry, gifting something useful and carrying a taste of place home.",
      image: IMG.desert, logoImage: IMG.food, tone: "#e5d2bd", email: "", lat: 24.1106, lng: 52.7306, published: true,
      products: [
        { id: "p1", name: "Desert pantry collection", description: "A fictional edit of spices, dried fruit and simple provisions.", image: IMG.desert },
        { id: "p2", name: "Palm sugar scrub", description: "A fictional self-care ritual inspired by the textures of the oasis.", image: IMG.palmsLight },
      ],
      experiences: [],
    },
    {
      id: "oasis-story-house", slug: "oasis-story-house", name: "Oasis Story House", typeKey: "experiences",
      description: "A fictional cultural host creating gentle ways to listen, walk and remember.",
      location: "Liwa Oasis",
      story: "Oasis Story House is a fictional cultural host imagined for visitors who want to spend time with the landscape. Its programme is built around listening: to oral histories, to the wind through palms and to the details of a place.",
      image: IMG.landscape, logoImage: IMG.palms, tone: "#d7dfd2", email: "", lat: 23.1215, lng: 53.7842, published: true,
      products: [],
      experiences: [
        { id: "e1", title: "Stories of the desert", description: "A fictional fireside gathering for oral history and local memory." },
        { id: "e2", title: "Sunrise among the palms", description: "A fictional early-morning walk through an oasis landscape." },
      ],
    },
  ],

  experiences: [
    { id: "x1", title: "Sunrise among the palms", detail: "A fictional early-morning walk through an oasis landscape.", image: IMG.landscape, icon: "sun", published: true },
    { id: "x2", title: "Stories of the desert", detail: "A fictional fireside gathering for oral history and local memory.", image: IMG.desert, icon: "mountain", published: true },
  ],

  rewards: [
    { id: "r1", title: "Welcome date box", description: "A small thank-you from a local grower.", points: 400 },
    { id: "r2", title: "Workshop discount", description: "A reduced-price seat at a craft workshop.", points: 600 },
    { id: "r3", title: "Guided trail upgrade", description: "A private guide for one of the heritage trails.", points: 900 },
  ],

  aboutValues: [
    { id: "v1", title: "Local first", text: "Every listing is a real person, place or story from the region." },
    { id: "v2", title: "Slow travel", text: "We favour longer visits and deeper conversations over checklists." },
    { id: "v3", title: "Shared benefit", text: "Visits and points help send attention back to small producers." },
  ],

  points: { startingPoints: 320, checkInPoints: 50, windowDays: 7, allowSimulation: true },

  pages: {
    producers: {
      badge: "Fictional demo directory",
      titleStart: "Meet Local",
      titleAccent: "Producers.",
      text: "Discover the makers, kitchens, growers and cultural hosts who give Al Dhafra its character. Browse this fictional demo directory to see how visitors can find a story worth following.",
      searchPlaceholder: "Search by producer, product or location",
      allLabel: "All producers",
    },
    categories: {
      eyebrow: "Take the scenic route",
      title: "Find your kind of Al Dhafra.",
      text: "Browse fictional demo collections of growers, makers, hosts and experiences, then follow a category into its local stories.",
    },
    search: {
      eyebrow: "Find your next story",
      title: "Search Al Dhafra.",
      text: "Search fictional demo producers, products and locations to see what a connected directory can feel like.",
      placeholder: "Try “dates”, “Liwa Oasis” or “woven basket”",
    },
    experiences: {
      eyebrow: "Make a little time",
      title: "Experiences across Al Dhafra.",
      text: "Walks, gatherings and workshops hosted by the producers and storytellers of the region.",
    },
    map: {
      eyebrow: "Find your way",
      title: "Find your way through Al Dhafra.",
      text: "Pick a producer to see where they are, then open directions in your maps app.",
      emptyText: "No producers have map locations yet. Add latitude and longitude in the admin panel.",
    },
    scan: {
      badge: "Check in",
      title: "Scan a producer's QR code.",
      text: "Check in when you arrive, collect a moment from the journey and keep a record of the places you discover.",
      note: "Demo mode only. A check-in does not prove a purchase. Real QR verification and point awarding will be handled securely by a future backend.",
      demoTitle: "Try a demo QR",
      demoEyebrow: "No camera? No problem.",
    },
    pass: {
      badge: "My Pass",
      title: "Your points and rewards.",
      text: "Every check-in adds to your balance. Pick a reward to work towards.",
      note: "Points are stored on this device for demo purposes and are not connected to an account.",
    },
    checkIns: {
      badge: "Simulated activity",
      title: "Check-in history",
      text: "A simple record of the places you have checked in to explore.",
      emptyTitle: "No check-ins yet",
      emptyText: "Scan a producer QR code to create your first check-in.",
      note: "These records are stored locally for demo purposes. They do not prove a purchase and are not connected to a real points account.",
    },
    profile: {
      badge: "Visitor profile",
      title: "Your profile.",
      text: "Personalise how Liwa Pass looks on this device. Nothing here leaves your browser.",
      guestTitle: "Exploring as a guest",
      guestText: "Sign-in will be connected here when visitor accounts are ready. Until then you can still scan codes and review your local check-in history.",
    },
    about: {
      eyebrow: "About",
      title: "A slower way to discover the region.",
      text: "Liwa Pass connects visitors with the growers, makers and hosts of Al Dhafra. Scan, collect and come back for more.",
      body: "Use this page to tell your story: who is behind the project, why it exists and how producers can get involved. Everything here is editable from the admin panel.",
      ctaLabel: "Browse producers",
    },
    notFound: {
      title: "Page not found",
      text: "The page you're looking for doesn't exist or has been moved.",
    },
  },
};
