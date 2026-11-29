import type {
  Property,
  PropertyReview,
  AccommodationBooking,
  Report,
  User,
  AuditLog
} from '../campus-connect/types.ts';
import {
  KENYA_UNIVERSITIES,
  buildAllCampusAreaProperties
} from '../campus-connect/data/kenyaUniversities.ts';

export const INITIAL_USERS: User[] = [
  {
    id: 'usr-student-1',
    email: 'brian.omondi@students.strathmore.edu',
    fullName: 'Brian Omondi',
    phoneNumber: '+254 712 345 678',
    role: 'student',
    university: 'Strathmore University',
    studentId: 'ST-104829',
    courseOfStudy: 'BSc Informatics & Computer Science',
    isVerified: true,
    kycStatus: 'verified',
    createdAt: '2026-01-15T08:00:00Z'
  },
  {
    id: 'usr-student-2',
    email: 'faith.mutua@students.uonbi.ac.ke',
    fullName: 'Faith Mutua',
    phoneNumber: '+254 722 890 123',
    role: 'student',
    university: 'University of Nairobi',
    studentId: 'UON-LAW-2024',
    courseOfStudy: 'Bachelor of Laws (LL.B)',
    isVerified: true,
    kycStatus: 'verified',
    createdAt: '2026-02-01T10:30:00Z'
  },
  {
    id: 'usr-landlord-1',
    email: 'mwangi.properties@gmail.com',
    fullName: 'David Mwangi (Apex Student Living)',
    phoneNumber: '+254 733 456 789',
    role: 'landlord',
    isVerified: true,
    kycStatus: 'verified',
    kycDocumentUrl: 'https://storage.campusstay.co.ke/kyc/mwangi-deed-verified.pdf',
    createdAt: '2025-11-10T14:00:00Z'
  },
  {
    id: 'usr-landlord-2',
    email: 'chebet.accommodations@gmail.com',
    fullName: 'Grace Chebet (Greenview Hostels)',
    phoneNumber: '+254 720 987 654',
    role: 'landlord',
    isVerified: true,
    kycStatus: 'verified',
    kycDocumentUrl: 'https://storage.campusstay.co.ke/kyc/chebet-tenancy-license.pdf',
    createdAt: '2025-12-05T09:15:00Z'
  },
  {
    id: 'usr-admin-1',
    email: 'jacksonkipchumba001@gmail.com',
    fullName: 'CampusStay Trust & Safety Desk',
    phoneNumber: '+254706181466',
    role: 'admin',
    isVerified: true,
    kycStatus: 'verified',
    createdAt: '2025-01-01T00:00:00Z'
  }
];

