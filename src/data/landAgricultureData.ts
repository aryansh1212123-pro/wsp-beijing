import type { LandAgricultureProfile } from '../types/eco.ts';

interface RegionalLandEntry extends LandAgricultureProfile {
  keywords: string[];
  lat: number;
  lng: number;
  radiusDeg?: number;
}

const REGIONAL_LAND_PROFILES: RegionalLandEntry[] = [
  // South Asia
  {
    keywords: ['punjab', 'chandigarh', 'ludhiana', 'amritsar', 'jalandhar', 'lahore', 'faisalabad'],
    lat: 30.9,
    lng: 75.8,
    radiusDeg: 3.4,
    regionLabel: 'Punjab & Five-River Alluvial Plain',
    knownForHeadline: 'Breadbasket of the Five Rivers & Canal Heritage',
    knownForDetails:
      'Celebrated for deep Himalayan snow-fed river basins, golden harvest festivals, and extraordinary grain productivity supporting hundreds of millions.',
    highlights: [
      'Snow-fed Sutlej, Beas, and Ravi alluvial plains',
      'Extensive gravity-fed canal irrigation network',
      'Vibrant rural cooperative & agrarian stewardship',
    ],
    farmingRating: 'Prime Agricultural Land',
    fertilityScore: 95,
    fertilityLabel: 'Very Fertile · Tier 1 Alluvial',
    soilType: 'Deep Alluvial Silt & Sandy Clay Loam',
    growingSeason: 'Twin-crop (Kharif monsoon & Rabi winter)',
    farmingInsight:
      'Mineral-rich Himalayan sediments deposited over millennia create exceptionally deep, porous loam with high nutrient retention ideal for intensive grain rotation.',
    primaryCrops: ['Wheat', 'Basmati Rice', 'Maize', 'Sugarcane', 'Cotton'],
    stewardshipTip:
      'Happy Seeder mulching and drip-irrigated crop diversification preserve soil carbon while sharply cutting autumn smoke.',
  },
  {
    keywords: ['new delhi', 'delhi', 'haryana', 'uttar pradesh', 'lucknow', 'agra', 'kanpur', 'varanasi', 'yamuna'],
    lat: 27.6,
    lng: 78.9,
    radiusDeg: 4.5,
    regionLabel: 'Upper & Central Indo-Gangetic Basin',
    knownForHeadline: 'Historic Riverine Metropolis & Fertile Plains',
    knownForDetails:
      'Renowned for monumental architectural heritage, expansive green ridge parks, and surrounding Yamuna-Ganga floodplains that rank among Asia’s richest agricultural zones.',
    highlights: [
      'Yamuna-Ganga sedimentary mineral replenishment',
      'Year-round warm solar irradiance for multiple harvests',
      'Growing urban forestry & metro rail electrification',
    ],
    farmingRating: 'Prime Agricultural Land',
    fertilityScore: 92,
    fertilityLabel: 'Very Fertile · Alluvial',
    soilType: 'Calcareous Alluvial Loam & Clayey Silt',
    growingSeason: 'Three-cycle (Kharif, Rabi & Zaid summer)',
    farmingInsight:
      'Level topography and fertile alluvial loam allow continuous rotation of cereals, pulses, and winter vegetables across nearby peri-urban greenbelts.',
    primaryCrops: ['Wheat', 'Rice', 'Sugarcane', 'Mustard', 'Pulses & Potatoes'],
    stewardshipTip:
      'Integrating zero-tillage sowing and urban green buffers strengthens groundwater recharge and clears winter air.',
  },
  {
    keywords: ['mumbai', 'pune', 'maharashtra', 'nashik', 'nagpur', 'deccan'],
    lat: 19.0,
    lng: 73.5,
    radiusDeg: 4.2,
    regionLabel: 'Western Ghats & Deccan Basalt Belt',
    knownForHeadline: 'Sahyadri Biodiversity Hills & Black-Soil Valleys',
    knownForDetails:
      'Famed for dramatic monsoon waterfalls along the UNESCO-listed Western Ghats, coastal mangrove sanctuaries, and fertile volcanic black-cotton soils across plateau valleys.',
    highlights: [
      'Western Ghats endemic rainforest biodiversity',
      'Moisture-retentive volcanic Regur black soil',
      'Leading Indian grape, onion, and orchard belt',
    ],
    farmingRating: 'High Farming Suitability',
    fertilityScore: 84,
    fertilityLabel: 'High Fertility · Volcanic Regur',
    soilType: 'Black Basaltic Cotton Soil (Vertisol) & Laterite',
    growingSeason: 'Monsoon rainfed & irrigated plateau',
    farmingInsight:
      'Weathered Deccan basalt traps moisture deep in clay horizons, sustaining high-value horticulture, millets, and drought-resilient pulses.',
    primaryCrops: ['Sugarcane', 'Cotton', 'Grapes & Mangoes', 'Jowar (Sorghum)', 'Onions'],
    stewardshipTip:
      'Contour bunding and solar micro-irrigation protect topsoil on sloped Western Ghats foothills.',
  },
  {
    keywords: ['bengaluru', 'karnataka', 'hyderabad', 'telangana', 'chennai', 'tamil nadu', 'kochi', 'kerala'],
    lat: 12.2,
    lng: 77.6,
    radiusDeg: 5.5,
    regionLabel: 'Southern Peninsula, Malabar & Cauvery Belt',
    knownForHeadline: 'Garden Highlands, Spice Coasts & Tank-Irrigated Deltas',
    knownForDetails:
      'Known globally for lush coffee and spice hills, ancient cascading rainwater tanks, vibrant clean-tech gardens, and verdant tropical backwaters.',
    highlights: [
      'Biodiverse Malabar spice & agroforestry gardens',
      'Historic Cauvery delta & rain-tank irrigation',
      'High-altitude cool microclimates in the Nilgiris',
    ],
    farmingRating: 'High Farming Suitability',
    fertilityScore: 83,
    fertilityLabel: 'High Fertility · Red & Coastal Loam',
    soilType: 'Mineral Red Loam, Coastal Alluvium & Laterite',
    growingSeason: 'Dual-monsoon (Southwest & Northeast rains)',
    farmingInsight:
      'Multi-tier agroforestry thrives here—combining deep-rooted tree crops, shaded spices, and paddy rice across coastal and plateau terraces.',
    primaryCrops: ['Rice', 'Coffee & Spices', 'Coconut', 'Ragi (Finger Millet)', 'Bananas'],
    stewardshipTip:
      'Shade-grown coffee and multi-layer spice orchards sequester carbon while preserving cool regional canopies.',
  },
  {
    keywords: ['kolkata', 'west bengal', 'dhaka', 'bangladesh', 'sundarbans', 'ganges'],
    lat: 23.2,
    lng: 89.4,
    radiusDeg: 4.5,
    regionLabel: 'Ganges–Brahmaputra Delta',
    knownForHeadline: 'World’s Largest River Delta & Mangrove Sanctuary',
    knownForDetails:
      'Celebrated for rich literary culture, the Sundarbans tidal mangrove biosphere, and extraordinarily fertile delta silt supporting lush year-round harvests.',
    highlights: [
      'Sundarbans coastal mangrove carbon sink',
      'Annual mineral silt renewal across river islands',
      'Floating hydroponic garden traditions',
    ],
    farmingRating: 'Prime Agricultural Land',
    fertilityScore: 94,
    fertilityLabel: 'Very Fertile · Deltaic Silt',
    soilType: 'Rich Deltaic Alluvial Silt & Clay Loam',
    growingSeason: 'Year-round humid monsoon delta',
    farmingInsight:
      'Abundant freshwater and mineral-laden delta sediments make this one of the most productive rice, jute, and freshwater aquaculture landscapes on Earth.',
    primaryCrops: ['Rice (Aman & Boro)', 'Jute', 'Tea', 'Mustard', 'Mangoes & Vegetables'],
    stewardshipTip:
      'Salt-tolerant heirloom rice and mangrove restoration shield delta farms against coastal cyclones.',
  },
  {
    keywords: ['shimla', 'himachal', 'kathmandu', 'nepal', 'himalaya', 'uttarakhand'],
    lat: 29.4,
    lng: 81.2,
    radiusDeg: 4.8,
    regionLabel: 'Himalayan Foothills & Mountain Valleys',
    knownForHeadline: 'Crisp Cedar Ridges, Glacial Rivers & Orchard Terraces',
    knownForDetails:
      'Known for breathtaking alpine peaks, clean cedar-scented air, ancient stone-walled terrace agriculture, and prized temperate stone-fruit orchards.',
    highlights: [
      'Glacial meltwater springs & clean mountain winds',
      'Hand-built soil-conserving stone terraces',
      'Organic mountain honey, apple, and tea estates',
    ],
    farmingRating: 'Terraced & Specialty Farming',
    fertilityScore: 76,
    fertilityLabel: 'Good Fertility · Mountain Humus',
    soilType: 'Forest Humus Loam & Glacial Valley Alluvium',
    growingSeason: 'Cool spring–autumn temperate window',
    farmingInsight:
      'High organic forest litter and cool mountain nights concentrate sugars and aromatics in apples, tea, cardamom, and buckwheat.',
    primaryCrops: ['Apples & Stone Fruits', 'Terraced Rice', 'Maize', 'Orthodox Tea', 'Buckwheat & Ginger'],
    stewardshipTip:
      'Terrace agroforestry and composting keep steep Himalayan slopes resilient against monsoon erosion.',
  },

  // East & Southeast Asia
  {
    keywords: ['tokyo', 'osaka', 'kyoto', 'sapporo', 'japan', 'kanto', 'hokkaido'],
    lat: 36.2,
    lng: 138.3,
    radiusDeg: 5.8,
    regionLabel: 'Japanese Archipelago & Volcanic Plains',
    knownForHeadline: 'Precision Transit, Forested Mountains & Satoyama Farming',
    knownForDetails:
      'Admired worldwide for ultra-clean electric rail corridors, 67% forest cover, harmonious Satoyama village ecosystems, and meticulous seasonal food craft.',
    highlights: [
      'Rich volcanic Kuroboku (Andosol) dark soils',
      '67% forested watershed protecting mountain streams',
      'World-leading precision & vertical farming tech',
    ],
    farmingRating: 'High Farming Suitability',
    fertilityScore: 86,
    fertilityLabel: 'High Fertility · Volcanic Andosol',
    soilType: 'Volcanic Ash Loam (Andosol) & Valley Alluvium',
    growingSeason: 'Four-season temperate & Hokkaido summer',
    farmingInsight:
      'Fluffy volcanic soils drain cleanly while holding organic matter, powering premium Japonica rice paddies, Hokkaido dairy/potatoes, and crisp green tea.',
    primaryCrops: ['Japonica Rice', 'Green Tea', 'Apples & Citrus', 'Soybeans', 'Potatoes & Wheat'],
    stewardshipTip:
      'Satoyama woodland-paddy buffers support frogs, dragonflies, and natural pest control without heavy chemicals.',
  },
  {
    keywords: ['beijing', 'shanghai', 'chengdu', 'shenzhen', 'hong kong', 'china', 'yangtze', 'sichuan'],
    lat: 32.0,
    lng: 112.0,
    radiusDeg: 10.0,
    regionLabel: 'Yangtze, Sichuan & North China Plains',
    knownForHeadline: 'Ancient Irrigation Works, Bamboo Valleys & Solar Scale',
    knownForDetails:
      'Known for millennia-old Dujiangyan irrigation engineering, rapid EV and solar-grid adoption, misty karst landscapes, and diverse agricultural basins.',
    highlights: [
      'Dujiangyan 2,200-year ecological flood-irrigation legacy',
      'Fertile Red Basin & Yangtze alluvial deltas',
      'Global leader in utility-scale solar & EV fleets',
    ],
    farmingRating: 'Prime Agricultural Land',
    fertilityScore: 89,
    fertilityLabel: 'Very Fertile · Loess & Delta Loam',
    soilType: 'Yellow Loess Silt, Purple Sichuan Soil & Paddy Clay',
    growingSeason: 'Temperate North to Subtropical South',
    farmingInsight:
      'From northern wheat-corn loess plains to Sichuan’s purple mineral basins and Yangtze rice-fish paddies, varied altitudes support vast crop diversity.',
    primaryCrops: ['Rice', 'Wheat', 'Maize', 'Soybeans', 'Tea & Citrus'],
    stewardshipTip:
      'Traditional rice-duck and rice-fish co-culture boosts yields naturally while cutting synthetic fertilizer runoff.',
  },
  {
    keywords: ['seoul', 'korea', 'taipei', 'taiwan', 'bangkok', 'thailand', 'hanoi', 'vietnam', 'jakarta', 'indonesia', 'manila', 'philippines', 'singapore'],
    lat: 12.5,
    lng: 109.0,
    radiusDeg: 12.0,
    regionLabel: 'Pacific Rim & Southeast Asian Tropics',
    knownForHeadline: 'Volcanic Archipelago Orchards & Lush River Deltas',
    knownForDetails:
      'Celebrated for biophilic vertical gardens, vibrant coastal biodiversity, emerald rice terraces, and richly mineral volcanic and monsoon river soils.',
    highlights: [
      'Mineral-rich volcanic & tropical delta soils',
      'UNESCO-recognized rice terrace water management',
      'Pioneering urban sky-gardens & coastal mangroves',
    ],
    farmingRating: 'Prime Agricultural Land',
    fertilityScore: 90,
    fertilityLabel: 'Very Fertile · Volcanic & Deltaic',
    soilType: 'Tropical Alluvial Clay & Volcanic Andosol',
    growingSeason: 'Year-round warm monsoon & equatorial sunshine',
    farmingInsight:
      'Abundant warmth and volcanic minerals yield multiple annual rice crops alongside world-renowned tropical fruits, coffee, rubber, and aquaculture.',
    primaryCrops: ['Rice', 'Coffee & Cacao', 'Tropical Fruits (Mango/Banana)', 'Spices', 'Cassava & Oil Palm'],
    stewardshipTip:
      'Peatland conservation and agroforestry shade corridors protect biodiversity and prevent seasonal haze.',
  },

  // Europe
  {
    keywords: ['london', 'edinburgh', 'england', 'scotland', 'united kingdom', 'uk', 'ireland'],
    lat: 53.5,
    lng: -2.0,
    radiusDeg: 5.5,
    regionLabel: 'British Isles Maritime Meadows',
    knownForHeadline: 'Rolling Emerald Pastures, Offshore Wind & Clean Air Zones',
    knownForDetails:
      'Renowned for lush rain-fed countryside hedgerows, world-leading North Sea offshore wind farms, historic Kew botanical conservation, and urban low-emission zones.',
    highlights: [
      'Mild Gulf Stream maritime moisture all year',
      'Biodiverse ancient hedgerow field networks',
      'Clean offshore wind & river restoration',
    ],
    farmingRating: 'High Farming Suitability',
    fertilityScore: 82,
    fertilityLabel: 'High Fertility · Brown Earth Loam',
    soilType: 'Fertile Brown Earth & Chalky Clay Loam',
    growingSeason: 'Mild maritime spring–autumn',
    farmingInsight:
      'Steady rainfall and moderate temperatures make eastern lowlands ideal for high-yield grains while western pastures excel in regenerative grazing.',
    primaryCrops: ['Wheat', 'Barley', 'Rapeseed (Canola)', 'Potatoes', 'Oats & Apples'],
    stewardshipTip:
      'Rewilded field margins and hedgerows store carbon and shelter wild pollinators next to cereal fields.',
  },
  {
    keywords: ['paris', 'france', 'amsterdam', 'netherlands', 'berlin', 'munich', 'germany', 'vienna', 'austria', 'zurich', 'switzerland', 'warsaw', 'poland'],
    lat: 49.5,
    lng: 9.0,
    radiusDeg: 8.5,
    regionLabel: 'Western & Central European Heartland',
    knownForHeadline: 'Cycling Capitals, Alpine Hydro & Loess Breadbaskets',
    knownForDetails:
      'Celebrated for clean cycling infrastructure, Alpine hydro & wind networks, precision glasshouse horticulture, and deep loess plains of extraordinary fertility.',
    highlights: [
      'Deep glacial loess belt across France–Germany–Poland',
      'World-leading water-recycling greenhouse agriculture',
      'Alpine river valleys & sustainable forestry',
    ],
    farmingRating: 'Prime Agricultural Land',
    fertilityScore: 91,
    fertilityLabel: 'Very Fertile · European Loess',
    soilType: 'Deep Luvisol Loess & Calcareous Valley Loam',
    growingSeason: 'Temperate four-season European cycle',
    farmingInsight:
      'Wind-deposited Ice Age loess creates deep, stone-free, nutrient-dense loam powering Europe’s premier vineyards, grain belts, and high-tech Dutch greenhouses.',
    primaryCrops: ['Wheat & Barley', 'Wine Grapes', 'Sugar Beet', 'Potatoes', 'Greenhouse Vegetables & Apples'],
    stewardshipTip:
      'Cover cropping and geothermal/solar greenhouses achieve record crop yields per drop of water.',
  },
  {
    keywords: ['milan', 'rome', 'italy', 'barcelona', 'madrid', 'spain', 'athens', 'greece', 'istanbul', 'turkey', 'mediterranean'],
    lat: 41.2,
    lng: 11.5,
    radiusDeg: 10.5,
    regionLabel: 'Mediterranean Sun Belt & Po Valley',
    knownForHeadline: 'Sun-Drenched Olive Groves, Vineyards & Alpine-Fed Valleys',
    knownForDetails:
      'Famed for ancient Mediterranean agroecology—drought-adapted olive trees, terraced coastal citrus, Alpine-fed Po Valley rice plains, and rich culinary biodiversity.',
    highlights: [
      'Po Valley Alpine-fed alluvial plain',
      'Drought-resilient olive & vineyard landscapes',
      'Rich solar radiation & Mediterranean heritage seeds',
    ],
    farmingRating: 'High Farming Suitability',
    fertilityScore: 81,
    fertilityLabel: 'High Fertility · Terra Rossa & Valley Silt',
    soilType: 'Mediterranean Terra Rossa, Limestone Loam & Po Valley Silt',
    growingSeason: 'Warm dry summers, mild wet winters',
    farmingInsight:
      'Deep-rooted perennials thrive on mineral-rich limestone hillsides while irrigated river valleys grow specialty Arborio rice, tomatoes, and orchards.',
    primaryCrops: ['Olives', 'Wine Grapes', 'Citrus & Tomatoes', 'Durum Wheat', 'Arborio Rice (Po Valley)'],
    stewardshipTip:
      'Regenerative cover crops under olive groves lock moisture in soil during dry Mediterranean summers.',
  },
  {
    keywords: ['oslo', 'norway', 'stockholm', 'sweden', 'copenhagen', 'denmark', 'reykjavik', 'iceland', 'nordic'],
    lat: 60.5,
    lng: 12.0,
    radiusDeg: 10.0,
    regionLabel: 'Nordic Fjords, Forests & Geothermal Islands',
    knownForHeadline: 'Cleanest Urban Air, Boreal Forests & Geothermal Greenhouses',
    knownForDetails:
      'Globally admired for 98%+ renewable hydro/wind/geothermal electricity, pristine fjord ecosystems, electric mobility leadership, and ultra-clean Nordic air.',
    highlights: [
      'Hydro & geothermal clean-energy circular farming',
      'Long summer daylight boosting berry & oat sweetness',
      'World-benchmark clean air & circular waste systems',
    ],
    farmingRating: 'Specialized & Greenhouse Farming',
    fertilityScore: 71,
    fertilityLabel: 'Good Fertility · Glacial Loam & Geothermal',
    soilType: 'Glacial Till Loam, Peat & Mineral Volcanic Ash',
    growingSeason: 'Intense long-daylight Nordic summer + heated greenhouses',
    farmingInsight:
      'Cool summers keep pests low while 18+ hours of June sunlight ripen crisp berries, oats, and rye; Iceland’s geothermal greenhouses grow tomatoes year-round.',
    primaryCrops: ['Oats & Rye', 'Barley', 'Potatoes', 'Nordic Berries & Apples', 'Geothermal Greenhouse Tomatoes'],
    stewardshipTip:
      'Coupling waste-heat or geothermal energy with indoor farms delivers fresh produce with near-zero transport emissions.',
  },

  // Americas
  {
    keywords: ['san francisco', 'los angeles', 'california', 'sacramento', 'fresno', 'napa'],
    lat: 36.8,
    lng: -120.0,
    radiusDeg: 4.5,
    regionLabel: 'California Coastal & Central Valley',
    knownForHeadline: 'Redwood Coasts, Solar Innovation & Specialty Produce Valley',
    knownForDetails:
      'Renowned for towering coastal redwoods, clean Pacific breeze corridors, world-leading solar-storage grids, and the Mediterranean-climate Central Valley.',
    highlights: [
      'Sierra Nevada snowmelt valley alluvial deposits',
      'Coastal fog moderating summer heat stress',
      'Leading US organic & specialty fruit production',
    ],
    farmingRating: 'Prime Agricultural Land',
    fertilityScore: 90,
    fertilityLabel: 'Very Fertile · Irrigated Alluvial Valley',
    soilType: 'Deep Sierra Alluvial Loam & Coastal Sandy Loam',
    growingSeason: '300+ frost-free sunny days per year',
    farmingInsight:
      'Rich alluvial fans and dry sunny days paired with cool Pacific nights produce extraordinary yields of nuts, wine grapes, citrus, and leafy greens.',
    primaryCrops: ['Almonds & Walnuts', 'Wine Grapes', 'Citrus & Avocados', 'Strawberries', 'Tomatoes & Rice'],
    stewardshipTip:
      'Precision drip irrigation and aquifer recharge basins safeguard valley groundwater across dry summers.',
  },
  {
    keywords: ['chicago', 'illinois', 'iowa', 'new york', 'toronto', 'ontario', 'montreal', 'quebec', 'midwest'],
    lat: 42.5,
    lng: -82.0,
    radiusDeg: 8.0,
    regionLabel: 'Great Lakes & Heartland Prairie Belt',
    knownForHeadline: 'Freshwater Great Lakes & Deep Prairie Black Soils',
    knownForDetails:
      'Known for holding 21% of Earth’s surface freshwater, historic hydro power at Niagara/St. Lawrence, and deep glacial prairie soils among the richest on the planet.',
    highlights: [
      'Deep glacial Mollisol (black prairie earth)',
      'Abundant Great Lakes freshwater watershed',
      'Temperate fruit & maple forest corridors',
    ],
    farmingRating: 'Prime Agricultural Land',
    fertilityScore: 94,
    fertilityLabel: 'Very Fertile · Glacial Mollisol',
    soilType: 'Deep Organic Prairie Mollisol & Lake-Plain Loam',
    growingSeason: 'Warm humid continental summer',
    farmingInsight:
      'Centuries of tallgrass prairie roots built meters of dark, organic-rich Mollisol topsoil capable of phenomenal rain-fed grain and orchard yields.',
    primaryCrops: ['Maize (Corn)', 'Soybeans', 'Winter Wheat', 'Apples & Cherries', 'Dairy Forage & Maple'],
    stewardshipTip:
      'No-till cover crops protect Great Lakes water quality and keep prairie soil carbon locked underground.',
  },
  {
    keywords: ['seattle', 'vancouver', 'oregon', 'british columbia', 'washington'],
    lat: 48.2,
    lng: -122.7,
    radiusDeg: 4.5,
    regionLabel: 'Pacific Northwest Evergreen Basin',
    knownForHeadline: 'Emerald Temperate Rainforests & Clean Hydro Watersheds',
    knownForDetails:
      'Celebrated for snow-capped Cascade peaks, clean Puget Sound waters, hydro-powered cities, and fertile river valleys bathed in gentle maritime rain.',
    highlights: [
      'Clean hydro-powered urban & rural grids',
      'Deep glacial river valley silt (Skagit & Fraser)',
      'Temperate rainforest carbon-rich ecosystems',
    ],
    farmingRating: 'High Farming Suitability',
    fertilityScore: 85,
    fertilityLabel: 'High Fertility · Glacial River Silt',
    soilType: 'Glacial Outwash Loam & Volcanic Ash Valley Soil',
    growingSeason: 'Mild wet winter, dry sunny summer',
    farmingInsight:
      'Cool maritime air and fertile valley silt produce world-class berries, hops, apples, and greenhouse crops with minimal heat stress.',
    primaryCrops: ['Apples & Pears', 'Blueberries & Raspberries', 'Hops', 'Wheat (Palouse)', 'Potatoes & Tulips'],
    stewardshipTip:
      'Riparian salmon-stream tree buffers simultaneously cool rivers and shelter beneficial orchard birds.',
  },
  {
    keywords: ['austin', 'texas', 'miami', 'florida', 'denver', 'colorado', 'mexico city', 'mexico'],
    lat: 27.5,
    lng: -95.0,
    radiusDeg: 10.0,
    regionLabel: 'Southern Plains, Gulf & Highland Basins',
    knownForHeadline: 'High-Solar Prairies, Citrus Coasts & Highland Heritage Farms',
    knownForDetails:
      'Famed for vast wind-solar clean energy corridors, tropical coastal ecosystems, and ancient Mesoamerican milpa polyculture traditions.',
    highlights: [
      'Leading North American wind & utility solar belt',
      'Ancient sustainable Corn-Bean-Squash (Milpa) heritage',
      'Warm coastal citrus & winter vegetable zones',
    ],
    farmingRating: 'Moderate / Irrigated Farming',
    fertilityScore: 76,
    fertilityLabel: 'Good Fertility · Blackland & Highland Loam',
    soilType: 'Calcareous Prairie Clay, Sandy Coastal Loam & Volcanic Highland',
    growingSeason: 'Long warm season / subtropical year-round',
    farmingInsight:
      'Irrigated prairies and volcanic Mexican highlands excel at corn, citrus, avocados, cotton, and drought-adapted sorghum.',
    primaryCrops: ['Maize (Corn)', 'Citrus & Avocados', 'Cotton & Sorghum', 'Agave & Beans', 'Winter Vegetables'],
    stewardshipTip:
      'Regenerative grazing and rainwater harvesting recharge semi-arid limestone aquifers.',
  },
  {
    keywords: ['sao paulo', 'são paulo', 'rio', 'brazil', 'buenos aires', 'argentina', 'pampas', 'bogota', 'bogotá', 'colombia', 'santiago', 'chile'],
    lat: -18.0,
    lng: -58.0,
    radiusDeg: 18.0,
    regionLabel: 'South American Pampas, Highlands & Atlantic Belt',
    knownForHeadline: 'Biodiverse Forests, Fertile Pampas & Andean Coffee Terraces',
    knownForDetails:
      'Celebrated for extraordinary biodiversity, hydro-powered grids, the endlessly fertile Argentine Pampas grasslands, and shade-grown Andean mountain agriculture.',
    highlights: [
      'Deep Pampas black loess & Terra Roxa volcanic soil',
      'High-altitude Andean coffee & orchard microclimates',
      'Clean hydroelectricity powering major cities',
    ],
    farmingRating: 'Prime Agricultural Land',
    fertilityScore: 91,
    fertilityLabel: 'Very Fertile · Pampas & Terra Roxa',
    soilType: 'Pampas Mollisol Loess & Red Volcanic Terra Roxa',
    growingSeason: 'Year-round tropical highlands to temperate Pampas',
    farmingInsight:
      'Volcanic Terra Roxa in Brazil and deep wind-blown loess in the Pampas create world-leading hubs for coffee, citrus, soybeans, wheat, and Andean fruits.',
    primaryCrops: ['Coffee', 'Soybeans & Wheat', 'Sugarcane & Oranges', 'Wine Grapes & Apples', 'Maize & Cacao'],
    stewardshipTip:
      'Silvopasture and forest-corridor preservation protect rainfall patterns across South America.',
  },

  // Middle East, Africa & Oceania
  {
    keywords: ['cairo', 'egypt', 'nile', 'alexandria'],
    lat: 30.2,
    lng: 31.2,
    radiusDeg: 4.5,
    regionLabel: 'Nile River Valley & Delta Oasis',
    knownForHeadline: 'Millennia-Old River Oasis & Ancient Cradle of Farming',
    knownForDetails:
      'Immortalized for 5,000 years of civilization along the Nile’s emerald ribbon—transforming desert edges into lush irrigated groves, date palms, and ancient grain fields.',
    highlights: [
      'Nile alluvial oasis fertile ribbon through desert',
      '3,000+ hours of clean annual solar potential',
      'World-renowned extra-long-staple cotton & citrus',
    ],
    farmingRating: 'Moderate / Irrigated Farming',
    fertilityScore: 87,
    fertilityLabel: 'High Fertility (Irrigated Nile Silt)',
    soilType: 'Deep Nile Alluvial Clay & Silt Loam',
    growingSeason: 'Year-round irrigated sunshine',
    farmingInsight:
      'Outside the desert, the Nile Valley and Delta hold ultra-fertile river silt where year-round sunshine yields bountiful citrus, dates, wheat, and vegetables.',
    primaryCrops: ['Wheat & Maize', 'Egyptian Cotton', 'Oranges & Dates', 'Rice (Delta)', 'Clover & Tomatoes'],
    stewardshipTip:
      'Solar-powered drip irrigation replaces flood canals to conserve precious Nile freshwater.',
  },
  {
    keywords: ['nairobi', 'kenya', 'lagos', 'nigeria', 'johannesburg', 'cape town', 'south africa', 'africa'],
    lat: -10.0,
    lng: 22.0,
    radiusDeg: 18.0,
    regionLabel: 'African Highlands, Coasts & Cape Floral Kingdom',
    knownForHeadline: 'Wildlife Conservation Parks, Geothermal Grids & Highland Tea',
    knownForDetails:
      'Known for visionary national wildlife parks inside cities like Nairobi, geothermal rift energy, the unique Cape Floral biodiversity kingdom, and rich red volcanic highland soils.',
    highlights: [
      'East African Rift volcanic highland fertility',
      'Cape Mediterranean Fynbos biome & vineyards',
      'Rapid solar mini-grid & agroforestry leadership',
    ],
    farmingRating: 'High Farming Suitability',
    fertilityScore: 83,
    fertilityLabel: 'High Fertility · Highland Volcanic & Coastal Loam',
    soilType: 'Volcanic Nitisol Highlands & Mediterranean Cape Loam',
    growingSeason: 'Equatorial bimodal rains & Cape Mediterranean',
    farmingInsight:
      'Cool equatorial highlands produce world-famous coffee, tea, and horticulture, while coastal lowlands nourish cassava, cacao, citrus, and vineyards.',
    primaryCrops: ['Tea & Coffee', 'Maize & Cassava', 'Cacao & Plantains', 'Wine Grapes & Citrus', 'Avocados & Flowers'],
    stewardshipTip:
      'Nitrogen-fixing acacia agroforestry restores soil fertility naturally and shades smallholder crops.',
  },
  {
    keywords: ['dubai', 'riyadh', 'united arab emirates', 'saudi arabia', 'qatar', 'oman'],
    lat: 24.8,
    lng: 50.5,
    radiusDeg: 6.5,
    regionLabel: 'Arabian Peninsula Solar & Oasis Belt',
    knownForHeadline: 'Giant Solar Parks, Date Oases & Hydroponic Innovation',
    knownForDetails:
      'Known for landmark desert solar parks, traditional falaj-irrigated date palm oases, coastal mangrove conservation, and cutting-edge vertical hydroponic farming.',
    highlights: [
      'Abundant year-round solar energy for desalination & farms',
      'Ancient sustainable Falaj oasis palm agriculture',
      'Pioneering closed-loop desert hydroponic greenhouses',
    ],
    farmingRating: 'Greenhouse & Hydroponic Focus',
    fertilityScore: 52,
    fertilityLabel: 'Arid Sandy · Oasis & Hydroponic',
    soilType: 'Arid Sandy Calcareous Soil (Oasis Loam in pockets)',
    growingSeason: 'Mild winter open-field + year-round cooled greenhouses',
    farmingInsight:
      'Open-field farming focuses on salt- and heat-tolerant date palms in oases, while controlled-environment hydroponics cut water use by up to 95% for greens and tomatoes.',
    primaryCrops: ['Date Palms', 'Hydroponic Leafy Greens', 'Greenhouse Tomatoes & Cucumbers', 'Figs & Pomegranates', 'Alfalfa'],
    stewardshipTip:
      'Solar desalination paired with vertical aeroponics delivers fresh local produce without depleting fossil aquifers.',
  },
  {
    keywords: ['sydney', 'melbourne', 'auckland', 'australia', 'new zealand', 'victoria', 'new south wales'],
    lat: -35.5,
    lng: 155.0,
    radiusDeg: 18.0,
    regionLabel: 'Tasman Coast, Murray Basin & Aotearoa',
    knownForHeadline: 'Crisp Ocean Air, Eucalyptus Ridges & Regenerative Pastures',
    knownForDetails:
      'Renowned for exceptionally clean Southern Hemisphere ocean winds, rooftop solar leadership, unique eucalyptus & fern forests, and verdant pasturelands.',
    highlights: [
      'Clean Tasman & Southern Ocean atmospheric sweep',
      'Volcanic Aotearoa (New Zealand) pasture & orchard soils',
      'High-efficiency irrigated horticulture & vineyards',
    ],
    farmingRating: 'High Farming Suitability',
    fertilityScore: 84,
    fertilityLabel: 'High Fertility · Coastal & Volcanic Loam',
    soilType: 'Volcanic Pumice Loam (NZ) & Riverine Clay-Loam (AU)',
    growingSeason: 'Mild Southern Hemisphere temperate cycles',
    farmingInsight:
      'Abundant sunshine and coastal moisture sustain premier dairy pastures, kiwifruit orchards, cool-climate vineyards, and broadacre grains.',
    primaryCrops: ['Wheat & Barley', 'Kiwifruit & Apples', 'Wine Grapes', 'Pasture Dairy & Wool', 'Citrus & Avocados'],
    stewardshipTip:
      'Rotational grazing and native shelterbelts preserve soil moisture and protect rivers.',
  },
];

