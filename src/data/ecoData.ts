import type {
  AchievementBadge,
  ChallengeProgressState,
  EarthHotspot,
  EcoChallenge,
  LearningTopic,
  PresetCity,
} from '../types/eco.ts';

export const PRESET_CITIES: PresetCity[] = [
  { id: 'sf', name: 'San Francisco', region: 'United States', lat: 37.7749, lng: -122.4194 },
  { id: 'london', name: 'London', region: 'United Kingdom', lat: 51.5072, lng: -0.1276 },
  { id: 'tokyo', name: 'Tokyo', region: 'Japan', lat: 35.6762, lng: 139.6503 },
  { id: 'delhi', name: 'New Delhi', region: 'India', lat: 28.6139, lng: 77.209 },
  { id: 'sao-paulo', name: 'São Paulo', region: 'Brazil', lat: -23.5505, lng: -46.6333 },
  { id: 'nairobi', name: 'Nairobi', region: 'Kenya', lat: -1.2921, lng: 36.8219 },
];

export const EARTH_HOTSPOTS: EarthHotspot[] = [
  {
    id: 'amazon-deforestation',
    title: 'Amazon Basin Canopy',
    category: 'Deforestation',
    region: 'South America · Illustrative Marker',
    lat: -3.4653,
    lng: -62.2159,
    accentColor: '#34D399',
    issueSummary:
      'Tropical rainforest conversion for cattle pasture, soy expansion, and illegal logging fragments critical primary canopy and weakens regional moisture recycling.',
    whyItMatters:
      'Tropical forests store immense terrestrial carbon and generate atmospheric rivers that nourish agriculture across entire continents.',
    consequences:
      'Crossing canopy dieback thresholds accelerates regional droughts, releases stored carbon, and erodes habitat for roughly 10% of known species.',
    solutions: [
      'Support deforestation-free supply chains and certified timber/agricultural standards.',
      'Back Indigenous land stewardship, which consistently achieves lower deforestation rates.',
      'Restore degraded pastureland with agroforestry corridors.',
    ],
  },
  {
    id: 'pacific-plastic-gyre',
    title: 'North Pacific Convergence Zone',
    category: 'Ocean Plastic',
    region: 'Pacific Ocean · Illustrative Marker',
    lat: 34.0,
    lng: -142.0,
    accentColor: '#38BDF8',
    issueSummary:
      'Rotating ocean currents concentrate buoyant polymers, abandoned fishing gear, and fragmented microplastics across wide subtropical gyres.',
    whyItMatters:
      'Marine ecosystems mistake microplastics for plankton, introducing synthetic fibers and adsorbed toxins into oceanic food webs.',
    consequences:
      'Entanglement of marine wildlife, disruption of plankton carbon export, and persistent microplastic bioaccumulation.',
    solutions: [
      'Eliminate unnecessary single-use packaging and adopt durable refill systems.',
      'Install microfiber filtration on household laundry and stormwater outflows.',
      'Recover ghost fishing nets through port-based circular recycling.',
    ],
  },
  {
    id: 'indo-gangetic-air',
    title: 'Indo-Gangetic Airshed',
    category: 'Air Pollution',
    region: 'South Asia · Illustrative Marker',
    lat: 28.6139,
    lng: 77.209,
    accentColor: '#F59E0B',
    issueSummary:
      'Winter temperature inversions trap fine particulate matter (PM2.5) from urban transport, industrial kilns, and seasonal agricultural burning.',
    whyItMatters:
      'Clean air is foundational to cardiovascular and respiratory health as well as solar irradiance and crop productivity.',
    consequences:
      'Elevated PM2.5 exposure shortens healthy life expectancy, increases asthma hospitalizations, and reduces urban visibility.',
    solutions: [
      'Electrify municipal bus fleets and expand clean cooking fuel access.',
      'Adopt no-burn crop residue mulching and mechanized bio-decomposers.',
      'Enforce industrial particulate scrubbers and airshed-wide emission standards.',
    ],
  },
  {
    id: 'siberian-climate',
    title: 'Boreal Permafrost Belt',
    category: 'Climate Change',
    region: 'Northern Eurasia · Illustrative Marker',
    lat: 67.5,
    lng: 133.4,
    accentColor: '#F97316',
    issueSummary:
      'Rapid high-latitude warming thaws ancient frozen soils, destabilizing northern infrastructure and awakening microbial decomposition.',
    whyItMatters:
      'Permafrost soils lock away roughly twice as much carbon as is currently in Earth’s atmosphere.',
    consequences:
      'Thawing accelerates methane and CO2 feedback loops while intensifying boreal wildfire seasons.',
    solutions: [
      'Phase down fossil fuel combustion rapidly across power, heat, and transport.',
      'Protect northern peatlands from drainage and industrial disturbance.',
      'Deploy early wildfire detection and boreal forest conservation.',
    ],
  },
  {
    id: 'pine-island-glacier',
    title: 'Amundsen Sea Ice Shelf',
    category: 'Melting Glaciers',
    region: 'West Antarctica · Illustrative Marker',
    lat: -75.16,
    lng: -100.0,
    accentColor: '#93C5FD',
    issueSummary:
      'Warming circumpolar deep ocean currents undercut floating ice shelves from below, accelerating inland glacier flow toward the sea.',
    whyItMatters:
      'Buttressing ice shelves slow down continental ice sheets; their retreat directly governs multi-century coastal sea-level trajectories.',
    consequences:
      'Global sea-level rise threatens low-lying coastal cities, freshwater aquifers, and estuarine wetlands.',
    solutions: [
      'Cut global greenhouse emissions quickly to stay close to 1.5°C warming limits.',
      'Reduce short-lived climate pollutants such as black carbon soot.',
      'Restore coastal mangroves and salt marshes as living storm buffers.',
    ],
  },
  {
    id: 'clean-energy-corridor',
    title: 'Solar & Grid Storage Corridor',
    category: 'Renewable Energy',
    region: 'South Australia · Illustrative Marker',
    lat: -33.08,
    lng: 138.54,
    accentColor: '#D4AF6A',
    issueSummary:
      'Utility-scale solar, wind generation, and grid-forming battery storage demonstrate how entire regional grids can operate on clean power.',
    whyItMatters:
      'Decarbonizing electricity unlocks clean heating, electrified transit, and zero-emission manufacturing simultaneously.',
    consequences:
      'Every gigawatt of clean capacity paired with storage displaces coal/gas peakers and cuts urban particulate emissions.',
    solutions: [
      'Pair rooftop solar with smart demand-shifting appliances and community batteries.',
      'Accelerate high-voltage transmission upgrades to share renewable power across regions.',
      'Support clean energy tariffs and energy-efficient building retrofits.',
    ],
  },
];

