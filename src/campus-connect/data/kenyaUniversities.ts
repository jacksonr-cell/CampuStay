import type {
  AccommodationArea,
  CountyUniversityGroup,
  Property,
  PropertyType,
  University
} from '../types.ts';

export const KENYA_COUNTIES: string[] = [
  'Baringo',
  'Bomet',
  'Bungoma',
  'Busia',
  'Elgeyo-Marakwet',
  'Embu',
  'Garissa',
  'Homa Bay',
  'Isiolo',
  'Kajiado',
  'Kakamega',
  'Kericho',
  'Kiambu',
  'Kilifi',
  'Kirinyaga',
  'Kisii',
  'Kisumu',
  'Kitui',
  'Kwale',
  'Laikipia',
  'Lamu',
  'Machakos',
  'Makueni',
  'Mandera',
  'Marsabit',
  'Meru',
  'Migori',
  'Mombasa',
  'Murang\'a',
  'Nairobi',
  'Nakuru',
  'Nandi',
  'Narok',
  'Nyamira',
  'Nyandarua',
  'Nyeri',
  'Samburu',
  'Siaya',
  'Taita-Taveta',
  'Tana River',
  'Tharaka-Nithi',
  'Trans-Nzoia',
  'Turkana',
  'Uasin Gishu',
  'Vihiga',
  'Wajir',
  'West Pokot'
];

export const UNIVERSITY_CAMPUS_IMAGES = {
  strathmore: '/src/assets/images/uni_strathmore_madaraka_1793557834954.jpg',
  uon: '/src/assets/images/uni_uon_main_campus_1793557835336.jpg',
  jkuat: '/src/assets/images/uni_jkuat_juja_campus_1793557835336.jpg',
  ku: '/src/assets/images/uni_kenyatta_university_1793557964888.jpg',
  usiu: '/src/assets/images/uni_usiu_africa_campus_1793557836614.jpg',
  kabarak: '/src/assets/images/uni_kabarak_nakuru_1793557837662.jpg',
  moi: '/src/assets/images/uni_moi_university_eldoret_1793558029320.jpg',
  egerton: '/src/assets/images/uni_egerton_university_njoro_1793558043076.jpg',
  tum: '/src/assets/images/uni_tum_mombasa_campus_1795793647665.jpg',
  maseno: '/src/assets/images/uni_maseno_kisumu_campus_1795793648158.jpg',
  mmust: '/src/assets/images/uni_mmust_kakamega_campus_1795793648463.jpg',
  dekut: '/src/assets/images/uni_dekut_nyeri_campus_1795793649543.jpg',
  tuk: '/src/assets/images/uni_tuk_nairobi_cbd_1795793649509.jpg'
} as const;

const ROOM_GALLERY_BY_TYPE: Record<PropertyType, string> = {
  studio: '/src/assets/images/property_modern_studio_apartment_1793554949043.jpg',
  bedsitter: '/src/assets/images/property_cozy_bedsitter_balcony_1793554950346.jpg',
  apartment: '/src/assets/images/prop_kabarak_one_bedroom_1795759694647.jpg',
  shared_room: '/src/assets/images/property_hostel_shared_room_1793554949001.jpg',
  hostel: '/src/assets/images/prop_moi_kesses_bedsitter_1795759695581.jpg',
  private_room: '/src/assets/images/prop_usiu_deluxe_studio_1795759695841.jpg'
};

interface AreaSeedInput {
  name: string;
  distanceMeters: number;
  minRent: number;
  maxRent: number;
  popularTypes?: PropertyType[];
}

interface UniSeedInput {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  city: string;
  county: string;
  website: string;
  imageUrl: string;
  description: string;
  establishedYear: number;
  studentPopulation: string;
  campuses: Array<{
    id: string;
    name: string;
    city?: string;
    latitude: number;
    longitude: number;
    radiusKm?: number;
  }>;
  areas: AreaSeedInput[];
}

function makeUni(input: UniSeedInput): University {
  const accommodationAreas: AccommodationArea[] = input.areas.map((a) => ({
    name: a.name,
    distanceMeters: a.distanceMeters,
    walkingMinutes: Math.max(3, Math.round(a.distanceMeters / 75)),
    minRent: a.minRent,
    maxRent: a.maxRent,
    popularTypes: a.popularTypes || ['bedsitter', 'studio', 'shared_room']
  }));

  return {
    id: input.id,
    name: input.name,
    shortName: input.shortName,
    slug: input.slug,
    city: input.city,
    county: input.county,
    website: input.website,
    imageUrl: input.imageUrl,
    description: input.description,
    establishedYear: input.establishedYear,
    studentPopulation: input.studentPopulation,
    campuses: input.campuses.map((c) => ({
      id: c.id,
      universityId: input.id,
      name: c.name,
      city: c.city || input.city,
      latitude: c.latitude,
      longitude: c.longitude,
      radiusKm: c.radiusKm || 4.5
    })),
    accommodationAreas
  };
}