const BASE_FLAGSHIP_PROPERTIES: Property[] = [
  {
    id: 'prop-strathmore-heights',
    landlordId: 'usr-landlord-1',
    landlordName: 'David Mwangi (Apex Student Living)',
    landlordPhone: '+254 733 456 789',
    landlordEmail: 'mwangi.properties@gmail.com',
    landlordVerified: true,
    title: 'Strathmore Heights Modern Studio Apartments',
    description:
      'Purpose-built contemporary student studio apartments located along Ole Sangale Road, just 450 meters from Strathmore University Gate. Features 24/7 biometric security access, high-speed fiber internet, continuous borehole water supply with solar backup power, and dedicated silent study desk.',
    propertyType: 'studio',
    address: 'Ole Sangale Link, Madaraka Estate',
    city: 'Nairobi',
    neighborhood: 'Madaraka',
    county: 'Nairobi',
    latitude: -1.3075,
    longitude: 36.8152,
    nearestUniversityId: 'u-strathmore',
    nearestUniversityName: 'Strathmore University',
    nearestCampusId: 'c-strathmore-madaraka',
    nearestCampusName: 'Madaraka Main Campus',
    distanceToCampusMeters: 450,
    walkingMinutes: 6,
    pricePerMonth: 14500,
    currency: 'KES',
    deposit: 14500,
    availableFrom: '2026-11-01',
    isAvailable: true,
    isVerified: true,
    isFeatured: true,
    bedrooms: 1,
    bathrooms: 1,
    maxOccupants: 1,
    ratingAverage: 4.85,
    reviewsCount: 18,
    viewsCount: 342,
    inquiriesCount: 14,
    lastConfirmedAt: '2026-10-30T10:00:00Z',
    images: [
      {
        id: 'img-sh-1',
        propertyId: 'prop-strathmore-heights',
        url: '/src/assets/images/property_modern_studio_apartment_1793554949043.jpg',
        caption: 'Spacious self-contained studio room with study desk',
        isPrimary: true,
        displayOrder: 1
      },
      {
        id: 'img-sh-2',
        propertyId: 'prop-strathmore-heights',
        url: '/src/assets/images/hero_campusstay_twilight_residence_1795759694662.jpg',
        caption: 'Contemporary residence exterior along Ole Sangale Link',
        isPrimary: false,
        displayOrder: 2
      }
    ],
    amenities: [
      { id: 'am-1', propertyId: 'prop-strathmore-heights', name: 'High-Speed Fiber WiFi', category: 'Connectivity' },
      { id: 'am-2', propertyId: 'prop-strathmore-heights', name: 'Borehole Water Backup (24/7)', category: 'Water' },
      { id: 'am-3', propertyId: 'prop-strathmore-heights', name: 'CCTV & Biometric Gate Entry', category: 'Security' },
      { id: 'am-4', propertyId: 'prop-strathmore-heights', name: 'Hot Shower (Instant & Solar)', category: 'Convenience' },
      { id: 'am-5', propertyId: 'prop-strathmore-heights', name: 'Study Desk & Bookshelf', category: 'Furnishing' },
      { id: 'am-6', propertyId: 'prop-strathmore-heights', name: 'Garbage Collection Included', category: 'Convenience' }
    ],
    createdAt: '2026-03-01T12:00:00Z',
    updatedAt: '2026-10-30T10:00:00Z'
  },
  {
    id: 'prop-uon-parklands-balcony',
    landlordId: 'usr-landlord-1',
    landlordName: 'David Mwangi (Apex Student Living)',
    landlordPhone: '+254 733 456 789',
    landlordEmail: 'mwangi.properties@gmail.com',
    landlordVerified: true,
    title: 'Parklands Sunlit Bedsitter with Private Balcony',
    description:
      'Bright and airy student bedsitter with large sliding door to private balcony. Located in a secure gated cul-de-sac behind Parklands Sports Club, 600m from UoN Parklands Law Campus. Tiled floors, fitted kitchen cupboards, prepaid electricity sub-meter, and dedicated security guards.',
    propertyType: 'bedsitter',
    address: '3rd Parklands Avenue, Nairobi',
    city: 'Nairobi',
    neighborhood: 'Parklands',
    county: 'Nairobi',
    latitude: -1.2619,
    longitude: 36.8185,
    nearestUniversityId: 'u-uon',
    nearestUniversityName: 'University of Nairobi',
    nearestCampusId: 'c-uon-parklands',
    nearestCampusName: 'Parklands Campus (Law)',
    distanceToCampusMeters: 620,
    walkingMinutes: 8,
    pricePerMonth: 11000,
    currency: 'KES',
    deposit: 11000,
    availableFrom: '2026-11-15',
    isAvailable: true,
    isVerified: true,
    isFeatured: true,
    bedrooms: 1,
    bathrooms: 1,
    maxOccupants: 1,
    ratingAverage: 4.7,
    reviewsCount: 11,
    viewsCount: 285,
    inquiriesCount: 9,
    lastConfirmedAt: '2026-10-28T14:30:00Z',
    images: [
      {
        id: 'img-pk-1',
        propertyId: 'prop-uon-parklands-balcony',
        url: '/src/assets/images/property_cozy_bedsitter_balcony_1793554950346.jpg',
        caption: 'Bedroom interior with natural daylight and balcony view',
        isPrimary: true,
        displayOrder: 1
      }
    ],
    amenities: [
      { id: 'am-10', propertyId: 'prop-uon-parklands-balcony', name: 'Private Balcony', category: 'Convenience' },
      { id: 'am-11', propertyId: 'prop-uon-parklands-balcony', name: 'Secure Perimeter Wall & Razor Wire', category: 'Security' },
      { id: 'am-12', propertyId: 'prop-uon-parklands-balcony', name: '24/7 Water Reservoir', category: 'Water' },
      { id: 'am-13', propertyId: 'prop-uon-parklands-balcony', name: 'Fitted Kitchen Storage Units', category: 'Furnishing' },
      { id: 'am-14', propertyId: 'prop-uon-parklands-balcony', name: 'Prepaid Token Electricity Sub-meter', category: 'Power' }
    ],
    createdAt: '2026-04-10T10:00:00Z',
    updatedAt: '2026-10-28T14:30:00Z'
  },
  {
    id: 'prop-jkuat-greenview-hostel',
    landlordId: 'usr-landlord-2',
    landlordName: 'Grace Chebet (Greenview Hostels)',
    landlordPhone: '+254 720 987 654',
    landlordEmail: 'chebet.accommodations@gmail.com',
    landlordVerified: true,
    title: 'Greenview Executive Student Hostel (Juja)',
    description:
      'Organized and clean double-occupancy shared hostel rooms 300 meters from JKUAT Gate C. Includes individual study tables, secure lockers, shared hot showers, on-site cafeteria option, and solar security floodlights. Quiet, conducive study atmosphere with night guard patrol.',
    propertyType: 'shared_room',
    address: 'Old Juja Road, Near Gate C',
    city: 'Juja',
    neighborhood: 'Gate C Area',
    county: 'Kiambu',
    latitude: -1.0995,
    longitude: 37.0178,
    nearestUniversityId: 'u-jkuat',
    nearestUniversityName: 'JKUAT',
    nearestCampusId: 'c-jkuat-juja',
    nearestCampusName: 'Juja Main Campus',
    distanceToCampusMeters: 320,
    walkingMinutes: 4,
    pricePerMonth: 6500,
    currency: 'KES',
    deposit: 6500,
    availableFrom: '2026-11-01',
    isAvailable: true,
    isVerified: true,
    isFeatured: false,
    bedrooms: 1,
    bathrooms: 2,
    maxOccupants: 2,
    ratingAverage: 4.6,
    reviewsCount: 24,
    viewsCount: 512,
    inquiriesCount: 22,
    lastConfirmedAt: '2026-10-31T09:00:00Z',
    images: [
      {
        id: 'img-gv-1',
        propertyId: 'prop-jkuat-greenview-hostel',
        url: '/src/assets/images/property_hostel_shared_room_1793554949001.jpg',
        caption: 'Twin bed setup with individual study tables and lockers',
        isPrimary: true,
        displayOrder: 1
      }
    ],
    amenities: [
      { id: 'am-20', propertyId: 'prop-jkuat-greenview-hostel', name: 'Twin Beds & Mattresses Provided', category: 'Furnishing' },
      { id: 'am-21', propertyId: 'prop-jkuat-greenview-hostel', name: 'Lockable Personal Metal Wardrobe', category: 'Security' },
      { id: 'am-22', propertyId: 'prop-jkuat-greenview-hostel', name: 'Shared WiFi Zone', category: 'Connectivity' },
      { id: 'am-23', propertyId: 'prop-jkuat-greenview-hostel', name: 'Night Guard & Solar Floodlights', category: 'Security' },
      { id: 'am-24', propertyId: 'prop-jkuat-greenview-hostel', name: 'Water Included in Rent', category: 'Water' }
    ],
    createdAt: '2026-02-14T08:00:00Z',
    updatedAt: '2026-10-31T09:00:00Z'
  },
  {
    id: 'prop-kabarak-oasis-residence',
    landlordId: 'usr-landlord-2',
    landlordName: 'Grace Chebet (Greenview Hostels)',
    landlordPhone: '+254 720 987 654',
    landlordEmail: 'chebet.accommodations@gmail.com',
    landlordVerified: true,
    title: 'Kabarak Oasis One-Bedroom Student Apartment',
    description:
      'Fully tiled 1-bedroom private apartment situated 500m from Kabarak University Main Gate along Eldama Ravine Road. Features separate living area, private bathroom with hot water, spacious bedroom, kitchen counter, and enclosed perimeter with 24-hr watchman.',
    propertyType: 'apartment',
    address: 'Opposite Kabarak University Gate, Nakuru',
    city: 'Nakuru',
    neighborhood: 'Kabarak Center',
    county: 'Nakuru',
    latitude: -0.1685,
    longitude: 35.968,
    nearestUniversityId: 'u-kabarak',
    nearestUniversityName: 'Kabarak University',
    nearestCampusId: 'c-kabarak-main',
    nearestCampusName: 'Main Campus (Eldama Ravine Rd)',
    distanceToCampusMeters: 510,
    walkingMinutes: 7,
    pricePerMonth: 12000,
    currency: 'KES',
    deposit: 12000,
    availableFrom: '2026-12-01',
    isAvailable: true,
    isVerified: true,
    isFeatured: true,
    bedrooms: 1,
    bathrooms: 1,
    maxOccupants: 2,
    ratingAverage: 4.9,
    reviewsCount: 7,
    viewsCount: 198,
    inquiriesCount: 6,
    lastConfirmedAt: '2026-10-25T11:20:00Z',
    images: [
      {
        id: 'img-ko-1',
        propertyId: 'prop-kabarak-oasis-residence',
        url: '/src/assets/images/prop_kabarak_one_bedroom_1795759694647.jpg',
        caption: 'Sunlit one-bedroom living area and private bedroom suite',
        isPrimary: true,
        displayOrder: 1
      },
      {
        id: 'img-ko-2',
        propertyId: 'prop-kabarak-oasis-residence',
        url: '/src/assets/images/uni_kabarak_nakuru_1793557837662.jpg',
        caption: 'Walkable distance from Kabarak University Main Gate',
        isPrimary: false,
        displayOrder: 2
      }
    ],
    amenities: [
      { id: 'am-30', propertyId: 'prop-kabarak-oasis-residence', name: 'Separate Living & Bedroom', category: 'Convenience' },
      { id: 'am-31', propertyId: 'prop-kabarak-oasis-residence', name: 'Instant Shower Heater', category: 'Convenience' },
      { id: 'am-32', propertyId: 'prop-kabarak-oasis-residence', name: 'Constant Clean Water Supply', category: 'Water' },
      { id: 'am-33', propertyId: 'prop-kabarak-oasis-residence', name: 'Gated Perimeter with Guard', category: 'Security' }
    ],
    createdAt: '2026-05-18T11:00:00Z',
    updatedAt: '2026-10-25T11:20:00Z'
  },
  {
    id: 'prop-usiu-safari-studios',
    landlordId: 'usr-landlord-1',
    landlordName: 'David Mwangi (Apex Student Living)',
    landlordPhone: '+254 733 456 789',
    landlordEmail: 'mwangi.properties@gmail.com',
    landlordVerified: true,
    title: 'Safari Court Deluxe Studio Apartment (USIU Gate B)',
    description:
      'Executive modern studio apartment located 350m from USIU-Africa Gate B in Roysambu. Fully tiled with kitchenette, instant shower, high-speed fiber internet, biometric access, and backup generator during power outages. Quiet study environment with rooftop student lounge.',
    propertyType: 'studio',
    address: 'USIU Road, Roysambu, Nairobi',
    city: 'Nairobi',
    neighborhood: 'Roysambu',
    county: 'Nairobi',
    latitude: -1.2185,
    longitude: 36.8812,
    nearestUniversityId: 'u-usiu',
    nearestUniversityName: 'United States International University - Africa',
    nearestCampusId: 'c-usiu-roysambu',
    nearestCampusName: 'Roysambu Main Campus',
    distanceToCampusMeters: 350,
    walkingMinutes: 5,
    pricePerMonth: 16000,
    currency: 'KES',
    deposit: 16000,
    availableFrom: '2026-11-01',
    isAvailable: true,
    isVerified: true,
    isFeatured: true,
    bedrooms: 1,
    bathrooms: 1,
    maxOccupants: 1,
    ratingAverage: 4.9,
    reviewsCount: 15,
    viewsCount: 420,
    inquiriesCount: 19,
    lastConfirmedAt: '2026-10-31T12:00:00Z',
    images: [
      {
        id: 'img-usiu-1',
        propertyId: 'prop-usiu-safari-studios',
        url: '/src/assets/images/prop_usiu_deluxe_studio_1795759695841.jpg',
        caption: 'Deluxe studio with granite kitchenette and ergonomic study corner',
        isPrimary: true,
        displayOrder: 1
      },
      {
        id: 'img-usiu-2',
        propertyId: 'prop-usiu-safari-studios',
        url: '/src/assets/images/uni_usiu_africa_campus_1793557836614.jpg',
        caption: 'Proximity to USIU campus entrance',
        isPrimary: false,
        displayOrder: 2
      }
    ],
    amenities: [
      { id: 'am-u1', propertyId: 'prop-usiu-safari-studios', name: 'High-Speed Fiber WiFi (Included)', category: 'Connectivity' },
      { id: 'am-u2', propertyId: 'prop-usiu-safari-studios', name: 'Backup Power Generator', category: 'Power' },
      { id: 'am-u3', propertyId: 'prop-usiu-safari-studios', name: 'Biometric Access Control & CCTV', category: 'Security' },
      { id: 'am-u4', propertyId: 'prop-usiu-safari-studios', name: '24/7 Borehole Water Supply', category: 'Water' },
      { id: 'am-u5', propertyId: 'prop-usiu-safari-studios', name: 'Rooftop Study Terrace', category: 'Convenience' }
    ],
    createdAt: '2026-04-10T09:00:00Z',
    updatedAt: '2026-10-31T12:00:00Z'
  },
  {
    id: 'prop-moi-chepkoilel-haven',
    landlordId: 'usr-landlord-2',
    landlordName: 'Grace Chebet (Greenview Hostels)',
    landlordPhone: '+254 720 987 654',
    landlordEmail: 'chebet.accommodations@gmail.com',
    landlordVerified: true,
    title: 'Highland View Student Hostel & Bedsitter (Moi Kesses)',
    description:
      'Serene student residential complex situated 400m from Moi University Main Campus Kesses Gate. Well-aerated rooms with personal balconies overlooking the scenic Uasin Gishu plains. Includes clean spring borehole water, night guards, perimeter electric fence, and token sub-meters.',
    propertyType: 'bedsitter',
    address: 'Kesses Market Road, Eldoret',
    city: 'Eldoret',
    neighborhood: 'Kesses',
    county: 'Uasin Gishu',
    latitude: -0.2862,
    longitude: 35.2951,
    nearestUniversityId: 'u-moi',
    nearestUniversityName: 'Moi University',
    nearestCampusId: 'c-moi-kesses',
    nearestCampusName: 'Kesses Main Campus',
    distanceToCampusMeters: 400,
    walkingMinutes: 6,
    pricePerMonth: 7500,
    currency: 'KES',
    deposit: 7500,
    availableFrom: '2026-11-10',
    isAvailable: true,
    isVerified: true,
    isFeatured: true,
    bedrooms: 1,
    bathrooms: 1,
    maxOccupants: 1,
    ratingAverage: 4.75,
    reviewsCount: 20,
    viewsCount: 380,
    inquiriesCount: 16,
    lastConfirmedAt: '2026-10-30T14:00:00Z',
    images: [
      {
        id: 'img-moi-1',
        propertyId: 'prop-moi-chepkoilel-haven',
        url: '/src/assets/images/prop_moi_kesses_bedsitter_1795759695581.jpg',
        caption: 'Sunlit highland bedsitter with timber study desk overlooking Kesses valley',
        isPrimary: true,
        displayOrder: 1
      },
      {
        id: 'img-moi-2',
        propertyId: 'prop-moi-chepkoilel-haven',
        url: '/src/assets/images/uni_moi_university_eldoret_1793558029320.jpg',
        caption: 'Walking distance to Moi University Administration block',
        isPrimary: false,
        displayOrder: 2
      }
    ],
    amenities: [
      { id: 'am-m1', propertyId: 'prop-moi-chepkoilel-haven', name: 'Private Balcony', category: 'Convenience' },
      { id: 'am-m2', propertyId: 'prop-moi-chepkoilel-haven', name: 'Borehole Water (Zero Rationing)', category: 'Water' },
      { id: 'am-m3', propertyId: 'prop-moi-chepkoilel-haven', name: 'Electric Perimeter Fence & Guard', category: 'Security' },
      { id: 'am-m4', propertyId: 'prop-moi-chepkoilel-haven', name: 'WiFi Internet Available', category: 'Connectivity' }
    ],
    createdAt: '2026-05-02T10:00:00Z',
    updatedAt: '2026-10-30T14:00:00Z'
  },
  {
    id: 'prop-egerton-tatton-residence',
    landlordId: 'usr-landlord-2',
    landlordName: 'Grace Chebet (Greenview Hostels)',
    landlordPhone: '+254 720 987 654',
    landlordEmail: 'chebet.accommodations@gmail.com',
    landlordVerified: true,
    title: 'Botanical Heights 1-Bedroom Apartment (Egerton Njoro)',
    description:
      'Charming 1-bedroom self-contained student apartment nestled beside Egerton University Njoro Gate. Features modern ceramic tiling, spacious kitchen with tiled sink, hot shower, abundant agricultural fresh air, and gated community security.',
    propertyType: 'apartment',
    address: 'Tatton Farm Road, Njoro, Nakuru',
    city: 'Njoro',
    neighborhood: 'Egerton Gate',
    county: 'Nakuru',
    latitude: -0.3688,
    longitude: 35.9351,
    nearestUniversityId: 'u-egerton',
    nearestUniversityName: 'Egerton University',
    nearestCampusId: 'c-egerton-njoro',
    nearestCampusName: 'Njoro Main Campus',
    distanceToCampusMeters: 550,
    walkingMinutes: 7,
    pricePerMonth: 9000,
    currency: 'KES',
    deposit: 9000,
    availableFrom: '2026-11-05',
    isAvailable: true,
    isVerified: true,
    isFeatured: true,
    bedrooms: 1,
    bathrooms: 1,
    maxOccupants: 2,
    ratingAverage: 4.8,
    reviewsCount: 14,
    viewsCount: 310,
    inquiriesCount: 12,
    lastConfirmedAt: '2026-10-31T08:00:00Z',
    images: [
      {
        id: 'img-egerton-1',
        propertyId: 'prop-egerton-tatton-residence',
        url: '/src/assets/images/prop_egerton_garden_apartment_1795759696487.jpg',
        caption: 'Bright 1-bedroom student apartment overlooking Njoro courtyard greenery',
        isPrimary: true,
        displayOrder: 1
      },
      {
        id: 'img-egerton-2',
        propertyId: 'prop-egerton-tatton-residence',
        url: '/src/assets/images/uni_egerton_university_njoro_1793558043076.jpg',
        caption: 'Proximity to Egerton University campus grounds',
        isPrimary: false,
        displayOrder: 2
      }
    ],
    amenities: [
      { id: 'am-e1', propertyId: 'prop-egerton-tatton-residence', name: 'Private 1-Bedroom Layout', category: 'Convenience' },
      { id: 'am-e2', propertyId: 'prop-egerton-tatton-residence', name: 'Hot Water Instant Shower', category: 'Convenience' },
      { id: 'am-e3', propertyId: 'prop-egerton-tatton-residence', name: 'Gated Compound with Watchman', category: 'Security' },
      { id: 'am-e4', propertyId: 'prop-egerton-tatton-residence', name: 'Clean Council Water & Tank Reserve', category: 'Water' }
    ],
    createdAt: '2026-06-01T10:00:00Z',
    updatedAt: '2026-10-31T08:00:00Z'
  }
];