// 5 Rotating Eco Learning Slots × 5 Sequential Lessons Each (repeats 1 -> 2 -> 3 -> 4 -> 5 -> 1)
export const LEARNING_LOOPS: LearningTopic[][] = [
  [
    {
      id: 'recycling',
      number: '01',
      title: 'Clean 3-Stream Sorting',
      subtitle: 'Designing out landfill loss through contamination-free sorting',
      accentHex: '#064E3B',
      keyFact: 'A single unwashed food container can spoil an entire bale of otherwise clean paper recyclables.',
      explanation:
        'Effective waste stewardship prioritizes reduction and reuse first, then clean source-separation. Rinsing glass, metal, and rigid plastics keeps municipal recovery lines operating at high purity.',
      realLifeExample:
        'Cities with standardized 3-stream sorting (organics, dry recyclables, residual) divert over 60% of waste away from methane-emitting landfills.',
      actionSteps: [
        'Rinse glass jars, metal cans, and rigid containers before binning.',
        'Keep soft films and soiled napkins out of dry paper bins.',
        'Check your local recycling number guide once and tape it inside the cupboard.',
      ],
    },
    {
      id: 'recycling',
      number: '01',
      title: 'Aluminum & Metal Loops',
      subtitle: 'Infinitely circular alloys with massive smelter energy savings',
      accentHex: '#064E3B',
      keyFact: 'Recycling aluminum saves up to 95% of the energy required to smelt primary bauxite ore.',
      explanation:
        'Unlike plastics that degrade with each melt, aluminum and steel retain structural quality across endless recycling cycles. Every recovered beverage can returns to shelves in roughly 60 days.',
      realLifeExample:
        'Deposit-return programs across Northern Europe achieve over 90% recovery on aluminum beverage cans.',
      actionSteps: [
        'Keep clean aluminum foil and cans separate rather than crushing them flat with food debris.',
        'Prefer aluminum or glass packaging over laminated multi-layer pouches.',
        'Drop scrap household hardware at municipal metal collection bins.',
      ],
    },
    {
      id: 'recycling',
      number: '01',
      title: 'Home & Yard Composting',
      subtitle: 'Turning kitchen scraps into living carbon-rich soil',
      accentHex: '#064E3B',
      keyFact: 'Organic scraps trapped in oxygen-free landfills generate methane—over 28x stronger than CO2 over 100 years.',
      explanation:
        'Composting pairs nitrogen-rich kitchen greens (peels, coffee grounds) with carbon-rich browns (dry leaves, shredded cardboard) so aerobic microbes create fertile humus without odor.',
      realLifeExample:
        'Neighborhood bokashi and community compost hubs cut household trash bag volume by nearly 40%.',
      actionSteps: [
        'Store veggie peels and coffee grounds in a sealed countertop caddy.',
        'Balance wet greens with torn brown cardboard or dry autumn leaves.',
        'Feed finished compost to balcony pots, herbs, or street tree beds.',
      ],
    },
    {
      id: 'recycling',
      number: '01',
      title: 'E-Waste & Battery Recovery',
      subtitle: 'Safeguarding rare-earth minerals and preventing toxic leaks',
      accentHex: '#064E3B',
      keyFact: 'One ton of discarded circuit boards holds 40 to 800 times more gold than a ton of mined gold ore.',
      explanation:
        'Old phones, chargers, and lithium batteries hold copper, cobalt, and silver alongside hazardous electrolytes. Proper e-waste collection recovers critical minerals while preventing soil contamination.',
      realLifeExample:
        'Certified electronics refurbishers extend laptop service life by 3–5 years, cutting manufacturing carbon by over 65%.',
      actionSteps: [
        'Tape lithium battery terminals and take them to hardware store drop boxes.',
        'Donate or trade in working phones and tablets before buying new ones.',
        'Keep a small drawer box strictly for broken cables and dead batteries.',
      ],
    },
    {
      id: 'recycling',
      number: '01',
      title: 'Repair & Right-to-Reuse',
      subtitle: 'Extending product lifespans before recycling ever begins',
      accentHex: '#064E3B',
      keyFact: 'Doubling a garment or appliance lifespan cuts its annual carbon and water footprint nearly in half.',
      explanation:
        'The greenest product is almost always the one already manufactured. Mending seams, replacing worn appliance gaskets, and swapping batteries keeps embodied energy working for years.',
      realLifeExample:
        'Community Repair Cafés fix over 65% of brought-in toasters, bicycles, and jackets free of charge.',
      actionSteps: [
        'Learn two basic repairs: sewing a loose button and replacing a kettle descaler/seal.',
        'Check modular repair guides online before discarding small electronics.',
        'Borrow rarely used tools from neighbors or tool libraries instead of buying.',
      ],
    },
  ],
  [
    {
      id: 'renewable-energy',
      number: '02',
      title: 'Solar PV & Clean Power',
      subtitle: 'Harvesting abundant photons with zero combustion emissions',
      accentHex: '#D4AF6A',
      keyFact: 'More solar energy strikes Earth in 90 minutes than all humanity consumes in an entire year.',
      explanation:
        'Photovoltaic silicon cells convert sunlight directly into DC electricity with no moving parts, zero smoke, and decades of quiet output. Pairing rooftop arrays with smart inverters stabilizes neighborhood grids.',
      realLifeExample:
        'Community solar gardens allow renters and apartment dwellers to subscribe directly to local clean megawatts.',
      actionSteps: [
        'Check if your local utility offers a verified 100% renewable electricity tariff.',
        'Explore balcony plug-in solar or community solar shares where available.',
        'Run heavy chores during sunny midday hours when solar generation peaks.',
      ],
    },
    {
      id: 'renewable-energy',
      number: '02',
      title: 'Eliminating Phantom Loads',
      subtitle: 'Cutting silent standby kilowatt-hours around your home',
      accentHex: '#D4AF6A',
      keyFact: 'Idle chargers, set-top boxes, and standby consoles can consume 5–10% of residential electricity.',
      explanation:
        'Even when screens look dark, power bricks and smart TVs sip continuous current around the clock. Smart surge strips and LED retrofits trim household energy waste immediately without sacrificing comfort.',
      realLifeExample:
        'Replacing ten halogen bulbs with LEDs and unplugging idle entertainment racks saves ~450 kWh every year.',
      actionSteps: [
        'Plug desk monitors, printers, and consoles into one switched power strip.',
        'Swap any remaining incandescent or halogen bulbs for warm LEDs.',
        'Enable deep-sleep power settings on laptops and desktop computers.',
      ],
    },
    {
      id: 'renewable-energy',
      number: '02',
      title: 'Heat Pumps & Thermal Comfort',
      subtitle: 'Moving existing heat three times more efficiently than burners',
      accentHex: '#D4AF6A',
      keyFact: 'Modern heat pumps deliver 3 to 4 units of heat energy for every 1 unit of electricity consumed.',
      explanation:
        'Instead of burning gas or using resistance coils, heat pumps transfer ambient warmth from outdoor air into homes and water tanks—slashing winter heating emissions and eliminating indoor combustion fumes.',
      realLifeExample:
        'Induction cooktops and heat-pump water heaters measurably improve indoor NO₂ air quality inside kitchens.',
      actionSteps: [
        'Seal drafty window frames and door sweeps to retain winter warmth or summer cool.',
        'Lower water heater thermostat to 50–55°C (120–130°F) safely.',
        'Consider induction and heat-pump models when replacing aging appliances.',
      ],
    },
    {
      id: 'renewable-energy',
      number: '02',
      title: 'Time-of-Use Grid Alignment',
      subtitle: 'Syncing home demand with wind and solar peaks',
      accentHex: '#D4AF6A',
      keyFact: 'Shifting laundry and EV charging away from evening peaks reduces reliance on dirty fossil peaker plants.',
      explanation:
        'Electricity cleanliness varies hour by hour. Running dishwashers and washing machines during windy nights or sunny afternoons absorbs surplus clean generation that might otherwise be curtailed.',
      realLifeExample:
        'Smart EV chargers timed for off-peak hours cut grid carbon intensity by up to 35% per mile driven.',
      actionSteps: [
        'Use appliance delay-start timers to run dishwashers midday or late evening.',
        'Avoid running oven, dryer, and AC simultaneously during evening peak hours.',
        'Wash clothes at 20–30°C cold water to cut cycle electricity by up to 75%.',
      ],
    },
    {
      id: 'renewable-energy',
      number: '02',
      title: 'Community Microgrids & Storage',
      subtitle: 'Resilient neighborhood batteries backing up clean energy',
      accentHex: '#D4AF6A',
      keyFact: 'Utility battery installations can respond to grid frequency dips in milliseconds—far faster than thermal turbines.',
      explanation:
        'Iron-phosphate batteries, pumped hydro storage, and bidirectional EVs bridge cloudy days and calm evenings, turning variable renewables into rock-solid 24/7 clean power.',
      realLifeExample:
        'South Australia regularly meets 100%+ of operational demand from wind and solar stabilized by grid-forming batteries.',
      actionSteps: [
        'Support local zoning for neighborhood battery storage and solar schools.',
        'Air-dry laundry on racks instead of running high-wattage tumble dryers.',
        'Keep refrigerator coils dust-free so compressors run efficiently.',
      ],
    },
  ],
  [
    {
      id: 'water-conservation',
      number: '03',
      title: 'Smart Flow & Everyday Taps',
      subtitle: 'Safeguarding treated freshwater one mindful turn at a time',
      accentHex: '#142C46',
      keyFact: 'Turning off the tap while brushing saves up to 15 liters of treated freshwater per person every day.',
      explanation:
        'Less than 1% of Earth’s water is easily accessible freshwater. Treating, pumping, and heating municipal water also consumes electricity—so conserving every liter eases both watershed stress and energy use.',
      realLifeExample:
        'A simple screw-on faucet aerator trims sink flow by 40% while maintaining strong rinsing pressure.',
      actionSteps: [
        'Turn off the tap continuously while brushing teeth or soaping hands.',
        'Install low-flow aerators on bathroom and kitchen faucets.',
        'Keep a chilled pitcher of drinking water in the fridge instead of running taps cold.',
      ],
    },
    {
      id: 'water-conservation',
      number: '03',
      title: 'Hidden Virtual Water',
      subtitle: 'Understanding the freshwater embedded in food and textiles',
      accentHex: '#142C46',
      keyFact: 'Producing a single cotton T-shirt requires roughly 2,700 liters of agricultural and processing water.',
      explanation:
        'Most of our personal water footprint is invisible inside supply chains—irrigation for crops, livestock feed, and textile dyeing. Choosing durable garments and wasting less food dramatically lowers hidden water demand.',
      realLifeExample:
        'Buying one secondhand denim jacket saves nearly 7,600 liters of manufacturing water.',
      actionSteps: [
        'Finish leftovers before shopping again to avoid wasting irrigated food.',
        'Choose fewer, longer-lasting garments or explore secondhand swaps.',
        'Add one or two plant-forward meals to your weekly menu.',
      ],
    },
    {
      id: 'water-conservation',
      number: '03',
      title: 'Rainwater & Greywater Reuse',
      subtitle: 'Capturing sky water and keeping plants hydrated naturally',
      accentHex: '#142C46',
      keyFact: 'Watering gardens at dawn or dusk cuts evaporative moisture loss by up to 50% compared to midday.',
      explanation:
        'Stormwater that rushes off paved roofs often overwhelms drains, while dry soil craves slow hydration. Rain barrels and simple pasta-rinse capture turn free water into thriving plants.',
      realLifeExample:
        'Capturing cooled vegetable-boiling water nourishes balcony herbs with dissolved trace minerals.',
      actionSteps: [
        'Collect cooled cooking or AC condensate water for indoor houseplants.',
        'Water outdoor beds early in the morning or after sunset.',
        'Mulch garden topsoil with wood chips or dry leaves to lock in moisture.',
      ],
    },
    {
      id: 'water-conservation',
      number: '03',
      title: 'Silent Leak Detection',
      subtitle: 'Stopping unnoticed drips before thousands of liters vanish',
      accentHex: '#142C46',
      keyFact: 'A slow-leaking toilet flapper can waste more than 750 liters of clean water in a single day.',
      explanation:
        'Dripping taps and worn toilet valves rarely announce themselves loudly, yet they run 24 hours a day. A quick food-coloring test in toilet tanks exposes hidden losses in minutes.',
      realLifeExample:
        'Fixing a single weeping bathroom valve saves an average household over 35,000 liters per year.',
      actionSteps: [
        'Drop natural food coloring in the toilet tank; if color appears in the bowl after 15 mins without flushing, replace the flapper.',
        'Check under sink P-traps and outdoor hose bibs monthly.',
        'Run dishwashers and washing machines only with full loads.',
      ],
    },
    {
      id: 'water-conservation',
      number: '03',
      title: 'Living Watersheds & Rivers',
      subtitle: 'Protecting freshwater ecosystems from runoff pollution',
      accentHex: '#142C46',
      keyFact: 'Healthy riparian wetlands filter nitrogen runoff and reduce downstream flood peaks naturally.',
      explanation:
        'Everything washed down driveways and sinks eventually meets a stream or aquifer. Switching to biodegradable soaps and keeping oils and medications out of drains preserves aquatic life.',
      realLifeExample:
        'Urban rain gardens absorb stormwater runoff and recharge local groundwater tables.',
      actionSteps: [
        'Never pour cooking oils, paints, or unused medicine down drains or toilets.',
        'Choose phosphate-free, biodegradable household detergents.',
        'Sweep driveways with a broom instead of hosing dirt into storm drains.',
      ],
    },
  ],
  [
    {
      id: 'forest-protection',
      number: '04',
      title: 'Primary Forest Carbon Vaults',
      subtitle: 'Why protecting intact old-growth canopy outperforms planting alone',
      accentHex: '#064E3B',
      keyFact: 'Mature primary forests store vastly more carbon per hectare and shelter over 80% of land biodiversity.',
      explanation:
        'Old-growth trees weave deep fungal mycorrhizal networks that stabilize soils, recycle continental rainfall, and hold centuries of carbon. Defending standing forests is urgent alongside rewilding degraded land.',
      realLifeExample:
        'Indigenous-stewarded Amazon territories consistently show markedly lower deforestation rates than surrounding zones.',
      actionSteps: [
        'Look for FSC-certified or 100% post-consumer recycled paper labels.',
        'Switch bank, utility, and parcel receipts to paperless digital statements.',
        'Support conservation organizations protecting primary rainforest corridors.',
      ],
    },
    {
      id: 'forest-protection',
      number: '04',
      title: 'Urban Tree Canopy Cooling',
      subtitle: 'Living shade that lowers city heat islands and cleans air',
      accentHex: '#064E3B',
      keyFact: 'Shaded, tree-lined streets can feel 2–4°C cooler than sunlit asphalt corridors on summer afternoons.',
      explanation:
        'Through shade and leaf transpiration, urban trees cut building AC loads, intercept heavy rain before streets flood, and trap airborne PM2.5 particulates on leaf surfaces.',
      realLifeExample:
        'City blocks with 30%+ tree canopy show measurably lower heat-stress hospital visits.',
      actionSteps: [
        'Water newly planted street trees outside your home during dry summer weeks.',
        'Avoid piling heavy concrete or salt directly against neighborhood tree trunks.',
        'Join or volunteer with a local urban tree-stewardship weekend.',
      ],
    },
    {
      id: 'forest-protection',
      number: '04',
      title: 'Native Pollinator Corridors',
      subtitle: 'Connecting fragmented habitats with local wildflowers and shrubs',
      accentHex: '#064E3B',
      keyFact: 'Roughly 75% of flowering food crops depend at least partially on animal and insect pollinators.',
      explanation:
        'Even a small balcony planter or windowsill box planted with native nectar species creates stepping-stone refueling stations for bees, butterflies, and songbirds across dense cities.',
      realLifeExample:
        'Replacing sterile turf strips with native meadow wildflowers boosts local bee diversity within one season.',
      actionSteps: [
        'Plant at least two native flowering herbs (lavender, thyme, marigold, or local wildflowers).',
        'Skip synthetic garden pesticides that harm beneficial insects.',
        'Leave a small shallow dish of pebbles and water for thirsty bees in summer.',
      ],
    },
    {
      id: 'forest-protection',
      number: '04',
      title: 'Deforestation-Free Supply Chains',
      subtitle: 'Everyday food and timber choices that spare tropical frontiers',
      accentHex: '#064E3B',
      keyFact: 'Agricultural expansion for cattle pasture, soy, and palm oil drives nearly 90% of tropical deforestation.',
      explanation:
        'Consumer demand reaches deep into tropical watersheds. Choosing certified timber, shade-grown coffee, and balanced plant-rich diets trims land-use pressure worldwide.',
      realLifeExample:
        'Shade-grown agroforestry coffee farms preserve migratory songbird canopy while yielding premium beans.',
      actionSteps: [
        'Choose recycled-pulp tissue and notebooks wherever practical.',
        'Explore shade-grown or Rainforest Alliance / Fairtrade certified coffee & cocoa.',
        'Print double-sided only when physical paper is genuinely needed.',
      ],
    },
    {
      id: 'forest-protection',
      number: '04',
      title: 'Living Soils & Regenerative Care',
      subtitle: 'Restoring underground ecosystems that hold water and carbon',
      accentHex: '#064E3B',
      keyFact: 'A single teaspoon of healthy forest soil holds more living microorganisms than there are humans on Earth.',
      explanation:
        'Healthy root-rich soils behave like giant sponges—absorbing cloudburst rain, resisting erosion, and locking organic carbon safely underground for decades.',
      realLifeExample:
        'No-till cover cropping helps farms build topsoil depth while slashing synthetic fertilizer runoff.',
      actionSteps: [
        'Keep potted and garden soil covered with leaf mulch rather than bare dirt.',
        'Buy seasonal produce from local farmers practicing regenerative or organic methods.',
        'Avoid peat-based potting mixes—use coco-coir or composted bark instead.',
      ],
    },
  ],
  [
    {
      id: 'plastic-reduction',
      number: '05',
      title: 'Breaking Single-Use Plastics',
      subtitle: 'Replacing 5-minute disposables with lifelong daily carry',
      accentHex: '#142C46',
      keyFact: 'Less than 10% of all plastics ever manufactured have been recycled; most persist for centuries.',
      explanation:
        'Single-use bottles, utensils, and flimsy checkout bags trade a few minutes of convenience for centuries of persistence in soils and rivers. Reliable personal reusables remove plastic at the source.',
      realLifeExample:
        'Carrying one insulated flask and foldable cloth tote prevents 300+ disposable items per person yearly.',
      actionSteps: [
        'Keep a foldable canvas tote inside your backpack or coat pocket.',
        'Carry a stainless-steel or glass bottle to refill throughout the day.',
        'Opt out of disposable cutlery and sauce packets when ordering takeout.',
      ],
    },
    {
      id: 'plastic-reduction',
      number: '05',
      title: 'Microfiber & Textile Stewardship',
      subtitle: 'Stopping synthetic lint from reaching coastal food webs',
      accentHex: '#142C46',
      keyFact: 'A single laundry load of synthetic fleece can shed hundreds of thousands of microscopic plastic fibers.',
      explanation:
        'Polyester, nylon, and acrylic release tiny plastic filaments every wash cycle. Washing cold, air-drying, and using washing bags or natural fibers keeps oceans cleaner.',
      realLifeExample:
        'Washing synthetics in 30°C gentle cycles with a fuller drum cuts microfiber shedding dramatically.',
      actionSteps: [
        'Wash synthetic activewear in cooler, shorter gentle cycles.',
        'Favor cotton, linen, hemp, or wool when buying wardrobe staples.',
        'Empty dryer lint straight into the residual bin—never rinse it down the sink.',
      ],
    },
    {
      id: 'plastic-reduction',
      number: '05',
      title: 'Active Mobility & Clean Transit',
      subtitle: 'Cutting urban tailpipe emissions on trips under 5 kilometers',
      accentHex: '#142C46',
      keyFact: 'Over half of urban car trips are shorter than 5 km—when engines run cold and emit peak NO₂ per km.',
      explanation:
        'Short solo drives disproportionately degrade street-level breathing zones near schools and sidewalks. Walking, cycling, or electric rail instantly lowers PM2.5 and boosts cardiovascular health.',
      realLifeExample:
        'Cities building protected bike networks see rapid everyday shifts away from short car errands.',
      actionSteps: [
        'Walk or cycle errands within 2–5 kilometers whenever weather and paths allow.',
        'Combine multiple errands into one single loop trip.',
        'Use bus or metro corridors for cross-town commutes.',
      ],
    },
    {
      id: 'plastic-reduction',
      number: '05',
      title: 'Low-Waste Seasonal Meals',
      subtitle: 'Reducing food waste and high-emission packaging together',
      accentHex: '#142C46',
      keyFact: 'Roughly one-third of all food grown globally is lost or wasted—accounting for ~8% of global emissions.',
      explanation:
        'Every wasted meal wastes the water, soil nutrients, tractor fuel, and cold-chain energy that grew it. Simple fridge-first meal planning saves money and cuts landfill methane.',
      realLifeExample:
        'Households doing a weekly "use-up-the-fridge" soup or stir-fry cut grocery waste by over 40%.',
      actionSteps: [
        'Shop with a quick list after checking what is already in your fridge.',
        'Buy loose fruits and vegetables instead of shrink-wrapped foam trays.',
        'Freeze ripe bananas, herbs, or bread slices before they spoil.',
      ],
    },
    {
      id: 'plastic-reduction',
      number: '05',
      title: 'Collective Sanctuary Momentum',
      subtitle: 'Turning personal habits into shared community norms',
      accentHex: '#142C46',
      keyFact: 'Visible sustainable habits spread socially—neighbors are significantly more likely to adopt solar or biking when they see peers do it.',
      explanation:
        'Individual actions never stay isolated. Bringing a mug to the café, organizing a block cleanup, or sharing refill shops normalizes stewardship across workplaces and families.',
      realLifeExample:
        'Neighborhood bulk-refill co-ops eliminate tens of thousands of detergent jugs in a single district.',
      actionSteps: [
        'Refill dish soap, hand wash, or dry grains at a local zero-waste shop.',
        'Invite one friend or family member to try a plastic-free day with you.',
        'Use ECO AI anytime to inspect your city’s pollution load and share insights.',
      ],
    },
  ],
];

