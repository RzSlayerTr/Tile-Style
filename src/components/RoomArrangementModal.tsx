import React, { useMemo } from 'react';
import { WandSparkles, X } from 'lucide-react';
import { getInstanceBounds, getWallPlacementBounds } from '../game/freePlacementEngine';
import { getKenneyAssetById } from '../game/kenneyCatalog';
import { proposeRoomArrangement } from '../game/roomDesignPlanning';
import type { RoomLayoutState } from '../game/freePlacementTypes';
import type { Language } from '../game/types';

const COLORS: Record<string, string> = {
  sofas_lounge: '#b87756', chairs_stools: '#c39465', tables_desks: '#986b43',
  beds_bedroom: '#a58bba', rugs: '#d7a58e', plants_decor: '#72a37a',
  kitchen: '#789eae', bathroom: '#8eb7ba', laundry: '#8eb7ba',
};

function FloorPlan({ layout, label }: { layout: RoomLayoutState; label: string }) {
  return (
    <svg viewBox={`-0.2 -0.2 ${layout.gridCols + .4} ${layout.gridRows + .4}`}
      role="img" aria-label={label} className="h-36 w-full rounded-xl bg-[#eee2cf] sm:h-44">
      <rect x={0} y={0} width={layout.gridCols} height={layout.gridRows} fill="#f9f0e0" stroke="#aa9272" strokeWidth=".06" />
      {Array.from({ length: layout.gridCols - 1 }, (_, i) =>
        <line key={`x${i}`} x1={i + 1} y1={0} x2={i + 1} y2={layout.gridRows} stroke="#ddcdb4" strokeWidth=".025" />)}
      {Array.from({ length: layout.gridRows - 1 }, (_, i) =>
        <line key={`z${i}`} x1={0} y1={i + 1} x2={layout.gridCols} y2={i + 1} stroke="#ddcdb4" strokeWidth=".025" />)}
      {[...layout.items].sort((a, b) =>
        Number(getKenneyAssetById(b.assetId)?.layer === 'rug') - Number(getKenneyAssetById(a.assetId)?.layer === 'rug'))
        .map((item) => {
          const asset = getKenneyAssetById(item.assetId);
          if (!asset) return null;
          const color = COLORS[asset.category] ?? '#b4a18b';
          if (asset.layer === 'wall') {
            const wall = getWallPlacementBounds(item, asset, undefined, layout);
            if (!wall) return null;
            const x = wall.wallSide === 'back_left' ? 0 : wall.wallSide === 'front_left' ? layout.gridCols : wall.minU;
            const z = wall.wallSide === 'back_right' ? 0 : wall.wallSide === 'front_right' ? layout.gridRows : wall.minU;
            const vertical = wall.wallSide === 'back_left' || wall.wallSide === 'front_left';
            return <line key={item.instanceId} x1={x} y1={z} x2={x + (vertical ? 0 : wall.span)}
              y2={z + (vertical ? wall.span : 0)} stroke="#785e46" strokeWidth=".12" />;
          }
          const b = getInstanceBounds(item, asset);
          return <rect key={item.instanceId} x={b.minX} y={b.minZ} width={b.width} height={b.depth}
            rx=".12" fill={color} fillOpacity={asset.layer === 'rug' ? .42 : .85} stroke="#765b43" strokeWidth=".035" />;
        })}
    </svg>
  );
}

export const RoomArrangementModal: React.FC<{
  layout: RoomLayoutState; lang: Language; onClose: () => void; onApply: (layout: RoomLayoutState) => void;
}> = ({ layout, lang, onClose, onApply }) => {
  const proposal = useMemo(() => proposeRoomArrangement(layout), [layout]);
  const tr = lang === 'tr';
  return (
    <div role="dialog" aria-modal="true" aria-label={tr ? 'Yerleşim önerisi' : 'Arrangement proposal'}
      className="absolute inset-0 z-[75] flex items-center justify-center bg-[#30251c]/65 p-3">
      <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border-2 border-[#9d876d] bg-[#fffdf8] p-4 text-[#432712] shadow-xl">
        <header className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
            <WandSparkles className="h-5 w-5 text-[#3d7a55]" />{tr ? 'Yerleşim önerisi' : 'Arrangement proposal'}
          </h2>
          <button type="button" onClick={onClose} aria-label={tr ? 'Kapat' : 'Close'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c7b090]"><X className="h-5 w-5" /></button>
        </header>
        <div className="grid grid-cols-2 gap-3">
          <div><p className="mb-1 text-sm font-bold">{tr ? 'Mevcut' : 'Current'}</p><FloorPlan layout={layout} label={tr ? 'Mevcut plan' : 'Current plan'} /></div>
          <div><p className="mb-1 text-sm font-bold">{tr ? 'Önerilen' : 'Proposed'}</p><FloorPlan layout={proposal.layout} label={tr ? 'Önerilen plan' : 'Proposed plan'} /></div>
        </div>
        <p className="my-3 text-sm">{proposal.moved
          ? tr ? `${proposal.moved} eşya için yeni konum önerildi. Duvar ve masaüstü eşyaları korunur. Geri al ile eski düzene dönebilirsin.`
            : `${proposal.moved} items have suggested positions. Wall and tabletop items are preserved. You can undo the change.`
          : tr ? 'Mevcut yerleşim için daha iyi bir konum bulunamadı.' : 'No better positions were found for this layout.'}</p>
        <div className="flex gap-2">
          <button type="button" disabled={!proposal.moved} onClick={() => onApply(proposal.layout)}
            className="min-h-10 rounded-xl bg-[#3d7a55] px-4 font-bold text-white disabled:opacity-45">{tr ? 'Uygula' : 'Apply'}</button>
          <button type="button" onClick={onClose} className="min-h-10 rounded-xl border border-[#c7b090] px-4 font-bold">{tr ? 'Vazgeç' : 'Cancel'}</button>
        </div>
      </div>
    </div>
  );
};