export const INITIAL_PROPERTIES: Property[] = buildAllCampusAreaProperties(
  KENYA_UNIVERSITIES,
  BASE_FLAGSHIP_PROPERTIES
);

export const INITIAL_REVIEWS: PropertyReview[] = [
  {
    id: 'rev-1',
    propertyId: 'prop-strathmore-heights',
    studentId: 'usr-student-1',
    studentName: 'Brian Omondi',
    rating: 5,
    cleanlinessRating: 5,
    securityRating: 5,
    landlordRating: 5,
    comment:
      'Lived here for 8 months. Extremely quiet environment for programming and studying. Water and WiFi never went down during exam weeks. Landlord David is very responsive whenever any repairs arise.',
    verifiedStay: true,
    createdAt: '2026-09-12T14:20:00Z'
  },
  {
    id: 'rev-2',
    propertyId: 'prop-uon-parklands-balcony',
    studentId: 'usr-student-2',
    studentName: 'Faith Mutua',
    rating: 5,
    cleanlinessRating: 4,
    securityRating: 5,
    landlordRating: 5,
    comment:
      'The balcony has fantastic natural lighting for reading law textbooks. Walking to Parklands campus takes barely 8 minutes. Very safe neighborhood even for late evening library walks.',
    verifiedStay: true,
    createdAt: '2026-10-02T16:45:00Z'
  }
];

