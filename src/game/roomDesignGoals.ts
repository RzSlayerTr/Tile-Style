import { getKenneyAssetById } from './kenneyCatalog';
import { getRoomKind } from './roomDesignPlanning';
import type { AssetCategory, RoomLayoutState } from './freePlacementTypes';
import type { PersistedProgress } from './types';

type Requirement = { label: { tr: string; en: string }; categories?: readonly AssetCategory[]; ids?: readonly string[] };
interface Goal { id: string; title: { tr: string; en: string }; reward: number; requirements: readonly Requirement[] }
const req = (tr: string, en: string, categories?: readonly AssetCategory[], ids?: readonly string[]): Requirement =>
  ({ label: { tr, en }, categories, ids });
const sofa = req('Oturma grubu', 'Seating', ['sofas_lounge', 'chairs_stools']);
const table = req('Masa veya sehpa', 'Table or desk', ['tables_desks']);
const light = req('Aydınlatma', 'Lighting', ['floor_lighting', 'wall_ceiling_lighting'], ['kayTableLamp', 'lampRoundTable']);
const plant = req('Bitki veya dekor', 'Plant or decor', ['plants_decor']);
const rug = req('Halı', 'Rug', ['rugs']);
const storage = req('Dolap veya raf', 'Storage or shelving', ['cabinets_storage', 'bookcases_shelves']);
const goal = (id: string, tr: string, en: string, reward: number, requirements: Requirement[]): Goal =>
  ({ id, title: { tr, en }, reward, requirements });

const GOALS: Record<ReturnType<typeof getRoomKind>, readonly Goal[]> = {
  living: [goal('lounge', 'Rahat salon', 'Comfortable lounge', 2, [sofa, table, rug]),
    goal('cinema', 'Ev sineması', 'Home cinema', 3, [sofa, req('Televizyon', 'Television', undefined, ['tileWallTV', 'cabinetTelevision'])])],
  kitchen: [goal('dining', 'Yemek köşesi', 'Dining corner', 2, [table, req('Sandalye', 'Chair', ['chairs_stools'])]),
    goal('kitchen', 'Mutfak hazırlığı', 'Kitchen setup', 3, [req('Mutfak mobilyası', 'Kitchen fixture', ['kitchen']), table])],
  bedroom: [goal('bedside', 'Yatak başı', 'Bedside corner', 2, [req('Yatak', 'Bed', ['beds_bedroom']), light]),
    goal('bedroom', 'Rahat yatak odası', 'Cozy bedroom', 3, [req('Yatak', 'Bed', ['beds_bedroom']), rug, storage])],
  entry: [goal('welcome', 'Karşılama köşesi', 'Welcome corner', 2, [rug, storage]), goal('entry', 'Sıcak giriş', 'Warm entry', 3, [sofa, plant])],
  office: [goal('desk', 'Çalışma köşesi', 'Workspace', 2, [table, req('Sandalye', 'Chair', ['chairs_stools']), light]),
    goal('office', 'Düzenli ofis', 'Organized office', 3, [table, storage])],
  sunroom: [goal('green', 'Yeşil köşe', 'Green corner', 2, [plant, sofa]), goal('sunroom', 'Güneş molası', 'Sunny break', 3, [plant, table, rug])],
  library: [goal('reading', 'Okuma köşesi', 'Reading corner', 2, [storage, sofa, light]), goal('library', 'Kütüphane', 'Library', 3, [storage, table])],
  terrace: [goal('terrace', 'Teras molası', 'Terrace break', 2, [sofa, table]), goal('garden', 'Bahçe köşesi', 'Garden corner', 3, [plant, rug])],
};

export function getRoomDesignGoals(layout: RoomLayoutState, claimed: readonly string[] = []) {
  return GOALS[getRoomKind(layout.roomId)].map((definition) => {
    const id = `${layout.roomId}:${definition.id}`;
    const checks = definition.requirements.map((requirement) => ({ ...requirement, met: layout.items.some((item) => {
      const asset = getKenneyAssetById(item.assetId);
      return Boolean(asset && (requirement.ids?.includes(asset.id) || requirement.categories?.includes(asset.category)));
    }) }));
    return { ...definition, id, checks, complete: checks.every((check) => check.met), claimed: claimed.includes(id) };
  });
}

/** Claims are permanent per room and are checked against the current committed layout. */
export function claimRoomDesignGoal(progress: PersistedProgress, layout: RoomLayoutState, id: string): PersistedProgress {
  const claimed = progress.claimedDesignGoalIds ?? [];
  const goal = getRoomDesignGoals(layout, claimed).find((entry) => entry.id === id);
  if (!goal?.complete || goal.claimed) return progress;
  return { ...progress, claimedDesignGoalIds: [...claimed, id], blueprintTokens: progress.blueprintTokens + goal.reward };
}