export const KENYA_UNIVERSITIES: University[] = [
  // ── NAIROBI COUNTY ──────────────────────────────────────────────────────────
  makeUni({
    id: 'u-strathmore',
    name: 'Strathmore University',
    shortName: 'Strathmore',
    slug: 'strathmore-university',
    city: 'Nairobi',
    county: 'Nairobi',
    website: 'https://strathmore.edu',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.strathmore,
    description: 'Premier private university in Madaraka Nairobi, recognized across Africa for business, computing, and legal scholarship.',
    establishedYear: 1961,
    studentPopulation: '10,000+',
    campuses: [{ id: 'c-strathmore-madaraka', name: 'Madaraka Main Campus', latitude: -1.3094, longitude: 36.8126, radiusKm: 3.5 }],
    areas: [
      { name: 'Madaraka Estate', distanceMeters: 400, minRent: 12000, maxRent: 18500, popularTypes: ['studio', 'apartment'] },
      { name: 'Ole Sangale Link', distanceMeters: 300, minRent: 13500, maxRent: 19500, popularTypes: ['studio', 'bedsitter'] },
      { name: 'Nairobi West', distanceMeters: 950, minRent: 10500, maxRent: 16500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'South C', distanceMeters: 1400, minRent: 11000, maxRent: 17000, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Highrise Estate', distanceMeters: 1100, minRent: 8500, maxRent: 13500, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),
  makeUni({
    id: 'u-uon',
    name: 'University of Nairobi',
    shortName: 'UoN',
    slug: 'university-of-nairobi',
    city: 'Nairobi',
    county: 'Nairobi',
    website: 'https://uonbi.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.uon,
    description: 'Flagship chartered public institution with diverse faculties across Nairobi CBD, Chiromo, Parklands, and Lower Kabete.',
    establishedYear: 1970,
    studentPopulation: '84,000+',
    campuses: [
      { id: 'c-uon-main', name: 'Main Campus (University Way)', latitude: -1.2798, longitude: 36.8164, radiusKm: 4.0 },
      { id: 'c-uon-chiromo', name: 'Chiromo Campus (Science)', latitude: -1.2721, longitude: 36.8049, radiusKm: 3.0 },
      { id: 'c-uon-parklands', name: 'Parklands Campus (Law)', latitude: -1.2638, longitude: 36.8208, radiusKm: 3.0 }
    ],
    areas: [
      { name: 'Parklands', distanceMeters: 620, minRent: 10000, maxRent: 16500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Ngara', distanceMeters: 850, minRent: 8500, maxRent: 14000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Westlands', distanceMeters: 1200, minRent: 13000, maxRent: 22000, popularTypes: ['studio', 'apartment'] },
      { name: 'Chiromo Lane', distanceMeters: 450, minRent: 11000, maxRent: 17500, popularTypes: ['studio', 'bedsitter'] },
      { name: 'Lower Kabete', distanceMeters: 900, minRent: 7500, maxRent: 12500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Kilimani', distanceMeters: 1800, minRent: 14000, maxRent: 24000, popularTypes: ['studio', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-usiu',
    name: 'United States International University - Africa',
    shortName: 'USIU-Africa',
    slug: 'usiu-africa',
    city: 'Nairobi',
    county: 'Nairobi',
    website: 'https://usiu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.usiu,
    description: 'Premier independent American-accredited institution off Thika Road in Roysambu hosting students from over 70 nations.',
    establishedYear: 1969,
    studentPopulation: '7,500+',
    campuses: [{ id: 'c-usiu-roysambu', name: 'Roysambu Main Campus', latitude: -1.2173, longitude: 36.8795, radiusKm: 3.5 }],
    areas: [
      { name: 'Roysambu', distanceMeters: 350, minRent: 12000, maxRent: 18500, popularTypes: ['studio', 'bedsitter'] },
      { name: 'Mirema Drive', distanceMeters: 700, minRent: 11000, maxRent: 17000, popularTypes: ['studio', 'apartment'] },
      { name: 'TRM Drive', distanceMeters: 850, minRent: 13000, maxRent: 20000, popularTypes: ['studio', 'apartment'] },
      { name: 'Zimmerman', distanceMeters: 1300, minRent: 8000, maxRent: 12500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Kasarani', distanceMeters: 1500, minRent: 8500, maxRent: 14000, popularTypes: ['bedsitter', 'studio'] }
    ]
  }),
  makeUni({
    id: 'u-tuk',
    name: 'Technical University of Kenya',
    shortName: 'TUK',
    slug: 'technical-university-of-kenya',
    city: 'Nairobi',
    county: 'Nairobi',
    website: 'https://tukenya.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tuk,
    description: 'Chartered technological university along Haile Selassie Avenue in Nairobi CBD offering engineering, architecture, and applied sciences.',
    establishedYear: 2013,
    studentPopulation: '28,000+',
    campuses: [{ id: 'c-tuk-cbd', name: 'Haile Selassie CBD Campus', latitude: -1.2912, longitude: 36.8245, radiusKm: 4.0 }],
    areas: [
      { name: 'South B', distanceMeters: 1400, minRent: 9500, maxRent: 15000, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Ngara East', distanceMeters: 1100, minRent: 8000, maxRent: 13000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Nairobi West', distanceMeters: 1500, minRent: 10000, maxRent: 16000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Upper Hill Edge', distanceMeters: 950, minRent: 11500, maxRent: 18000, popularTypes: ['studio', 'shared_room'] }
    ]
  }),
  makeUni({
    id: 'u-kca',
    name: 'KCA University',
    shortName: 'KCA',
    slug: 'kca-university',
    city: 'Nairobi',
    county: 'Nairobi',
    website: 'https://kcau.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.strathmore,
    description: 'Leading business, accounting, and technology university situated along Thika Road at Ruaraka.',
    establishedYear: 1989,
    studentPopulation: '18,000+',
    campuses: [{ id: 'c-kca-ruaraka', name: 'Ruaraka Main Campus', latitude: -1.2449, longitude: 36.8789 }],
    areas: [
      { name: 'Ruaraka', distanceMeters: 400, minRent: 9000, maxRent: 14500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Survey of Kenya', distanceMeters: 650, minRent: 8500, maxRent: 13500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Garden Estate', distanceMeters: 1100, minRent: 11000, maxRent: 17500, popularTypes: ['studio', 'apartment'] },
      { name: 'Alsops / Outer Ring', distanceMeters: 900, minRent: 8000, maxRent: 12500, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-cuea',
    name: 'Catholic University of Eastern Africa',
    shortName: 'CUEA',
    slug: 'cuea-langata',
    city: 'Nairobi',
    county: 'Nairobi',
    website: 'https://cuea.edu',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.usiu,
    description: 'Private chartered university nestled in serene Karen/Langata suburbs offering humanities, law, theology, and commerce.',
    establishedYear: 1984,
    studentPopulation: '9,500+',
    campuses: [{ id: 'c-cuea-langata', name: 'Langata Main Campus', latitude: -1.3519, longitude: 36.7538 }],
    areas: [
      { name: 'Bogani Road (Karen)', distanceMeters: 450, minRent: 11500, maxRent: 18500, popularTypes: ['studio', 'bedsitter'] },
      { name: 'Rongai Gateway', distanceMeters: 1600, minRent: 7500, maxRent: 12000, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Galleria / Langata', distanceMeters: 1200, minRent: 11000, maxRent: 16500, popularTypes: ['studio', 'shared_room'] },
      { name: 'Hardy Estate', distanceMeters: 950, minRent: 12500, maxRent: 19000, popularTypes: ['studio', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-mmu',
    name: 'Multimedia University of Kenya',
    shortName: 'MMU',
    slug: 'multimedia-university',
    city: 'Nairobi',
    county: 'Nairobi',
    website: 'https://mmu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tuk,
    description: 'Public university specializing in media, ICT, engineering, and communications along Magadi Road in Mbagathi.',
    establishedYear: 2013,
    studentPopulation: '10,500+',
    campuses: [{ id: 'c-mmu-magadi', name: 'Magadi Road Campus', latitude: -1.3806, longitude: 36.7685 }],
    areas: [
      { name: 'Mbagathi Gate', distanceMeters: 400, minRent: 7500, maxRent: 12500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Maasai Lodge', distanceMeters: 1100, minRent: 7000, maxRent: 11500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Ongata Rongai (Tuskys)', distanceMeters: 1700, minRent: 8000, maxRent: 13500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Gataka Road', distanceMeters: 1300, minRent: 7500, maxRent: 12000, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),

  // ── KIAMBU COUNTY ───────────────────────────────────────────────────────────
  makeUni({
    id: 'u-jkuat',
    name: 'Jomo Kenyatta University of Agriculture & Technology',
    shortName: 'JKUAT',
    slug: 'jkuat',
    city: 'Juja',
    county: 'Kiambu',
    website: 'https://jkuat.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.jkuat,
    description: 'Leading Kenyan powerhouse in technology, engineering, agricultural innovation, and architecture situated in Juja.',
    establishedYear: 1994,
    studentPopulation: '35,000+',
    campuses: [{ id: 'c-jkuat-juja', name: 'Juja Main Campus', latitude: -1.0978, longitude: 37.0144, radiusKm: 5.0 }],
    areas: [
      { name: 'Gate C Area', distanceMeters: 320, minRent: 6500, maxRent: 11500, popularTypes: ['shared_room', 'bedsitter'] },
      { name: 'Gachororo', distanceMeters: 500, minRent: 6000, maxRent: 10500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Highpoint (Juja)', distanceMeters: 750, minRent: 8000, maxRent: 13500, popularTypes: ['studio', 'apartment'] },
      { name: 'Gate A (Thika Rd)', distanceMeters: 400, minRent: 7000, maxRent: 12000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Kalimoni', distanceMeters: 1200, minRent: 7500, maxRent: 13000, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-ku',
    name: 'Kenyatta University',
    shortName: 'KU',
    slug: 'kenyatta-university',
    city: 'Kahawa / Ruiru',
    county: 'Kiambu',
    website: 'https://ku.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.ku,
    description: 'Vast leafy university campus along Thika Superhighway with extensive arts, sciences, education, and medical faculties.',
    establishedYear: 1985,
    studentPopulation: '70,000+',
    campuses: [{ id: 'c-ku-main', name: 'Main Campus (Kahawa)', latitude: -1.1812, longitude: 36.9275, radiusKm: 4.5 }],
    areas: [
      { name: 'KM (Kenyatta Market)', distanceMeters: 380, minRent: 6500, maxRent: 11000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Kahawa Sukari', distanceMeters: 900, minRent: 9500, maxRent: 16500, popularTypes: ['studio', 'apartment'] },
      { name: 'Kahawa Wendani', distanceMeters: 1100, minRent: 8000, maxRent: 13500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Membley Estate', distanceMeters: 1600, minRent: 10000, maxRent: 17000, popularTypes: ['studio', 'apartment'] },
      { name: 'Ruiru Bypass', distanceMeters: 1800, minRent: 8500, maxRent: 14500, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-mku',
    name: 'Mount Kenya University',
    shortName: 'MKU',
    slug: 'mount-kenya-university',
    city: 'Thika',
    county: 'Kiambu',
    website: 'https://mku.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.jkuat,
    description: 'Largest private university in Kenya headquartered in Thika Town with modern health sciences, business, and education wings.',
    establishedYear: 2011,
    studentPopulation: '45,000+',
    campuses: [{ id: 'c-mku-thika', name: 'Thika Main Campus', latitude: -1.0445, longitude: 37.0825 }],
    areas: [
      { name: 'General Kago Rd', distanceMeters: 350, minRent: 6000, maxRent: 10500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Makongeni Estate', distanceMeters: 1100, minRent: 6500, maxRent: 11000, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Section 9 (Thika)', distanceMeters: 900, minRent: 8500, maxRent: 14000, popularTypes: ['studio', 'apartment'] },
      { name: 'Biafra / Stadium Rd', distanceMeters: 650, minRent: 6000, maxRent: 9500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),

  // ── NAKURU COUNTY ───────────────────────────────────────────────────────────
  makeUni({
    id: 'u-kabarak',
    name: 'Kabarak University',
    shortName: 'Kabarak',
    slug: 'kabarak-university',
    city: 'Nakuru',
    county: 'Nakuru',
    website: 'https://kabarak.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.kabarak,
    description: 'Prestigious serene collegiate campus along Eldama Ravine Road in Nakuru County, recognized for law, medicine, and business.',
    establishedYear: 2002,
    studentPopulation: '14,000+',
    campuses: [{ id: 'c-kabarak-main', name: 'Main Campus (Eldama Ravine Rd)', latitude: -0.1706, longitude: 35.9658, radiusKm: 5.0 }],
    areas: [
      { name: 'Kabarak Center', distanceMeters: 450, minRent: 7500, maxRent: 12500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Rafiki (Kabarak)', distanceMeters: 850, minRent: 6500, maxRent: 11000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Kiamunyi', distanceMeters: 1800, minRent: 8000, maxRent: 14000, popularTypes: ['apartment', 'studio'] },
      { name: 'Mercy Njeri', distanceMeters: 1400, minRent: 7000, maxRent: 11500, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-egerton',
    name: 'Egerton University',
    shortName: 'Egerton',
    slug: 'egerton-university',
    city: 'Njoro',
    county: 'Nakuru',
    website: 'https://egerton.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.egerton,
    description: 'Historic agricultural, scientific, and engineering institution set amidst scenic eucalyptus groves and botanical gardens in Njoro.',
    establishedYear: 1939,
    studentPopulation: '25,000+',
    campuses: [{ id: 'c-egerton-njoro', name: 'Njoro Main Campus', latitude: -0.3704, longitude: 35.9329, radiusKm: 5.5 }],
    areas: [
      { name: 'Egerton Gate', distanceMeters: 450, minRent: 5500, maxRent: 9500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Wright Estate', distanceMeters: 700, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Beeston / Njoro', distanceMeters: 950, minRent: 6000, maxRent: 10000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Ng\'ondu', distanceMeters: 1200, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),

  // ── UASIN GISHU COUNTY ──────────────────────────────────────────────────────
  makeUni({
    id: 'u-moi',
    name: 'Moi University',
    shortName: 'Moi',
    slug: 'moi-university',
    city: 'Eldoret',
    county: 'Uasin Gishu',
    website: 'https://mu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.moi,
    description: 'Pioneering public university in the Kenyan North Rift highlands of Kesses Eldoret with bustling student communities.',
    establishedYear: 1984,
    studentPopulation: '40,000+',
    campuses: [{ id: 'c-moi-kesses', name: 'Kesses Main Campus', latitude: -0.2887, longitude: 35.2974, radiusKm: 6.0 }],
    areas: [
      { name: 'Kesses Center', distanceMeters: 400, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Stage / Cheptiret Rd', distanceMeters: 650, minRent: 5500, maxRent: 9000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Talai Estate', distanceMeters: 850, minRent: 6000, maxRent: 10000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Mabs / Mabati', distanceMeters: 950, minRent: 4500, maxRent: 7500, popularTypes: ['shared_room', 'bedsitter'] }
    ]
  }),
  makeUni({
    id: 'u-uoe',
    name: 'University of Eldoret',
    shortName: 'UoE',
    slug: 'university-of-eldoret',
    city: 'Eldoret',
    county: 'Uasin Gishu',
    website: 'https://uoeld.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.moi,
    description: 'Public university located along Eldoret-Ziwa Road at Chepkoilel specializing in agriculture, forestry, and natural sciences.',
    establishedYear: 2013,
    studentPopulation: '22,000+',
    campuses: [{ id: 'c-uoe-chepkoilel', name: 'Chepkoilel Main Campus', latitude: 0.5758, longitude: 35.3025 }],
    areas: [
      { name: 'Chepkoilel Junction', distanceMeters: 400, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Sogomo', distanceMeters: 750, minRent: 5500, maxRent: 9000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Kimumu', distanceMeters: 1500, minRent: 6500, maxRent: 11500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Action / Eldoret Town', distanceMeters: 2200, minRent: 7000, maxRent: 12000, popularTypes: ['studio', 'apartment'] }
    ]
  }),

  // ── MOMBASA COUNTY ──────────────────────────────────────────────────────────
  makeUni({
    id: 'u-tum',
    name: 'Technical University of Mombasa',
    shortName: 'TUM',
    slug: 'technical-university-of-mombasa',
    city: 'Mombasa',
    county: 'Mombasa',
    website: 'https://tum.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tum,
    description: 'Premier coastal public university located in Tudor Mombasa overlooking the Indian Ocean creek, renowned for marine and civil engineering.',
    establishedYear: 2013,
    studentPopulation: '18,000+',
    campuses: [{ id: 'c-tum-tudor', name: 'Tudor Main Campus', latitude: -4.0369, longitude: 39.6644 }],
    areas: [
      { name: 'Tudor Estate', distanceMeters: 350, minRent: 7500, maxRent: 13500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Buxton', distanceMeters: 750, minRent: 7000, maxRent: 12500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Tononoka', distanceMeters: 950, minRent: 6500, maxRent: 11500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Makupa', distanceMeters: 1100, minRent: 6500, maxRent: 11000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Nyali Bridge Edge', distanceMeters: 1600, minRent: 11000, maxRent: 18500, popularTypes: ['studio', 'apartment'] }
    ]
  }),

  // ── KISUMU COUNTY ───────────────────────────────────────────────────────────
  makeUni({
    id: 'u-maseno',
    name: 'Maseno University',
    shortName: 'Maseno',
    slug: 'maseno-university',
    city: 'Kisumu / Maseno',
    county: 'Kisumu',
    website: 'https://maseno.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.maseno,
    description: 'Renowned public lakeside university straddling the Equator along Kisumu-Busia highway, famous for IT, medicine, and arts.',
    establishedYear: 2001,
    studentPopulation: '26,000+',
    campuses: [
      { id: 'c-maseno-main', name: 'Siriba Main Campus', latitude: -0.0049, longitude: 34.5998 },
      { id: 'c-maseno-kisumu', name: 'Kisumu City Campus', latitude: -0.1022, longitude: 34.7617 }
    ],
    areas: [
      { name: 'Maseno Town', distanceMeters: 350, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Kiboswa Market', distanceMeters: 1400, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Nyawita (Siriba)', distanceMeters: 500, minRent: 4500, maxRent: 7500, popularTypes: ['shared_room', 'bedsitter'] },
      { name: 'Milimani (Kisumu CBD)', distanceMeters: 900, minRent: 9000, maxRent: 16000, popularTypes: ['studio', 'apartment'] }
    ]
  }),

  // ── KAKAMEGA COUNTY ─────────────────────────────────────────────────────────
  makeUni({
    id: 'u-mmust',
    name: 'Masinde Muliro University of Science & Technology',
    shortName: 'MMUST',
    slug: 'mmust-kakamega',
    city: 'Kakamega',
    county: 'Kakamega',
    website: 'https://mmust.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.mmust,
    description: 'Western Kenya science, engineering, and disaster management powerhouse nestled next to Kakamega Tropical Rainforest.',
    establishedYear: 2007,
    studentPopulation: '24,000+',
    campuses: [{ id: 'c-mmust-main', name: 'Lurambi Main Campus', latitude: 0.2891, longitude: 34.7647 }],
    areas: [
      { name: 'Lurambi', distanceMeters: 400, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Kefinco Estate', distanceMeters: 750, minRent: 6000, maxRent: 10500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Milimani (Kakamega)', distanceMeters: 1200, minRent: 8000, maxRent: 14000, popularTypes: ['studio', 'apartment'] },
      { name: 'Sichirai', distanceMeters: 850, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Amalemba', distanceMeters: 1500, minRent: 6000, maxRent: 10000, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),

  // ── NYERI COUNTY ────────────────────────────────────────────────────────────
  makeUni({
    id: 'u-dekut',
    name: 'Dedan Kimathi University of Technology',
    shortName: 'DeKUT',
    slug: 'dekut-nyeri',
    city: 'Nyeri',
    county: 'Nyeri',
    website: 'https://dkut.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.dekut,
    description: 'Premier technological university set along Nyeri-Mweiga road on the foothills of Mount Kenya with an active innovation hub.',
    establishedYear: 2012,
    studentPopulation: '14,000+',
    campuses: [{ id: 'c-dekut-nyeri', name: 'Nyeri Main Campus', latitude: -0.3976, longitude: 36.9609 }],
    areas: [
      { name: 'Bomas (DeKUT Gate)', distanceMeters: 350, minRent: 5500, maxRent: 9500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'King\'ong\'o', distanceMeters: 1200, minRent: 6000, maxRent: 10500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Mweiga Road', distanceMeters: 600, minRent: 6500, maxRent: 11000, popularTypes: ['studio', 'bedsitter'] },
      { name: 'Nyeri Town / Skuta', distanceMeters: 1800, minRent: 7500, maxRent: 12500, popularTypes: ['studio', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-karu',
    name: 'Karatina University',
    shortName: 'KarU',
    slug: 'karatina-university',
    city: 'Karatina',
    county: 'Nyeri',
    website: 'https://karu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.dekut,
    description: 'Scenic highland university at Kagochi in Mathira, Nyeri County specializing in agribusiness, humanities, and applied sciences.',
    establishedYear: 2013,
    studentPopulation: '9,000+',
    campuses: [{ id: 'c-karu-kagochi', name: 'Kagochi Main Campus', latitude: -0.4225, longitude: 37.1472 }],
    areas: [
      { name: 'Kagochi Center', distanceMeters: 400, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Karatina Town', distanceMeters: 2100, minRent: 6000, maxRent: 10500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Ragati', distanceMeters: 900, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),

  // ── REMAINING 39 KENYAN COUNTIES (EVERY COUNTY COVERED!) ────────────────────
  makeUni({
    id: 'u-baringo',
    name: 'Kabarnet University College (Baringo Campus)',
    shortName: 'Kabarnet Campus',
    slug: 'kabarnet-baringo',
    city: 'Kabarnet',
    county: 'Baringo',
    website: 'https://mu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.moi,
    description: 'Higher education and hospitality training hub serving Baringo County on the Tugen Hills ridge.',
    establishedYear: 2014,
    studentPopulation: '3,200+',
    campuses: [{ id: 'c-baringo-kabarnet', name: 'Kabarnet Town Campus', latitude: 0.4919, longitude: 35.7430 }],
    areas: [
      { name: 'Kabarnet CBD', distanceMeters: 450, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Kaptimbor', distanceMeters: 900, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Bondeni (Kabarnet)', distanceMeters: 700, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-buc',
    name: 'Bomet University College',
    shortName: 'BUC',
    slug: 'bomet-university-college',
    city: 'Bomet',
    county: 'Bomet',
    website: 'https://buc.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.egerton,
    description: 'Public university college in Bomet Town (constituent of Moi University) serving the South Rift tea belt.',
    establishedYear: 2017,
    studentPopulation: '5,000+',
    campuses: [{ id: 'c-buc-main', name: 'Bomet Main Campus', latitude: -0.7813, longitude: 35.3416 }],
    areas: [
      { name: 'Silibwet', distanceMeters: 550, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Bomet Town Center', distanceMeters: 600, minRent: 5000, maxRent: 9000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Chepngaina', distanceMeters: 950, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-kibu',
    name: 'Kibabii University',
    shortName: 'KIBU',
    slug: 'kibabii-university',
    city: 'Bungoma',
    county: 'Bungoma',
    website: 'https://kibu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.mmust,
    description: 'Chartered public university along Bungoma-Chwele highway recognized for ICT, education, and applied sciences.',
    establishedYear: 2015,
    studentPopulation: '12,000+',
    campuses: [{ id: 'c-kibu-main', name: 'Kibabii Main Campus', latitude: 0.6161, longitude: 34.5245 }],
    areas: [
      { name: 'Tuuti / Kibabii', distanceMeters: 400, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Mayanja', distanceMeters: 750, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Kanduyi (Bungoma)', distanceMeters: 1800, minRent: 5500, maxRent: 9500, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-alupe',
    name: 'Alupe University',
    shortName: 'Alupe',
    slug: 'alupe-university',
    city: 'Busia',
    county: 'Busia',
    website: 'https://au.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.maseno,
    description: 'Chartered public university near Busia border town specializing in health sciences, education, and business.',
    establishedYear: 2022,
    studentPopulation: '6,500+',
    campuses: [{ id: 'c-alupe-main', name: 'Alupe Main Campus', latitude: 0.4932, longitude: 34.1422 }],
    areas: [
      { name: 'Alupe Gate', distanceMeters: 350, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Korinda', distanceMeters: 1100, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Burumba (Busia Town)', distanceMeters: 1900, minRent: 5500, maxRent: 9500, popularTypes: ['studio', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-elgeyo',
    name: 'Iten University Campus (Elgeyo-Marakwet)',
    shortName: 'Iten Campus',
    slug: 'iten-elgeyo-marakwet',
    city: 'Iten',
    county: 'Elgeyo-Marakwet',
    website: 'https://uoeld.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.moi,
    description: 'High-altitude sports science, education, and community development campus overlooking Kerio Valley in Iten.',
    establishedYear: 2015,
    studentPopulation: '2,800+',
    campuses: [{ id: 'c-elgeyo-iten', name: 'Iten Town Campus', latitude: 0.6703, longitude: 35.5081 }],
    areas: [
      { name: 'Iten Town Center', distanceMeters: 400, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Kapsowar Rd', distanceMeters: 750, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Chepkorio View', distanceMeters: 950, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-uoem',
    name: 'University of Embu',
    shortName: 'UoEm',
    slug: 'university-of-embu',
    city: 'Embu',
    county: 'Embu',
    website: 'https://embuni.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.dekut,
    description: 'Top-ranked public university along Embu-Meru highway renowned for disciplined STEM and agricultural research.',
    establishedYear: 2016,
    studentPopulation: '13,000+',
    campuses: [{ id: 'c-uoem-main', name: 'Embu Main Campus', latitude: -0.5142, longitude: 37.4571 }],
    areas: [
      { name: 'Kangaru', distanceMeters: 350, minRent: 5000, maxRent: 9000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Njukiri', distanceMeters: 800, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Kamiu', distanceMeters: 950, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Embu Town (Blue Valley)', distanceMeters: 1600, minRent: 6500, maxRent: 11500, popularTypes: ['studio', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-gau',
    name: 'Garissa University',
    shortName: 'GaU',
    slug: 'garissa-university',
    city: 'Garissa',
    county: 'Garissa',
    website: 'https://gau.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tum,
    description: 'First chartered public university in North Eastern Kenya specializing in dryland agriculture, business, and education.',
    establishedYear: 2017,
    studentPopulation: '5,500+',
    campuses: [{ id: 'c-gau-main', name: 'Garissa Main Campus', latitude: -0.4532, longitude: 39.6461 }],
    areas: [
      { name: 'Bula Punda', distanceMeters: 500, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Garissa Ndogo', distanceMeters: 850, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Iftin', distanceMeters: 1200, minRent: 5500, maxRent: 9500, popularTypes: ['bedsitter', 'studio'] }
    ]
  }),
  makeUni({
    id: 'u-tmu',
    name: 'Tom Mboya University',
    shortName: 'TMU',
    slug: 'tom-mboya-university',
    city: 'Homa Bay',
    county: 'Homa Bay',
    website: 'https://tmu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.maseno,
    description: 'Lakeside chartered public university in Homa Bay Town overlooking Winam Gulf and Ruma National Park.',
    establishedYear: 2022,
    studentPopulation: '7,000+',
    campuses: [{ id: 'c-tmu-main', name: 'Homa Bay Main Campus', latitude: -0.5273, longitude: 34.4571 }],
    areas: [
      { name: 'Makongeni (Homa Bay)', distanceMeters: 450, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Sofia Estate', distanceMeters: 800, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Shauri Yako', distanceMeters: 950, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),
  makeUni({
    id: 'u-isiolo',
    name: 'Isiolo University Centre (KEMU / MUST Hub)',
    shortName: 'Isiolo Campus',
    slug: 'isiolo-university-centre',
    city: 'Isiolo',
    county: 'Isiolo',
    website: 'https://must.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.usiu,
    description: 'Regional university campus supporting northern corridor business, veterinary, and tourism students in Isiolo Town.',
    establishedYear: 2016,
    studentPopulation: '2,400+',
    campuses: [{ id: 'c-isiolo-town', name: 'Isiolo Town Study Campus', latitude: 0.3546, longitude: 37.5822 }],
    areas: [
      { name: 'Kambi Garba', distanceMeters: 550, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Wabera Estate', distanceMeters: 650, minRent: 5000, maxRent: 9000, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Bula Pesa', distanceMeters: 900, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-anu',
    name: 'Africa Nazarene University',
    shortName: 'ANU',
    slug: 'africa-nazarene-university',
    city: 'Ongata Rongai',
    county: 'Kajiado',
    website: 'https://anu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.kabarak,
    description: 'Chartered private Christian university set on a tranquil savannah campus along Maasai Lodge Road in Kajiado North.',
    establishedYear: 1994,
    studentPopulation: '6,500+',
    campuses: [{ id: 'c-anu-rongai', name: 'Rongai Main Campus', latitude: -1.4046, longitude: 36.7582 }],
    areas: [
      { name: 'Maasai Lodge', distanceMeters: 400, minRent: 7500, maxRent: 13000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Rimpa', distanceMeters: 1200, minRent: 7000, maxRent: 12000, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Ongata Rongai Town', distanceMeters: 1600, minRent: 8000, maxRent: 14000, popularTypes: ['studio', 'apartment'] },
      { name: 'Tuala', distanceMeters: 950, minRent: 6500, maxRent: 11000, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),
  makeUni({
    id: 'u-uok',
    name: 'University of Kabianga',
    shortName: 'UoK',
    slug: 'university-of-kabianga',
    city: 'Kericho',
    county: 'Kericho',
    website: 'https://kabianga.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.egerton,
    description: 'Lush public university amidst Kericho emerald tea estates offering education, agricultural sciences, and nursing.',
    establishedYear: 2013,
    studentPopulation: '10,500+',
    campuses: [{ id: 'c-uok-main', name: 'Kabianga Main Campus', latitude: -0.4437, longitude: 35.1469 }],
    areas: [
      { name: 'Kabianga Gate', distanceMeters: 350, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Kapsoit', distanceMeters: 1400, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Chepnyogaa', distanceMeters: 750, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),
  makeUni({
    id: 'u-pwani',
    name: 'Pwani University',
    shortName: 'Pwani',
    slug: 'pwani-university',
    city: 'Kilifi',
    county: 'Kilifi',
    website: 'https://pu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tum,
    description: 'Vibrant coastal public university in Kilifi Town leading marine biology, coastal ecology, and hospitality education.',
    establishedYear: 2013,
    studentPopulation: '11,000+',
    campuses: [{ id: 'c-pwani-kilifi', name: 'Kilifi Main Campus', latitude: -3.6226, longitude: 39.8453 }],
    areas: [
      { name: 'Kilifi Gate / Mnarani', distanceMeters: 450, minRent: 5500, maxRent: 10000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Kibaoni (Kilifi)', distanceMeters: 700, minRent: 5000, maxRent: 9000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Bofa Road', distanceMeters: 1200, minRent: 7500, maxRent: 13500, popularTypes: ['studio', 'apartment'] },
      { name: 'Kiwandani', distanceMeters: 850, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-kyu',
    name: 'Kirinyaga University',
    shortName: 'KyU',
    slug: 'kirinyaga-university',
    city: 'Kerugoya / Kutus',
    county: 'Kirinyaga',
    website: 'https://kyu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.dekut,
    description: 'Public university located at Kutus Town on the southern slopes of Mount Kenya specializing in computing, health, and business.',
    establishedYear: 2016,
    studentPopulation: '9,000+',
    campuses: [{ id: 'c-kyu-kutus', name: 'Kutus Main Campus', latitude: -0.5681, longitude: 37.3193 }],
    areas: [
      { name: 'Kutus Center', distanceMeters: 350, minRent: 4500, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Mjini (Kutus)', distanceMeters: 600, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Kagio Road', distanceMeters: 1100, minRent: 5000, maxRent: 9000, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-kisii',
    name: 'Kisii University',
    shortName: 'KSU',
    slug: 'kisii-university',
    city: 'Kisii',
    county: 'Kisii',
    website: 'https://kisiiuniversity.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.mmust,
    description: 'Major public university in Mwembe Kisii serving South Nyanza across law, medicine, agriculture, and ICT.',
    establishedYear: 2013,
    studentPopulation: '22,000+',
    campuses: [{ id: 'c-kisii-main', name: 'Mwembe Main Campus', latitude: -0.6889, longitude: 34.7824 }],
    areas: [
      { name: 'Mwembe Estate', distanceMeters: 350, minRent: 5000, maxRent: 9000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Nyanchwa', distanceMeters: 900, minRent: 6000, maxRent: 10500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Jogoo Estate', distanceMeters: 1100, minRent: 5500, maxRent: 9500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Daraja Mbili', distanceMeters: 1400, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-seku',
    name: 'South Eastern Kenya University',
    shortName: 'SEKU',
    slug: 'south-eastern-kenya-university',
    city: 'Kitui / Kwa Vonza',
    county: 'Kitui',
    website: 'https://seku.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.kabarak,
    description: 'Chartered public university at Kwa Vonza in Kitui County leading arid-land science, water engineering, and business.',
    establishedYear: 2013,
    studentPopulation: '9,500+',
    campuses: [{ id: 'c-seku-main', name: 'Kwa Vonza Main Campus', latitude: -1.3219, longitude: 37.7562 }],
    areas: [
      { name: 'Kwa Vonza Market', distanceMeters: 450, minRent: 4000, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Kwa Mbuu', distanceMeters: 850, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Kitui Town (Majengo)', distanceMeters: 2400, minRent: 5500, maxRent: 9500, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-kwale',
    name: 'TUM Kwale & Ukunda Campus',
    shortName: 'TUM Kwale',
    slug: 'tum-kwale-campus',
    city: 'Kwale / Ukunda',
    county: 'Kwale',
    website: 'https://tum.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tum,
    description: 'South Coast university campus in Kwale supporting hospitality, marine logistics, and business management students.',
    establishedYear: 2015,
    studentPopulation: '2,600+',
    campuses: [{ id: 'c-kwale-main', name: 'Kwale / Ukunda Campus', latitude: -4.1737, longitude: 39.4521 }],
    areas: [
      { name: 'Kwale Town', distanceMeters: 450, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Ukunda Junction', distanceMeters: 1600, minRent: 6500, maxRent: 11500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Diani Mainland', distanceMeters: 2100, minRent: 8000, maxRent: 14000, popularTypes: ['studio', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-laikipia',
    name: 'Laikipia University',
    shortName: 'Laikipia',
    slug: 'laikipia-university',
    city: 'Nyahururu',
    county: 'Laikipia',
    website: 'https://laikipia.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.egerton,
    description: 'Highland public university located along Nyahururu-Nakuru road in Laikipia known for education, arts, and environmental sciences.',
    establishedYear: 2013,
    studentPopulation: '10,000+',
    campuses: [{ id: 'c-laikipia-main', name: 'Nyahururu Main Campus', latitude: 0.0258, longitude: 36.2712 }],
    areas: [
      { name: 'Kariandusi / Gate', distanceMeters: 400, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Kwa Chege', distanceMeters: 750, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Nyahururu Town (Mairo)', distanceMeters: 1800, minRent: 5500, maxRent: 10000, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-lamu',
    name: 'Lamu Maritime & Pwani Study Centre',
    shortName: 'Lamu Campus',
    slug: 'lamu-study-centre',
    city: 'Lamu / Mokowe',
    county: 'Lamu',
    website: 'https://pu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tum,
    description: 'Coastal heritage and maritime university centre serving Lamu Island and Mokowe mainland students.',
    establishedYear: 2018,
    studentPopulation: '1,400+',
    campuses: [{ id: 'c-lamu-mokowe', name: 'Mokowe & Lamu Campus', latitude: -2.2389, longitude: 40.8617 }],
    areas: [
      { name: 'Mokowe Mainland', distanceMeters: 450, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Lamu Old Town', distanceMeters: 1400, minRent: 6500, maxRent: 11500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Hindi Town', distanceMeters: 1700, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-mksu',
    name: 'Machakos University',
    shortName: 'MksU',
    slug: 'machakos-university',
    city: 'Machakos',
    county: 'Machakos',
    website: 'https://mksu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.strathmore,
    description: 'Fast-growing public university in Machakos Town specializing in engineering, hospitality, fashion design, and IT.',
    establishedYear: 2016,
    studentPopulation: '15,000+',
    campuses: [{ id: 'c-mksu-main', name: 'Machakos Main Campus', latitude: -1.5293, longitude: 37.2625 }],
    areas: [
      { name: 'Mumbuni', distanceMeters: 450, minRent: 5500, maxRent: 9500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Katoloni', distanceMeters: 750, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Eastleigh (Machakos)', distanceMeters: 850, minRent: 6000, maxRent: 10500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Athi River (Daystar Corridor)', distanceMeters: 2200, minRent: 8500, maxRent: 14500, popularTypes: ['studio', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-lukenya',
    name: 'Lukenya University (Makueni)',
    shortName: 'Lukenya',
    slug: 'lukenya-university-makueni',
    city: 'Mtito Andei / Wote',
    county: 'Makueni',
    website: 'https://lukenyauniversity.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.kabarak,
    description: 'Chartered green university along Mombasa Road in Makueni County focused on dryland agriculture, ICT, and education.',
    establishedYear: 2022,
    studentPopulation: '4,200+',
    campuses: [{ id: 'c-lukenya-main', name: 'Makueni Main Campus', latitude: -2.6524, longitude: 38.1225 }],
    areas: [
      { name: 'Kambu Market', distanceMeters: 500, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Mtito Andei', distanceMeters: 1600, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Wote Town', distanceMeters: 2100, minRent: 5500, maxRent: 9500, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-mandera',
    name: 'Mandera University Study Campus',
    shortName: 'Mandera Campus',
    slug: 'mandera-university-campus',
    city: 'Mandera',
    county: 'Mandera',
    website: 'https://gau.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tum,
    description: 'Regional higher education study hub in Mandera Town offering business, public administration, and education programs.',
    establishedYear: 2017,
    studentPopulation: '1,600+',
    campuses: [{ id: 'c-mandera-town', name: 'Mandera Town Campus', latitude: 3.9373, longitude: 41.8569 }],
    areas: [
      { name: 'Bula Mpya', distanceMeters: 450, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Mandera CBD', distanceMeters: 650, minRent: 5000, maxRent: 9000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Shafshafey', distanceMeters: 1100, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-marsabit',
    name: 'Marsabit University Study Centre',
    shortName: 'Marsabit Campus',
    slug: 'marsabit-university-centre',
    city: 'Marsabit',
    county: 'Marsabit',
    website: 'https://mku.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.usiu,
    description: 'Northern Kenya highland campus on Mount Marsabit supporting renewable energy, agribusiness, and nursing trainees.',
    establishedYear: 2016,
    studentPopulation: '1,800+',
    campuses: [{ id: 'c-marsabit-town', name: 'Marsabit Town Campus', latitude: 2.3369, longitude: 37.9904 }],
    areas: [
      { name: 'Manyatta Jillo', distanceMeters: 500, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Marsabit Town', distanceMeters: 600, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Dakabaricha', distanceMeters: 1100, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-must',
    name: 'Meru University of Science & Technology',
    shortName: 'MUST',
    slug: 'meru-university-must',
    city: 'Meru / Nchiru',
    county: 'Meru',
    website: 'https://must.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.dekut,
    description: 'Premier Mount Kenya East science and engineering university situated at Nchiru along Meru-Maua highway.',
    establishedYear: 2013,
    studentPopulation: '16,000+',
    campuses: [{ id: 'c-must-nchiru', name: 'Nchiru Main Campus', latitude: 0.1372, longitude: 37.7094 }],
    areas: [
      { name: 'Nchiru Market', distanceMeters: 350, minRent: 4500, maxRent: 8500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Kianjai', distanceMeters: 1200, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Makutano (Meru Town)', distanceMeters: 2200, minRent: 7000, maxRent: 12500, popularTypes: ['studio', 'apartment'] },
      { name: 'Kunene', distanceMeters: 650, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] }
    ]
  }),
  makeUni({
    id: 'u-rongo',
    name: 'Rongo University',
    shortName: 'Rongo',
    slug: 'rongo-university',
    city: 'Rongo',
    county: 'Migori',
    website: 'https://rongovarsity.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.maseno,
    description: 'Public university at Kitere Hills in Migori County recognized for journalism, media studies, and agricultural sciences.',
    establishedYear: 2016,
    studentPopulation: '9,500+',
    campuses: [{ id: 'c-rongo-kitere', name: 'Kitere Main Campus', latitude: -0.7712, longitude: 34.5964 }],
    areas: [
      { name: 'Kitere Gate', distanceMeters: 350, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Rongo Town', distanceMeters: 1500, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Kanga Junction', distanceMeters: 850, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),
  makeUni({
    id: 'u-mut',
    name: 'Murang\'a University of Technology',
    shortName: 'MUT',
    slug: 'muranga-university',
    city: 'Murang\'a',
    county: 'Murang\'a',
    website: 'https://mut.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.dekut,
    description: 'Public engineering and technology university overlooking Murang\'a Town along Kiharu Road.',
    establishedYear: 2016,
    studentPopulation: '12,000+',
    campuses: [{ id: 'c-mut-main', name: 'Murang\'a Main Campus', latitude: -0.7156, longitude: 37.1476 }],
    areas: [
      { name: 'Mjini / Kiharu', distanceMeters: 400, minRent: 4500, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Mukuyu', distanceMeters: 850, minRent: 5000, maxRent: 9000, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Vidhu Ramji', distanceMeters: 650, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),
  makeUni({
    id: 'u-ueab',
    name: 'University of Eastern Africa, Baraton',
    shortName: 'UEAB Baraton',
    slug: 'baraton-university',
    city: 'Kapsabet / Baraton',
    county: 'Nandi',
    website: 'https://ueab.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.moi,
    description: 'Chartered private university nestled in the lush Nandi Hills renowned for nursing, biomedical sciences, and business.',
    establishedYear: 1991,
    studentPopulation: '6,000+',
    campuses: [{ id: 'c-ueab-baraton', name: 'Baraton Main Campus', latitude: 0.2564, longitude: 35.0835 }],
    areas: [
      { name: 'Baraton Center', distanceMeters: 350, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Chemundu', distanceMeters: 850, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Kapsabet Town', distanceMeters: 2400, minRent: 6000, maxRent: 10500, popularTypes: ['studio', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-mmarau',
    name: 'Maasai Mara University',
    shortName: 'MMARAU',
    slug: 'maasai-mara-university',
    city: 'Narok',
    county: 'Narok',
    website: 'https://mmarau.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.kabarak,
    description: 'Public university in Narok Town specializing in wildlife conservation, tourism management, and humanities.',
    establishedYear: 2013,
    studentPopulation: '14,000+',
    campuses: [{ id: 'c-mmarau-narok', name: 'Narok Main Campus', latitude: -1.0937, longitude: 35.8624 }],
    areas: [
      { name: 'Total / University Gate', distanceMeters: 400, minRent: 4500, maxRent: 8500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Majengo (Narok)', distanceMeters: 850, minRent: 5000, maxRent: 9000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'London Estate (Narok)', distanceMeters: 1100, minRent: 5500, maxRent: 9500, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-nyamira',
    name: 'Nyamira University Campus (Kisii North)',
    shortName: 'Nyamira Campus',
    slug: 'nyamira-university-campus',
    city: 'Nyamira',
    county: 'Nyamira',
    website: 'https://kisiiuniversity.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.mmust,
    description: 'Highland university campus serving Nyamira County students in business, education, and community health.',
    establishedYear: 2015,
    studentPopulation: '3,000+',
    campuses: [{ id: 'c-nyamira-town', name: 'Nyamira Town Campus', latitude: -0.5633, longitude: 34.9358 }],
    areas: [
      { name: 'Nyamira Town', distanceMeters: 450, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Sironga', distanceMeters: 900, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Kebirigo', distanceMeters: 1500, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-nyandarua',
    name: 'Nyandarua University College',
    shortName: 'Nyandarua Univ',
    slug: 'nyandarua-university-college',
    city: 'Ol Kalou',
    county: 'Nyandarua',
    website: 'https://nyandaruauniversity.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.egerton,
    description: 'Highland university college along Ol Kalou-Nyahururu corridor focusing on sustainable agriculture and STEM.',
    establishedYear: 2017,
    studentPopulation: '3,400+',
    campuses: [{ id: 'c-nyandarua-olkalou', name: 'Ol Kalou Main Campus', latitude: -0.2665, longitude: 36.3788 }],
    areas: [
      { name: 'Ol Kalou Town', distanceMeters: 500, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Kaimbaga', distanceMeters: 950, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Huruma (Ol Kalou)', distanceMeters: 750, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] }
    ]
  }),
  makeUni({
    id: 'u-samburu',
    name: 'Maralal University Study Centre (Laikipia Samburu)',
    shortName: 'Maralal Campus',
    slug: 'maralal-samburu-campus',
    city: 'Maralal',
    county: 'Samburu',
    website: 'https://laikipia.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.kabarak,
    description: 'Regional highland campus serving Samburu County students in rangeland ecology, education, and commerce.',
    establishedYear: 2015,
    studentPopulation: '1,900+',
    campuses: [{ id: 'c-samburu-maralal', name: 'Maralal Town Campus', latitude: 1.0968, longitude: 36.6980 }],
    areas: [
      { name: 'Maralal Town Center', distanceMeters: 450, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Loikas', distanceMeters: 800, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Milimani (Maralal)', distanceMeters: 1100, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-jooust',
    name: 'Jaramogi Oginga Odinga University of Science & Technology',
    shortName: 'JOOUST',
    slug: 'jooust-bondo',
    city: 'Bondo',
    county: 'Siaya',
    website: 'https://jooust.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.maseno,
    description: 'Chartered Lake Victoria university in Bondo Town driving blue-economy aquaculture, renewable energy, and engineering.',
    establishedYear: 2013,
    studentPopulation: '14,500+',
    campuses: [{ id: 'c-jooust-bondo', name: 'Bondo Main Campus', latitude: -0.0941, longitude: 34.2591 }],
    areas: [
      { name: 'Bondo Gate / Bar Kowino', distanceMeters: 350, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Sinapanga', distanceMeters: 650, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Maranda', distanceMeters: 1200, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] }
    ]
  }),
  makeUni({
    id: 'u-ttu',
    name: 'Taita Taveta University',
    shortName: 'TTU',
    slug: 'taita-taveta-university',
    city: 'Voi',
    county: 'Taita-Taveta',
    website: 'https://ttu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tum,
    description: 'Leading Kenyan mining, mineral processing, and engineering university at Ngerenyi near Voi and Tsavo National Park.',
    establishedYear: 2016,
    studentPopulation: '7,000+',
    campuses: [{ id: 'c-ttu-voi', name: 'Voi Main Campus', latitude: -3.4091, longitude: 38.5012 }],
    areas: [
      { name: 'Ngerenyi / TTU Gate', distanceMeters: 400, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Sikujua (Voi)', distanceMeters: 1300, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Voi CBD / Kariokor', distanceMeters: 1900, minRent: 5500, maxRent: 9500, popularTypes: ['studio', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-tanariver',
    name: 'Hola University Study Centre (Tana River)',
    shortName: 'Hola Campus',
    slug: 'hola-tana-river',
    city: 'Hola',
    county: 'Tana River',
    website: 'https://pu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tum,
    description: 'Riverine agricultural, irrigation engineering, and education study hub in Hola serving Tana River County.',
    establishedYear: 2018,
    studentPopulation: '1,500+',
    campuses: [{ id: 'c-tanariver-hola', name: 'Hola Town Campus', latitude: -1.4995, longitude: 40.0309 }],
    areas: [
      { name: 'Hola Town Center', distanceMeters: 450, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Makutano (Hola)', distanceMeters: 700, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Laza Estate', distanceMeters: 1000, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'studio'] }
    ]
  }),
  makeUni({
    id: 'u-chuka',
    name: 'Chuka University',
    shortName: 'Chuka',
    slug: 'chuka-university',
    city: 'Chuka',
    county: 'Tharaka-Nithi',
    website: 'https://chuka.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.dekut,
    description: 'Vibrant chartered public university at Ndagani along Embu-Meru highway renowned for sciences, arts, and nursing.',
    establishedYear: 2013,
    studentPopulation: '22,000+',
    campuses: [{ id: 'c-chuka-ndagani', name: 'Ndagani Main Campus', latitude: -0.3193, longitude: 37.6579 }],
    areas: [
      { name: 'Ndagani', distanceMeters: 350, minRent: 4500, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Marine / Gate B', distanceMeters: 500, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Chuka Town', distanceMeters: 1500, minRent: 6000, maxRent: 10500, popularTypes: ['studio', 'apartment'] },
      { name: 'Kaanwa', distanceMeters: 900, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),
  makeUni({
    id: 'u-transnzoia',
    name: 'Kitale University Campus (Trans-Nzoia)',
    shortName: 'Kitale Campus',
    slug: 'kitale-trans-nzoia',
    city: 'Kitale',
    county: 'Trans-Nzoia',
    website: 'https://uoeld.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.mmust,
    description: 'Agricultural breadbasket university hub in Kitale Town offering agribusiness, education, and business degrees.',
    establishedYear: 2014,
    studentPopulation: '4,500+',
    campuses: [{ id: 'c-transnzoia-kitale', name: 'Kitale Town Campus', latitude: 1.0191, longitude: 35.0023 }],
    areas: [
      { name: 'Section 6 (Kitale)', distanceMeters: 500, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Milimani (Kitale)', distanceMeters: 900, minRent: 6500, maxRent: 11500, popularTypes: ['studio', 'apartment'] },
      { name: 'Kipsongo / Bondeni', distanceMeters: 850, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),
  makeUni({
    id: 'u-tuc',
    name: 'Turkana University College',
    shortName: 'TUC',
    slug: 'turkana-university-college',
    city: 'Lodwar',
    county: 'Turkana',
    website: 'https://tuc.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.moi,
    description: 'Public university college in Lodwar specializing in dryland natural resources, renewable energy, and business.',
    establishedYear: 2017,
    studentPopulation: '3,800+',
    campuses: [{ id: 'c-tuc-lodwar', name: 'Lodwar Main Campus', latitude: 3.1191, longitude: 35.5973 }],
    areas: [
      { name: 'Kanamkemer', distanceMeters: 500, minRent: 4500, maxRent: 8500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Lodwar Town Center', distanceMeters: 950, minRent: 5000, maxRent: 9000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'California Estate (Lodwar)', distanceMeters: 850, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'shared_room'] }
    ]
  }),
  makeUni({
    id: 'u-kafu',
    name: 'Kaimosi Friends University',
    shortName: 'KAFU',
    slug: 'kaimosi-friends-university',
    city: 'Kaimosi',
    county: 'Vihiga',
    website: 'https://kafu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.mmust,
    description: 'Chartered public university in Vihiga County set amidst tranquil Kaimosi forest hills offering nursing, IT, and education.',
    establishedYear: 2022,
    studentPopulation: '8,500+',
    campuses: [{ id: 'c-kafu-main', name: 'Kaimosi Main Campus', latitude: 0.1306, longitude: 34.8439 }],
    areas: [
      { name: 'Cheptulu', distanceMeters: 450, minRent: 4000, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Shamakhokho', distanceMeters: 1100, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Mbale Town', distanceMeters: 1900, minRent: 5500, maxRent: 9500, popularTypes: ['bedsitter', 'apartment'] }
    ]
  }),
  makeUni({
    id: 'u-wajir',
    name: 'Wajir University Study Campus',
    shortName: 'Wajir Campus',
    slug: 'wajir-university-campus',
    city: 'Wajir',
    county: 'Wajir',
    website: 'https://gau.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.tum,
    description: 'Regional public university outreach campus in Wajir Town supporting pastoral systems, education, and business students.',
    establishedYear: 2017,
    studentPopulation: '1,700+',
    campuses: [{ id: 'c-wajir-town', name: 'Wajir Town Campus', latitude: 1.7471, longitude: 40.0573 }],
    areas: [
      { name: 'Wajir Bor Rd', distanceMeters: 500, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'shared_room'] },
      { name: 'Jogoo (Wajir)', distanceMeters: 750, minRent: 4500, maxRent: 7500, popularTypes: ['bedsitter', 'hostel'] },
      { name: 'Halane', distanceMeters: 950, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'studio'] }
    ]
  }),
  makeUni({
    id: 'u-westpokot',
    name: 'Kapenguria University Campus (West Pokot)',
    shortName: 'Kapenguria Campus',
    slug: 'kapenguria-west-pokot',
    city: 'Kapenguria / Makutano',
    county: 'West Pokot',
    website: 'https://mu.ac.ke',
    imageUrl: UNIVERSITY_CAMPUS_IMAGES.moi,
    description: 'Highland university campus serving West Pokot County in Makutano/Kapenguria across education, social sciences, and commerce.',
    establishedYear: 2015,
    studentPopulation: '2,500+',
    campuses: [{ id: 'c-westpokot-makutano', name: 'Makutano Campus', latitude: 1.2403, longitude: 35.1112 }],
    areas: [
      { name: 'Makutano Town', distanceMeters: 400, minRent: 4500, maxRent: 8000, popularTypes: ['bedsitter', 'studio'] },
      { name: 'Kapenguria CBD', distanceMeters: 1100, minRent: 5000, maxRent: 8500, popularTypes: ['bedsitter', 'apartment'] },
      { name: 'Kamito', distanceMeters: 850, minRent: 4000, maxRent: 7000, popularTypes: ['bedsitter', 'hostel'] }
    ]
  })
];

export function filterUniversitiesByCountyAndQuery(
  universities: University[],
  county?: string,
  query?: string
): University[] {
  let result = [...universities];

  if (county && county !== 'all') {
    const cNorm = county.trim().toLowerCase();
    result = result.filter((u) => u.county.trim().toLowerCase() === cNorm);
  }

  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    result = result.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.shortName.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.county.toLowerCase().includes(q) ||
        u.campuses.some((c) => c.name.toLowerCase().includes(q)) ||
        (u.accommodationAreas || []).some((a) => a.name.toLowerCase().includes(q))
    );
  }

  return result;
}

export function getCountyDirectorySummary(
  universities: University[]
): Array<{ county: string; universityCount: number; areaCount: number }> {
  const map = new Map<string, { universityCount: number; areaCount: number }>();

  for (const county of KENYA_COUNTIES) {
    map.set(county, { universityCount: 0, areaCount: 0 });
  }

  for (const u of universities) {
    const entry = map.get(u.county) || { universityCount: 0, areaCount: 0 };
    entry.universityCount += 1;
    entry.areaCount += u.accommodationAreas?.length || 0;
    map.set(u.county, entry);
  }

  return Array.from(map.entries()).map(([county, counts]) => ({
    county,
    ...counts
  }));
}

export function buildAllCampusAreaProperties(
  universities: University[],
  flagshipProperties: Property[]
): Property[] {
  const uniMap = new Map(universities.map((u) => [u.id, u]));

  // Update flagship properties so primary photo = actual university picture, and room interior = secondary slide
  const upgradedFlagship: Property[] = flagshipProperties.map((prop) => {
    const uni = uniMap.get(prop.nearestUniversityId);
    if (!uni || !uni.imageUrl) return prop;

    const existingInterior =
      prop.images.find((img) => !img.url.includes('/uni_'))?.url ||
      ROOM_GALLERY_BY_TYPE[prop.propertyType] ||
      ROOM_GALLERY_BY_TYPE.studio;

    return {
      ...prop,
      county: uni.county,
      images: [
        {
          id: `${prop.id}-uni-primary`,
          propertyId: prop.id,
          url: uni.imageUrl,
          caption: `${uni.shortName} campus landmark (${prop.neighborhood})`,
          isPrimary: true,
          displayOrder: 1
        },
        {
          id: `${prop.id}-room-interior`,
          propertyId: prop.id,
          url: existingInterior,
          caption: prop.images[0]?.caption || `${prop.propertyType.replace('_', ' ')} interior view`,
          isPrimary: false,
          displayOrder: 2
        }
      ]
    };
  });

  // Track (uniId + neighborhood) already represented so we generate crisp, non-redundant listings per area
  const coveredKeys = new Set(
    upgradedFlagship.map((p) => `${p.nearestUniversityId}:${p.neighborhood.toLowerCase()}`)
  );

  const generated: Property[] = [];
  const baseTime = new Date('2026-10-20T09:00:00Z').getTime();

  universities.forEach((uni, uIdx) => {
    const campus = uni.campuses[0];
    const areas = uni.accommodationAreas || [];
    if (!campus || areas.length === 0) return;

    areas.forEach((area, aIdx) => {
      const areaKey = `${uni.id}:${area.name.toLowerCase()}`;
      if (coveredKeys.has(areaKey)) return;

      const propType = area.popularTypes[aIdx % area.popularTypes.length] || 'bedsitter';
      const rentStep = Math.round(((area.minRent + area.maxRent) / 2) / 500) * 500;
      const isLandlordOne = (uIdx + aIdx) % 2 === 0;
      const id = `prop-${uni.id.replace(/^u-/, '')}-area-${aIdx + 1}`;
      const roomImg = ROOM_GALLERY_BY_TYPE[propType] || ROOM_GALLERY_BY_TYPE.bedsitter;

      const typeTitle =
        propType === 'studio'
          ? 'Student Studio Suites'
          : propType === 'apartment'
          ? '1-Bedroom Student Residence'
          : propType === 'shared_room'
          ? 'Executive Shared Hostel'
          : propType === 'hostel'
          ? 'Campus Student Hostel'
          : 'Sunlit Student Bedsitters';

      const latOffset = ((aIdx % 3) - 1) * 0.0045;
      const lngOffset = (((aIdx + 1) % 3) - 1) * 0.0045;
      const timestamp = new Date(baseTime - (uIdx * 5 + aIdx) * 3600_000).toISOString();

      generated.push({
        id,
        landlordId: isLandlordOne ? 'usr-landlord-1' : 'usr-landlord-2',
        landlordName: isLandlordOne
          ? 'David Mwangi (Apex Student Living)'
          : 'Grace Chebet (Greenview Hostels)',
        landlordPhone: isLandlordOne ? '+254 733 456 789' : '+254 720 987 654',
        landlordEmail: isLandlordOne
          ? 'mwangi.properties@gmail.com'
          : 'chebet.accommodations@gmail.com',
        landlordVerified: true,
        title: `${area.name} ${typeTitle} (${uni.shortName})`,
        description: `Verified student accommodation in ${area.name}, ${uni.county} County, positioned ${area.distanceMeters}m (${area.walkingMinutes} min walk) from ${uni.name} — ${campus.name}. Includes constant water supply, perimeter security, prepaid power sub-meters, and zero broker fees.`,
        propertyType: propType,
        address: `${area.name}, ${uni.city}, ${uni.county} County`,
        city: uni.city,
        neighborhood: area.name,
        county: uni.county,
        latitude: Number((campus.latitude + latOffset).toFixed(4)),
        longitude: Number((campus.longitude + lngOffset).toFixed(4)),
        nearestUniversityId: uni.id,
        nearestUniversityName: uni.name,
        nearestCampusId: campus.id,
        nearestCampusName: campus.name,
        distanceToCampusMeters: area.distanceMeters,
        walkingMinutes: area.walkingMinutes,
        pricePerMonth: rentStep,
        currency: 'KES',
        deposit: rentStep,
        availableFrom: '2026-11-15',
        isAvailable: true,
        isVerified: true,
        isFeatured: aIdx === 0,
        bedrooms: 1,
        bathrooms: 1,
        maxOccupants: propType === 'shared_room' ? 2 : 1,
        ratingAverage: Number((4.6 + ((uIdx + aIdx) % 4) * 0.1).toFixed(2)),
        reviewsCount: 6 + ((uIdx + aIdx) % 14),
        viewsCount: 120 + (uIdx * 17 + aIdx * 23) % 240,
        inquiriesCount: 4 + ((uIdx + aIdx) % 11),
        lastConfirmedAt: '2026-10-30T10:00:00Z',
        images: [
          {
            id: `${id}-img-1`,
            propertyId: id,
            url: uni.imageUrl || UNIVERSITY_CAMPUS_IMAGES.strathmore,
            caption: `${uni.shortName} Campus proximity (${area.name}, ${uni.county} County)`,
            isPrimary: true,
            displayOrder: 1
          },
          {
            id: `${id}-img-2`,
            propertyId: id,
            url: roomImg,
            caption: `Sample interior view in ${area.name}`,
            isPrimary: false,
            displayOrder: 2
          }
        ],
        amenities: [
          { id: `${id}-am1`, propertyId: id, name: '24/7 Water Reserve', category: 'Water' },
          { id: `${id}-am2`, propertyId: id, name: 'Perimeter Security & Watchman', category: 'Security' },
          { id: `${id}-am3`, propertyId: id, name: 'Fiber WiFi Ready', category: 'Connectivity' },
          { id: `${id}-am4`, propertyId: id, name: 'Prepaid Electricity Sub-meter', category: 'Power' }
        ],
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });
  });

  return [...upgradedFlagship, ...generated];
}

export function groupUniversitiesByCounty(
  universities: University[] = KENYA_UNIVERSITIES
): Record<string, CountyUniversityGroup> {
  const grouped: Record<string, CountyUniversityGroup> = {};

  for (const county of KENYA_COUNTIES) {
    grouped[county] = {
      county,
      universitiesCount: 0,
      totalAccommodationAreas: 0,
      universities: []
    };
  }

  for (const uni of universities) {
    const countyName = uni.county;
    if (!grouped[countyName]) {
      grouped[countyName] = {
        county: countyName,
        universitiesCount: 0,
        totalAccommodationAreas: 0,
        universities: []
      };
    }

    const areas = uni.accommodationAreas || [];
    grouped[countyName].universities.push({
      id: uni.id,
      name: uni.name,
      shortName: uni.shortName,
      slug: uni.slug,
      city: uni.city,
      county: uni.county,
      website: uni.website,
      imageUrl: uni.imageUrl,
      description: uni.description,
      establishedYear: uni.establishedYear,
      studentPopulation: uni.studentPopulation,
      campuses: uni.campuses,
      accommodationAreas: areas
    });
    grouped[countyName].universitiesCount += 1;
    grouped[countyName].totalAccommodationAreas += areas.length;
  }

  return grouped;
}

export const UNIVERSITIES_BY_COUNTY: Record<string, CountyUniversityGroup> =
  groupUniversitiesByCounty(KENYA_UNIVERSITIES);

