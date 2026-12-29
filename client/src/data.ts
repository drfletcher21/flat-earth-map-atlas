export type Shape = "disc" | "square" | "bowl" | "torus";
export interface Model {
  id: string; name: string; era: string; year: number; group: "Ancient cosmology" | "19th–20th century" | "Modern variants";
  origin: string; geography: string; center: string; edge: string; sunMoon: string; seasons: string;
  claimed: string; problems: string; shape: Shape; centerLabel: string; edgeLabel: string;
  dome: boolean; ice: boolean; sunScale: number; accent: string;
  sources: { label: string; url: string }[];
}
const S = (label: string, url: string) => ({ label, url });
export const MODELS: Model[] = [
{
 id:"babylonian", name:"Babylonian Map of the World (Imago Mundi)", era:"6th c. BCE tablet (possibly copied from 9th–8th c.)", year:-600, group:"Ancient cosmology",
 origin:"Clay tablet from Sippar, Mesopotamia, now British Museum ME 92687. The oldest surviving schematic world map.",
 geography:"A circular land disc: Euphrates running north–south through the middle, Babylon near the centre, Assyria, Urartu, Elam and other regions around it, triangular 'distant regions' beyond the ocean ring.",
 center:"Babylon, on the Euphrates", edge:"The marratu — the 'Bitter River', a salt-ocean ring enclosing the known world",
 sunMoon:"In wider Babylonian cosmology, solid domed heavens in layers above the disc, gods governing sun, moon and stars; the tablet itself is geography/cosmology, not a celestial mechanism.",
 seasons:"Calendar and omens tracked by priest-astronomers; no spotlight-sun mechanism on the tablet.",
 claimed:"Historical claim: this is how the world was ordered — centre, river, encircling ocean, remote lands beyond. It is evidence of ancient worldview, not a modern measurement claim.",
 problems:"Check: it is a schematic/cosmological diagram, not a surveyed chart — coastlines and distances are not to scale, and later astronomy/geodesy replaced the disc cosmology.",
 shape:"disc", centerLabel:"BABYLON", edgeLabel:"BITTER RIVER · OCEAN RING", dome:true, ice:false, sunScale:1, accent:"#d4a94e",
 sources:[S("Babylonian Map of the World — Wikipedia","https://en.wikipedia.org/wiki/Babylonian_Map_of_the_World"), S("The Babylonian Map on a clay tablet","http://theprehistoria.com/story/babylonian-map-of-the-world-cuneiform-tablet-ancient-cartography")]
},
{
 id:"egyptian", name:"Ancient Egyptian — Nut over Geb", era:"c. 2400 BCE onward (Pyramid Texts)", year:-2400, group:"Ancient cosmology",
 origin:"Egyptian religious cosmography in Pyramid Texts, Coffin Texts and tomb art.",
 geography:"Flat land (the god Geb) bordered by mountains and the primordial ocean Nun; the Nile at the centre of the inhabited world.",
 center:"The Nile valley", edge:"Nun, the encircling primordial waters / mountain rim",
 sunMoon:"The sky-goddess Nut arches over Geb, her starry body the vault of heaven, held up by Shu (air). Ra sails across the sky by day in a boat and through the underworld (Duat) at night.",
 seasons:"Flood season of the Nile and Ra's daily voyage structure the year; heliacal rising of Sirius marked the flood.",
 claimed:"Historical claim: a level earth under an arched, star-covered sky — a theological picture of order (ma'at) against chaos (Nun).",
 problems:"Check: religious cosmography, not cartography; Egyptian astronomy was sophisticated observationally, and the spherical Earth was established in later Greek/Egyptian (Alexandrian) astronomy.",
 shape:"disc", centerLabel:"THE NILE", edgeLabel:"NUN · PRIMORDIAL OCEAN", dome:true, ice:false, sunScale:1.1, accent:"#e0b45c",
 sources:[S("Flat Earth history — encyclopedia survey","https://encyclopedia.thefreedictionary.com/Flat+Earth"), S("History of flat Earth beliefs","https://deconreality.com/the-history-of-flat-earth-beliefs-mythological-origins-and-early-philosophical-models/")]
},
{
 id:"vedic", name:"Vedic / Hindu — Meru & the dvipas", era:"c. 1500–500 BCE texts, later Puranas", year:-1000, group:"Ancient cosmology",
 origin:"Rigveda and later Puranic/Jain/Buddhist cosmologies of South Asia.",
 geography:"Earth (Prithvi/Bhumi) as a disc or stack of discs, divided into continents (dvipa) ringed by oceans — of salt water, milk, and more in later texts — around a great central mountain, Meru.",
 center:"Mount Meru, axis of the world", edge:"Concentric ocean rings and outer lands",
 sunMoon:"Dyaus (heaven) and Prithvi compared to wheels on an axle, and also to bowls — yielding flat and concave readings in different texts. Sun and moon circle Meru.",
 seasons:"Sun's circuit around Meru at varying distance/height explains day length and seasons in Puranic accounts.",
 claimed:"Historical claim: a centred, ordered cosmos with Meru as axis — sacred geography.",
 problems:"Check: by about the 5th century CE, siddhanta astronomy (e.g. Aryabhata) assumed a spherical Earth for quantitative calendar astronomy; the Meru disc remained religious cosmology.",
 shape:"disc", centerLabel:"MOUNT MERU", edgeLabel:"OCEAN RINGS · DVIPAS", dome:true, ice:false, sunScale:1, accent:"#c98a4b",
 sources:[S("Flat Earth history — encyclopedia survey","https://encyclopedia.thefreedictionary.com/Flat+Earth"), S("Flat Earth Paper — history across cultures","https://flatearthpaper.com/")]
},
{
 id:"chinese", name:"Chinese Gai Tian — round heaven, square earth", era:"c. 1000 BCE – 17th c. CE", year:-800, group:"Ancient cosmology",
 origin:"Gai tian ('canopy heaven') teaching in ancient China; later Hun tian and Xuan ye variants.",
 geography:"Earth flat and square (sometimes slightly bulging), heaven round like an umbrella/canopy or overturned plate above it.",
 center:"The central plain / pole star axis", edge:"Four seas at the square's edges, pillars in some accounts",
 sunMoon:"Heaven rotates around the pole star carrying sun, moon and stars; Zhang Heng's egg model made heaven a sphere with Earth as yolk at centre — still a flat earth inside.",
 seasons:"Sun's changing path/height on the rotating canopy gives seasons and day length.",
 claimed:"Historical claim: square earth under round heaven — a durable framework for Chinese astronomy for over a millennium.",
 problems:"Check: the framework persisted until Jesuit-introduced European astronomy in the 17th century; it could not match eclipse prediction and planetary motion as well as spherical models.",
 shape:"square", centerLabel:"CENTRAL PLAIN", edgeLabel:"FOUR SEAS", dome:true, ice:false, sunScale:1, accent:"#b85450",
 sources:[S("Flat Earth history — encyclopedia survey","https://encyclopedia.thefreedictionary.com/Flat+Earth"), S("Flat Earth Paper — history across cultures","https://flatearthpaper.com/")]
},
{
 id:"norse", name:"Norse — Midgard & the world serpent", era:"Oral tradition, written 13th c. CE (Eddas)", year:1000, group:"Ancient cosmology",
 origin:"Norse/Germanic mythology preserved in Poetic and Prose Edda (Gylfaginning).",
 geography:"Midgard, the middle enclosure where humans live, ringed by a vast impassable ocean; lands of giants beyond, Yggdrasil the world tree at the axis.",
 center:"Yggdrasil, the world tree / axis mundi", edge:"World-encircling ocean where Jörmungandr, the serpent, coils",
 sunMoon:"Sun and moon chased across the sky by wolves in myth; stars set in the vault made from the giant Ymir's skull.",
 seasons:"Seasonal cycle framed mythically; practical Norse navigation used sun compasses and landmarks.",
 claimed:"Historical claim: an enclosed middle world ringed by sea and serpent — cosmology as story and moral geography.",
 problems:"Check: later Norse text Konungs skuggsjá already explains Earth as a sphere; the Midgard picture is mythology, not a navigational chart.",
 shape:"disc", centerLabel:"YGGDRASIL", edgeLabel:"JÖRMUNGANDR · THE SEA", dome:true, ice:true, sunScale:1, accent:"#7fa8c9",
 sources:[S("Flat Earth history — encyclopedia survey","https://encyclopedia.thefreedictionary.com/Flat+Earth"), S("Flat Earth Paper — history across cultures","https://flatearthpaper.com/")]
},
{
 id:"rowbotham", name:"Rowbotham — Zetetic Astronomy", era:"1849 pamphlet · book 1865 · 3rd ed. 1881", year:1865, group:"19th–20th century",
 origin:"Samuel Birley Rowbotham, writing as 'Parallax', England. Credited with the modern revival of flat Earth belief.",
 geography:"Flat disc centred on the North Pole, continents fanned around it, bounded at the southern perimeter by a wall of ice (Antarctica reimagined as rim).",
 center:"North Pole", edge:"Southern ice wall",
 sunMoon:"Sun and Moon small and near — about 3,000 miles above the disc (figures vary by edition), stars a few thousand miles up; sunset explained by perspective. Moon held to shine by its own light.",
 seasons:"Sun circles above the disc, its path radius shifting between tropics through the year — closer to centre in northern summer, wider in northern winter.",
 claimed:"Claimed evidence: Bedford Level canal sightings (1838) said to show no curvature; lighthouses and ships visible 'too far'; water finding its level; zetetic 'do your own research' method.",
 problems:"Check: Alfred Russel Wallace's 1870 Bedford retrial, sighting higher to reduce refraction, measured curvature consistent with a sphere. Near-surface refraction bends low sightlines over water, returning hidden objects to view.",
 shape:"disc", centerLabel:"NORTH POLE", edgeLabel:"ICE WALL", dome:false, ice:true, sunScale:1, accent:"#7fd4e8",
 sources:[S("Samuel Rowbotham — Wikipedia","https://en.wikipedia.org/wiki/Samuel_Rowbotham"), S("Zetetic Astronomy — Wikipedia","https://en.wikipedia.org/wiki/Zetetic_Astronomy:_The_Earth_not_a_Globe"), S("Bedford Level experiment — Wikipedia","https://en.wikipedia.org/wiki/Bedford_Level_experiment")]
},
{
 id:"gleason", name:"Gleason's New Standard Map of the World", era:"1892 · US Patent 497,917 (1893)", year:1892, group:"19th–20th century",
 origin:"Alexander Gleason of Buffalo, New York; printed by Buffalo Electrotype & Engraving Co. Sheet credits 'the projection of J. S. Christopher, Modern College, Blackheath'.",
 geography:"North-polar azimuthal equidistant layout: North Pole centre, meridians as straight spokes, latitude circles evenly spaced, South Pole spread around the entire rim. Hours run around the rim — it is a longitude/time calculator.",
 center:"North Pole", edge:"90°S spread around the rim (Antarctica as ring)",
 sunMoon:"The sheet itself is a time chart: swinging arms read longitude and sun time. Gleason's 1893 book argued Earth is not a globe; the map is now the most-shared 'flat Earth map'.",
 seasons:"Read off sun longitude against the hour dial; seasons follow the sun's circling path in the wider model.",
 claimed:"Claimed: 'scientifically and practically correct; as it is' — often shared today as proof a patent endorsed a flat Earth.",
 problems:"Check: the patent claims a time-chart device (dial, arms, joint), not Earth's shape; Gleason's own specification calls the map an 'extorsion [distortion] of the map from that of a globe'. Distances from the pole are true; east–west distances stretch hugely south of the equator.",
 shape:"disc", centerLabel:"NORTH POLE", edgeLabel:"RIM · 90°S / ICE RING", dome:false, ice:true, sunScale:1, accent:"#d4a94e",
 sources:[S("Gleason's 1892 map explained","https://3maps.earth/guides/gleason-1892-flat-earth-map/"), S("Gleason map 1892 — FlatAtlas","https://flatatlas.app/maps/gleason-map-1892")]
},
{
 id:"ferguson", name:"Orlando Ferguson — Square & Stationary Earth", era:"1893, Hot Springs, South Dakota", year:1893, group:"19th–20th century",
 origin:"Orlando Ferguson, self-styled 'Prof.', lithographed by Louis H. Everts & Co., Philadelphia; copy at Library of Congress.",
 geography:"A thick square slab; inside it a round basin (described as an inverse toroid / donut-mould) holding a polar world map — convex northern hemisphere in the middle, concave southern lands around it, jagged Antarctic ice at the rim. An angel stands at each of the four corners (Rev. 7:1).",
 center:"North Pole, atop the central mound", edge:"Square slab corners + Antarctic ice rim of the basin",
 sunMoon:"Sun and Moon as lamps on arc-shaped arms rooted at the North Pole, rotating over the basin; a third rayed light between them.",
 seasons:"Lamps circling on their arms over the basin give day/night; seasonal shift by arm reach in his pamphlet's account.",
 claimed:"Claimed: 'Four Hundred Passages in the Bible that Condemn the Globe Theory… This Map is the Bible Map of the World', plus a 92-page pamphlet said to teach foretelling eclipses.",
 problems:"Check: the basin geometry inherits the polar projection's southern-distance stretching, and the square slab/angels are scriptural literalism, not survey results. Originals are rare — LOC, Leventhal, Pioneer Museum hold copies.",
 shape:"square", centerLabel:"NORTH POLE", edgeLabel:"FOUR CORNERS · ICE RIM", dome:false, ice:true, sunScale:0.85, accent:"#c9a86a",
 sources:[S("Orlando Ferguson — Wikipedia","https://en.wikipedia.org/wiki/Orlando_Ferguson"), S("Atlas Obscura — Square and Stationary Earth","https://www.atlasobscura.com/articles/a-19thcentury-map-of-our-square-and-stationary-earth"), S("Boston Rare Maps — Ferguson map","https://bostonraremaps.com/inventory/the-square-and-stationary-earth/")]
},
{
 id:"voliva", name:"Wilbur Glenn Voliva — Zion's dome world", era:"1915–1942, Zion, Illinois", year:1922, group:"19th–20th century",
 origin:"Wilbur Glenn Voliva, overseer of Zion and head of the Christian Catholic Apostolic Church; taught in Zion schools, broadcast on WCBD radio.",
 geography:"Flat plane/disc surrounded by a wall of ice to keep mariners from tumbling off; North Pole centre in his published map.",
 center:"North Pole", edge:"Ice wall, where the dome comes down to rest",
 sunMoon:"Sky a vast solid dome; sun, moon and stars hung from it 'like chandeliers'. Sun a small body — reported 27–40 miles across, about 3,000 miles up; moon similar, shining by its own light, moving in much the same orbit.",
 seasons:"Sun's circuit under the dome, shifting radius through the year.",
 claimed:"Claimed evidence: a photograph of a 12-mile Lake Winnebago shoreline taken 3 feet above water; a standing $5,000 offer to anyone proving Earth a globe — under his conditions.",
 problems:"Check: low sightlines over water are refraction-dominated (see Bedford); the $5,000 conditions required not assuming sphericity, and no payout followed circumnavigation flights he dismissed as circling the pole.",
 shape:"disc", centerLabel:"NORTH POLE", edgeLabel:"ICE WALL · DOME FOOT", dome:true, ice:true, sunScale:0.9, accent:"#a8c686",
 sources:[S("Modern flat Earth beliefs — Wikipedia","https://en.wikipedia.org/wiki/Modern_flat_Earth_societies"), S("1922 newspaper report of Voliva's dimensions","https://historicnewspapers.sc.edu/lccn/sn84026925/1922-02-03/ed-1/seq-4/ocr/")]
},
{
 id:"koreshan", name:"Koreshan Cellular Cosmogony — concave Earth", era:"1869 vision · book 1898/1905", year:1898, group:"19th–20th century",
 origin:"Cyrus Reed Teed ('Koresh'), founder of Koreshan Unity, later at Estero, Florida; with geodesist Ulysses G. Morrow.",
 geography:"Not flat but inverted: we live on the inside of a hollow concave sphere ('cell') about 8,000 miles in diameter, shell ~100 miles thick in 17 layers; outside is void.",
 center:"A central 'stellar nucleus' — invisible electromagnetic sun at the cell's centre", edge:"The concave shell itself; no rim to fall from",
 sunMoon:"Visible sun and moon are reflections of the central battery; stars reflect off seven mercurial discs near the centre. Heavens rotate inside; Earth is motionless; people held to inner surface by centrifugal force.",
 seasons:"Motion of the central nucleus/reflections through the year.",
 claimed:"Claimed evidence: the 1897 Koreshan Geodetic Survey at Naples, Florida — the 'Rectilineator' straight-line apparatus said to show the surface curving up (concave) at 8 inches per mile.",
 problems:"Check: the survey's straightness assumptions and refraction were not controlled to modern geodetic standards; geodesy, satellite orbits and spaceflight all fit the convex sphere, and the commune declined after Teed's death in 1908.",
 shape:"bowl", centerLabel:"CENTRAL SUN (REFLECTED)", edgeLabel:"CONCAVE SHELL", dome:true, ice:false, sunScale:0.6, accent:"#9b8ec4",
 sources:[S("Florida Memory — Koreshan Unity origins","https://floridamemory.com/learn/exhibits/koreshan/origins/"), S("Koreshanity — Wikipedia","https://en.wikipedia.org/wiki/Koreshanity"), S("Cyrus Teed — Wikipedia","https://en.wikipedia.org/wiki/Cyrus_Teed")]
},
{
 id:"unflag", name:"UN emblem — polar projection (co-opted)", era:"Emblem 1946 · flag 1947", year:1946, group:"Modern variants",
 origin:"Designed 1945 for the San Francisco conference (Oliver Lundquist's team, Donal McLaughlin credited); General Assembly approved emblem 7 Dec 1946, flag 20 Oct 1947.",
 geography:"Azimuthal equidistant projection centred on the North Pole, extending to 60°S, five concentric circles, olive wreath. Antarctica is omitted, not drawn as a wall.",
 center:"North Pole — deliberately no nation at the centre", edge:"60°S latitude circle (map stops there)",
 sunMoon:"No celestial mechanism: it is a symbol. Flat Earth writers cite the resemblance to the disc model as evidence; the UN's own description is a projection choice for equal placement of nations.",
 seasons:"None — emblem, not a model.",
 claimed:"Claimed (by others): 'even the UN uses the flat Earth map'.",
 problems:"Check: the UN research guide describes it plainly as an azimuthal equidistant projection of a globe; a projection is a way of drawing a sphere flat, and this one cuts off before Antarctica.",
 shape:"disc", centerLabel:"NORTH POLE", edgeLabel:"60°S · MAP EDGE", dome:false, ice:false, sunScale:1, accent:"#7fb3d9",
 sources:[S("UN Dag Hammarskjöld Library — emblem & flag","https://research.un.org/en/maps/flags"), S("Flag of the United Nations — Wikipedia","https://en.wikipedia.org/wiki/UN_flag")]
},
{
 id:"modern-icewall", name:"Modern ice-wall disc (monopole)", era:"1956 Flat Earth Society → 2010s revival", year:2015, group:"Modern variants",
 origin:"Charles K. Johnson's Flat Earth Society, then internet-era revival; standard model in society FAQ/wiki.",
 geography:"Disc, North Pole centre, continents fanning out on the Gleason/azimuthal layout, Antarctica as a ~150-foot ice wall ring holding oceans in. Variants: infinite plane beyond the wall, or disc accelerating upward (universal acceleration) instead of gravity.",
 center:"North Pole", edge:"Antarctic ice wall (~125,700 km around on a 40,000 km disc)",
 sunMoon:"Sun and Moon each ~32 miles across, circling ~3,000 miles above the disc as spotlights; stars in a layer above (~3,100 miles in FAQ). Day/night = spotlight pool; sunset by perspective/light-bending in some variants.",
 seasons:"Sun's circling radius migrates between the tropics: tight circle (northern summer) to wide circle over southern lands (northern winter).",
 claimed:"Claimed evidence: horizon looks flat, water level, Bedford-style sightings, Antarctic Treaty read as guarding the rim, UN/Gleason map resemblance.",
 problems:"Check: southern distances/flights stretch 2–2.4× (Sydney–Santiago 25,660 km on map vs 11,340 km globe, flown in ~12.5 h); no southern midnight sun is possible, yet Dec 2024 expedition livestreamed 24-hour Antarctic sun; gravity on a disc would pull toward centre, not 'down' everywhere.",
 shape:"disc", centerLabel:"NORTH POLE", edgeLabel:"ICE WALL · ANTARCTICA RING", dome:false, ice:true, sunScale:1, accent:"#7fd4e8",
 sources:[S("Flat Earth Wiki FAQ","https://wiki.tfes.org/index.php?title=FAQ&oldid=240"), S("Modern flat Earth beliefs — Wikipedia","https://en.wikipedia.org/wiki/Modern_flat_Earth_societies"), S("Southern flights on the flat map","https://flatatlas.app/guide/flat-earth-flights-southern-hemisphere"), S("The Final Experiment, Antarctica 2024","https://en.wikipedia.org/wiki/The_Final_Experiment_(expedition)")]
},
{
 id:"firmament", name:"Dome / firmament variant", era:"Biblical cosmology → modern 'enclosed world'", year:2018, group:"Modern variants",
 origin:"Reading of Genesis 1:6–8 (raqia, 'firmament') combined with the disc; popularised in enclosed-world videos and conferences.",
 geography:"Stationary plane/disc sealed inside a hemispherical dome — a 'snow globe' — so atmosphere has a container and nothing falls off the edge; ice wall where dome meets earth.",
 center:"North Pole / centre of the plane", edge:"Dome foundation at the ice rim",
 sunMoon:"Sun, moon and stars inside the dome, small and local, wheeling overhead like lamps; stars fixed to or projected on the rotating dome.",
 seasons:"Sun's path radius inside the dome shifts through the year.",
 claimed:"Claimed evidence: gas pressure needs a container; scripture's firmament and 'waters above'; rocket/dome anecdotes.",
 problems:"Check: Hebrew scholars generally read raqia as 'expanse', not solid vault; atmosphere is held by gravity with pressure falling with altitude (measured); satellites, GPS and spaceflight operate above any proposed dome height.",
 shape:"disc", centerLabel:"NORTH POLE", edgeLabel:"DOME FOUNDATION", dome:true, ice:true, sunScale:0.9, accent:"#8ecae6",
 sources:[S("Flat Earth & the firmament — models and tests","https://drsamonline.github.io/LARGE_GLOBE/flat-earth.html"), S("The ice wall in the model (proponent site)","https://flatearther.world/ice-wall/index.html")]
},
{
 id:"bipolar", name:"Bipolar / two-pole map", era:"Forum-era variant, revived after 2024", year:2020, group:"Modern variants",
 origin:"Flat Earth forum cartography (dual azimuthal layout); reached for when the monopole disc is pressed on southern phenomena.",
 geography:"Both poles laid out on one plane — e.g. azimuthal projection centred on the equator/0° longitude, or dual-pole layout where Antarctica is a continent again and a separate ice wall may still ring the whole.",
 center:"Equator / between the two poles (varies)", edge:"Outer rim beyond both poles (varies by drawing)",
 sunMoon:"Two celestial poles: one star set rotating over the North Pole, another over the South Pole; sun path must serve both — no single agreed mechanism.",
 seasons:"Attempts to allow a southern midnight sun and southern seasons, at the cost of rearranging continents/oceans.",
 claimed:"Claimed: fixes Antarctica-as-continent, southern star rotation and 24-hour southern sun while keeping a plane.",
 problems:"Check: critics note no complete bipolar map matches all measured distances at once, and no worked sun path reproduces seasons, time zones and polar day together; it abandons the monopole map's simplicity.",
 shape:"disc", centerLabel:"EQUATOR CENTRE", edgeLabel:"OUTER RIM", dome:false, ice:true, sunScale:1, accent:"#e0a458",
 sources:[S("Flat Earth — models compared","https://obscuripedia.org/wiki/Flat_Earth"), S("Five flat Earth models compared","https://creationtoday.org/why-christians-should-reject-flat-earth-theories/")]
},
{
 id:"toroidal", name:"Toroidal (donut) Earth — fringe geometry", era:"2008 forum post · spread 2012", year:2012, group:"Modern variants",
 origin:"Flat Earth forum user Varuag's thought experiment, widely shared (9GAG etc.); possibly satirical in intent.",
 geography:"Earth as a torus (ring donut); we live on its surface and never see the central hole because light supposedly bends/fades and bounces off the atmosphere, curving our view flat.",
 center:"The hole — hidden by bent light, in the claim", edge:"No edge; inner and outer equators, pole rings top and bottom",
 sunMoon:"No worked celestial mechanism in the original post; later toroidal-planet physics (Sandberg et al.) models a spinning ring world with very different gravity, seasons and day length.",
 seasons:"On a real toroidal planet: double seasons near the hole, ~2 h 50 m day in one published estimate — nothing like observed.",
 claimed:"Claimed: bent/fading light hides the hole and far side of the ring.",
 problems:"Check: atmospheric refraction lifts horizon objects by ~34 arcminutes, not enough to hide a planetary hole; eclipse shadows are round; space imagery shows an oblate spheroid. A toroidal planet is not forbidden by physics — it just is not this planet.",
 shape:"torus", centerLabel:"THE HOLE", edgeLabel:"INNER / OUTER EQUATOR", dome:false, ice:false, sunScale:1.2, accent:"#d98cb3",
 sources:[S("Donut Earth — BBC Sky at Night Magazine","https://www.skyatnightmagazine.com/space-science/donut-earth"), S("Doughnut-shaped Earth? Theory examined","https://www.thinkinghumanity.com/2022/01/flat-earth-society-member-rebels-and-says-earth-is-not-flat-but-shaped-like-doughnut.html")]
},
];

