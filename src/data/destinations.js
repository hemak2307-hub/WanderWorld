// All image URLs below are curated, verified high-resolution public photographs.
// Explicit width/height crop parameters prevent upscaling, stretching, and slow loads.
// Wikimedia Commons integration is planned for Step 2 and is not simulated here.

const u = (id, width = 1400, height = 933, quality = 80) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&h=${height}&q=${quality}`;

export const HERO_MEDIA = {
  image: u('1506905925346-21bda4d32df4', 1920, 1080, 82),
  alt: 'Dramatic snow-capped alpine peaks rising above a golden sea of clouds at sunset',
  caption: 'High Alps, Above the Cloudline',
};

export const FEATURED_DESTINATIONS = [
  {
    id: 'kyoto',
    name: 'Kyoto',
    country: 'Japan',
    region: 'East Asia',
    category: 'culture',
    coordinates: '35.0116° N, 135.7681° E',
    season: 'Spring & Autumn',
    tagline: 'Lantern-lit lanes, cedar temples, and centuries of quiet craft.',
    description:
      'Beyond the pulse of modern Japan lies Higashiyama at twilight — wooden machiya townhouses glowing softly along stone slopes, temple bells echoing across cedar hills, and tea rooms shaped by stillness.',
    image: u('1493976040374-85c8e12f0c0e', 1400, 875),
    cardAspect: 'aspect-[4/3]',
    alt: 'Yasaka Pagoda rising above a lantern-lit traditional wooden street in Kyoto at dusk',
    featured: true,
    lead: true,
  },
  {
    id: 'petra',
    name: 'Petra',
    country: 'Jordan',
    region: 'Middle East',
    category: 'hidden-gems',
    coordinates: '30.3285° N, 35.4444° E',
    season: 'March – May, October',
    tagline: 'A rose-red city carved directly into desert sandstone cliffs.',
    description:
      'Emerge from the narrow shadow of the Siq into sunlit ochre and copper stone. Petra reveals Nabataean artistry at a scale that slows every footstep to reverence.',
    image: u('1579606032821-4e6161c81bd3', 1000, 1250),
    cardAspect: 'aspect-[4/5]',
    alt: 'The Treasury monument of Petra carved into rose-red sandstone rock cliffs in Jordan',
    featured: true,
  },
  {
    id: 'lago-di-braies',
    name: 'Dolomites',
    country: 'Italy',
    region: 'Europe',
    category: 'mountains',
    coordinates: '46.6943° N, 12.0854° E',
    season: 'June – October',
    tagline: 'Pale limestone spires mirrored in glacial emerald waters.',
    description:
      'From the quiet wooden rowboats drifting across Lago di Braies to high passes turning rose at alpenglow, South Tyrol unites alpine wilderness with unhurried Italian grace.',
    image: u('1501785888041-af3ef285b470', 1400, 875),
    cardAspect: 'aspect-[4/3]',
    alt: 'Wooden rowboats gliding across the turquoise alpine waters of Lago di Braies in the Italian Dolomites',
    featured: true,
  },
  {
    id: 'santorini',
    name: 'Oia, Santorini',
    country: 'Greece',
    region: 'Mediterranean',
    category: 'beaches',
    coordinates: '36.4618° N, 25.3753° E',
    season: 'May – October',
    tagline: 'Caldera terraces cascading toward deep Aegean horizons.',
    description:
      'Perched atop volcanic cliffs shaped by ancient seas, Oia rewards travellers who linger past midday — when limestone walls soften to amber, apricot, and quiet indigo.',
    image: u('1570077188670-e3a8d69ac5ff', 1200, 900),
    cardAspect: 'aspect-[4/3]',
    alt: 'Whitewashed cliffside architecture of Oia in Santorini overlooking the Aegean Sea at sunset',
    featured: true,
  },
  {
    id: 'marrakech',
    name: 'Marrakech',
    country: 'Morocco',
    region: 'North Africa',
    category: 'culture',
    coordinates: '31.6295° N, 7.9811° W',
    season: 'October – April',
    tagline: 'Terracotta minarets framed by the snow-crowned High Atlas.',
    description:
      'A city of sensory contrast — cedarwood courtyards, brass lanterns, and rose-plastered walls opening suddenly toward crisp mountain peaks on the southern horizon.',
    image: u('1597212618440-806262de4f6b', 1000, 1250),
    cardAspect: 'aspect-[4/5]',
    alt: 'Koutoubia Mosque minaret in Marrakech rising against the snow-capped High Atlas Mountains',
    featured: true,
  },
  {
    id: 'cappadocia',
    name: 'Cappadocia',
    country: 'Turkey',
    region: 'Anatolia',
    category: 'adventure',
    coordinates: '38.6431° N, 34.8289° E',
    season: 'April – June, September – October',
    tagline: 'First light across ancient valleys and drifting silence.',
    description:
      'Sculpted by wind and volcanic ash over millennia, central Anatolia wakes softly as dawn illuminates pale limestone ridges and balloons ascend through cool morning air.',
    image: u('1550007345-dcdff81aa558', 1200, 900),
    cardAspect: 'aspect-[4/3]',
    alt: 'Hot air balloons drifting above sculpted limestone valleys of Cappadocia at sunrise',
    featured: true,
  },
];

export const ADDITIONAL_DESTINATIONS = [
  {
    id: 'cinque-terre',
    name: 'Cinque Terre',
    country: 'Italy',
    region: 'Europe',
    category: 'beaches',
    coordinates: '44.1070° N, 9.7289° E',
    season: 'May – September',
    tagline: 'Ochre cliffside harbors woven along the Ligurian coast.',
    description:
      'Five historic coastal hamlets linked by terraced vineyards and narrow footpaths above the Mediterranean, glowing warm against dark slate cliffs as evening falls.',
    image: u('1516483638261-f4dbaf036963', 1000, 1250),
    cardAspect: 'aspect-[4/5]',
    alt: 'Colorful cliffside buildings of Manarola in Cinque Terre perched above rocky Ligurian coast',
  },
  {
    id: 'fjadrargljufur',
    name: 'Fjaðrárgljúfur',
    country: 'Iceland',
    region: 'North Atlantic',
    category: 'hidden-gems',
    coordinates: '63.7713° N, 18.1719° W',
    season: 'June – September',
    tagline: 'Serpentine canyons draped in deep northern moss.',
    description:
      'Carved since the end of the last Ice Age, this quiet southern Icelandic gorge winds for two kilometers beneath steep basalt walls and meltwater streams.',
    image: u('1504893524553-b855bce32c67', 1000, 1250),
    cardAspect: 'aspect-[4/5]',
    alt: 'Steep moss-covered cliffs and winding river inside Fjaðrárgljúfur Canyon in southern Iceland',
  },
  {
    id: 'banff',
    name: 'Banff & Moraine Lake',
    country: 'Canada',
    region: 'North America',
    category: 'mountains',
    coordinates: '51.3217° N, 116.1860° W',
    season: 'June – September',
    tagline: 'Glacier-fed mirrors framed by the Canadian Rockies.',
    description:
      'Dawn turns the Valley of the Ten Peaks pale silver before first sun lights the granite walls and reflects every contour in still, sapphire glacial water.',
    image: u('1503614472-8c93d56e92ce', 1200, 900),
    cardAspect: 'aspect-[4/3]',
    alt: 'Snow-dusted peaks of the Canadian Rockies reflected perfectly in turquoise alpine lake water at Banff',
  },
  {
    id: 'erg-chigaga',
    name: 'Erg Chigaga',
    country: 'Morocco',
    region: 'North Africa',
    category: 'adventure',
    coordinates: '29.8214° N, 6.1783° W',
    season: 'October – March',
    tagline: 'Uninterrupted copper dunes beneath a wide desert sky.',
    description:
      'Hours beyond the final paved road, the southern Sahara settles into sweeping ridges of sculpted sand where silence carries farther than any horizon.',
    image: u('1675682346189-25c58dd5a214', 1200, 900),
    cardAspect: 'aspect-[4/3]',
    alt: 'Sweeping sunlit copper and amber sand dunes across the Sahara Desert at Erg Chigaga, Morocco',
  },
  {
    id: 'maldives',
    name: 'Baa Atoll',
    country: 'Maldives',
    region: 'Indian Ocean',
    category: 'beaches',
    coordinates: '5.1180° N, 73.0650° E',
    season: 'November – April',
    tagline: 'Luminous coral lagoons and quiet horizon lines.',
    description:
      'A UNESCO biosphere reserve defined by shallow turquoise shoals, timber jetties hovering over reef water, and evenings shaped solely by tide and wind.',
    image: u('1514282401047-d79a71a590e8', 1000, 1250),
    cardAspect: 'aspect-[4/5]',
    alt: 'Aerial view of overwater villas and winding timber boardwalks in a clear turquoise lagoon in the Maldives',
  },
  {
    id: 'london',
    name: 'Westminster, London',
    country: 'United Kingdom',
    region: 'Europe',
    category: 'culture',
    coordinates: '51.5007° N, 0.1246° W',
    season: 'May – October',
    tagline: 'Stone bridges, river light, and layered centuries of story.',
    description:
      'Where Gothic silhouettes meet the tidal curve of the Thames — best experienced on foot across Westminster Bridge beneath shifting northern clouds.',
    image: u('1505761671935-60b3a7427bad', 1200, 900),
    cardAspect: 'aspect-[4/3]',
    alt: 'Westminster Bridge and Big Ben clock tower along the River Thames in London under overcast skies',
  },
];

export const ALL_DESTINATIONS = [...FEATURED_DESTINATIONS, ...ADDITIONAL_DESTINATIONS];

export const DISCOVER_CATEGORIES = [
  {
    id: 'mountains',
    title: 'Mountains',
    eyebrow: '01 / Elevation',
    description:
      'High ridges, quiet alpine passes, and stone peaks catching the final warmth of dusk.',
    image: u('1499336315816-097655dcfbda', 1600, 720),
    alt: 'Snow-dusted jagged peaks of the Italian Dolomites illuminated by rose and violet twilight skies',
    to: '/explore?category=mountains',
  },
  {
    id: 'beaches',
    title: 'Beaches',
    eyebrow: '02 / Horizon',
    description:
      'Crystalline coral atolls, sunlit coves, and coastal sanctuaries shaped by salt and tide.',
    image: u('1514282401047-d79a71a590e8', 1400, 875),
    alt: 'Aerial view of tranquil turquoise lagoon waters and overwater residences in the Maldives',
    to: '/explore?category=beaches',
  },
  {
    id: 'culture',
    title: 'Culture',
    eyebrow: '03 / Heritage',
    description:
      'Historic sanctuaries, living craft, and cities whose architecture remembers every century.',
    image: u('1545569341-9eb8b30979d9', 1200, 960),
    alt: 'Traditional multi-tiered pagoda perched above forested hillsides overlooking Kyoto at sunset',
    to: '/explore?category=culture',
  },
  {
    id: 'adventure',
    title: 'Adventure',
    eyebrow: '04 / Frontier',
    description:
      'Remote valleys, long desert crossings, and landscapes best earned one deliberate step at a time.',
    image: u('1464822759023-fed622ff2c3b', 1400, 875),
    alt: 'Expansive glacial mountain valley framed by pine forests and rugged snow-lined peaks',
    to: '/explore?category=adventure',
  },
  {
    id: 'hidden-gems',
    title: 'Hidden Gems',
    eyebrow: '05 / Solitude',
    description:
      'Quiet canyons, unhurried villages, and places left largely off the well-worn path.',
    image: u('1504893524553-b855bce32c67', 1600, 900),
    alt: 'Emerald moss-clad walls of Fjaðrárgljúfur Canyon winding peacefully through southern Iceland',
    to: '/explore?category=hidden-gems',
  },
];

export const EDITORIAL_MEDIA = {
  flights: {
    image: u('1436491865332-7a61a109cc05', 1600, 1000),
    alt: 'Airplane wing soaring above soft clouds bathed in warm golden sunset light',
  },
  community: {
    image: u('1488646953014-85cb44e25828', 1400, 1050),
    alt: 'Field notebook, paper topographic map, camera lens, and canvas bag laid out for travel journaling',
  },
  exploreHeader: {
    image: u('1516483638261-f4dbaf036963', 1800, 820),
    alt: 'Hillside coastal village in Cinque Terre, Italy catching soft golden hour light above the sea',
  },
  aboutHeader: {
    image: u('1675682346189-25c58dd5a214', 1600, 900),
    alt: 'Deep copper-toned Sahara sand dunes illuminated by low evening sun in Morocco',
  },
  assistantHeader: {
    image: u('1503614472-8c93d56e92ce', 1600, 900),
    alt: 'Mirror-still alpine lake reflecting snow-dusted Canadian Rockies at dawn',
  },
  roadTrip: {
    image: u('1469854523086-cc02fe5d8800', 1600, 900),
    alt: 'Classic camper van driving along an open desert highway flanked by red sandstone formations',
  },
};