function buildBiomeFallbackProfile(
  lat: number,
  lng: number,
  locationName: string,
): LandAgricultureProfile {
  const absLat = Math.abs(lat);
  const label = locationName.trim() || `Region (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`;

  if (absLat < 16) {
    return {
      regionLabel: `${label} · Equatorial Belt`,
      knownForHeadline: 'Tropical Biodiversity & Lush Sunshine Corridor',
      knownForDetails:
        'Located in the warm equatorial zone celebrated for rapid plant growth, diverse tropical canopy ecosystems, and abundant rainfall.',
      highlights: [
        'Year-round warm solar energy & photosynthesis',
        'High botanical & pollinator biodiversity',
        'Rich monsoon/convective freshwater cycles',
      ],
      farmingRating: 'High Farming Suitability',
      fertilityScore: 80,
      fertilityLabel: 'High Fertility · Tropical Loam',
      soilType: 'Tropical Oxisol & Riverine Alluvium',
      growingSeason: 'Year-round warm tropical cycle',
      farmingInsight:
        'Warm temperatures and steady moisture support continuous multi-canopy agroforestry, root staples, and high-value tropical tree crops.',
      primaryCrops: ['Rice', 'Bananas & Plantains', 'Cacao', 'Coffee', 'Cassava & Tropical Fruits'],
      stewardshipTip:
        'Composting crop residues and shade trees prevents tropical heavy rains from leaching soil nutrients.',
    };
  }

  if (absLat < 33) {
    return {
      regionLabel: `${label} · Subtropical & Monsoon Zone`,
      knownForHeadline: 'Sun-Rich Valleys & Multi-Season Harvest Potential',
      knownForDetails:
        'Positioned in the warm subtropical latitude known for generous sunshine, fertile valley corridors, and diverse seasonal agriculture.',
      highlights: [
        'High annual solar intensity for vigorous growth',
        'Suited to both winter grains and warm-season orchards',
        'Strong solar & micro-irrigation clean-energy fit',
      ],
      farmingRating: 'High Farming Suitability',
      fertilityScore: 78,
      fertilityLabel: 'Good to High Fertility',
      soilType: 'Subtropical Sandy Loam & Valley Alluvium',
      growingSeason: 'Long warm frost-free growing window',
      farmingInsight:
        'Where river water or seasonal rain is managed well, warm subtropical soils support crisp citrus orchards, sugarcane, cotton, and dual-season grains.',
      primaryCrops: ['Wheat', 'Citrus & Mangoes', 'Maize', 'Cotton', 'Pulses & Vegetables'],
      stewardshipTip:
        'Drip irrigation and organic mulching keep topsoil cool and dramatically conserve freshwater.',
    };
  }

  if (absLat < 52) {
    return {
      regionLabel: `${label} · Temperate Heartland Zone`,
      knownForHeadline: 'Four-Season Balance & Classic Grain-Orchard Country',
      knownForDetails:
        'Situated in Earth’s temperate belt—celebrated for distinct four-season rhythms, crisp autumn harvests, deciduous woodlands, and balanced soil moisture.',
      highlights: [
        'Balanced rainfall & rich organic humus buildup',
        'Ideal winter chill hours for temperate fruit trees',
        'Moderate wind circulation dispersing urban haze',
      ],
      farmingRating: 'Prime Agricultural Land',
      fertilityScore: 85,
      fertilityLabel: 'High Fertility · Temperate Loam',
      soilType: 'Temperate Brown Earth & Silt Loam',
      growingSeason: 'Spring–autumn temperate harvest season',
      farmingInsight:
        'Distinct winters naturally suppress pests while warm summers ripen nutrient-dense cereals, legumes, root vegetables, and stone-fruit orchards.',
      primaryCrops: ['Wheat & Barley', 'Maize', 'Apples & Grapes', 'Potatoes', 'Soybeans'],
      stewardshipTip:
        'Winter cover crops such as clover lock nitrogen naturally and protect soil from wind erosion.',
    };
  }

  return {
    regionLabel: `${label} · Cool Boreal & Sub-Arctic Belt`,
    knownForHeadline: 'Pristine Clean Air, Conifer Forests & Long Summer Days',
    knownForDetails:
      'Found in Earth’s high-latitude belt renowned for ultra-low air pollution, ancient conifer timberlands, glacial lakes, and intense midnight-sun summers.',
    highlights: [
      'Cleanest planetary atmospheric circulation',
      'Vast boreal carbon-storing pine & birch forests',
      '18+ hour summer daylight bursts',
    ],
    farmingRating: 'Specialized & Greenhouse Farming',
    fertilityScore: 62,
    fertilityLabel: 'Moderate · Glacial Till & Greenhouse',
    soilType: 'Boreal Podzol, Peat & Glacial Sandy Loam',
    growingSeason: 'Short bright summer + renewable-heated greenhouses',
    farmingInsight:
      'Long summer daylight concentrates flavor in hardy grains, berries, and root crops, while clean hydro/geothermal greenhouses extend fresh greens year-round.',
    primaryCrops: ['Oats & Rye', 'Barley', 'Potatoes', 'Wild & Cultivated Berries', 'Greenhouse Greens'],
    stewardshipTip:
      'Protecting peatlands and boreal forests preserves some of Earth’s largest terrestrial carbon vaults.',
  };
}