// Preserved flattened view for search/AI references (first lesson of each of the 5 pillars)
export const LEARNING_TOPICS: LearningTopic[] = LEARNING_LOOPS.map((slot) => slot[0]);

// 5 Challenge Slots × 5 Rotating Actions Each (repeats 1 -> 2 -> 3 -> 4 -> 5 -> 1)
export const CHALLENGE_LOOPS: EcoChallenge[][] = [
  [
    {
      id: 'slot1-step1',
      title: 'Avoid single-use plastic bags & bottles today',
      category: 'Plastic Reduction',
      impactLabel: '~3 disposables avoided',
      description: 'Carry your reusable water bottle and foldable cloth tote on every errand.',
    },
    {
      id: 'slot1-step2',
      title: 'Refuse disposable cutlery & straws',
      category: 'Plastic Reduction',
      impactLabel: '~4 plastic items saved',
      description: 'Opt out of plastic forks, napkins, and lids when grabbing coffee or takeout.',
    },
    {
      id: 'slot1-step3',
      title: 'Buy loose produce with zero shrink-wrap',
      category: 'Plastic Reduction',
      impactLabel: '~120 g packaging saved',
      description: 'Pick unpackaged fruits and vegetables instead of foam trays or plastic clamshells.',
    },
    {
      id: 'slot1-step4',
      title: 'Wash synthetic clothes in a cold, full load',
      category: 'Plastic Reduction',
      impactLabel: 'Microfibers reduced',
      description: 'Lower washing temperature to 20–30°C to reduce synthetic fiber shedding and power draw.',
    },
    {
      id: 'slot1-step5',
      title: 'Refill or switch to a bar soap / solid cleanser',
      category: 'Plastic Reduction',
      impactLabel: '1 plastic bottle avoided',
      description: 'Use a refillable dispenser or solid bar instead of buying a new single-use pump bottle.',
    },
  ],
  [
    {
      id: 'slot2-step1',
      title: 'Turn off the tap continuously while brushing',
      category: 'Water Stewardship',
      impactLabel: '~15 L freshwater saved',
      description: 'Keep the faucet shut morning and night except for quick rinsing.',
    },
    {
      id: 'slot2-step2',
      title: 'Take a mindful 4-minute shower',
      category: 'Water Stewardship',
      impactLabel: '~45 L freshwater saved',
      description: 'Turn off water while lathering to conserve both treated water and heating energy.',
    },
    {
      id: 'slot2-step3',
      title: 'Save kitchen rinse water for your plants',
      category: 'Water Stewardship',
      impactLabel: '~5 L greywater reused',
      description: 'Catch cold tap warm-up or vegetable wash water in a bowl for potted greens.',
    },
    {
      id: 'slot2-step4',
      title: 'Run dishwasher or laundry only at full load',
      category: 'Water Stewardship',
      impactLabel: '~35 L cycle saved',
      description: 'Wait until you have a full load and select the Eco mode before starting.',
    },
    {
      id: 'slot2-step5',
      title: 'Inspect faucets & toilet tank for silent drips',
      category: 'Water Stewardship',
      impactLabel: 'Zero hidden leaks',
      description: 'Check every tap and valve around your home to catch slow water loss early.',
    },
  ],
  [
    {
      id: 'slot3-step1',
      title: 'Switch off unused lights & idle power strips',
      category: 'Energy Saving',
      impactLabel: '~0.7 kWh conserved',
      description: 'Power down unoccupied rooms and cut phantom standby draw before leaving or sleeping.',
    },
    {
      id: 'slot3-step2',
      title: 'Air-dry laundry instead of using a tumble dryer',
      category: 'Energy Saving',
      impactLabel: '~2.5 kWh conserved',
      description: 'Hang washed clothes on a drying rack or sunny balcony line today.',
    },
    {
      id: 'slot3-step3',
      title: 'Unplug fully charged devices & idle chargers',
      category: 'Energy Saving',
      impactLabel: '~0.3 kWh conserved',
      description: 'Disconnect laptop bricks and phone chargers once batteries reach full charge.',
    },
    {
      id: 'slot3-step4',
      title: 'Cook with fitted pot lids to retain heat',
      category: 'Energy Saving',
      impactLabel: '~25% stove energy saved',
      description: 'Cover simmering pans and boil only the exact cup measure of water you need.',
    },
    {
      id: 'slot3-step5',
      title: 'Shift heavy appliances to off-peak hours',
      category: 'Energy Saving',
      impactLabel: 'Cleaner grid demand',
      description: 'Run high-draw washing or dishwashing during midday solar or late off-peak hours.',
    },
  ],
  [
    {
      id: 'slot4-step1',
      title: 'Rinse & sort household recyclables cleanly',
      category: 'Circular Waste',
      impactLabel: '~1.2 kg diverted',
      description: 'Wash food residue from cans, jars, and rigid tubs so nothing spoils the recycling stream.',
    },
    {
      id: 'slot4-step2',
      title: 'Zero-waste leftover meal transformation',
      category: 'Circular Waste',
      impactLabel: '~0.9 kg CO₂e saved',
      description: 'Combine fridge leftovers or imperfect veggies into tonight’s meal with zero food thrown out.',
    },
    {
      id: 'slot4-step3',
      title: 'Compost kitchen peels & coffee grounds',
      category: 'Circular Waste',
      impactLabel: 'Methane avoided',
      description: 'Divert organic food scraps into compost or green waste rather than residual trash.',
    },
    {
      id: 'slot4-step4',
      title: 'Choose one plant-forward meal today',
      category: 'Circular Waste',
      impactLabel: '~1.8 kg CO₂e saved',
      description: 'Swap one high-footprint meal for legumes, grains, and seasonal vegetables.',
    },
    {
      id: 'slot4-step5',
      title: 'Repair, mend, or repurpose one household item',
      category: 'Circular Waste',
      impactLabel: 'Lifespan extended',
      description: 'Sew a loose button, glue a loose handle, or repurpose a glass jar for pantry storage.',
    },
  ],
  [
    {
      id: 'slot5-step1',
      title: 'Walk, cycle, or use transit for a short trip',
      category: 'Clean Mobility',
      impactLabel: '~2.4 kg CO₂ avoided',
      description: 'Leave car keys on the hook for any errand under 5 kilometers today.',
    },
    {
      id: 'slot5-step2',
      title: 'Plant or nurture a native plant or street tree',
      category: 'Biodiversity',
      impactLabel: 'Living canopy care',
      description: 'Water a neighborhood sapling, tend balcony herbs, or plant pollinator seeds.',
    },
    {
      id: 'slot5-step3',
      title: 'Pick up 3 pieces of litter on your daily walk',
      category: 'Biodiversity',
      impactLabel: 'Cleaner watershed',
      description: 'Safely bin stray plastic wrappers or cans before wind carries them into storm drains.',
    },
    {
      id: 'slot5-step4',
      title: 'Go paperless on one recurring bill or note',
      category: 'Forest Care',
      impactLabel: 'Pulp & transport saved',
      description: 'Switch one paper statement to digital or reuse scrap paper for today’s to-do list.',
    },
    {
      id: 'slot5-step5',
      title: 'Check your city in ECO AI & share one insight',
      category: 'Climate Action',
      impactLabel: 'Community awareness',
      description: 'Inspect your local AQI percentage with ECO AI and share one clean-air action with a friend.',
    },
  ],
];

