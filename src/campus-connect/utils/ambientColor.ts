import type { Property } from '../types.ts';

export interface AmbientTone {
  washHex: string;
  glowRgba: string;
  secondaryRgba: string;
}

const IMAGE_AMBIENT_MAP: Array<{ match: string; tone: AmbientTone }> = [
  {
    match: 'uni_strathmore_madaraka',
    tone: {
      washHex: '#181E24',
      glowRgba: 'rgba(163, 230, 53, 0.16)',
      secondaryRgba: 'rgba(34, 48, 60, 0.34)'
    }
  },
  {
    match: 'uni_uon_main_campus',
    tone: {
      washHex: '#1A2029',
      glowRgba: 'rgba(148, 182, 224, 0.17)',
      secondaryRgba: 'rgba(38, 48, 66, 0.34)'
    }
  },
  {
    match: 'uni_jkuat_juja_campus',
    tone: {
      washHex: '#17231C',
      glowRgba: 'rgba(144, 212, 138, 0.17)',
      secondaryRgba: 'rgba(34, 58, 42, 0.34)'
    }
  },
  {
    match: 'uni_kenyatta_university',
    tone: {
      washHex: '#1B241D',
      glowRgba: 'rgba(176, 206, 128, 0.17)',
      secondaryRgba: 'rgba(42, 56, 40, 0.34)'
    }
  },
  {
    match: 'uni_usiu_africa_campus',
    tone: {
      washHex: '#201F18',
      glowRgba: 'rgba(218, 186, 118, 0.17)',
      secondaryRgba: 'rgba(54, 48, 34, 0.34)'
    }
  },
  {
    match: 'uni_kabarak_nakuru',
    tone: {
      washHex: '#241F18',
      glowRgba: 'rgba(214, 180, 134, 0.18)',
      secondaryRgba: 'rgba(62, 50, 34, 0.34)'
    }
  },
  {
    match: 'uni_moi_university_eldoret',
    tone: {
      washHex: '#1B2219',
      glowRgba: 'rgba(176, 198, 124, 0.18)',
      secondaryRgba: 'rgba(46, 56, 38, 0.34)'
    }
  },
  {
    match: 'uni_egerton_university_njoro',
    tone: {
      washHex: '#16241B',
      glowRgba: 'rgba(134, 198, 132, 0.18)',
      secondaryRgba: 'rgba(34, 62, 42, 0.34)'
    }
  },
  {
    match: 'uni_tum_mombasa_campus',
    tone: {
      washHex: '#152228',
      glowRgba: 'rgba(116, 194, 216, 0.18)',
      secondaryRgba: 'rgba(30, 56, 68, 0.34)'
    }
  },
  {
    match: 'uni_maseno_kisumu_campus',
    tone: {
      washHex: '#162127',
      glowRgba: 'rgba(128, 188, 204, 0.17)',
      secondaryRgba: 'rgba(32, 52, 62, 0.34)'
    }
  },
  {
    match: 'uni_mmust_kakamega_campus',
    tone: {
      washHex: '#18241A',
      glowRgba: 'rgba(148, 208, 134, 0.17)',
      secondaryRgba: 'rgba(36, 58, 38, 0.34)'
    }
  },
  {
    match: 'uni_dekut_nyeri_campus',
    tone: {
      washHex: '#182124',
      glowRgba: 'rgba(156, 198, 184, 0.17)',
      secondaryRgba: 'rgba(36, 52, 56, 0.34)'
    }
  },
  {
    match: 'uni_tuk_nairobi_cbd',
    tone: {
      washHex: '#1F1E22',
      glowRgba: 'rgba(196, 182, 146, 0.17)',
      secondaryRgba: 'rgba(48, 46, 52, 0.34)'
    }
  },
  {
    match: 'prop_kabarak_one_bedroom',
    tone: {
      washHex: '#252019',
      glowRgba: 'rgba(214, 180, 134, 0.18)',
      secondaryRgba: 'rgba(66, 52, 36, 0.34)'
    }
  },
  {
    match: 'prop_usiu_deluxe_studio',
    tone: {
      washHex: '#181E24',
      glowRgba: 'rgba(148, 178, 142, 0.18)',
      secondaryRgba: 'rgba(42, 54, 62, 0.34)'
    }
  },
  {
    match: 'prop_moi_kesses_bedsitter',
    tone: {
      washHex: '#1B231B',
      glowRgba: 'rgba(176, 198, 124, 0.18)',
      secondaryRgba: 'rgba(48, 58, 40, 0.34)'
    }
  },
  {
    match: 'prop_egerton_garden_apartment',
    tone: {
      washHex: '#16241B',
      glowRgba: 'rgba(134, 198, 132, 0.18)',
      secondaryRgba: 'rgba(34, 62, 42, 0.34)'
    }
  },
  {
    match: 'hero_campusstay_twilight_residence',
    tone: {
      washHex: '#141D26',
      glowRgba: 'rgba(163, 230, 53, 0.14)',
      secondaryRgba: 'rgba(32, 48, 66, 0.34)'
    }
  },
  {
    match: 'property_modern_studio_apartment',
    tone: {
      washHex: '#182420',
      glowRgba: 'rgba(130, 184, 152, 0.18)',
      secondaryRgba: 'rgba(38, 62, 52, 0.34)'
    }
  },
  {
    match: 'property_cozy_bedsitter_balcony',
    tone: {
      washHex: '#261F18',
      glowRgba: 'rgba(218, 174, 118, 0.18)',
      secondaryRgba: 'rgba(68, 52, 36, 0.34)'
    }
  },
  {
    match: 'property_hostel_shared_room',
    tone: {
      washHex: '#17202B',
      glowRgba: 'rgba(128, 168, 214, 0.17)',
      secondaryRgba: 'rgba(34, 52, 74, 0.34)'
    }
  },
  {
    match: 'hero_student_campus_living',
    tone: {
      washHex: '#1D251C',
      glowRgba: 'rgba(156, 206, 118, 0.16)',
      secondaryRgba: 'rgba(44, 58, 40, 0.32)'
    }
  },
  {
    match: 'cube_study_bedroom',
    tone: {
      washHex: '#232026',
      glowRgba: 'rgba(192, 172, 210, 0.16)',
      secondaryRgba: 'rgba(54, 46, 64, 0.32)'
    }
  }
];

