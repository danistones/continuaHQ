// California BRN, NCLEX-RN pass rates, 2021/22–2025/26. Checked 2026-12-20.
// https://www.rn.ca.gov/education/passrates.shtml
// Include only rows ending in " - ADN". Keep distinct campuses and exclude closed
// programs. IDs are persisted in students.schools, independent of display names.
export type School = { id: string; name: string; alias?: string };
export const schools: School[] = [
  { id: "allan-hancock-college", name: "Allan Hancock College" },
  { id: "american-career-college", name: "American Career College" },
  {
    id: "american-river-college",
    name: "American River College",
    alias: "ARC",
  },
  {
    id: "antelope-valley-college",
    name: "Antelope Valley College",
    alias: "AVC",
  },
  { id: "bakersfield-college", name: "Bakersfield College" },
  { id: "butte-college", name: "Butte College" },
  { id: "cabrillo-college", name: "Cabrillo College" },
  { id: "california-career-college", name: "California Career College" },
  { id: "career-care-institute", name: "Career Care Institute" },
  {
    id: "carrington-college-sacramento",
    name: "Carrington College - Sacramento",
  },
  { id: "carrington-college-visalia", name: "Carrington College - Visalia" },
  { id: "cerritos-college", name: "Cerritos College" },
  { id: "chabot-college", name: "Chabot College" },
  { id: "chaffey-college", name: "Chaffey College" },
  { id: "citrus-college", name: "Citrus College" },
  {
    id: "city-college-of-san-francisco",
    name: "City College of San Francisco",
    alias: "CCSF",
  },
  { id: "college-of-marin", name: "College of Marin" },
  { id: "college-of-san-mateo", name: "College of San Mateo" },
  {
    id: "college-of-the-canyons",
    name: "College of the Canyons",
    alias: "COC",
  },
  { id: "college-of-the-desert", name: "College of the Desert" },
  { id: "college-of-the-redwoods", name: "College of the Redwoods" },
  {
    id: "college-of-the-sequoias",
    name: "College of the Sequoias",
    alias: "COS",
  },
  { id: "college-of-the-siskiyous", name: "College of the Siskiyous" },
  { id: "compton-college", name: "Compton College" },
  { id: "contra-costa-college", name: "Contra Costa College" },
  { id: "copper-mountain-college", name: "Copper Mountain College" },
  { id: "cuesta-college", name: "Cuesta College" },
  { id: "cypress-college", name: "Cypress College" },
  { id: "de-anza-college", name: "De Anza College" },
  {
    id: "east-los-angeles-college",
    name: "East Los Angeles College",
    alias: "ELAC",
  },
  { id: "el-camino-college", name: "El Camino College", alias: "ECC" },
  { id: "evergreen-valley-college", name: "Evergreen Valley College" },
  { id: "fresno-city-college", name: "Fresno City College", alias: "FCC" },
  { id: "gavilan-college", name: "Gavilan College" },
  {
    id: "glendale-community-college",
    name: "Glendale Community College",
    alias: "GCC",
  },
  { id: "golden-west-college", name: "Golden West College", alias: "GWC" },
  { id: "grossmont-college", name: "Grossmont College" },
  {
    id: "gurnick-academy-of-medical-arts-fresno",
    name: "Gurnick Academy of Medical Arts, Fresno",
  },
  { id: "hartnell-college", name: "Hartnell College" },
  {
    id: "high-desert-medical-college-lancaster",
    name: "High Desert Medical College - Lancaster",
  },
  { id: "imperial-valley-college", name: "Imperial Valley College" },
  { id: "lassen-community-college", name: "Lassen Community College" },
  { id: "lemoore-college", name: "Lemoore College" },
  {
    id: "long-beach-city-college",
    name: "Long Beach City College",
    alias: "LBCC",
  },
  { id: "la-city-college", name: "LA City College", alias: "LACC" },
  {
    id: "la-county-college-of-nursing-and-allied-health",
    name: "LA County College of Nursing & Allied Health",
    alias: "LACCONAH",
  },
  { id: "la-harbor-college", name: "LA Harbor College", alias: "LAHC" },
  { id: "la-pierce-college", name: "LA Pierce College", alias: "LAPC" },
  { id: "la-southwest-college", name: "LA Southwest College", alias: "LASC" },
  {
    id: "la-trade-tech-college",
    name: "LA Trade-Tech College",
    alias: "LATTC Los Angeles Trade Technical College",
  },
  { id: "la-valley-college", name: "LA Valley College", alias: "LAVC" },
  { id: "los-medanos-college", name: "Los Medanos College" },
  { id: "madera-college", name: "Madera College" },
  {
    id: "marsha-fuerst-school-of-nursing-at-glendale-career-college",
    name: "Marsha Fuerst School of Nursing at Glendale Career College",
  },
  { id: "mendocino-college", name: "Mendocino College" },
  { id: "merced-college", name: "Merced College" },
  { id: "merritt-college", name: "Merritt College" },
  {
    id: "mira-costa-college",
    name: "Mira Costa College",
    alias: "MiraCosta College",
  },
  { id: "mission-college", name: "Mission College" },
  { id: "modesto-junior-college", name: "Modesto Junior College" },
  {
    id: "monterey-peninsula-college",
    name: "Monterey Peninsula College",
    alias: "MPC",
  },
  { id: "moorpark-college", name: "Moorpark College" },
  {
    id: "mt-san-antonio-college",
    name: "Mt. San Antonio College",
    alias: "Mt SAC",
  },
  {
    id: "mt-san-jacinto-college",
    name: "Mt. San Jacinto College",
    alias: "MSJC",
  },
  { id: "napa-valley-college", name: "Napa Valley College" },
  { id: "ohlone-college", name: "Ohlone College" },
  { id: "pacific-college", name: "Pacific College" },
  { id: "pacific-union-college", name: "Pacific Union College" },
  { id: "palo-verde-college", name: "Palo Verde College" },
  { id: "palomar-college", name: "Palomar College" },
  { id: "pasadena-city-college", name: "Pasadena City College", alias: "PCC" },
  { id: "porterville-college", name: "Porterville College" },
  { id: "rio-hondo-college", name: "Rio Hondo College" },
  {
    id: "riverside-city-college",
    name: "Riverside City College",
    alias: "RCC",
  },
  {
    id: "sacramento-city-college",
    name: "Sacramento City College",
    alias: "SCC",
  },
  { id: "saddleback-college", name: "Saddleback College" },
  {
    id: "san-bernardino-valley-college",
    name: "San Bernardino Valley College",
    alias: "SBVC",
  },
  {
    id: "san-diego-city-college",
    name: "San Diego City College",
    alias: "SDCC",
  },
  { id: "san-joaquin-delta-college", name: "San Joaquin Delta College" },
  { id: "santa-ana-college", name: "Santa Ana College" },
  {
    id: "santa-barbara-city-college",
    name: "Santa Barbara City College",
    alias: "SBCC",
  },
  { id: "santa-monica-college", name: "Santa Monica College", alias: "SMC" },
  {
    id: "santa-rosa-junior-college",
    name: "Santa Rosa Junior College",
    alias: "SRJC",
  },
  { id: "shasta-college", name: "Shasta College" },
  { id: "sierra-college", name: "Sierra College" },
  { id: "smith-chason-college", name: "Smith Chason College" },
  { id: "solano-community-college", name: "Solano Community College" },
  { id: "southwestern-college", name: "Southwestern College" },
  { id: "sri-sai-krish-institute", name: "Sri Sai Krish Institute" },
  { id: "united-nursing-college", name: "United Nursing College" },
  { id: "unitek-college", name: "Unitek College" },
  { id: "ventura-college", name: "Ventura College" },
  { id: "victor-valley-college", name: "Victor Valley College", alias: "VVC" },
  { id: "weimar-university", name: "Weimar University" },
  { id: "xavier-college", name: "Xavier College" },
  { id: "yuba-college", name: "Yuba College" },
];

const byId = new Map(schools.map((school) => [school.id, school]));

export function selectedSchools(ids: string[]) {
  return ids.flatMap((id) => byId.get(id) ?? []);
}

// These six demo IDs have no real-world equivalent. Never infer student choices.
const retired = new Set([
  "pacific-grove",
  "canyon-hills",
  "juniper-valley",
  "bayview",
  "mesa-verde",
  "redwood-coast",
]);
export function currentSchoolIds(ids: string[]) {
  return ids.filter((id) => !retired.has(id));
}