export function getLandAndAgricultureProfile(
  lat: number,
  lng: number,
  locationName?: string,
): LandAgricultureProfile {
  const cleanName = (locationName || '').trim().toLowerCase();

  // 1. Direct keyword match from searched city, state, or country name
  if (cleanName.length >= 2) {
    let bestKeywordMatch: RegionalLandEntry | null = null;
    let bestKeywordLen = 0;

    for (const entry of REGIONAL_LAND_PROFILES) {
      for (const kw of entry.keywords) {
        if (cleanName.includes(kw) && kw.length > bestKeywordLen) {
          bestKeywordLen = kw.length;
          bestKeywordMatch = entry;
        }
      }
    }

    if (bestKeywordMatch) {
      return bestKeywordMatch;
    }
  }

  // 2. Nearest regional profile within its geographic radius
  let nearest: RegionalLandEntry | null = null;
  let nearestDist = Infinity;
  for (const entry of REGIONAL_LAND_PROFILES) {
    const d = Math.hypot(entry.lat - lat, entry.lng - lng);
    const maxR = entry.radiusDeg ?? 5.5;
    if (d <= maxR && d < nearestDist) {
      nearestDist = d;
      nearest = entry;
    }
  }

  if (nearest) {
    return nearest;
  }

  // 3. Climatic / geographic biome profile for any global coordinate
  return buildBiomeFallbackProfile(lat, lng, locationName || '');
}
