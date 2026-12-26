import type { Language } from './types';

const ADVICE = [
  ['Sandığın yanındaki üç taşı eşleştir. İlk mobilyanı kazanmak için sandığı aç.', 'Match three tiles beside the crate to open it and earn furniture.'],
  ['Dört taşı düz sırada eşleştirerek çizgi süpürücü oluştur.', 'Match four in a straight line to create a line sweeper.'],
  ['Tahtanın boş köşelerine dikkat et. Hamle yapmadan önce hedef puanı kontrol et.', 'Watch the empty corners and check the score target before swapping.'],
  ['L veya T şeklinde eşleştirme kurarak dekor bombası oluştur.', 'Create an L- or T-shaped match to make a decor bomb.'],
  ['Zincirli taşları doğrudan kaydıramazsın. Yanlarında eşleşme yap.', 'Chained tiles cannot move. Make a match beside them.'],
  ['Mermerleri yanlarındaki eşleşmelerle veya özel taşlarla kır.', 'Break stone with adjacent matches or special tiles.'],
  ['Zümrüt taşlarını toplarken puan hedefini de takip et.', 'Collect emerald tiles while keeping an eye on the score target.'],
  ['İki özel taşı değiştirerek daha geniş bir etki oluştur.', 'Swap two special tiles for a stronger effect.'],
  ['Özel taş hedefi için dört veya daha fazla taşı eşleştirmeyi dene.', 'Match four or more tiles to work toward the special-tile goal.'],
  ['Beş taşı düz sırada eşleştirerek gökkuşağı prizması oluştur.', 'Match five in a straight line to create a rainbow prism.'],
] as const;

export function getIntroAdvice(levelId: number, lang: Language): string | null {
  if (!Number.isInteger(levelId) || levelId < 1 || levelId > ADVICE.length) return null;
  return ADVICE[levelId - 1][lang === 'tr' ? 0 : 1];
}