export interface City { name: string; lat: number; lon: number; }
export const CITIES: City[] = [
 {name:"Winona, MN",lat:44.05,lon:-91.64},{name:"New York",lat:40.71,lon:-74.01},{name:"London",lat:51.51,lon:-0.13},
 {name:"Sydney",lat:-33.87,lon:151.21},{name:"Santiago",lat:-33.45,lon:-70.67},{name:"Auckland",lat:-36.85,lon:174.76},
 {name:"Johannesburg",lat:-26.20,lon:28.05},{name:"Perth",lat:-31.95,lon:115.86},{name:"São Paulo",lat:-23.55,lon:-46.63},
 {name:"Tokyo",lat:35.68,lon:139.69},{name:"Los Angeles",lat:34.05,lon:-118.24},{name:"Cape Town",lat:-33.92,lon:18.42},
 {name:"Buenos Aires",lat:-34.60,lon:-58.38},{name:"Reykjavík",lat:64.15,lon:-21.94},{name:"Singapore",lat:1.35,lon:103.82},
 {name:"Anchorage",lat:61.22,lon:-149.90},
];

export const CLAIMS = [
 { claim:"Water always finds its level, so oceans can't curve.", check:"Level means perpendicular to gravity; on a sphere 'level' surfaces are curved (equipotential). Surveying and geodesy measure this daily.", url:"https://en.wikipedia.org/wiki/Bedford_Level_experiment", label:"Bedford Level experiment" },
 { claim:"Bedford Level proved no curvature in 1838.", check:"Wallace's 1870 retrial, sighting 13 ft up with a mid marker, measured curvature; low sightlines over water bend by refraction.", url:"https://en.wikipedia.org/wiki/Bedford_Level_experiment", label:"Bedford Level experiment" },
 { claim:"Gleason's map was patented, so government endorsed flat Earth.", check:"Patent 497,917 claims a time-chart device; Gleason called the map a distortion 'from that of a globe'.", url:"https://3maps.earth/guides/gleason-1892-flat-earth-map/", label:"Gleason map explained" },
 { claim:"The UN flag uses the flat Earth map.", check:"UN describes an azimuthal equidistant projection centred on the North Pole to 60°S — a globe drawn flat, Antarctica omitted.", url:"https://research.un.org/en/maps/flags", label:"UN emblem guide" },
 { claim:"Antarctica is an ice wall guarded by treaty.", check:"Antarctica is a continent crossed, mapped and flown over; tourists and expeditions go yearly. Dec 2024 party livestreamed the 24-hour sun there.", url:"https://en.wikipedia.org/wiki/The_Final_Experiment_(expedition)", label:"Final Experiment 2024" },
 { claim:"Southern flights are faked / winds explain times.", check:"Sydney–Santiago: 25,660 km on monopole map vs 11,340 km globe; scheduled ~12.5 h ≈ 910 km/h globe, ~2,050 km/h map.", url:"https://flatatlas.app/guide/flat-earth-flights-southern-hemisphere", label:"Southern flights compared" },
 { claim:"Sun is 32 miles wide, 3,000 miles up, a spotlight.", check:"That is the society FAQ figure; a nearby sun would change angular size hugely through the day and light the whole disc — filtered solar photos show constant size.", url:"https://wiki.tfes.org/index.php?title=FAQ&oldid=240", label:"Flat Earth Wiki FAQ" },
 { claim:"No southern midnight sun exists.", check:"Observed every Antarctic summer; agreed in advance as decisive, then livestreamed for days in Dec 2024.", url:"https://en.wikipedia.org/wiki/The_Final_Experiment_(expedition)", label:"Final Experiment 2024" },
 { claim:"Gravity is fake; disc accelerates up / density explains falling.", check:"Disc gravity would pull toward disc centre; measured g varies with latitude/altitude as a rotating oblate sphere predicts; orbits and GPS work on gravitation.", url:"https://drsamonline.github.io/LARGE_GLOBE/flat-earth.html", label:"Models and tests survey" },
 { claim:"Firmament is a solid dome holding waters above.", check:"Raqia is generally read by Hebrew scholars as 'expanse'; air pressure falls with altitude without a container, held by gravity.", url:"https://drsamonline.github.io/LARGE_GLOBE/flat-earth.html", label:"Firmament survey" },
];

