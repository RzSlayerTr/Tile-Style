import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { getKenneyAssetById } from '../game/kenneyCatalog';
import { loadKenneyAssetUrl } from './kenneyAssetUrls';
import type { Language } from '../game/types';

export function FurnitureRewardPreview({ assetId, lang, onPlace }: {
  assetId: string; lang: Language; onPlace: (id: string) => void;
}) {
  const asset = getKenneyAssetById(assetId);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (asset?.availableDirections[0]) {
      void loadKenneyAssetUrl(assetId, asset.availableDirections[0]).then((value) => { if (active) setUrl(value); });
    }
    return () => { active = false; };
  }, [assetId, asset]);
  if (!asset) return null;
  return <div className="flex min-w-0 items-center gap-2 rounded-xl border border-[#cdb699] bg-[#faf1df] p-2">
    <div className="flex h-14 w-14 shrink-0 items-center justify-center">
      {url ? <img src={url} alt="" className="h-full w-full object-contain" /> : <Package className="h-6 w-6 text-[#98734d]" />}
    </div>
    <div className="min-w-0 flex-1 text-left">
      <p className="text-xs font-bold text-[#49321e]">{asset.name[lang]}</p>
      <button type="button" onClick={() => onPlace(assetId)}
        className="mt-1 min-h-8 rounded-lg bg-[#3d7a55] px-3 text-xs font-bold text-white focus-visible:outline-2">
        {lang === 'tr' ? 'Odaya yerleştir' : 'Place in room'}
      </button>
      {asset.layer === 'tabletop' && <p className="text-[11px] text-[#71573c]">{lang === 'tr' ? 'Bir masa veya dolap üzerine yerleştir.' : 'Place on a table or cabinet.'}</p>}
    </div>
  </div>;
}
