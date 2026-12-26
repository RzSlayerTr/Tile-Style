import type {
  AssetCategory,
  AssetRole,
  KenneyAssetDef,
  KenneyDirection,
} from './freePlacementTypes';
import { SUPPLEMENTAL_FURNITURE } from './furniturePack.generated';

/**
 * Relative directory where the uploaded Kenney Isometric PNG library lives.
 * Kept pure (no Vite/DOM imports) so Node unit tests can validate every path on disk.
 */
export const KENNEY_ASSET_DIR = 'src/assets/images/kenney-furniture/Isometric';

/**
 * Structural / architectural shell families intentionally EXCLUDED from the ordinary
 * player-placeable furniture catalog (reserved for room shell generation).
 */
export const KENNEY_EXCLUDED_STRUCTURAL_IDS: readonly string[] = [
  "doorway",
  "doorwayFront",
  "doorwayOpen",
  "floorCorner",
  "floorCornerRound",
  "floorFull",
  "floorHalf",
  "paneling",
  "stairs",
  "stairsCorner",
  "stairsOpen",
  "stairsOpenSingle",
  "wall",
  "wallCorner",
  "wallCornerRond",
  "wallDoorway",
  "wallDoorwayWide",
  "wallHalf",
  "wallWindow",
  "wallWindowSlide"
] as const;

/**
 * Byte-identical (SHA-256) redundant PNG files detected during the library audit.
 * Keys are redundant original filenames (preserved untouched on disk); values are
 * the canonical filenames referenced by the catalog to prevent duplicate bundling.
 */
export const KENNEY_DUPLICATE_FILE_ALIASES: Readonly<Record<string, string>> = {
  "kitchenCabinetUpperDouble_NE.png": "kitchenCabinetUpper_NE.png",
  "kitchenCabinetUpperDouble_NW.png": "kitchenCabinetUpper_NW.png",
  "plantSmall2_SE.png": "plantSmall2_NE.png"
} as const;

/**
 * Incomplete directional families present in the uploaded Kenney pack.
 * Catalog entries explicitly list only verified available directions.
 */
export const KENNEY_INCOMPLETE_FAMILIES: Readonly<Record<string, readonly KenneyDirection[]>> = {
  bathroomCabinet: ['SW'],
  bathroomCabinetDrawer: ['NE'],
} as const;

/**
 * Complete curated Kenney Isometric catalog (120 non-structural families).
 * - Original PNG pixel dimensions were read directly from IHDR headers.
 * - Logical footprints and anchor ratios are explicitly marked `provisional` pending
 *   visual calibration inside the dedicated 34.81° free-placement room canvas.
 * - Original PNG aspect ratios must never be stretched or distorted when rendered.
 */