export const DAILY_CHALLENGES: EcoChallenge[] = CHALLENGE_LOOPS.map((slot) => slot[0]);

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  {
    id: 'first-spark',
    title: 'First Spark',
    requirementCount: 1,
    description: 'Logged your first verified sustainability action.',
  },
  {
    id: 'guardian-three',
    title: 'Emerald Steward',
    requirementCount: 3,
    description: 'Completed 3 rotating eco challenges.',
  },
  {
    id: 'sanctuary-keeper',
    title: 'Loop Pioneer',
    requirementCount: 5,
    description: 'Completed a full 5-card challenge cycle.',
  },
  {
    id: 'planet-illuminator',
    title: 'Planet Illuminator',
    requirementCount: 10,
    description: 'Completed 10 cumulative rotating challenges.',
  },
];

// Structured local storage adapter ready for future account-based cloud synchronization
const STORAGE_KEY = 'eco_lumen_challenges_v2';

export const ChallengeStorageAdapter = {
  load(): ChallengeProgressState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          version: 1,
          userId: null,
          completedIds: [],
          slotSteps: [0, 0, 0, 0, 0],
          streakDays: 0,
          lastCompletedDate: null,
          totalCompletedAllTime: 0,
        };
      }
      const parsed = JSON.parse(raw) as Partial<ChallengeProgressState>;
      const rawSteps = Array.isArray(parsed.slotSteps) ? parsed.slotSteps : [0, 0, 0, 0, 0];
      const slotSteps = Array.from({ length: 5 }, (_, idx) => {
        const val = rawSteps[idx];
        return typeof val === 'number' && val >= 0 ? val % 5 : 0;
      });
      return {
        version: 1,
        userId: typeof parsed.userId === 'string' ? parsed.userId : null,
        completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
        slotSteps,
        streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
        lastCompletedDate: typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : null,
        totalCompletedAllTime:
          typeof parsed.totalCompletedAllTime === 'number' ? parsed.totalCompletedAllTime : 0,
      };
    } catch {
      return {
        version: 1,
        userId: null,
        completedIds: [],
        slotSteps: [0, 0, 0, 0, 0],
        streakDays: 0,
        lastCompletedDate: null,
        totalCompletedAllTime: 0,
      };
    }
  },
  save(state: ChallengeProgressState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  },
};