export const INITIAL_INQUIRIES: AccommodationBooking[] = [
  {
    id: 'inq-101',
    propertyId: 'prop-strathmore-heights',
    propertyTitle: 'Strathmore Heights Modern Studio Apartments',
    studentId: 'usr-student-1',
    studentName: 'Brian Omondi',
    studentEmail: 'brian.omondi@students.strathmore.edu',
    studentPhone: '+254 712 345 678',
    landlordId: 'usr-landlord-1',
    status: 'accepted',
    moveInDate: '2026-11-05',
    monthlyRent: 14500,
    depositAmount: 14500,
    message:
      'Hello Mr. Mwangi, I am a 3rd year Informatics student at Strathmore. I would like to move in from next week Monday. Can I come view the unit tomorrow at 2 PM?',
    landlordResponse:
      'Hello Brian, you are welcome! Viewing is confirmed for tomorrow 2 PM. Please ask for caretaker John at the main gate.',
    respondedAt: '2026-10-29T11:00:00Z',
    createdAt: '2026-10-29T08:30:00Z'
  },
  {
    id: 'inq-102',
    propertyId: 'prop-jkuat-greenview-hostel',
    propertyTitle: 'Greenview Executive Student Hostel (Juja)',
    studentId: 'usr-student-2',
    studentName: 'Faith Mutua',
    studentEmail: 'faith.mutua@students.uonbi.ac.ke',
    studentPhone: '+254 722 890 123',
    landlordId: 'usr-landlord-2',
    status: 'pending',
    moveInDate: '2026-11-10',
    monthlyRent: 6500,
    depositAmount: 6500,
    message: 'Inquiring about availability for a female double-room slot for semester starting next week.',
    createdAt: '2026-10-31T15:20:00Z'
  }
];