const FALLBACK_TONES: AmbientTone[] = [
  {
    washHex: '#16211D',
    glowRgba: 'rgba(136, 186, 156, 0.17)',
    secondaryRgba: 'rgba(34, 54, 46, 0.34)'
  },
  {
    washHex: '#241E17',
    glowRgba: 'rgba(208, 168, 116, 0.17)',
    secondaryRgba: 'rgba(62, 48, 34, 0.34)'
  },
  {
    washHex: '#172029',
    glowRgba: 'rgba(132, 168, 208, 0.16)',
    secondaryRgba: 'rgba(36, 52, 68, 0.34)'
  },
  {
    washHex: '#1F231A',
    glowRgba: 'rgba(163, 230, 53, 0.12)',
    secondaryRgba: 'rgba(48, 56, 38, 0.32)'
  }
];

const sampledCache = new Map<string, AmbientTone>();

export function getAmbientToneForProperty(property?: Property | null): AmbientTone {
  if (!property) return FALLBACK_TONES[0];

  const primaryUrl =
    property.images.find((i) => i.isPrimary)?.url ||
    property.images[0]?.url ||
    '';

  if (sampledCache.has(primaryUrl)) {
    return sampledCache.get(primaryUrl)!;
  }

  for (const entry of IMAGE_AMBIENT_MAP) {
    if (primaryUrl.includes(entry.match)) {
      sampledCache.set(primaryUrl, entry.tone);
      return entry.tone;
    }
  }

  // Deterministic hash across property id/neighborhood for consistent per-listing grading
  let hash = 0;
  const seed = `${property.id}-${property.neighborhood}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const tone = FALLBACK_TONES[hash % FALLBACK_TONES.length];
  if (primaryUrl) sampledCache.set(primaryUrl, tone);
  return tone;
}

export interface DeviceCapability {
  prefersReducedMotion: boolean;
  isConstrained: boolean;
}

export function detectDeviceCapability(): DeviceCapability {
  if (typeof window === 'undefined') {
    return { prefersReducedMotion: false, isConstrained: false };
  }

  const prefersReducedMotion = Boolean(
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };

  const saveData = Boolean(nav.connection?.saveData);
  const slowNet =
    nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g';
  const lowCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2;
  const lowRam = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2;

  return {
    prefersReducedMotion,
    isConstrained: prefersReducedMotion || saveData || slowNet || lowCores || lowRam
  };
}