export const KENNEY_CATALOG: readonly KenneyAssetDef[] = [
  {
    "id": "bathroomCabinet",
    "name": {
      "tr": "Banyo Dolabı",
      "en": "Bathroom Cabinet"
    },
    "category": "bathroom",
    "role": "appliance",
    "layer": "wall",
    "roomTags": [
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE"
    ],
    "missingDirections": [
      "SW"
    ],
    "renderMeta": {
      "NE": {
        "filename": "bathroomCabinet_NE.png",
        "widthPx": 37,
        "heightPx": 68,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "bathroomCabinet_NW.png",
        "widthPx": 37,
        "heightPx": 68,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "bathroomCabinet_SE.png",
        "widthPx": 37,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.5,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bathroomCabinetDrawer",
    "name": {
      "tr": "Çekmeceli Banyo Dolabı",
      "en": "Bathroom Drawer Cabinet"
    },
    "category": "bathroom",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "bathroom"
    ],
    "availableDirections": [
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [
      "NE"
    ],
    "renderMeta": {
      "NW": {
        "filename": "bathroomCabinetDrawer_NW.png",
        "widthPx": 75,
        "heightPx": 96,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bathroomCabinetDrawer_SE.png",
        "widthPx": 76,
        "heightPx": 96,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bathroomCabinetDrawer_SW.png",
        "widthPx": 75,
        "heightPx": 96,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 1,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bathroomMirror",
    "name": {
      "tr": "Banyo Aynası",
      "en": "Bathroom Mirror"
    },
    "category": "bathroom",
    "role": "wall_ceiling",
    "layer": "wall",
    "roomTags": [
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bathroomMirror_NE.png",
        "widthPx": 46,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "bathroomMirror_NW.png",
        "widthPx": 46,
        "heightPx": 66,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "bathroomMirror_SE.png",
        "widthPx": 46,
        "heightPx": 74,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "bathroomMirror_SW.png",
        "widthPx": 46,
        "heightPx": 74,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 0.15,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bathroomSink",
    "name": {
      "tr": "Banyo Lavabosu",
      "en": "Bathroom Sink"
    },
    "category": "bathroom",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bathroomSink_NE.png",
        "widthPx": 58,
        "heightPx": 87,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bathroomSink_NW.png",
        "widthPx": 58,
        "heightPx": 87,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bathroomSink_SE.png",
        "widthPx": 58,
        "heightPx": 81,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bathroomSink_SW.png",
        "widthPx": 58,
        "heightPx": 82,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 1,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bathroomSinkSquare",
    "name": {
      "tr": "Kare Banyo Lavabosu",
      "en": "Square Bathroom Sink"
    },
    "category": "bathroom",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bathroomSinkSquare_NE.png",
        "widthPx": 76,
        "heightPx": 96,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bathroomSinkSquare_NW.png",
        "widthPx": 75,
        "heightPx": 96,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bathroomSinkSquare_SE.png",
        "widthPx": 76,
        "heightPx": 84,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bathroomSinkSquare_SW.png",
        "widthPx": 75,
        "heightPx": 85,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 1,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bathtub",
    "name": {
      "tr": "Küvet",
      "en": "Bathtub"
    },
    "category": "bathroom",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bathtub_NE.png",
        "widthPx": 178,
        "heightPx": 163,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bathtub_NW.png",
        "widthPx": 178,
        "heightPx": 163,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bathtub_SE.png",
        "widthPx": 177,
        "heightPx": 163,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bathtub_SW.png",
        "widthPx": 178,
        "heightPx": 163,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 2,
      "heightTiles": 0.8,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bear",
    "name": {
      "tr": "Oyuncak Ayı",
      "en": "Plush Bear"
    },
    "category": "plants_decor",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "bedroom",
      "living"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bear_NE.png",
        "widthPx": 51,
        "heightPx": 57,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bear_NW.png",
        "widthPx": 51,
        "heightPx": 57,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bear_SE.png",
        "widthPx": 51,
        "heightPx": 55,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bear_SW.png",
        "widthPx": 51,
        "heightPx": 54,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.4,
      "depthTiles": 0.4,
      "heightTiles": 0.5,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bedBunk",
    "name": {
      "tr": "Ranza",
      "en": "Bunk Bed"
    },
    "category": "beds_bedroom",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bedBunk_NE.png",
        "widthPx": 173,
        "heightPx": 211,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bedBunk_NW.png",
        "widthPx": 173,
        "heightPx": 211,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bedBunk_SE.png",
        "widthPx": 172,
        "heightPx": 211,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bedBunk_SW.png",
        "widthPx": 173,
        "heightPx": 211,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 2,
      "depthTiles": 1.2,
      "heightTiles": 2,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bedDouble",
    "name": {
      "tr": "Çift Kişilik Yatak",
      "en": "Double Bed"
    },
    "category": "beds_bedroom",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bedDouble_NE.png",
        "widthPx": 216,
        "heightPx": 174,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bedDouble_NW.png",
        "widthPx": 216,
        "heightPx": 174,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bedDouble_SE.png",
        "widthPx": 215,
        "heightPx": 190,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bedDouble_SW.png",
        "widthPx": 216,
        "heightPx": 190,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 2,
      "depthTiles": 2,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bedSingle",
    "name": {
      "tr": "Tek Kişilik Yatak",
      "en": "Single Bed"
    },
    "category": "beds_bedroom",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bedSingle_NE.png",
        "widthPx": 176,
        "heightPx": 146,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bedSingle_NW.png",
        "widthPx": 176,
        "heightPx": 146,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bedSingle_SE.png",
        "widthPx": 175,
        "heightPx": 162,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bedSingle_SW.png",
        "widthPx": 176,
        "heightPx": 162,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 2,
      "depthTiles": 1.2,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bench",
    "name": {
      "tr": "Bank",
      "en": "Bench"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "entry",
      "terrace",
      "sunroom",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bench_NE.png",
        "widthPx": 62,
        "heightPx": 82,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bench_NW.png",
        "widthPx": 62,
        "heightPx": 82,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bench_SE.png",
        "widthPx": 62,
        "heightPx": 94,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bench_SW.png",
        "widthPx": 62,
        "heightPx": 93,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.7,
      "depthTiles": 1.8,
      "heightTiles": 0.7,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "benchCushion",
    "name": {
      "tr": "Minderli Bank",
      "en": "Cushion Bench"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "entry",
      "terrace",
      "sunroom",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "benchCushion_NE.png",
        "widthPx": 62,
        "heightPx": 81,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "benchCushion_NW.png",
        "widthPx": 62,
        "heightPx": 81,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "benchCushion_SE.png",
        "widthPx": 62,
        "heightPx": 93,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "benchCushion_SW.png",
        "widthPx": 62,
        "heightPx": 92,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.7,
      "depthTiles": 1.8,
      "heightTiles": 0.7,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "benchCushionLow",
    "name": {
      "tr": "Alçak Minderli Bank",
      "en": "Low Cushion Bench"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "entry",
      "bedroom",
      "living"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "benchCushionLow_NE.png",
        "widthPx": 67,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "benchCushionLow_NW.png",
        "widthPx": 66,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "benchCushionLow_SE.png",
        "widthPx": 67,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "benchCushionLow_SW.png",
        "widthPx": 66,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.7,
      "depthTiles": 1.8,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bookcaseClosed",
    "name": {
      "tr": "Kapalı Kitaplık",
      "en": "Closed Bookcase"
    },
    "category": "bookcases_shelves",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "studio",
      "library",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bookcaseClosed_NE.png",
        "widthPx": 68,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bookcaseClosed_NW.png",
        "widthPx": 67,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bookcaseClosed_SE.png",
        "widthPx": 67,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bookcaseClosed_SW.png",
        "widthPx": 67,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 1,
      "heightTiles": 2,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bookcaseClosedDoors",
    "name": {
      "tr": "Kapaklı Kitaplık",
      "en": "Door Bookcase"
    },
    "category": "bookcases_shelves",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "studio",
      "library",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bookcaseClosedDoors_NE.png",
        "widthPx": 68,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bookcaseClosedDoors_NW.png",
        "widthPx": 67,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bookcaseClosedDoors_SE.png",
        "widthPx": 67,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bookcaseClosedDoors_SW.png",
        "widthPx": 67,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 1,
      "heightTiles": 2,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bookcaseClosedWide",
    "name": {
      "tr": "Geniş Kapalı Kitaplık",
      "en": "Wide Closed Bookcase"
    },
    "category": "bookcases_shelves",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "studio",
      "library"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bookcaseClosedWide_NE.png",
        "widthPx": 109,
        "heightPx": 160,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bookcaseClosedWide_NW.png",
        "widthPx": 109,
        "heightPx": 160,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bookcaseClosedWide_SE.png",
        "widthPx": 109,
        "heightPx": 160,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bookcaseClosedWide_SW.png",
        "widthPx": 109,
        "heightPx": 160,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 1.6,
      "heightTiles": 2,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bookcaseOpen",
    "name": {
      "tr": "Açık Kitaplık",
      "en": "Open Bookcase"
    },
    "category": "bookcases_shelves",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "studio",
      "library",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bookcaseOpen_NE.png",
        "widthPx": 68,
        "heightPx": 140,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bookcaseOpen_NW.png",
        "widthPx": 67,
        "heightPx": 140,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bookcaseOpen_SE.png",
        "widthPx": 67,
        "heightPx": 140,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bookcaseOpen_SW.png",
        "widthPx": 67,
        "heightPx": 140,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 1,
      "heightTiles": 2,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "bookcaseOpenLow",
    "name": {
      "tr": "Alçak Açık Kitaplık",
      "en": "Low Open Bookcase"
    },
    "category": "bookcases_shelves",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "studio",
      "library",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "bookcaseOpenLow_NE.png",
        "widthPx": 68,
        "heightPx": 90,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "bookcaseOpenLow_NW.png",
        "widthPx": 67,
        "heightPx": 90,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "bookcaseOpenLow_SE.png",
        "widthPx": 67,
        "heightPx": 90,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "bookcaseOpenLow_SW.png",
        "widthPx": 67,
        "heightPx": 90,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 1,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "books",
    "name": {
      "tr": "Kitap Yığını",
      "en": "Books"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "studio",
      "library",
      "living",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "books_NE.png",
        "widthPx": 26,
        "heightPx": 27,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "books_NW.png",
        "widthPx": 24,
        "heightPx": 28,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "books_SE.png",
        "widthPx": 26,
        "heightPx": 27,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "books_SW.png",
        "widthPx": 24,
        "heightPx": 28,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.4,
      "depthTiles": 0.35,
      "heightTiles": 0.3,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "cabinetBed",
    "name": {
      "tr": "Komodin",
      "en": "Bedside Cabinet"
    },
    "category": "beds_bedroom",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "cabinetBed_NE.png",
        "widthPx": 50,
        "heightPx": 60,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "cabinetBed_NW.png",
        "widthPx": 50,
        "heightPx": 60,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "cabinetBed_SE.png",
        "widthPx": 50,
        "heightPx": 59,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "cabinetBed_SW.png",
        "widthPx": 50,
        "heightPx": 59,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.7,
      "depthTiles": 0.7,
      "heightTiles": 0.8,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "cabinetBedDrawer",
    "name": {
      "tr": "Çekmeceli Komodin",
      "en": "Bedside Drawer"
    },
    "category": "beds_bedroom",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "cabinetBedDrawer_NE.png",
        "widthPx": 50,
        "heightPx": 63,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "cabinetBedDrawer_NW.png",
        "widthPx": 50,
        "heightPx": 63,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "cabinetBedDrawer_SE.png",
        "widthPx": 50,
        "heightPx": 62,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "cabinetBedDrawer_SW.png",
        "widthPx": 50,
        "heightPx": 62,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.7,
      "depthTiles": 0.7,
      "heightTiles": 0.8,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "cabinetBedDrawerTable",
    "name": {
      "tr": "Raflı Komodin",
      "en": "Bedside Drawer Table"
    },
    "category": "beds_bedroom",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "cabinetBedDrawerTable_NE.png",
        "widthPx": 50,
        "heightPx": 63,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "cabinetBedDrawerTable_NW.png",
        "widthPx": 50,
        "heightPx": 63,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "cabinetBedDrawerTable_SE.png",
        "widthPx": 50,
        "heightPx": 62,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "cabinetBedDrawerTable_SW.png",
        "widthPx": 50,
        "heightPx": 62,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.7,
      "depthTiles": 0.7,
      "heightTiles": 0.8,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "cabinetTelevision",
    "name": {
      "tr": "TV Ünitesi",
      "en": "TV Cabinet"
    },
    "category": "cabinets_storage",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "cabinetTelevision_NE.png",
        "widthPx": 109,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "cabinetTelevision_NW.png",
        "widthPx": 109,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "cabinetTelevision_SE.png",
        "widthPx": 109,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "cabinetTelevision_SW.png",
        "widthPx": 109,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 2,
      "heightTiles": 0.8,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "cabinetTelevisionDoors",
    "name": {
      "tr": "Kapaklı TV Ünitesi",
      "en": "TV Cabinet (Doors)"
    },
    "category": "cabinets_storage",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "cabinetTelevisionDoors_NE.png",
        "widthPx": 109,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "cabinetTelevisionDoors_NW.png",
        "widthPx": 109,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "cabinetTelevisionDoors_SE.png",
        "widthPx": 109,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "cabinetTelevisionDoors_SW.png",
        "widthPx": 109,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 2,
      "heightTiles": 0.8,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "cardboardBoxClosed",
    "name": {
      "tr": "Kapalı Koli",
      "en": "Closed Cardboard Box"
    },
    "category": "cabinets_storage",
    "role": "decoration",
    "layer": "floor",
    "roomTags": [
      "entry",
      "loft",
      "studio",
      "storage"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "cardboardBoxClosed_NE.png",
        "widthPx": 44,
        "heightPx": 55,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "cardboardBoxClosed_NW.png",
        "widthPx": 44,
        "heightPx": 54,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "cardboardBoxClosed_SE.png",
        "widthPx": 44,
        "heightPx": 55,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "cardboardBoxClosed_SW.png",
        "widthPx": 44,
        "heightPx": 54,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 0.6,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "cardboardBoxOpen",
    "name": {
      "tr": "Açık Koli",
      "en": "Open Cardboard Box"
    },
    "category": "cabinets_storage",
    "role": "decoration",
    "layer": "floor",
    "roomTags": [
      "entry",
      "loft",
      "studio",
      "storage"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "cardboardBoxOpen_NE.png",
        "widthPx": 60,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "cardboardBoxOpen_NW.png",
        "widthPx": 60,
        "heightPx": 66,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "cardboardBoxOpen_SE.png",
        "widthPx": 60,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "cardboardBoxOpen_SW.png",
        "widthPx": 60,
        "heightPx": 66,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 0.6,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "ceilingFan",
    "name": {
      "tr": "Tavan Vantilatörü",
      "en": "Ceiling Fan"
    },
    "category": "wall_ceiling_lighting",
    "role": "wall_ceiling",
    "layer": "ceiling",
    "roomTags": [
      "living",
      "bedroom",
      "sunroom",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "ceilingFan_NE.png",
        "widthPx": 74,
        "heightPx": 55,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0,
        "provisional": true
      },
      "NW": {
        "filename": "ceilingFan_NW.png",
        "widthPx": 74,
        "heightPx": 55,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0,
        "provisional": true
      },
      "SE": {
        "filename": "ceilingFan_SE.png",
        "widthPx": 74,
        "heightPx": 55,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0,
        "provisional": true
      },
      "SW": {
        "filename": "ceilingFan_SW.png",
        "widthPx": 74,
        "heightPx": 55,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.6,
      "depthTiles": 1.6,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "chair",
    "name": {
      "tr": "Ahşap Sandalye",
      "en": "Chair"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "living",
      "studio",
      "library"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "chair_NE.png",
        "widthPx": 42,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "chair_NW.png",
        "widthPx": 41,
        "heightPx": 68,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "chair_SE.png",
        "widthPx": 42,
        "heightPx": 79,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "chair_SW.png",
        "widthPx": 41,
        "heightPx": 79,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 0.8,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "chairCushion",
    "name": {
      "tr": "Minderli Sandalye",
      "en": "Cushion Chair"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "living",
      "studio",
      "library"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "chairCushion_NE.png",
        "widthPx": 42,
        "heightPx": 66,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "chairCushion_NW.png",
        "widthPx": 41,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "chairCushion_SE.png",
        "widthPx": 42,
        "heightPx": 78,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "chairCushion_SW.png",
        "widthPx": 41,
        "heightPx": 78,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 0.8,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "chairDesk",
    "name": {
      "tr": "Çalışma Sandalyesi",
      "en": "Desk Chair"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "studio",
      "library",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "chairDesk_NE.png",
        "widthPx": 60,
        "heightPx": 78,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "chairDesk_NW.png",
        "widthPx": 60,
        "heightPx": 77,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "chairDesk_SE.png",
        "widthPx": 60,
        "heightPx": 97,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "chairDesk_SW.png",
        "widthPx": 60,
        "heightPx": 97,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 0.8,
      "heightTiles": 1.2,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "chairModernCushion",
    "name": {
      "tr": "Modern Minderli Sandalye",
      "en": "Modern Cushion Chair"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "living",
      "salon",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "chairModernCushion_NE.png",
        "widthPx": 42,
        "heightPx": 65,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "chairModernCushion_NW.png",
        "widthPx": 41,
        "heightPx": 66,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "chairModernCushion_SE.png",
        "widthPx": 42,
        "heightPx": 78,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "chairModernCushion_SW.png",
        "widthPx": 41,
        "heightPx": 78,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 0.8,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "chairModernFrameCushion",
    "name": {
      "tr": "Çerçeveli Modern Sandalye",
      "en": "Modern Frame Chair"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "living",
      "salon",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "chairModernFrameCushion_NE.png",
        "widthPx": 42,
        "heightPx": 64,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "chairModernFrameCushion_NW.png",
        "widthPx": 41,
        "heightPx": 64,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "chairModernFrameCushion_SE.png",
        "widthPx": 42,
        "heightPx": 75,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "chairModernFrameCushion_SW.png",
        "widthPx": 41,
        "heightPx": 75,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 0.8,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "chairRounded",
    "name": {
      "tr": "Yuvarlak Hatlı Sandalye",
      "en": "Rounded Chair"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "living",
      "sunroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "chairRounded_NE.png",
        "widthPx": 42,
        "heightPx": 60,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "chairRounded_NW.png",
        "widthPx": 41,
        "heightPx": 61,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "chairRounded_SE.png",
        "widthPx": 42,
        "heightPx": 72,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "chairRounded_SW.png",
        "widthPx": 41,
        "heightPx": 73,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 0.8,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "coatRack",
    "name": {
      "tr": "Duvar Askılığı",
      "en": "Wall Coat Rack"
    },
    "category": "cabinets_storage",
    "role": "wall_ceiling",
    "layer": "wall",
    "roomTags": [
      "entry",
      "bedroom",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "coatRack_NE.png",
        "widthPx": 60,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "coatRack_NW.png",
        "widthPx": 60,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "coatRack_SE.png",
        "widthPx": 60,
        "heightPx": 65,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "coatRack_SW.png",
        "widthPx": 60,
        "heightPx": 65,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.9,
      "depthTiles": 0.25,
      "heightTiles": 0.4,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "coatRackStanding",
    "name": {
      "tr": "Ayaklı Askılık",
      "en": "Standing Coat Rack"
    },
    "category": "cabinets_storage",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "entry",
      "bedroom",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "coatRackStanding_NE.png",
        "widthPx": 32,
        "heightPx": 100,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "coatRackStanding_NW.png",
        "widthPx": 32,
        "heightPx": 100,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "coatRackStanding_SE.png",
        "widthPx": 32,
        "heightPx": 100,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "coatRackStanding_SW.png",
        "widthPx": 32,
        "heightPx": 100,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 0.6,
      "heightTiles": 1.8,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "computerKeyboard",
    "name": {
      "tr": "Klavye",
      "en": "Keyboard"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "studio",
      "library",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "computerKeyboard_NE.png",
        "widthPx": 41,
        "heightPx": 31,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "computerKeyboard_NW.png",
        "widthPx": 41,
        "heightPx": 31,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "computerKeyboard_SE.png",
        "widthPx": 41,
        "heightPx": 33,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "computerKeyboard_SW.png",
        "widthPx": 42,
        "heightPx": 33,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.2,
      "depthTiles": 0.45,
      "heightTiles": 0.1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "computerMouse",
    "name": {
      "tr": "Bilgisayar Faresi",
      "en": "Computer Mouse"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "studio",
      "library",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "computerMouse_NE.png",
        "widthPx": 11,
        "heightPx": 10,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "computerMouse_NW.png",
        "widthPx": 11,
        "heightPx": 10,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "computerMouse_SE.png",
        "widthPx": 11,
        "heightPx": 11,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "computerMouse_SW.png",
        "widthPx": 11,
        "heightPx": 11,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.2,
      "depthTiles": 0.15,
      "heightTiles": 0.08,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "computerScreen",
    "name": {
      "tr": "Monitör",
      "en": "Computer Monitor"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "studio",
      "library",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "computerScreen_NE.png",
        "widthPx": 46,
        "heightPx": 55,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "computerScreen_NW.png",
        "widthPx": 47,
        "heightPx": 54,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "computerScreen_SE.png",
        "widthPx": 47,
        "heightPx": 59,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "computerScreen_SW.png",
        "widthPx": 47,
        "heightPx": 59,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.25,
      "depthTiles": 0.6,
      "heightTiles": 0.55,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "desk",
    "name": {
      "tr": "Çalışma Masası",
      "en": "Desk"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "studio",
      "library",
      "bedroom",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "desk_NE.png",
        "widthPx": 116,
        "heightPx": 122,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "desk_NW.png",
        "widthPx": 117,
        "heightPx": 122,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "desk_SE.png",
        "widthPx": 116,
        "heightPx": 122,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "desk_SW.png",
        "widthPx": 117,
        "heightPx": 121,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 2,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "deskCorner",
    "name": {
      "tr": "Köşe Çalışma Masası",
      "en": "Corner Desk"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "studio",
      "library",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "deskCorner_NE.png",
        "widthPx": 202,
        "heightPx": 140,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "deskCorner_NW.png",
        "widthPx": 141,
        "heightPx": 182,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "deskCorner_SE.png",
        "widthPx": 202,
        "heightPx": 139,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "deskCorner_SW.png",
        "widthPx": 141,
        "heightPx": 182,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 2,
      "depthTiles": 2,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "dryer",
    "name": {
      "tr": "Kurutma Makinesi",
      "en": "Dryer"
    },
    "category": "laundry",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "laundry",
      "bathroom",
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "dryer_NE.png",
        "widthPx": 76,
        "heightPx": 102,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "dryer_NW.png",
        "widthPx": 77,
        "heightPx": 103,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "dryer_SE.png",
        "widthPx": 76,
        "heightPx": 102,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "dryer_SW.png",
        "widthPx": 77,
        "heightPx": 102,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "hoodLarge",
    "name": {
      "tr": "Geniş Davlumbaz",
      "en": "Large Range Hood"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "wall",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "hoodLarge_NE.png",
        "widthPx": 75,
        "heightPx": 72,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "hoodLarge_NW.png",
        "widthPx": 74,
        "heightPx": 73,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "hoodLarge_SE.png",
        "widthPx": 75,
        "heightPx": 82,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "hoodLarge_SW.png",
        "widthPx": 74,
        "heightPx": 82,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.2,
      "depthTiles": 0.8,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "hoodModern",
    "name": {
      "tr": "Modern Davlumbaz",
      "en": "Modern Range Hood"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "wall",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "hoodModern_NE.png",
        "widthPx": 75,
        "heightPx": 71,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "hoodModern_NW.png",
        "widthPx": 74,
        "heightPx": 71,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "hoodModern_SE.png",
        "widthPx": 75,
        "heightPx": 83,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "hoodModern_SW.png",
        "widthPx": 74,
        "heightPx": 82,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.7,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenBar",
    "name": {
      "tr": "Mutfak Barı",
      "en": "Kitchen Bar"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenBar_NE.png",
        "widthPx": 67,
        "heightPx": 89,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenBar_NW.png",
        "widthPx": 66,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenBar_SE.png",
        "widthPx": 67,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenBar_SW.png",
        "widthPx": 66,
        "heightPx": 89,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 1.2,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenBarEnd",
    "name": {
      "tr": "Mutfak Barı Köşesi",
      "en": "Kitchen Bar End"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenBarEnd_NE.png",
        "widthPx": 26,
        "heightPx": 60,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenBarEnd_NW.png",
        "widthPx": 26,
        "heightPx": 59,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenBarEnd_SE.png",
        "widthPx": 26,
        "heightPx": 59,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenBarEnd_SW.png",
        "widthPx": 26,
        "heightPx": 59,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.45,
      "depthTiles": 0.8,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenBlender",
    "name": {
      "tr": "Blender",
      "en": "Blender"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenBlender_NE.png",
        "widthPx": 16,
        "heightPx": 35,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenBlender_NW.png",
        "widthPx": 16,
        "heightPx": 34,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenBlender_SE.png",
        "widthPx": 16,
        "heightPx": 34,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenBlender_SW.png",
        "widthPx": 16,
        "heightPx": 34,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.3,
      "depthTiles": 0.3,
      "heightTiles": 0.45,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenCabinet",
    "name": {
      "tr": "Mutfak Dolabı",
      "en": "Kitchen Cabinet"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenCabinet_NE.png",
        "widthPx": 92,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenCabinet_NW.png",
        "widthPx": 91,
        "heightPx": 109,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenCabinet_SE.png",
        "widthPx": 92,
        "heightPx": 109,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenCabinet_SW.png",
        "widthPx": 91,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.8,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenCabinetCornerInner",
    "name": {
      "tr": "İç Köşe Mutfak Dolabı",
      "en": "Kitchen Corner Cabinet (Inner)"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenCabinetCornerInner_NE.png",
        "widthPx": 96,
        "heightPx": 111,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenCabinetCornerInner_NW.png",
        "widthPx": 94,
        "heightPx": 115,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenCabinetCornerInner_SE.png",
        "widthPx": 96,
        "heightPx": 111,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenCabinetCornerInner_SW.png",
        "widthPx": 94,
        "heightPx": 115,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenCabinetCornerRound",
    "name": {
      "tr": "Oval Köşe Mutfak Dolabı",
      "en": "Kitchen Corner Cabinet (Round)"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenCabinetCornerRound_NE.png",
        "widthPx": 94,
        "heightPx": 96,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenCabinetCornerRound_NW.png",
        "widthPx": 73,
        "heightPx": 107,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenCabinetCornerRound_SE.png",
        "widthPx": 94,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenCabinetCornerRound_SW.png",
        "widthPx": 73,
        "heightPx": 107,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenCabinetDrawer",
    "name": {
      "tr": "Çekmeceli Mutfak Dolabı",
      "en": "Kitchen Drawer Cabinet"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenCabinetDrawer_NE.png",
        "widthPx": 92,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenCabinetDrawer_NW.png",
        "widthPx": 91,
        "heightPx": 109,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenCabinetDrawer_SE.png",
        "widthPx": 92,
        "heightPx": 109,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenCabinetDrawer_SW.png",
        "widthPx": 91,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.8,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenCabinetUpper",
    "name": {
      "tr": "Üst Mutfak Dolabı",
      "en": "Upper Kitchen Cabinet"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "wall",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenCabinetUpper_NE.png",
        "widthPx": 67,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenCabinetUpper_NW.png",
        "widthPx": 66,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenCabinetUpper_SE.png",
        "widthPx": 67,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenCabinetUpper_SW.png",
        "widthPx": 66,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.5,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenCabinetUpperCorner",
    "name": {
      "tr": "Üst Köşe Mutfak Dolabı",
      "en": "Upper Corner Cabinet"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "wall",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenCabinetUpperCorner_NE.png",
        "widthPx": 44,
        "heightPx": 69,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenCabinetUpperCorner_NW.png",
        "widthPx": 39,
        "heightPx": 72,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenCabinetUpperCorner_SE.png",
        "widthPx": 44,
        "heightPx": 70,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenCabinetUpperCorner_SW.png",
        "widthPx": 39,
        "heightPx": 73,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenCabinetUpperDouble",
    "name": {
      "tr": "Çift Kapaklı Üst Dolap",
      "en": "Upper Double Cabinet"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "wall",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenCabinetUpper_NE.png",
        "canonicalAliasOf": "kitchenCabinetUpperDouble_NE.png",
        "widthPx": 67,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenCabinetUpper_NW.png",
        "canonicalAliasOf": "kitchenCabinetUpperDouble_NW.png",
        "widthPx": 66,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenCabinetUpperDouble_SE.png",
        "widthPx": 67,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenCabinetUpperDouble_SW.png",
        "widthPx": 66,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.5,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenCabinetUpperLow",
    "name": {
      "tr": "Alçak Üst Mutfak Dolabı",
      "en": "Upper Low Cabinet"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "wall",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenCabinetUpperLow_NE.png",
        "widthPx": 67,
        "heightPx": 68,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenCabinetUpperLow_NW.png",
        "widthPx": 66,
        "heightPx": 68,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenCabinetUpperLow_SE.png",
        "widthPx": 67,
        "heightPx": 68,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenCabinetUpperLow_SW.png",
        "widthPx": 66,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.5,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenCoffeeMachine",
    "name": {
      "tr": "Kahve Makinesi",
      "en": "Coffee Machine"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "kitchen",
      "studio",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenCoffeeMachine_NE.png",
        "widthPx": 35,
        "heightPx": 38,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenCoffeeMachine_NW.png",
        "widthPx": 35,
        "heightPx": 38,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenCoffeeMachine_SE.png",
        "widthPx": 35,
        "heightPx": 43,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenCoffeeMachine_SW.png",
        "widthPx": 35,
        "heightPx": 43,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.35,
      "depthTiles": 0.35,
      "heightTiles": 0.45,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenFridge",
    "name": {
      "tr": "Buzdolabı",
      "en": "Fridge"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenFridge_NE.png",
        "widthPx": 72,
        "heightPx": 147,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenFridge_NW.png",
        "widthPx": 72,
        "heightPx": 147,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenFridge_SE.png",
        "widthPx": 72,
        "heightPx": 146,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenFridge_SW.png",
        "widthPx": 72,
        "heightPx": 146,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.75,
      "depthTiles": 1,
      "heightTiles": 2,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenFridgeBuiltIn",
    "name": {
      "tr": "Ankastre Buzdolabı",
      "en": "Built-In Fridge"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenFridgeBuiltIn_NE.png",
        "widthPx": 90,
        "heightPx": 155,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenFridgeBuiltIn_NW.png",
        "widthPx": 89,
        "heightPx": 154,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenFridgeBuiltIn_SE.png",
        "widthPx": 90,
        "heightPx": 153,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenFridgeBuiltIn_SW.png",
        "widthPx": 89,
        "heightPx": 153,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.9,
      "heightTiles": 2,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenFridgeLarge",
    "name": {
      "tr": "Çift Kapılı Buzdolabı",
      "en": "Large Fridge"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenFridgeLarge_NE.png",
        "widthPx": 92,
        "heightPx": 160,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenFridgeLarge_NW.png",
        "widthPx": 91,
        "heightPx": 160,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenFridgeLarge_SE.png",
        "widthPx": 91,
        "heightPx": 158,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenFridgeLarge_SW.png",
        "widthPx": 92,
        "heightPx": 158,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.9,
      "depthTiles": 1.4,
      "heightTiles": 2.1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenFridgeSmall",
    "name": {
      "tr": "Mini Buzdolabı",
      "en": "Small Fridge"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "loft",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenFridgeSmall_NE.png",
        "widthPx": 72,
        "heightPx": 114,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenFridgeSmall_NW.png",
        "widthPx": 72,
        "heightPx": 114,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenFridgeSmall_SE.png",
        "widthPx": 72,
        "heightPx": 112,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenFridgeSmall_SW.png",
        "widthPx": 72,
        "heightPx": 113,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.7,
      "depthTiles": 0.9,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenMicrowave",
    "name": {
      "tr": "Mikrodalga Fırın",
      "en": "Microwave"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenMicrowave_NE.png",
        "widthPx": 50,
        "heightPx": 56,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenMicrowave_NW.png",
        "widthPx": 51,
        "heightPx": 55,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenMicrowave_SE.png",
        "widthPx": 50,
        "heightPx": 55,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenMicrowave_SW.png",
        "widthPx": 51,
        "heightPx": 54,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.45,
      "depthTiles": 0.65,
      "heightTiles": 0.4,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenSink",
    "name": {
      "tr": "Mutfak Evyesi",
      "en": "Kitchen Sink"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenSink_NE.png",
        "widthPx": 92,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenSink_NW.png",
        "widthPx": 91,
        "heightPx": 109,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenSink_SE.png",
        "widthPx": 92,
        "heightPx": 109,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenSink_SW.png",
        "widthPx": 91,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.8,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenStove",
    "name": {
      "tr": "Fırınlı Ocak",
      "en": "Kitchen Stove"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenStove_NE.png",
        "widthPx": 92,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenStove_NW.png",
        "widthPx": 91,
        "heightPx": 109,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenStove_SE.png",
        "widthPx": 92,
        "heightPx": 109,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenStove_SW.png",
        "widthPx": 91,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.8,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "kitchenStoveElectric",
    "name": {
      "tr": "Elektrikli Ocak",
      "en": "Electric Stove"
    },
    "category": "kitchen",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "kitchenStoveElectric_NE.png",
        "widthPx": 92,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "kitchenStoveElectric_NW.png",
        "widthPx": 91,
        "heightPx": 109,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "kitchenStoveElectric_SE.png",
        "widthPx": 92,
        "heightPx": 109,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "kitchenStoveElectric_SW.png",
        "widthPx": 91,
        "heightPx": 110,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.8,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "lampRoundFloor",
    "name": {
      "tr": "Yuvarlak Lambader",
      "en": "Round Floor Lamp"
    },
    "category": "floor_lighting",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "bedroom",
      "library",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "lampRoundFloor_NE.png",
        "widthPx": 24,
        "heightPx": 105,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "lampRoundFloor_NW.png",
        "widthPx": 25,
        "heightPx": 105,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "lampRoundFloor_SE.png",
        "widthPx": 24,
        "heightPx": 105,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "lampRoundFloor_SW.png",
        "widthPx": 25,
        "heightPx": 105,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 0.6,
      "heightTiles": 1.9,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "lampRoundTable",
    "name": {
      "tr": "Yuvarlak Abajur",
      "en": "Round Table Lamp"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "bedroom",
      "living",
      "studio",
      "library"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "lampRoundTable_NE.png",
        "widthPx": 24,
        "heightPx": 48,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "lampRoundTable_NW.png",
        "widthPx": 25,
        "heightPx": 49,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "lampRoundTable_SE.png",
        "widthPx": 24,
        "heightPx": 49,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "lampRoundTable_SW.png",
        "widthPx": 25,
        "heightPx": 49,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.35,
      "depthTiles": 0.35,
      "heightTiles": 0.55,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "lampSquareCeiling",
    "name": {
      "tr": "Tavan Lambası",
      "en": "Ceiling Lamp"
    },
    "category": "wall_ceiling_lighting",
    "role": "wall_ceiling",
    "layer": "ceiling",
    "roomTags": [
      "living",
      "kitchen",
      "bedroom",
      "entry",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "lampSquareCeiling_NE.png",
        "widthPx": 24,
        "heightPx": 39,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0,
        "provisional": true
      },
      "NW": {
        "filename": "lampSquareCeiling_NW.png",
        "widthPx": 25,
        "heightPx": 40,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0,
        "provisional": true
      },
      "SE": {
        "filename": "lampSquareCeiling_SE.png",
        "widthPx": 24,
        "heightPx": 39,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0,
        "provisional": true
      },
      "SW": {
        "filename": "lampSquareCeiling_SW.png",
        "widthPx": 25,
        "heightPx": 40,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.8,
      "depthTiles": 0.8,
      "heightTiles": 0.5,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "lampSquareFloor",
    "name": {
      "tr": "Kare Lambader",
      "en": "Square Floor Lamp"
    },
    "category": "floor_lighting",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "bedroom",
      "library",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "lampSquareFloor_NE.png",
        "widthPx": 24,
        "heightPx": 107,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "lampSquareFloor_NW.png",
        "widthPx": 25,
        "heightPx": 108,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "lampSquareFloor_SE.png",
        "widthPx": 24,
        "heightPx": 108,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "lampSquareFloor_SW.png",
        "widthPx": 25,
        "heightPx": 108,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 0.6,
      "heightTiles": 1.9,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "lampSquareTable",
    "name": {
      "tr": "Kare Abajur",
      "en": "Square Table Lamp"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "bedroom",
      "living",
      "studio",
      "library"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "lampSquareTable_NE.png",
        "widthPx": 24,
        "heightPx": 48,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "lampSquareTable_NW.png",
        "widthPx": 25,
        "heightPx": 49,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "lampSquareTable_SE.png",
        "widthPx": 24,
        "heightPx": 49,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "lampSquareTable_SW.png",
        "widthPx": 25,
        "heightPx": 49,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.35,
      "depthTiles": 0.35,
      "heightTiles": 0.55,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "lampWall",
    "name": {
      "tr": "Duvar Apliği",
      "en": "Wall Lamp"
    },
    "category": "wall_ceiling_lighting",
    "role": "wall_ceiling",
    "layer": "wall",
    "roomTags": [
      "living",
      "bedroom",
      "entry",
      "library",
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "lampWall_NE.png",
        "widthPx": 31,
        "heightPx": 30,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "lampWall_NW.png",
        "widthPx": 31,
        "heightPx": 30,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "lampWall_SE.png",
        "widthPx": 31,
        "heightPx": 28,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "lampWall_SW.png",
        "widthPx": 30,
        "heightPx": 28,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.4,
      "depthTiles": 0.3,
      "heightTiles": 0.5,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "laptop",
    "name": {
      "tr": "Dizüstü Bilgisayar",
      "en": "Laptop"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "studio",
      "library",
      "bedroom",
      "living"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "laptop_NE.png",
        "widthPx": 50,
        "heightPx": 34,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "laptop_NW.png",
        "widthPx": 51,
        "heightPx": 33,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "laptop_SE.png",
        "widthPx": 50,
        "heightPx": 52,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "laptop_SW.png",
        "widthPx": 51,
        "heightPx": 53,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.45,
      "depthTiles": 0.35,
      "heightTiles": 0.35,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "loungeChair",
    "name": {
      "tr": "Tekli Koltuk",
      "en": "Lounge Chair"
    },
    "category": "sofas_lounge",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "sunroom",
      "library"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "loungeChair_NE.png",
        "widthPx": 92,
        "heightPx": 101,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "loungeChair_NW.png",
        "widthPx": 91,
        "heightPx": 101,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "loungeChair_SE.png",
        "widthPx": 91,
        "heightPx": 106,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "loungeChair_SW.png",
        "widthPx": 91,
        "heightPx": 106,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.2,
      "depthTiles": 1.1,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "loungeChairRelax",
    "name": {
      "tr": "Dinlenme Koltuğu",
      "en": "Relax Lounge Chair"
    },
    "category": "sofas_lounge",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "sunroom",
      "terrace"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "loungeChairRelax_NE.png",
        "widthPx": 105,
        "heightPx": 101,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "loungeChairRelax_NW.png",
        "widthPx": 106,
        "heightPx": 101,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "loungeChairRelax_SE.png",
        "widthPx": 105,
        "heightPx": 133,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "loungeChairRelax_SW.png",
        "widthPx": 106,
        "heightPx": 133,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.3,
      "depthTiles": 1.1,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "loungeDesignChair",
    "name": {
      "tr": "Tasarım Tekli Koltuk",
      "en": "Design Lounge Chair"
    },
    "category": "sofas_lounge",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "loungeDesignChair_NE.png",
        "widthPx": 117,
        "heightPx": 114,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "loungeDesignChair_NW.png",
        "widthPx": 116,
        "heightPx": 113,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "loungeDesignChair_SE.png",
        "widthPx": 116,
        "heightPx": 114,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "loungeDesignChair_SW.png",
        "widthPx": 116,
        "heightPx": 113,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.9,
      "depthTiles": 1.2,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "loungeDesignSofa",
    "name": {
      "tr": "Tasarım Kanepe",
      "en": "Design Sofa"
    },
    "category": "sofas_lounge",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "loungeDesignSofa_NE.png",
        "widthPx": 157,
        "heightPx": 143,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "loungeDesignSofa_NW.png",
        "widthPx": 157,
        "heightPx": 142,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "loungeDesignSofa_SE.png",
        "widthPx": 156,
        "heightPx": 142,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "loungeDesignSofa_SW.png",
        "widthPx": 157,
        "heightPx": 142,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.1,
      "depthTiles": 2.2,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "loungeDesignSofaCorner",
    "name": {
      "tr": "Tasarım Köşe Kanepe",
      "en": "Design Corner Sofa"
    },
    "category": "sofas_lounge",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "loungeDesignSofaCorner_NE.png",
        "widthPx": 280,
        "heightPx": 160,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "loungeDesignSofaCorner_NW.png",
        "widthPx": 181,
        "heightPx": 229,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "loungeDesignSofaCorner_SE.png",
        "widthPx": 280,
        "heightPx": 166,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "loungeDesignSofaCorner_SW.png",
        "widthPx": 181,
        "heightPx": 229,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 2.6,
      "depthTiles": 2.2,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "loungeSofa",
    "name": {
      "tr": "Kanepe",
      "en": "Lounge Sofa"
    },
    "category": "sofas_lounge",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "loungeSofa_NE.png",
        "widthPx": 143,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "loungeSofa_NW.png",
        "widthPx": 142,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "loungeSofa_SE.png",
        "widthPx": 141,
        "heightPx": 141,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "loungeSofa_SW.png",
        "widthPx": 142,
        "heightPx": 142,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.1,
      "depthTiles": 2.2,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "loungeSofaCorner",
    "name": {
      "tr": "Köşe Kanepe",
      "en": "Corner Sofa"
    },
    "category": "sofas_lounge",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "loungeSofaCorner_NE.png",
        "widthPx": 204,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "loungeSofaCorner_NW.png",
        "widthPx": 142,
        "heightPx": 185,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "loungeSofaCorner_SE.png",
        "widthPx": 204,
        "heightPx": 149,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "loungeSofaCorner_SW.png",
        "widthPx": 142,
        "heightPx": 186,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 2.2,
      "depthTiles": 2.2,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "loungeSofaLong",
    "name": {
      "tr": "Uzun Kanepe",
      "en": "Long Sofa"
    },
    "category": "sofas_lounge",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "loungeSofaLong_NE.png",
        "widthPx": 180,
        "heightPx": 137,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "loungeSofaLong_NW.png",
        "widthPx": 142,
        "heightPx": 151,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "loungeSofaLong_SE.png",
        "widthPx": 179,
        "heightPx": 141,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "loungeSofaLong_SW.png",
        "widthPx": 142,
        "heightPx": 166,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.9,
      "depthTiles": 2.2,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "loungeSofaOttoman",
    "name": {
      "tr": "Puf / Ayak Uzatma",
      "en": "Sofa Ottoman"
    },
    "category": "sofas_lounge",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "loungeSofaOttoman_NE.png",
        "widthPx": 92,
        "heightPx": 87,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "loungeSofaOttoman_NW.png",
        "widthPx": 92,
        "heightPx": 86,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "loungeSofaOttoman_SE.png",
        "widthPx": 92,
        "heightPx": 87,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "loungeSofaOttoman_SW.png",
        "widthPx": 93,
        "heightPx": 87,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "pillow",
    "name": {
      "tr": "Kırlent",
      "en": "Pillow"
    },
    "category": "plants_decor",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "bedroom",
      "living",
      "lounge"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "pillow_NE.png",
        "widthPx": 29,
        "heightPx": 32,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "pillow_NW.png",
        "widthPx": 29,
        "heightPx": 32,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "pillow_SE.png",
        "widthPx": 28,
        "heightPx": 41,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "pillow_SW.png",
        "widthPx": 29,
        "heightPx": 41,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.3,
      "depthTiles": 0.4,
      "heightTiles": 0.25,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "pillowBlue",
    "name": {
      "tr": "Mavi Kırlent",
      "en": "Blue Pillow"
    },
    "category": "plants_decor",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "bedroom",
      "living",
      "lounge"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "pillowBlue_NE.png",
        "widthPx": 26,
        "heightPx": 25,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "pillowBlue_NW.png",
        "widthPx": 26,
        "heightPx": 24,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "pillowBlue_SE.png",
        "widthPx": 25,
        "heightPx": 29,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "pillowBlue_SW.png",
        "widthPx": 26,
        "heightPx": 30,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.3,
      "depthTiles": 0.4,
      "heightTiles": 0.25,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "pillowBlueLong",
    "name": {
      "tr": "Mavi Uzun Yastık",
      "en": "Blue Long Pillow"
    },
    "category": "plants_decor",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "bedroom",
      "living"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "pillowBlueLong_NE.png",
        "widthPx": 58,
        "heightPx": 53,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "pillowBlueLong_NW.png",
        "widthPx": 58,
        "heightPx": 53,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "pillowBlueLong_SE.png",
        "widthPx": 58,
        "heightPx": 62,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "pillowBlueLong_SW.png",
        "widthPx": 58,
        "heightPx": 62,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.3,
      "depthTiles": 0.7,
      "heightTiles": 0.25,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "pillowLong",
    "name": {
      "tr": "Uzun Yastık",
      "en": "Long Pillow"
    },
    "category": "plants_decor",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "bedroom",
      "living"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "pillowLong_NE.png",
        "widthPx": 45,
        "heightPx": 43,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "pillowLong_NW.png",
        "widthPx": 45,
        "heightPx": 44,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "pillowLong_SE.png",
        "widthPx": 45,
        "heightPx": 53,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "pillowLong_SW.png",
        "widthPx": 45,
        "heightPx": 52,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.3,
      "depthTiles": 0.7,
      "heightTiles": 0.25,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "plantSmall1",
    "name": {
      "tr": "Küçük Bitki 1",
      "en": "Small Plant 1"
    },
    "category": "plants_decor",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "living",
      "studio",
      "kitchen",
      "bedroom",
      "sunroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "plantSmall1_NE.png",
        "widthPx": 14,
        "heightPx": 18,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "plantSmall1_NW.png",
        "widthPx": 12,
        "heightPx": 19,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "plantSmall1_SE.png",
        "widthPx": 14,
        "heightPx": 18,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "plantSmall1_SW.png",
        "widthPx": 12,
        "heightPx": 19,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.35,
      "depthTiles": 0.35,
      "heightTiles": 0.45,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "plantSmall2",
    "name": {
      "tr": "Küçük Bitki 2",
      "en": "Small Plant 2"
    },
    "category": "plants_decor",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "living",
      "studio",
      "kitchen",
      "bedroom",
      "sunroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "plantSmall2_NE.png",
        "widthPx": 14,
        "heightPx": 19,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "plantSmall2_NW.png",
        "widthPx": 12,
        "heightPx": 20,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "plantSmall2_NE.png",
        "canonicalAliasOf": "plantSmall2_SE.png",
        "widthPx": 14,
        "heightPx": 19,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "plantSmall2_SW.png",
        "widthPx": 12,
        "heightPx": 20,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.35,
      "depthTiles": 0.35,
      "heightTiles": 0.4,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "plantSmall3",
    "name": {
      "tr": "Küçük Bitki 3",
      "en": "Small Plant 3"
    },
    "category": "plants_decor",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "living",
      "studio",
      "kitchen",
      "bedroom",
      "sunroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "plantSmall3_NE.png",
        "widthPx": 14,
        "heightPx": 20,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "plantSmall3_NW.png",
        "widthPx": 14,
        "heightPx": 20,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "plantSmall3_SE.png",
        "widthPx": 14,
        "heightPx": 20,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "plantSmall3_SW.png",
        "widthPx": 14,
        "heightPx": 20,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.35,
      "depthTiles": 0.35,
      "heightTiles": 0.5,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "pottedPlant",
    "name": {
      "tr": "Saksı Bitkisi",
      "en": "Potted Plant"
    },
    "category": "plants_decor",
    "role": "decoration",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "sunroom",
      "terrace",
      "entry",
      "bedroom",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "pottedPlant_NE.png",
        "widthPx": 28,
        "heightPx": 85,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "pottedPlant_NW.png",
        "widthPx": 28,
        "heightPx": 84,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "pottedPlant_SE.png",
        "widthPx": 28,
        "heightPx": 85,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "pottedPlant_SW.png",
        "widthPx": 28,
        "heightPx": 84,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 0.6,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "radio",
    "name": {
      "tr": "Radyo",
      "en": "Radio"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "living",
      "kitchen",
      "bedroom",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "radio_NE.png",
        "widthPx": 41,
        "heightPx": 51,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "radio_NW.png",
        "widthPx": 41,
        "heightPx": 51,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "radio_SE.png",
        "widthPx": 41,
        "heightPx": 50,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "radio_SW.png",
        "widthPx": 41,
        "heightPx": 51,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.25,
      "depthTiles": 0.45,
      "heightTiles": 0.3,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "rugDoormat",
    "name": {
      "tr": "Paspas",
      "en": "Doormat"
    },
    "category": "rugs",
    "role": "furniture",
    "layer": "rug",
    "roomTags": [
      "entry",
      "terrace",
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "rugDoormat_NE.png",
        "widthPx": 64,
        "heightPx": 47,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "rugDoormat_NW.png",
        "widthPx": 65,
        "heightPx": 48,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "rugDoormat_SE.png",
        "widthPx": 64,
        "heightPx": 47,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "rugDoormat_SW.png",
        "widthPx": 65,
        "heightPx": 48,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.9,
      "depthTiles": 1.4,
      "heightTiles": 0.05,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "rugRectangle",
    "name": {
      "tr": "Dikdörtgen Halı",
      "en": "Rectangle Rug"
    },
    "category": "rugs",
    "role": "furniture",
    "layer": "rug",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "bedroom",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "rugRectangle_NE.png",
        "widthPx": 258,
        "heightPx": 185,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "rugRectangle_NW.png",
        "widthPx": 258,
        "heightPx": 184,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "rugRectangle_SE.png",
        "widthPx": 257,
        "heightPx": 184,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "rugRectangle_SW.png",
        "widthPx": 258,
        "heightPx": 184,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 2,
      "depthTiles": 3,
      "heightTiles": 0.05,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "rugRound",
    "name": {
      "tr": "Yuvarlak Halı",
      "en": "Round Rug"
    },
    "category": "rugs",
    "role": "furniture",
    "layer": "rug",
    "roomTags": [
      "living",
      "bedroom",
      "sunroom",
      "library"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "rugRound_NE.png",
        "widthPx": 136,
        "heightPx": 97,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "rugRound_NW.png",
        "widthPx": 135,
        "heightPx": 98,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "rugRound_SE.png",
        "widthPx": 134,
        "heightPx": 97,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "rugRound_SW.png",
        "widthPx": 135,
        "heightPx": 98,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 2.2,
      "depthTiles": 2.2,
      "heightTiles": 0.05,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "rugRounded",
    "name": {
      "tr": "Yumuşak Köşeli Halı",
      "en": "Rounded Rug"
    },
    "category": "rugs",
    "role": "furniture",
    "layer": "rug",
    "roomTags": [
      "living",
      "lounge",
      "bedroom",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "rugRounded_NE.png",
        "widthPx": 203,
        "heightPx": 145,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "rugRounded_NW.png",
        "widthPx": 202,
        "heightPx": 145,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "rugRounded_SE.png",
        "widthPx": 202,
        "heightPx": 144,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "rugRounded_SW.png",
        "widthPx": 202,
        "heightPx": 145,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 2,
      "depthTiles": 2.8,
      "heightTiles": 0.05,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "rugSquare",
    "name": {
      "tr": "Kare Halı",
      "en": "Square Rug"
    },
    "category": "rugs",
    "role": "furniture",
    "layer": "rug",
    "roomTags": [
      "living",
      "lounge",
      "bedroom",
      "entry"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "rugSquare_NE.png",
        "widthPx": 189,
        "heightPx": 136,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "NW": {
        "filename": "rugSquare_NW.png",
        "widthPx": 189,
        "heightPx": 135,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SE": {
        "filename": "rugSquare_SE.png",
        "widthPx": 189,
        "heightPx": 135,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      },
      "SW": {
        "filename": "rugSquare_SW.png",
        "widthPx": 189,
        "heightPx": 135,
        "anchorXRatio": 0.5,
        "anchorYRatio": 0.5,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 2.4,
      "depthTiles": 2.4,
      "heightTiles": 0.05,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "shower",
    "name": {
      "tr": "Duşakabin",
      "en": "Shower"
    },
    "category": "bathroom",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "shower_NE.png",
        "widthPx": 117,
        "heightPx": 197,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "shower_NW.png",
        "widthPx": 116,
        "heightPx": 197,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "shower_SE.png",
        "widthPx": 117,
        "heightPx": 197,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "shower_SW.png",
        "widthPx": 116,
        "heightPx": 197,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1,
      "heightTiles": 2.2,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "showerRound",
    "name": {
      "tr": "Oval Duşakabin",
      "en": "Round Shower"
    },
    "category": "bathroom",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "showerRound_NE.png",
        "widthPx": 116,
        "heightPx": 174,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "showerRound_NW.png",
        "widthPx": 84,
        "heightPx": 197,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "showerRound_SE.png",
        "widthPx": 116,
        "heightPx": 174,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "showerRound_SW.png",
        "widthPx": 84,
        "heightPx": 197,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1,
      "heightTiles": 2.2,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "sideTable",
    "name": {
      "tr": "Yan Sehpa",
      "en": "Side Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "bedroom",
      "salon"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "sideTable_NE.png",
        "widthPx": 78,
        "heightPx": 94,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "sideTable_NW.png",
        "widthPx": 78,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "sideTable_SE.png",
        "widthPx": 78,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "sideTable_SW.png",
        "widthPx": 78,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.5,
      "depthTiles": 1,
      "heightTiles": 0.8,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "sideTableDrawers",
    "name": {
      "tr": "Çekmeceli Yan Sehpa",
      "en": "Side Table (Drawers)"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "bedroom",
      "salon"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "sideTableDrawers_NE.png",
        "widthPx": 78,
        "heightPx": 94,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "sideTableDrawers_NW.png",
        "widthPx": 78,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "sideTableDrawers_SE.png",
        "widthPx": 78,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "sideTableDrawers_SW.png",
        "widthPx": 78,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.5,
      "depthTiles": 1,
      "heightTiles": 0.8,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "speaker",
    "name": {
      "tr": "Kule Hoparlör",
      "en": "Speaker"
    },
    "category": "tabletop_accessories",
    "role": "decoration",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "loft",
      "studio"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "speaker_NE.png",
        "widthPx": 30,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "speaker_NW.png",
        "widthPx": 31,
        "heightPx": 88,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "speaker_SE.png",
        "widthPx": 30,
        "heightPx": 89,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "speaker_SW.png",
        "widthPx": 31,
        "heightPx": 89,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.5,
      "depthTiles": 0.5,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "speakerSmall",
    "name": {
      "tr": "Küçük Hoparlör",
      "en": "Small Speaker"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "living",
      "studio",
      "loft",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "speakerSmall_NE.png",
        "widthPx": 29,
        "heightPx": 53,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "speakerSmall_NW.png",
        "widthPx": 29,
        "heightPx": 53,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "speakerSmall_SE.png",
        "widthPx": 29,
        "heightPx": 52,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "speakerSmall_SW.png",
        "widthPx": 29,
        "heightPx": 53,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.3,
      "depthTiles": 0.3,
      "heightTiles": 0.45,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "stoolBar",
    "name": {
      "tr": "Bar Taburesi",
      "en": "Bar Stool"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "loft",
      "terrace"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "stoolBar_NE.png",
        "widthPx": 38,
        "heightPx": 68,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "stoolBar_NW.png",
        "widthPx": 37,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "stoolBar_SE.png",
        "widthPx": 38,
        "heightPx": 67,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "stoolBar_SW.png",
        "widthPx": 37,
        "heightPx": 68,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 0.6,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "stoolBarSquare",
    "name": {
      "tr": "Kare Bar Taburesi",
      "en": "Square Bar Stool"
    },
    "category": "chairs_stools",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "loft",
      "terrace"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "stoolBarSquare_NE.png",
        "widthPx": 31,
        "heightPx": 64,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "stoolBarSquare_NW.png",
        "widthPx": 31,
        "heightPx": 63,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "stoolBarSquare_SE.png",
        "widthPx": 31,
        "heightPx": 63,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "stoolBarSquare_SW.png",
        "widthPx": 31,
        "heightPx": 64,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.6,
      "depthTiles": 0.6,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "table",
    "name": {
      "tr": "Yemek Masası",
      "en": "Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "living",
      "salon",
      "terrace"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "table_NE.png",
        "widthPx": 133,
        "heightPx": 130,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "table_NW.png",
        "widthPx": 134,
        "heightPx": 129,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "table_SE.png",
        "widthPx": 133,
        "heightPx": 129,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "table_SW.png",
        "widthPx": 134,
        "heightPx": 130,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.2,
      "depthTiles": 2,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "tableCloth",
    "name": {
      "tr": "Örtülü Masa",
      "en": "Cloth Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "living",
      "salon"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "tableCloth_NE.png",
        "widthPx": 133,
        "heightPx": 130,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "tableCloth_NW.png",
        "widthPx": 134,
        "heightPx": 129,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "tableCloth_SE.png",
        "widthPx": 133,
        "heightPx": 129,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "tableCloth_SW.png",
        "widthPx": 134,
        "heightPx": 130,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.2,
      "depthTiles": 2,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "tableCoffee",
    "name": {
      "tr": "Orta Sehpa",
      "en": "Coffee Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "tableCoffee_NE.png",
        "widthPx": 110,
        "heightPx": 103,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "tableCoffee_NW.png",
        "widthPx": 110,
        "heightPx": 103,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "tableCoffee_SE.png",
        "widthPx": 110,
        "heightPx": 102,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "tableCoffee_SW.png",
        "widthPx": 110,
        "heightPx": 102,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1.6,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "tableCoffeeGlass",
    "name": {
      "tr": "Cam Orta Sehpa",
      "en": "Glass Coffee Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "tableCoffeeGlass_NE.png",
        "widthPx": 110,
        "heightPx": 103,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "tableCoffeeGlass_NW.png",
        "widthPx": 110,
        "heightPx": 103,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "tableCoffeeGlass_SE.png",
        "widthPx": 110,
        "heightPx": 102,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "tableCoffeeGlass_SW.png",
        "widthPx": 110,
        "heightPx": 102,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1.6,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "tableCoffeeGlassSquare",
    "name": {
      "tr": "Kare Cam Sehpa",
      "en": "Square Glass Coffee Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "tableCoffeeGlassSquare_NE.png",
        "widthPx": 83,
        "heightPx": 83,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "tableCoffeeGlassSquare_NW.png",
        "widthPx": 83,
        "heightPx": 84,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "tableCoffeeGlassSquare_SE.png",
        "widthPx": 83,
        "heightPx": 83,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "tableCoffeeGlassSquare_SW.png",
        "widthPx": 83,
        "heightPx": 83,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.2,
      "depthTiles": 1.2,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "tableCoffeeSquare",
    "name": {
      "tr": "Kare Orta Sehpa",
      "en": "Square Coffee Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "living",
      "lounge",
      "salon"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "tableCoffeeSquare_NE.png",
        "widthPx": 83,
        "heightPx": 83,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "tableCoffeeSquare_NW.png",
        "widthPx": 83,
        "heightPx": 84,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "tableCoffeeSquare_SE.png",
        "widthPx": 83,
        "heightPx": 83,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "tableCoffeeSquare_SW.png",
        "widthPx": 83,
        "heightPx": 83,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.2,
      "depthTiles": 1.2,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "tableCross",
    "name": {
      "tr": "Çapraz Ayaklı Masa",
      "en": "Cross-Leg Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "living",
      "loft",
      "terrace"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "tableCross_NE.png",
        "widthPx": 134,
        "heightPx": 129,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "tableCross_NW.png",
        "widthPx": 135,
        "heightPx": 128,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "tableCross_SE.png",
        "widthPx": 134,
        "heightPx": 128,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "tableCross_SW.png",
        "widthPx": 135,
        "heightPx": 129,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.2,
      "depthTiles": 2,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "tableCrossCloth",
    "name": {
      "tr": "Örtülü Çapraz Ayaklı Masa",
      "en": "Cross-Leg Cloth Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "living",
      "salon"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "tableCrossCloth_NE.png",
        "widthPx": 134,
        "heightPx": 129,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "tableCrossCloth_NW.png",
        "widthPx": 135,
        "heightPx": 128,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "tableCrossCloth_SE.png",
        "widthPx": 134,
        "heightPx": 128,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "tableCrossCloth_SW.png",
        "widthPx": 135,
        "heightPx": 129,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.2,
      "depthTiles": 2,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "tableGlass",
    "name": {
      "tr": "Cam Yemek Masası",
      "en": "Glass Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "salon",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "tableGlass_NE.png",
        "widthPx": 133,
        "heightPx": 130,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "tableGlass_NW.png",
        "widthPx": 134,
        "heightPx": 129,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "tableGlass_SE.png",
        "widthPx": 133,
        "heightPx": 129,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "tableGlass_SW.png",
        "widthPx": 134,
        "heightPx": 130,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.2,
      "depthTiles": 2,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "tableRound",
    "name": {
      "tr": "Yuvarlak Masa",
      "en": "Round Table"
    },
    "category": "tables_desks",
    "role": "furniture",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "sunroom",
      "terrace",
      "salon"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "tableRound_NE.png",
        "widthPx": 113,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "tableRound_NW.png",
        "widthPx": 113,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "tableRound_SE.png",
        "widthPx": 113,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "tableRound_SW.png",
        "widthPx": 113,
        "heightPx": 95,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1.4,
      "depthTiles": 1.4,
      "heightTiles": 0.9,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "televisionAntenna",
    "name": {
      "tr": "Antenli Televizyon",
      "en": "TV (Antenna)"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "living",
      "bedroom",
      "loft"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "televisionAntenna_NE.png",
        "widthPx": 30,
        "heightPx": 25,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "televisionAntenna_NW.png",
        "widthPx": 30,
        "heightPx": 25,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "televisionAntenna_SE.png",
        "widthPx": 30,
        "heightPx": 25,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "televisionAntenna_SW.png",
        "widthPx": 30,
        "heightPx": 25,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.45,
      "depthTiles": 0.7,
      "heightTiles": 0.65,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "televisionModern",
    "name": {
      "tr": "Modern Televizyon",
      "en": "Modern TV"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "living",
      "lounge",
      "salon",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "televisionModern_NE.png",
        "widthPx": 74,
        "heightPx": 93,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "televisionModern_NW.png",
        "widthPx": 74,
        "heightPx": 93,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "televisionModern_SE.png",
        "widthPx": 74,
        "heightPx": 93,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "televisionModern_SW.png",
        "widthPx": 74,
        "heightPx": 94,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.25,
      "depthTiles": 1.2,
      "heightTiles": 0.75,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "televisionVintage",
    "name": {
      "tr": "Retro Televizyon",
      "en": "Vintage TV"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "living",
      "loft",
      "bedroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "televisionVintage_NE.png",
        "widthPx": 64,
        "heightPx": 74,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "televisionVintage_NW.png",
        "widthPx": 63,
        "heightPx": 74,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "televisionVintage_SE.png",
        "widthPx": 63,
        "heightPx": 74,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "televisionVintage_SW.png",
        "widthPx": 63,
        "heightPx": 73,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.45,
      "depthTiles": 0.7,
      "heightTiles": 0.65,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "toaster",
    "name": {
      "tr": "Ekmek Kızartma Makinesi",
      "en": "Toaster"
    },
    "category": "tabletop_accessories",
    "role": "tabletop",
    "layer": "tabletop",
    "roomTags": [
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "toaster_NE.png",
        "widthPx": 29,
        "heightPx": 33,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "toaster_NW.png",
        "widthPx": 29,
        "heightPx": 34,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "toaster_SE.png",
        "widthPx": 29,
        "heightPx": 34,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "toaster_SW.png",
        "widthPx": 29,
        "heightPx": 33,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.3,
      "depthTiles": 0.25,
      "heightTiles": 0.25,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": false,
    "calibrationStatus": "provisional"
  },
  {
    "id": "toilet",
    "name": {
      "tr": "Klozet",
      "en": "Toilet"
    },
    "category": "bathroom",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "toilet_NE.png",
        "widthPx": 74,
        "heightPx": 62,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "toilet_NW.png",
        "widthPx": 73,
        "heightPx": 63,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "toilet_SE.png",
        "widthPx": 74,
        "heightPx": 98,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "toilet_SW.png",
        "widthPx": 73,
        "heightPx": 98,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.8,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "toiletSquare",
    "name": {
      "tr": "Kare Klozet",
      "en": "Square Toilet"
    },
    "category": "bathroom",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "toiletSquare_NE.png",
        "widthPx": 66,
        "heightPx": 64,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "toiletSquare_NW.png",
        "widthPx": 66,
        "heightPx": 64,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "toiletSquare_SE.png",
        "widthPx": 66,
        "heightPx": 93,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "toiletSquare_SW.png",
        "widthPx": 66,
        "heightPx": 93,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 0.8,
      "heightTiles": 1,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "trashcan",
    "name": {
      "tr": "Çöp Kutusu",
      "en": "Trashcan"
    },
    "category": "cabinets_storage",
    "role": "decoration",
    "layer": "floor",
    "roomTags": [
      "kitchen",
      "bathroom",
      "studio",
      "library"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "trashcan_NE.png",
        "widthPx": 33,
        "heightPx": 62,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "trashcan_NW.png",
        "widthPx": 33,
        "heightPx": 62,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "trashcan_SE.png",
        "widthPx": 33,
        "heightPx": 64,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "trashcan_SW.png",
        "widthPx": 33,
        "heightPx": 64,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 0.5,
      "depthTiles": 0.5,
      "heightTiles": 0.6,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "washer",
    "name": {
      "tr": "Çamaşır Makinesi",
      "en": "Washer"
    },
    "category": "laundry",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "laundry",
      "bathroom",
      "kitchen"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "washer_NE.png",
        "widthPx": 76,
        "heightPx": 102,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "washer_NW.png",
        "widthPx": 77,
        "heightPx": 103,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "washer_SE.png",
        "widthPx": 76,
        "heightPx": 102,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "washer_SW.png",
        "widthPx": 77,
        "heightPx": 102,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1,
      "heightTiles": 1.1,
      "provisional": true
    },
    "supportsTabletop": true,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  },
  {
    "id": "washerDryerStacked",
    "name": {
      "tr": "Üst Üste Çamaşır & Kurutma",
      "en": "Stacked Washer & Dryer"
    },
    "category": "laundry",
    "role": "appliance",
    "layer": "floor",
    "roomTags": [
      "laundry",
      "bathroom"
    ],
    "availableDirections": [
      "NE",
      "NW",
      "SE",
      "SW"
    ],
    "missingDirections": [],
    "renderMeta": {
      "NE": {
        "filename": "washerDryerStacked_NE.png",
        "widthPx": 76,
        "heightPx": 151,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "NW": {
        "filename": "washerDryerStacked_NW.png",
        "widthPx": 77,
        "heightPx": 152,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SE": {
        "filename": "washerDryerStacked_SE.png",
        "widthPx": 76,
        "heightPx": 151,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      },
      "SW": {
        "filename": "washerDryerStacked_SW.png",
        "widthPx": 77,
        "heightPx": 151,
        "anchorXRatio": 0.5,
        "anchorYRatio": 1,
        "provisional": true
      }
    },
    "footprint": {
      "widthTiles": 1,
      "depthTiles": 1,
      "heightTiles": 2.2,
      "provisional": true
    },
    "supportsTabletop": false,
    "canPlaceIndependently": true,
    "calibrationStatus": "provisional"
  }
];

/** Player-facing catalog, including the separately licensed furniture collection. */
export const FURNITURE_ASSET_CATALOG: readonly KenneyAssetDef[] = [
  ...KENNEY_CATALOG,
  ...SUPPLEMENTAL_FURNITURE,
];

const KENNEY_ASSET_MAP: ReadonlyMap<string, KenneyAssetDef> = new Map(
  FURNITURE_ASSET_CATALOG.map((item) => [item.id, item])
);

export function getKenneyAssetById(id: string): KenneyAssetDef | undefined {
  return KENNEY_ASSET_MAP.get(id);
}

export function getKenneyAssetsByCategory(category: AssetCategory): KenneyAssetDef[] {
  return KENNEY_CATALOG.filter((item) => item.category === category);
}

export function getKenneyAssetsByRole(role: Exclude<AssetRole, 'structural'>): KenneyAssetDef[] {
  return KENNEY_CATALOG.filter((item) => item.role === role);
}

export function getKenneyAssetsForRoomTag(roomTag: string): KenneyAssetDef[] {
  return KENNEY_CATALOG.filter((item) => item.roomTags.includes(roomTag));
}

export function getKenneyCanonicalFilename(
  assetId: string,
  direction: KenneyDirection
): string | undefined {
  return KENNEY_ASSET_MAP.get(assetId)?.renderMeta[direction]?.filename;
}

export function getKenneyCatalogStats() {
  const byCategory: Record<string, number> = {};
  const byRole: Record<string, number> = {};
  let totalDirectionEntries = 0;
  const uniqueReferencedFiles = new Set<string>();
  let incompleteCount = 0;
  let provisionalCount = 0;

  for (const item of KENNEY_CATALOG) {
    byCategory[item.category] = (byCategory[item.category] ?? 0) + 1;
    byRole[item.role] = (byRole[item.role] ?? 0) + 1;
    totalDirectionEntries += item.availableDirections.length;
    if (item.missingDirections.length > 0) incompleteCount++;
    if (item.calibrationStatus === 'provisional') provisionalCount++;
    for (const dir of item.availableDirections) {
      const meta = item.renderMeta[dir];
      if (meta) uniqueReferencedFiles.add(meta.filename);
    }
  }

  return {
    totalAssets: KENNEY_CATALOG.length,
    excludedStructuralCount: KENNEY_EXCLUDED_STRUCTURAL_IDS.length,
    totalDirectionEntries,
    uniqueReferencedFileCount: uniqueReferencedFiles.size,
    duplicateAliasesCount: Object.keys(KENNEY_DUPLICATE_FILE_ALIASES).length,
    incompleteFamiliesCount: incompleteCount,
    provisionalCount,
    byCategory,
    byRole,
  };
}