export interface AncientWorld {
  id: string; name: string; date: string; original: string; shows: string;
  otherWorlds: string; artifactVsLore: string; scene: string; accent: string;
  modelId?: string; sources: { label: string; url: string }[];
}
export const ANCIENT: AncientWorld[] = [
{ id:"aw-babylonian", name:"Babylonian Map of the World (Imago Mundi)", date:"c. 700–500 BCE (copied from an older original)", original:"Clay tablet BM 92687, British Museum, London — excavated at Sippar in 1881–82", shows:"The oldest known world map: a circular land disc with Babylon on the Euphrates, Assyria, Elam (Susa) and Urartu placed around it, ringed by the 'Bitter River' — the salt ocean. Beyond the ocean, seven or eight triangular regions (nagû, 'region/island') point outward.", otherWorlds:"The triangles are the other worlds: distant regions where, the cuneiform text says, strange beasts and great heroes lived, one 'where Shamash [the sun] is not seen', another a bird cannot finish flying across.", artifactVsLore:"Historical artifact: a real schematic/cosmological diagram, not a surveyed chart. Later lore reads the triangles as hidden continents; scholars read them as mythic distant lands at the edge of the known.", scene:"triangles", accent:"#d4a94e", modelId:"babylonian", sources:[S("Babylonian Map of the World — Wikipedia","https://en.wikipedia.org/wiki/Babylonian_Map_of_the_World"), S("Babylonian Map — Britannica","https://www.britannica.com/topic/Babylonian-Map-of-the-World"), S("Babylonian Map — World History Encyclopedia","https://www.worldhistory.org/image/526/babylonian-map-of-the-world/")] },
{ id:"aw-egyptian", name:"Egyptian Cosmology — Nut over Geb, the Duat below", date:"Pyramid Texts c. 2400 BCE onward; Greenfield Papyrus c. 950 BCE", original:"Tomb paintings, papyri and temple ceilings across Egypt; the Greenfield Papyrus is in the British Museum", shows:"The earth is Geb, a reclining god; over him arches Nut, the star-covered sky goddess, fingertips at one horizon and toes at the other, held up by Shu, the air. Around and beneath lies Nun, the primordial waters.", otherWorlds:"The Duat is the other world: the underworld Ra's solar barque sails through each night, past the serpent Apep, to be reborn from Nut at dawn. The dead travel the same road.", artifactVsLore:"Historical artifact: religious cosmography, drawn consistently for 3,000 years. It is theology in picture form, not cartography — but it is a complete world-model with an upper, middle and lower realm.", scene:"nut", accent:"#e0b45c", modelId:"egyptian", sources:[S("Egyptian cosmology — Obscuripedia","https://obscuripedia.org/wiki/Egyptian_cosmology"), S("Nut and the Milky Way — J. Astron. History & Heritage (arXiv)","https://arxiv.org/pdf/2404.01458")] },
{ id:"aw-vedic", name:"Vedic / Puranic — Mount Meru & the Seven Dvipas", date:"Rigveda c. 1500–500 BCE; Puranas compiled over later centuries", original:"Texts, not one map: Vishnu Purana, Bhagavata Purana, Markandeya Purana; Jain and Buddhist versions share the scheme", shows:"A flat circular earth-disc (Bhū-maṇḍala). At its centre stands golden Mount Meru, crowned by Brahma's city. Around it, seven ring-continents (dvipas) alternate with seven oceans — of salt water, sugarcane juice, wine, ghee, curd, milk and fresh water — each ring twice as wide as the one inside.", otherWorlds:"Beyond the last ocean: a land of gold, then the mountain Lokāloka — 'world and no-world' — dividing the lit world from outer darkness. Jambudvipa, the innermost continent, holds Bharata (India) in its south.", artifactVsLore:"Historical artifact: sacred geography preserved in texts and ritual (the sankalpa still locates the worshipper 'in Jambudvipa, in Bharata-varsha'). By c. 5th century CE, Indian mathematical astronomy used a spherical Earth; the Meru disc remained religious cosmology.", scene:"meru", accent:"#c98a4b", modelId:"vedic", sources:[S("Jambudvīpa — Wikipedia","https://en.wikipedia.org/wiki/Jambudv%C4%ABpa"), S("Hindu cosmology — Obscuripedia","https://obscuripedia.org/wiki/Hindu_cosmology")] },
{ id:"aw-chinese", name:"Chinese Gai Tian — Canopy Heaven, Square Earth", date:"Roots in Shang/Zhou; codified in the Zhoubi Suanjing (Han era)", original:"The Zhoubi Suanjing text; the round-heaven/square-earth motif survives in jade bi/cong, coins, altars and the Temple of Heaven", shows:"Heaven round like a chariot canopy (or umbrella) turning above a flat, square earth — 'tian yuan di fang'. Sun, moon and stars ride the canopy; the Zhoubi does real gnomon-shadow arithmetic and puts the sun some 80,000 li up.", otherWorlds:"The square's corners stick out beyond the round canopy — a problem Chinese thinkers themselves raised (Zengzi). Rival schools offered other worlds: hun tian (heaven a sphere, earth its yolk) and xuan ye (infinite empty space).", artifactVsLore:"Historical artifact: a mathematical cosmology, not just a picture — and it was displaced in official astronomy by hun tian, which predicted better. Later lore sometimes presents gaitian as 'the' Chinese view; it was one of three competing schools.", scene:"canopy", accent:"#b85450", modelId:"chinese", sources:[S("Gai tian — Obscuripedia","https://obscuripedia.org/wiki/Gai_tian"), S("Round Heaven, Square Earth — history of the motif","https://www.sightunpacked.com/blog/culture/round-heaven-square-earth/")] },
{ id:"aw-norse", name:"Norse — Yggdrasil & the Nine Worlds", date:"Oral tradition; written in the Poetic & Prose Eddas, 13th century CE", original:"Icelandic manuscripts (Codex Regius and others); no medieval Norse world map survives — the worlds are described in poems", shows:"Midgard, the middle enclosure where humans live, made from the giant Ymir's brows, ringed by ocean where the serpent Jörmungandr coils. Through everything grows Yggdrasil, the great ash, with three roots reaching to three wells.", otherWorlds:"The nine worlds hang in the tree: Asgard (Æsir), Vanaheim (Vanir), Alfheim (light elves), Midgard (humans), Jötunheim (giants), Svartalfheim/Niðavellir (dwarves), Niflheim (ice/dead), Muspelheim (fire) and Hel. No single eddic text lists all nine — the roster is a modern reconstruction from scattered mentions.", artifactVsLore:"Historical artifact: the poems and Snorri's prose. Later lore: the tidy nine-realm diagrams in modern books and games — beautiful, but assembled by modern readers, and the lists differ.", scene:"yggdrasil", accent:"#7fa8c9", modelId:"norse", sources:[S("Nine Worlds — Wikipedia","https://en.wikipedia.org/wiki/Nine_Worlds"), S("Norse Nine Worlds and Yggdrasil, with sources","https://mythmarsh.me/norse-nine-worlds/")] },
{ id:"aw-greek", name:"Greek Discs — Homer, Anaximander & Hecataeus", date:"Homer 8th c. BCE; Anaximander c. 550 BCE; Hecataeus c. 500 BCE", original:"No originals survive — maps on wood/bronze/papyrus are lost; known from later descriptions (Herodotus, Strabo, Diogenes Laertius)", shows:"Homer's world is a flat disc ringed by Oceanus, the encircling river (see the Shield of Achilles). Anaximander drew the first known world map: a circular inhabited world, Aegean near centre, on top of a short cylinder of earth. Hecataeus refined it with travellers' reports, Greece at the centre, ocean all around.", otherWorlds:"Beyond Oceanus lay Elysium and lands of perpetual darkness in the poetic tradition; the philosophers' ocean was a boundary of the known, not a wall. Within a century, Greek thinkers proposed a spherical Earth (Pythagoras' school), and Eratosthenes later measured it.", artifactVsLore:"Historical artifact: the texts describing the maps. Later lore: the familiar circular 'Anaximander map' images are modern reconstructions — educated inferences, not copies.", scene:"greek", accent:"#8ecae6", sources:[S("How Greek thinkers invented the world map","https://findings.oreate.ai/hub/how-ancient-greek-thinkers-invented-the-concept-of-the-world-map"), S("Maps of ancient Greece — history","https://historycollection.com/maps-of-ancient-greece-facts-history/")] },
{ id:"aw-to", name:"Medieval T-O Maps (Isidoran)", date:"7th–8th century CE onward; printed from 1472", original:"Manuscript copies in Isidore of Seville's Etymologiae and De natura rerum, in libraries across Europe", shows:"A circle (O) of encircling ocean, split by a T of waters — Mediterranean upright, Don (Tanais) and Nile as crossbar — into Asia (top half), Europe (lower left) and Africa (lower right). East, toward Paradise, is at the top; Jerusalem often at the centre; continents assigned to Noah's sons Shem, Japheth and Ham.", otherWorlds:"Paradise/Eden at the far eastern rim of Asia; in some versions a fourth, unknown southern land (the antipodes) across an impassable ocean. The T-O shows only the inhabited half — medieval scholars generally knew Earth was a sphere.", artifactVsLore:"Historical artifact: a teaching diagram, copied for a thousand years — a statement of order, not a navigation chart. Later lore reads it as proof medieval people thought Earth flat; the diagram is a schematic of the known quarter of a globe.", scene:"to", accent:"#c9a86a", sources:[S("T and O map — Wikipedia","https://en.wikipedia.org/wiki/Isidoran_map"), S("Mappae Mundi — Magdalen College, Oxford","https://www.magd.ox.ac.uk/blog/mappae-mundi-medieval-world-maps/")] },
{ id:"aw-hereford", name:"Hereford Mappa Mundi", date:"c. 1300 CE", original:"Hereford Cathedral, England — single vellum sheet, 158 × 133 cm, the largest surviving medieval world map", shows:"A T-O world filled in: Jerusalem at the centre, east at top, ~500 drawings — cities, biblical scenes, the Exodus route, fabled peoples and beasts, Alexander's gates, the Golden Fleece. Heaven above the circle, hell at its edge; the map is a sermon as much as a chart.", otherWorlds:"The monstrous races at the margins (dog-headed men, sciapods shading themselves with one huge foot), Gog and Magog walled in the north-east, Eden in the east — the other worlds of medieval imagination, placed at the edges of the known.", artifactVsLore:"Historical artifact: real, on display at Hereford, UNESCO Memory of the World. It was never meant for navigation and doesn't reflect the best geography of its own time — it maps meaning, not mileage.", scene:"hereford", accent:"#a8c686", sources:[S("Hereford Mappa Mundi — Wikipedia","https://en.wikipedia.org/wiki/Hereford_Mappa_Mundi")] },
{ id:"aw-framauro", name:"Fra Mauro Map", date:"c. 1450–1459, Murano, Venice", original:"Biblioteca Nazionale Marciana, Venice — circular parchment planisphere, over 2 m across, south at the top", shows:"The greatest late-medieval world map: some 3,000 notes, built by interviewing sailors and travellers in Venice and weighing them against old authorities. Africa drawn as circumnavigable decades before Dias rounded the Cape (1488); the Indian Ocean open, not a closed sea.", otherWorlds:"No monsters at the rim — Fra Mauro's other world is the real one arriving by ship: the map quietly retires Eden, Gog and Magog and the monstrous races in favour of reported places.", artifactVsLore:"Historical artifact: a working synthesis of the best information in the world's busiest port. Later lore inflates it into secret knowledge; its real marvel is method — testimony checked against texts.", scene:"framauro", accent:"#d98cb3", sources:[S("The Map Room — Fra Mauro & Piri Reis","https://libraryafterdark.space/map-room/"), S("Maps and observatories c. 1350–1750","http://historymapped.org/chronicles/maps-and-observatories-c-1350-1750-ce")] },
{ id:"aw-pirireis", name:"Piri Reis Map", date:"1513, Gallipoli (Ottoman Empire)", original:"Topkapı Palace Museum Library, Istanbul (H. 1824) — surviving western third of a gazelle-skin world map, rediscovered 1929", shows:"Atlantic coasts of Europe, Africa and South America, compiled — Piri Reis says so on the map — from about twenty older charts, Portuguese, Arab, and one by Columbus now lost. The South American coast bends east at the bottom into an unidentified landmass.", otherWorlds:"That bent southern land is the other world of this map: read by some as Antarctica drawn centuries early, by cartographic historians as the South American coast folded by source-chart geometry. The map's notes are candid about its sources.", artifactVsLore:"Historical artifact: a real admiral's compilation with named sources. Later lore (ancient super-civilisation surveys, alien cartography) goes far beyond what the parchment and its inscriptions support.", scene:"pirireis", accent:"#e0a458", sources:[S("The Map Room — Fra Mauro & Piri Reis","https://libraryafterdark.space/map-room/"), S("Ancient maps that show places that shouldn't exist — examined","https://worldwhys.vercel.app/articles/ancient-maps-that-show-places-that-shouldnt-exist")] },
{ id:"aw-mercator", name:"Mercator's Arctic & Terra Australis", date:"1569 world map (Arctic inset); atlas Arctic 1595; Terra Australis on maps into the 1700s", original:"Printed maps in many collections; the 1569 wall map survives in a few copies (e.g. Maritime Museum Rotterdam)", shows:"The first map of the North Pole: four great islands around an open polar sea, rivers rushing inward, a whirlpool at the centre and Rupes Nigra, a black magnetic mountain at the pole itself — drawn from the lost Inventio Fortunata and travellers' tales. In the south, a vast Terra Australis counterbalancing the northern continents, as Aristotle's balance argument suggested.", otherWorlds:"Both poles were other worlds: a pygmy-inhabited Arctic archipelago in the north, a whole unknown southern continent in the south. Cook's voyages (1770s) erased Terra Australis; Antarctica, sighted 1820, was far smaller and colder.", artifactVsLore:"Historical artifact: serious speculative cartography — Mercator reasoning from currents, magnetism and reports into an unseen region. Later lore treats the four islands as suppressed truth; they were hypotheses, replaced as exploration reported back.", scene:"mercator", accent:"#7fb3d9", sources:[S("The first map of the North Pole — Atlas Obscura","https://www.atlasobscura.com/articles/north-pole-map-mercator"), S("Mercator world map 1587 — Arctic islands & Terra Australis","https://www.geographicus.com/P/AntiqueMap/world-mercator-1587")] },
{ id:"aw-hollow", name:"Hollow Earth Entrances — Symmes, Agartha & Shambhala", date:"Halley 1692; Symmes' circular 1818; Agartha in print 1873–1886", original:"Printed circulars, books and a monument to Symmes in Hamilton, Ohio; no entrance has ever been found", shows:"Edmond Halley proposed nested inner shells to explain compass variation. John Cleves Symmes Jr. campaigned for an expedition to sail into polar openings some 1,400 miles wide, through a shell ~810 miles thick, to habitable inner surfaces. Occult writers later populated the interior: Agartha, a hidden kingdom beneath the Himalayas (Saint-Yves d'Alveydre, 1886), blended with Shambhala from Tibetan Buddhist Kalachakra tradition.", otherWorlds:"The inner world itself: concentric spheres, a central sun in later versions, the King of the World, tunnels under every continent, entrances proposed at the poles, Mount Shasta, Mammoth Cave and Giza.", artifactVsLore:"Historical artifact: the books, circulars and expedition campaigns are real history of an idea. The lore: Shambhala in its own tradition is a hidden kingdom, not an underground one — the fusion with hollow Earth is a Western, 19th–20th-century development. Seismology and Earth's measured density rule out a hollow interior.", scene:"hollow", accent:"#9b8ec4", modelId:"koreshan", sources:[S("Hollow Earth — Wikipedia","https://en.wikipedia.org/wiki/Hollow_Earth"), S("Agartha, the kingdom inside the Earth — examined","https://theoldworldatlas.com/mysteries/en/agartha/")] },
{ id:"aw-beyond", name:"Lands Beyond the Ice Wall (Terra Infinita)", date:"Composite claim, spread in short-form video after c. 2020", original:"No artifact: viral map images and videos; the 'old maps show it' claim points back to Terra Australis and polar projections", shows:"The claim joins two older ideas: Antarctica as a circular ice wall enclosing the known continents (from flat Earth), and that wall as a gate with more land behind it (from hollow Earth). Extra continents, ruins or civilisations beyond; the Antarctic Treaty read as enforcement; Admiral Byrd's 1947 Operation Highjump and a 'missing diary' cited as witness.", otherWorlds:"Greater Earth / Terra Infinita: continents many times the known world, kept from the public. The diary attributed to Byrd traces to 20th-century occult fiction; his actual papers are at Ohio State.", artifactVsLore:"Claim, labelled as such: Antarctica is a mapped continent — crossed overland 1957–58, circumnavigated, photographed from orbit, visited by 100,000+ tourists a year under a public treaty. No coordinates or expedition report for lands beyond have ever been produced.", scene:"beyond", accent:"#7fd4e8", modelId:"modern-icewall", sources:[S("Beyond the Ice Wall — claim and record","https://drsamonline.github.io/LARGE_GLOBE/ice-wall.html"), S("What's behind the Antarctic ice wall — checked","https://asadwebs.com/blog/what-is-behind-the-antarctic-ice-wall")] },
];