export const INITIAL_REPORTS: Report[] = [
  {
    id: 'rep-1',
    reporterId: 'usr-student-2',
    reporterName: 'Faith Mutua',
    targetType: 'property',
    targetId: 'prop-uon-parklands-balcony',
    targetTitle: 'Parklands Sunlit Bedsitter with Private Balcony',
    reason: 'inaccurate_pricing',
    description:
      'Caretaker quoted KES 11,500 verbally upon arrival, whereas platform listed KES 11,000. Verified with landlord David that 11,000 is official and caretaker was corrected.',
    status: 'actioned',
    moderatorNotes: 'Landlord verified the rate is KES 11,000 inclusive of water. Discrepancy resolved.',
    reviewedAt: '2026-10-29T10:00:00Z',
    createdAt: '2026-10-28T12:00:00Z'
  }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-1',
    actorId: 'usr-admin-1',
    actorName: 'Sarah Wanjiku (Trust & Safety Lead)',
    action: 'VERIFY_LANDLORD_KYC',
    entityType: 'User',
    entityId: 'usr-landlord-1',
    details: 'Verified National ID and Land Title Deed documentation for Apex Student Living.',
    timestamp: '2025-11-11T09:30:00Z'
  },
  {
    id: 'log-2',
    actorId: 'usr-landlord-1',
    actorName: 'David Mwangi',
    action: 'CONFIRM_VACANCY_FRESHNESS',
    entityType: 'Property',
    entityId: 'prop-strathmore-heights',
    details: 'Confirmed 2 rooms remaining available for semester intake.',
    timestamp: '2026-10-30T10:00:00Z'
  }
];