export type PlaceType = "field" | "mountain" | "desert" | "coast" | "forest" | "city" | "bluff";
export interface Place {
  id: string; name: string; region: string; lat: number; lon: number;
  type: PlaceType; tz: number; elevation: string; blurb: string; accent?: string;
}
export const PLACES: Place[] = [
 { id:"winona", name:"Winona, Minnesota", region:"Mississippi River bluffs, USA", lat:44.05, lon:-91.64, type:"bluff", tz:-6, elevation:"210 m", blurb:"Standing on the river bluffs above the Mississippi, town lights below, Sugar Loaf rising across the valley. Polaris sits about 44° up in the north — just under halfway to overhead." },
 { id:"nyc", name:"New York City", region:"Manhattan, USA", lat:40.71, lon:-74.01, type:"city", tz:-5, elevation:"10 m", blurb:"Dropped in the middle of Manhattan: towers on every side, lit windows, streetlights washing out all but the brightest stars. The dome is up there — the city just shouts over it." },
 { id:"chicago", name:"Chicago", region:"Illinois, USA", lat:41.88, lon:-87.63, type:"city", tz:-6, elevation:"182 m", blurb:"Downtown Chicago under the firmament — skyscraper canyon, lake breeze off Lake Michigan to the east, Polaris over the northern rooftops." },
 { id:"london", name:"London", region:"England, UK", lat:51.51, lon:-0.13, type:"city", tz:0, elevation:"11 m", blurb:"Central London at 51.5°N: Polaris rides high, summer twilight lingers past 10pm, and the Thames fog softens the skyline." },
 { id:"tokyo", name:"Tokyo", region:"Japan", lat:35.68, lon:139.69, type:"city", tz:9, elevation:"40 m", blurb:"Tokyo after dark — neon signs, dense towers, and a sky where only the boldest constellations punch through the glow." },
 { id:"sydney", name:"Sydney", region:"New South Wales, Australia", lat:-33.87, lon:151.21, type:"city", tz:10, elevation:"58 m", blurb:"Sydney Harbour at 33.9°S: no Polaris here at all — the Southern Cross wheels around the south celestial pole instead. The flat-disc model has to explain that with a second star pole or bent light; the globe model just tilts you over." },
 { id:"kansas-field", name:"Kansas Wheat Field", region:"Near Salina, Kansas, USA", lat:38.84, lon:-97.61, type:"field", tz:-6, elevation:"374 m", blurb:"A wheat field with nothing between you and the horizon but grain and sky. This is the view that made people draw domes: the vault overhead, stars to the edge of the world." },
 { id:"ireland-field", name:"Irish Green Field", region:"County Galway, Ireland", lat:53.27, lon:-9.05, type:"field", tz:0, elevation:"30 m", blurb:"Green pasture under a fast Atlantic sky at 53°N — Polaris high in the north, summer nights that never get fully dark." },
 { id:"rockies", name:"Maroon Bells, Rockies", region:"Colorado, USA", lat:39.07, lon:-106.99, type:"mountain", tz:-7, elevation:"2,900 m", blurb:"A mountaintop in the Rockies: thin air, snow peaks ringing the horizon, and the Milky Way bright enough to cast a shadow." },
 { id:"everest", name:"Everest Base Camp", region:"Khumbu, Nepal", lat:28.0, lon:86.85, type:"mountain", tz:5.75, elevation:"5,364 m", blurb:"At 5,364 m under the Himalaya, the sky is a deep indigo vault and Polaris sits just 28° above the northern peaks." },
 { id:"alps", name:"Swiss Alps", region:"Zermatt, Switzerland", lat:46.02, lon:7.75, type:"mountain", tz:1, elevation:"1,608 m", blurb:"Alpine valley beneath the Matterhorn — peaks bite into the dome on every side, stars wheeling over the ridgeline." },
 { id:"sahara", name:"Sahara Dunes", region:"Merzouga, Morocco", lat:31.15, lon:-3.98, type:"desert", tz:1, elevation:"750 m", blurb:"Erg Chebbi dunes at the edge of the Sahara. No light pollution for a hundred miles — the firmament the ancients drew, exactly as they saw it." },
 { id:"atacama", name:"Atacama Desert", region:"Chile", lat:-23.5, lon:-69.2, type:"desert", tz:-4, elevation:"2,400 m", blurb:"The driest desert on Earth and the clearest sky — why the great telescopes live here. Southern Cross overhead, Magellanic Clouds like torn-off pieces of the Milky Way." },
 { id:"grandcanyon", name:"Grand Canyon Rim", region:"Arizona, USA", lat:36.1, lon:-112.11, type:"desert", tz:-7, elevation:"2,100 m", blurb:"Standing on the South Rim: a mile of layered rock below, mesas on the horizon, desert stars above." },
 { id:"bigsur", name:"Big Sur Coast", region:"California, USA", lat:36.27, lon:-121.81, type:"coast", tz:-8, elevation:"60 m", blurb:"Cliffs over the Pacific. West is open ocean to the horizon — watch the sun sink into it and ask where it goes: under the disc, around it, or below a curved horizon." },
 { id:"iceland", name:"Iceland South Coast", region:"Near Vík, Iceland", lat:63.4, lon:-19.0, type:"coast", tz:0, elevation:"20 m", blurb:"Black sand, sea stacks, and at 63°N a sky that barely darkens in summer — and in winter, aurora season under a high Polaris." },
 { id:"capetown", name:"Cape Town Shore", region:"South Africa", lat:-33.92, lon:18.42, type:"coast", tz:2, elevation:"15 m", blurb:"Table Mountain behind you, the Atlantic in front, Southern Cross turning over the southern ocean." },
 { id:"olympic-forest", name:"Olympic Rainforest", region:"Washington, USA", lat:47.8, lon:-123.6, type:"forest", tz:-8, elevation:"200 m", blurb:"Old-growth conifers framing a narrow river of sky. The constellations drift through the treetops like slow ships." },
 { id:"blackforest", name:"Black Forest", region:"Baden-Württemberg, Germany", lat:48.28, lon:8.23, type:"forest", tz:1, elevation:"900 m", blurb:"Dense fir forest that gave the region its name — a clearing, a ring of dark trees, and the dome turning above." },
 { id:"antarctic-coast", name:"Antarctic Coast", region:"Ross Island, Antarctica", lat:-77.85, lon:166.67, type:"coast", tz:12, elevation:"10 m", blurb:"The claimed ice wall's own doorstep, as expeditions actually find it: a continent's coast, Mount Erebus smoking, and in December a sun that circles the sky for 24 hours without setting — filmed live in 2024." },
];
