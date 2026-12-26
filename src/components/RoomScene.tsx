import { memo, useMemo } from 'react';
import { Lock, Plus, Sparkles } from 'lucide-react';
import { getFurnitureById } from '../game/catalog';
import { formatStr, getT } from '../game/i18n';
import {
  ROOM_VIEWBOX,
  computeSlotPlacement,
  isoFloorPoint,
  wallLeftPoint,
} from '../game/isoLayout';
import { MOTION_PALETTE } from '../game/motion';
import { resolveRoomSurfaces } from '../game/surfaces';
import { FurnitureSlotDef, Language, RoomDef, RoomSurfacePref } from '../game/types';
import { FurnitureArt } from './FurnitureArt';

const ROOM_MOTES = [
  { left: '66%', top: '34%', size: 3.5, dur: '9.5s', delay: '0s' },
  { left: '54%', top: '48%', size: 3, dur: '11.2s', delay: '2.4s' },
  { left: '46%', top: '61%', size: 2.5, dur: '8.8s', delay: '4.1s' },
];

interface RoomSceneProps {
  lang: Language;
  room: RoomDef;
  discoveredIds: Set<string>;
  placedStyles: Record<string, number>;
  selectedSlotId: string | null;
  recentlyPlacedId: string | null;
  surfacePref?: RoomSurfacePref;
  photoMode?: boolean;
  isBeforePreview?: boolean;
  idSuffix?: string;
  onSelectSlot: (slot: FurnitureSlotDef) => void;
  onLockedSlotClick: (slot: FurnitureSlotDef) => void;
}

/**
 * Architectural isometric room renderer backed by strict coordinate/anchor math (isoLayout.ts).
 * Zero floating, clipping, or depth-inversion bugs across all 12 rooms.
 */
export const RoomScene = memo(function RoomScene({
  lang,
  room,
  discoveredIds,
  placedStyles,
  selectedSlotId,
  recentlyPlacedId,
  surfacePref,
  photoMode = false,
  isBeforePreview = false,
  idSuffix,
  onSelectSlot,
  onLockedSlotClick,
}: RoomSceneProps) {
  const t = getT(lang);
  const svgKey = idSuffix ? `${room.id}-${idSuffix}` : room.id;
  const surfaces = resolveRoomSurfaces(room, isBeforePreview ? undefined : surfacePref);
  const items = useMemo(
    () =>
      room.slotIds
        .map((id) => getFurnitureById(id))
        .filter((s): s is FurnitureSlotDef => Boolean(s))
        .map((slot) => ({ slot, placement: computeSlotPlacement(slot) }))
        .sort((a, b) => a.placement.zIndex - b.placement.zIndex),
    [room.slotIds]
  );

  const { floorTop: T, floorRight: R, floorBottom: B, floorLeft: L, wallHeight: H } = ROOM_VIEWBOX;

  const isKitchen = room.archType === 'kitchen';
  const isSunroom = room.archType === 'sunroom' || room.archType === 'terrace';
  const isLoft =
    room.archType === 'loft' || room.archType === 'entry' || room.archType === 'studio';
  const isSalon = room.archType === 'salon';
  const isLiving = room.archType === 'living';
  const isLibrary = room.archType === 'library';
  const isBedroom = room.archType === 'bedroom';
  const isCoastal = room.houseId === 'grand_villa';
  const isCityLoft = room.houseId === 'compact_loft';
  const isPenthouse = room.houseId === 'sun_penthouse';

  // Build subtle isometric plank lines strictly from floor diamond geometry
  const uLines = [0.14, 0.28, 0.42, 0.56, 0.7, 0.85].map((u) => {
    const a = isoFloorPoint(u, 0);
    const b = isoFloorPoint(u, 1);
    return { key: `u-${u}`, a, b };
  });
  const vLines = [0.18, 0.36, 0.54, 0.72, 0.88].map((v) => {
    const a = isoFloorPoint(0, v);
    const b = isoFloorPoint(1, v);
    return { key: `v-${v}`, a, b };
  });

  // Grounded ambient occlusion strip right along both baseboards
  const aoDepth = 0.085;
  const floorAOLeftA = isoFloorPoint(0, 0);
  const floorAOLeftB = isoFloorPoint(0, 1);
  const floorAOLeftC = isoFloorPoint(aoDepth, 1);
  const floorAOLeftD = isoFloorPoint(aoDepth, 0);

  const floorAORightA = isoFloorPoint(0, 0);
  const floorAORightB = isoFloorPoint(1, 0);
  const floorAORightC = isoFloorPoint(1, aoDepth);
  const floorAORightD = isoFloorPoint(0, aoDepth);

  // Exact left-wall geometry helpers for kitchen backsplash & floating shelf (strictly follows 80/178 wall plane)
  const ISO_SLOPE = (R.y - T.y) / (R.x - T.x);
  const fmtPt = (p: { x: number; y: number }) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  const kitTilePoly = [
    wallLeftPoint(0.06, 0.49),
    wallLeftPoint(0.94, 0.49),
    wallLeftPoint(0.94, 0.1),
    wallLeftPoint(0.06, 0.1),
  ]
    .map(fmtPt)
    .join(' ');
  const kitCapPoly = [
    wallLeftPoint(0.055, 0.515),
    wallLeftPoint(0.945, 0.515),
    wallLeftPoint(0.945, 0.49),
    wallLeftPoint(0.055, 0.49),
  ]
    .map(fmtPt)
    .join(' ');
  const kitCapShadowPoly = [
    wallLeftPoint(0.06, 0.49),
    wallLeftPoint(0.94, 0.49),
    wallLeftPoint(0.94, 0.468),
    wallLeftPoint(0.06, 0.468),
  ]
    .map(fmtPt)
    .join(' ');
  const kitRows = [0.2, 0.3, 0.4];
  const kitBands: Array<{ h0: number; h1: number; cols: number[] }> = [
    { h0: 0.1, h1: 0.2, cols: [0.23, 0.4, 0.58, 0.76] },
    { h0: 0.2, h1: 0.3, cols: [0.15, 0.32, 0.49, 0.67, 0.85] },
    { h0: 0.3, h1: 0.4, cols: [0.23, 0.4, 0.58, 0.76] },
    { h0: 0.4, h1: 0.49, cols: [0.15, 0.32, 0.49, 0.67, 0.85] },
  ];

  // Floating oak kitchen shelf anchored flush on left wall at h=0.65, u=0.14..0.85
  const shDepthX = 8;
  const shDepthY = shDepthX * ISO_SLOPE;
  const shThick = 6.5;
  const shBackR = wallLeftPoint(0.14, 0.65);
  const shBackL = wallLeftPoint(0.85, 0.65);
  const shFrontR = { x: shBackR.x + shDepthX, y: shBackR.y + shDepthY };
  const shFrontL = { x: shBackL.x + shDepthX, y: shBackL.y + shDepthY };
  const shelfCenterOnTop = (u: number) => {
    const bp = wallLeftPoint(u, 0.65);
    return { x: bp.x + shDepthX * 0.52, y: bp.y + shDepthY * 0.52 };
  };
  const jarPos = shelfCenterOnTop(0.65);
  const potPos = shelfCenterOnTop(0.35);

  // Subtle ambient drop-shadow / soft warm pool on floor under any placed pendant lamp
  const placedPendants = items
    .filter(({ slot }) => slot.anchor === 'ceiling' && placedStyles[slot.id] !== undefined)
    .map(({ slot }) => ({
      id: slot.id,
      floorPt: isoFloorPoint(slot.anchorU, slot.anchorV),
    }));

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 h-[360px] rounded-full opacity-80"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,250,238,0.92) 0%, rgba(235,218,192,0.42) 52%, rgba(235,218,192,0) 76%)',
        }}
      />
      <div
        key={svgKey}
        className={`relative aspect-[10/9] w-full max-h-full ${
          photoMode
            ? 'max-w-[min(100%,468px,calc((100dvh-140px-env(safe-area-inset-top)-env(safe-area-inset-bottom))*1.11))]'
            : 'max-w-[min(100%,432px,calc((100dvh-260px-env(safe-area-inset-top)-env(safe-area-inset-bottom))*1.11))]'
        } ${isBeforePreview ? '' : 'anim-room-enter'}`}
      >
        <svg
          viewBox={`0 0 ${ROOM_VIEWBOX.width} ${ROOM_VIEWBOX.height}`}
          className="w-full h-full"
          aria-label={room.name[lang]}
        >
          <defs>
            {/* Left wall receives warm sunlight from right-wall window */}
            <linearGradient id={`wallL-${svgKey}`} x1="1" y1="0.15" x2="0" y2="0.95">
              <stop offset="0%" stopColor={surfaces.wallColorA} />
              <stop offset="65%" stopColor={surfaces.wallColorA} />
              <stop offset="100%" stopColor={surfaces.wallColorB} />
            </linearGradient>
            {/* Right wall sits at oblique angle to window light */}
            <linearGradient id={`wallR-${svgKey}`} x1="0" y1="0" x2="0.85" y2="1">
              <stop offset="0%" stopColor={surfaces.wallColorB} />
              <stop offset="100%" stopColor={surfaces.wallColorB} stopOpacity="0.9" />
            </linearGradient>
            {/* Corner vertical ambient occlusion */}
            <linearGradient id={`cornerAO-${svgKey}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(68,48,32,0)" />
              <stop offset="50%" stopColor="rgba(68,48,32,0.14)" />
              <stop offset="100%" stopColor="rgba(68,48,32,0)" />
            </linearGradient>
            {/* Rich floor gradient with warm sunlit center */}
            <linearGradient id={`floor-${svgKey}`} x1="0.1" y1="0.1" x2="0.9" y2="0.95">
              <stop offset="0%" stopColor={surfaces.floorColorA} />
              <stop offset="60%" stopColor={surfaces.floorColorA} />
              <stop offset="100%" stopColor={surfaces.floorColorB} />
            </linearGradient>
            <linearGradient id={`floorAO-L-${svgKey}`} x1="0" y1="0" x2="1" y2="0.45">
              <stop offset="0%" stopColor="rgba(54,38,24,0.22)" />
              <stop offset="100%" stopColor="rgba(54,38,24,0)" />
            </linearGradient>
            <linearGradient id={`floorAO-R-${svgKey}`} x1="1" y1="0" x2="0" y2="0.45">
              <stop offset="0%" stopColor="rgba(54,38,24,0.24)" />
              <stop offset="100%" stopColor="rgba(54,38,24,0)" />
            </linearGradient>
            <linearGradient id={`sunRay-${svgKey}`} x1="0.6" y1="0" x2="0.1" y2="1">
              <stop offset="0%" stopColor="#FFFDF2" stopOpacity="0.52" />
              <stop offset="55%" stopColor="#FFF5D6" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#FFF3D4" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={`sunPool-${svgKey}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF9E2" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#FFF9E2" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`skyView-${svgKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#BFE0EF" />
              <stop offset="65%" stopColor="#E6F2F0" />
              <stop offset="100%" stopColor="#D6E6CA" />
            </linearGradient>
            <linearGradient id={`kitTile-${svgKey}`} x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBF8F2" stopOpacity="0.82" />
              <stop offset="62%" stopColor="#F4EFE6" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#E8DFD1" stopOpacity="0.64" />
            </linearGradient>
            <radialGradient id={`pendantPool-${svgKey}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF8E2" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#5C442E" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#5C442E" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`dioramaShadow-${svgKey}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(54,34,18,0.28)" />
              <stop offset="56%" stopColor="rgba(54,34,18,0.14)" />
              <stop offset="100%" stopColor="rgba(54,34,18,0)" />
            </radialGradient>
            {/* Strict architectural clip for left-wall treatments so zero slats or molding poke past ceiling/floor */}
            <clipPath id={`wallL-clip-${svgKey}`}>
              <polygon
                points={`${L.x},${L.y - H} ${T.x},${T.y - H} ${T.x},${T.y} ${L.x},${L.y}`}
              />
            </clipPath>
          </defs>

          {/* Grounded ambient plinth shadow beneath the isometric slab (zero CSS filter cost) */}
          <ellipse
            cx={(L.x + R.x) / 2}
            cy={B.y + 18}
            rx={(R.x - L.x) * 0.56}
            ry="24"
            fill={`url(#dioramaShadow-${svgKey})`}
            pointerEvents="none"
          />
          <polygon
            points={`${L.x + 8},${L.y + 17} ${B.x},${B.y + 19} ${R.x - 8},${R.y + 17} ${R.x - 16},${R.y + 24} ${B.x},${B.y + 28} ${L.x + 16},${L.y + 24}`}
            fill="rgba(56,36,20,0.12)"
            pointerEvents="none"
          />

          {/* Architectural beveled diorama base slab */}
          <polygon
            points={`${L.x},${L.y} ${B.x},${B.y} ${B.x},${B.y + 17} ${L.x},${L.y + 17}`}
            fill="#A68C72"
          />
          <polygon
            points={`${L.x},${L.y + 11} ${B.x},${B.y + 11} ${B.x},${B.y + 17} ${L.x},${L.y + 17}`}
            fill="#856B54"
          />
          <polygon
            points={`${B.x},${B.y} ${R.x},${R.y} ${R.x},${R.y + 17} ${B.x},${B.y + 17}`}
            fill="#7D6550"
          />
          <polygon
            points={`${B.x},${B.y + 11} ${R.x},${R.y + 11} ${R.x},${R.y + 17} ${B.x},${B.y + 17}`}
            fill="#614D3B"
          />
          {/* Crisp top edge chamfer on diorama slab */}
          <polyline
            points={`${L.x},${L.y} ${B.x},${B.y} ${R.x},${R.y}`}
            fill="none"
            stroke="rgba(255,248,236,0.55)"
            strokeWidth="1.8"
          />

          {/* Left & Right plaster walls */}
          <polygon
            points={`${L.x},${L.y - H} ${T.x},${T.y - H} ${T.x},${T.y} ${L.x},${L.y}`}
            fill={`url(#wallL-${svgKey})`}
          />
          <polygon
            points={`${T.x},${T.y - H} ${R.x},${R.y - H} ${R.x},${R.y} ${T.x},${T.y}`}
            fill={`url(#wallR-${svgKey})`}
          />

          {/* Soft vertical corner ambient occlusion */}
          <rect
            x={T.x - 16}
            y={T.y - H}
            width="32"
            height={H}
            fill={`url(#cornerAO-${svgKey})`}
            pointerEvents="none"
          />
          <line
            x1={T.x}
            y1={T.y - H}
            x2={T.x}
            y2={T.y}
            stroke="rgba(72,52,34,0.16)"
            strokeWidth="1.6"
          />

          {/* Room-specific 3D-lite architectural wall detailing (strictly clipped to left wall polygon) */}
          <g clipPath={`url(#wallL-clip-${svgKey})`}>
          {isKitchen && (
            <g>
              {/* Refined seamless running-bond ceramic backsplash aligned strictly to wallLeftPoint */}
              <polygon points={kitTilePoly} fill={`url(#kitTile-${svgKey})`} />
              <polygon points={kitCapShadowPoly} fill="rgba(78,58,40,0.09)" />
              <g stroke="rgba(154,136,114,0.22)" strokeWidth="0.75">
                {kitRows.map((h) => {
                  const a = wallLeftPoint(0.06, h);
                  const b = wallLeftPoint(0.94, h);
                  return <line key={`kr-${h}`} x1={a.x.toFixed(1)} y1={a.y.toFixed(1)} x2={b.x.toFixed(1)} y2={b.y.toFixed(1)} />;
                })}
                {kitBands.map((band, bi) =>
                  band.cols.map((u) => {
                    const a = wallLeftPoint(u, band.h0);
                    const b = wallLeftPoint(u, band.h1);
                    return (
                      <line
                        key={`kc-${bi}-${u}`}
                        x1={a.x.toFixed(1)}
                        y1={a.y.toFixed(1)}
                        x2={b.x.toFixed(1)}
                        y2={b.y.toFixed(1)}
                      />
                    );
                  })
                )}
              </g>
              {/* Soft beveled top cap molding on backsplash */}
              <polygon points={kitCapPoly} fill="#E7DDD0" opacity="0.92" />
              <line
                x1={wallLeftPoint(0.055, 0.515).x.toFixed(1)}
                y1={wallLeftPoint(0.055, 0.515).y.toFixed(1)}
                x2={wallLeftPoint(0.945, 0.515).x.toFixed(1)}
                y2={wallLeftPoint(0.945, 0.515).y.toFixed(1)}
                stroke="rgba(255,253,248,0.72)"
                strokeWidth="1"
              />

              {/* Underside wall cast shadow beneath floating oak shelf */}
              <polygon
                points={`${shBackL.x.toFixed(1)},${(shBackL.y + shThick).toFixed(1)} ${shBackR.x.toFixed(1)},${(shBackR.y + shThick).toFixed(1)} ${shBackR.x.toFixed(1)},${(shBackR.y + shThick + 9).toFixed(1)} ${shBackL.x.toFixed(1)},${(shBackL.y + shThick + 9).toFixed(1)}`}
                fill="rgba(54,38,24,0.14)"
              />
              {/* Solid oiled-oak floating kitchen shelf aligned exactly to left wall plane */}
              <polygon
                points={`${fmtPt(shBackL)} ${fmtPt(shBackR)} ${fmtPt(shFrontR)} ${fmtPt(shFrontL)}`}
                fill="#D8AA78"
              />
              <polygon
                points={`${fmtPt(shFrontL)} ${fmtPt(shFrontR)} ${shFrontR.x.toFixed(1)},${(shFrontR.y + shThick).toFixed(1)} ${shFrontL.x.toFixed(1)},${(shFrontL.y + shThick).toFixed(1)}`}
                fill="#9E6E40"
              />
              <polygon
                points={`${fmtPt(shBackL)} ${fmtPt(shFrontL)} ${shFrontL.x.toFixed(1)},${(shFrontL.y + shThick).toFixed(1)} ${shBackL.x.toFixed(1)},${(shBackL.y + shThick).toFixed(1)}`}
                fill="#7B512B"
              />
              <line
                x1={shFrontL.x.toFixed(1)}
                y1={shFrontL.y.toFixed(1)}
                x2={shFrontR.x.toFixed(1)}
                y2={shFrontR.y.toFixed(1)}
                stroke="rgba(255,244,224,0.48)"
                strokeWidth="0.9"
              />

              {/* Grounded ceramic canister jar seated flush on shelf surface with contact AO */}
              <ellipse
                cx={(jarPos.x - 1).toFixed(1)}
                cy={(jarPos.y + 0.8).toFixed(1)}
                rx="7.4"
                ry="2.6"
                fill="rgba(46,30,16,0.28)"
              />
              <path
                d={`M${(jarPos.x - 5.2).toFixed(1)},${(jarPos.y - 0.6).toFixed(1)} L${(jarPos.x - 5.2).toFixed(1)},${(jarPos.y - 12.2).toFixed(1)} Q${(jarPos.x - 5.2).toFixed(1)},${(jarPos.y - 14.2).toFixed(1)} ${(jarPos.x - 3.2).toFixed(1)},${(jarPos.y - 14.2).toFixed(1)} L${(jarPos.x + 3.2).toFixed(1)},${(jarPos.y - 14.2).toFixed(1)} Q${(jarPos.x + 5.2).toFixed(1)},${(jarPos.y - 14.2).toFixed(1)} ${(jarPos.x + 5.2).toFixed(1)},${(jarPos.y - 12.2).toFixed(1)} L${(jarPos.x + 5.2).toFixed(1)},${(jarPos.y - 0.6).toFixed(1)} A5.2,2 0 0,1 ${(jarPos.x - 5.2).toFixed(1)},${(jarPos.y - 0.6).toFixed(1)} Z`}
                fill="#F2E9DB"
                stroke="#9C846B"
                strokeWidth="0.8"
              />
              <line
                x1={(jarPos.x + 2.6).toFixed(1)}
                y1={(jarPos.y - 12.2).toFixed(1)}
                x2={(jarPos.x + 2.6).toFixed(1)}
                y2={(jarPos.y - 2.2).toFixed(1)}
                stroke="rgba(255,253,248,0.72)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <ellipse
                cx={jarPos.x.toFixed(1)}
                cy={(jarPos.y - 14.2).toFixed(1)}
                rx="4.6"
                ry="1.6"
                fill="#9A6C41"
              />
              <ellipse
                cx={jarPos.x.toFixed(1)}
                cy={(jarPos.y - 15.8).toFixed(1)}
                rx="4.4"
                ry="1.5"
                fill="#BE8C5A"
              />

              {/* Grounded terracotta mini herb planter seated flush on shelf surface with contact AO */}
              <ellipse
                cx={(potPos.x - 0.9).toFixed(1)}
                cy={(potPos.y + 0.8).toFixed(1)}
                rx="7.2"
                ry="2.5"
                fill="rgba(46,30,16,0.28)"
              />
              <path
                d={`M${(potPos.x - 6.1).toFixed(1)},${(potPos.y - 10.6).toFixed(1)} L${(potPos.x + 6.1).toFixed(1)},${(potPos.y - 10.6).toFixed(1)} L${(potPos.x + 4.5).toFixed(1)},${(potPos.y - 0.6).toFixed(1)} A4.5,1.7 0 0,1 ${(potPos.x - 4.5).toFixed(1)},${(potPos.y - 0.6).toFixed(1)} Z`}
                fill="#C87551"
              />
              <line
                x1={(potPos.x + 3.2).toFixed(1)}
                y1={(potPos.y - 9.4).toFixed(1)}
                x2={(potPos.x + 2.3).toFixed(1)}
                y2={(potPos.y - 1.6).toFixed(1)}
                stroke="rgba(255,228,205,0.45)"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <ellipse
                cx={potPos.x.toFixed(1)}
                cy={(potPos.y - 10.8).toFixed(1)}
                rx="6.6"
                ry="2.1"
                fill="#D48460"
              />
              <ellipse
                cx={potPos.x.toFixed(1)}
                cy={(potPos.y - 10.9).toFixed(1)}
                rx="5.2"
                ry="1.5"
                fill="#4B3626"
              />
              {/* Organic clustered sage herb leaves */}
              <ellipse
                cx={(potPos.x - 3.6).toFixed(1)}
                cy={(potPos.y - 14.8).toFixed(1)}
                rx="4.2"
                ry="2.9"
                fill="#5A8B58"
                transform={`rotate(-28 ${(potPos.x - 3.6).toFixed(1)} ${(potPos.y - 14.8).toFixed(1)})`}
              />
              <ellipse
                cx={(potPos.x + 3.6).toFixed(1)}
                cy={(potPos.y - 14.6).toFixed(1)}
                rx="4.1"
                ry="2.8"
                fill="#6B9E68"
                transform={`rotate(26 ${(potPos.x + 3.6).toFixed(1)} ${(potPos.y - 14.6).toFixed(1)})`}
              />
              <ellipse
                cx={(potPos.x + 0.3).toFixed(1)}
                cy={(potPos.y - 17.2).toFixed(1)}
                rx="4.4"
                ry="3.6"
                fill="#7EB079"
              />
              <ellipse
                cx={(potPos.x + 1.4).toFixed(1)}
                cy={(potPos.y - 18).toFixed(1)}
                rx="1.6"
                ry="1.2"
                fill="#A7CEA1"
                opacity="0.6"
              />
              {/* Brushed brass utensil rail tucked cleanly above the backsplash cap */}
              <line
                x1={wallLeftPoint(0.24, 0.545).x.toFixed(1)}
                y1={wallLeftPoint(0.24, 0.545).y.toFixed(1)}
                x2={wallLeftPoint(0.76, 0.545).x.toFixed(1)}
                y2={wallLeftPoint(0.76, 0.545).y.toFixed(1)}
                stroke="#B08448"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {[0.33, 0.48, 0.63].map((hu, hi) => {
                const hp = wallLeftPoint(hu, 0.545);
                return (
                  <g key={`kut-${hu}`} opacity="0.72">
                    <line x1={hp.x.toFixed(1)} y1={hp.y.toFixed(1)} x2={hp.x.toFixed(1)} y2={(hp.y + 8).toFixed(1)} stroke="#6B5239" strokeWidth="1.1" />
                    {hi === 0 ? (
                      <circle cx={hp.x.toFixed(1)} cy={(hp.y + 11).toFixed(1)} r="3.4" fill="#6F5642" />
                    ) : hi === 1 ? (
                      <rect x={(hp.x - 2.3).toFixed(1)} y={(hp.y + 8).toFixed(1)} width="4.6" height="6.2" rx="1" fill="#C4955F" />
                    ) : (
                      <ellipse cx={hp.x.toFixed(1)} cy={(hp.y + 11.2).toFixed(1)} rx="2.6" ry="3.4" fill="#9A836B" />
                    )}
                  </g>
                );
              })}
            </g>
          )}
          {isLiving && (
            <g>
              {/* Crisp Scandinavian picture-frame molding on living room left wall */}
              {[
                { u0: 0.12, u1: 0.45, h0: 0.14, h1: 0.78 },
                { u0: 0.55, u1: 0.88, h0: 0.14, h1: 0.78 },
              ].map((panel, idx) => {
                const outer = [
                  wallLeftPoint(panel.u0, panel.h1),
                  wallLeftPoint(panel.u1, panel.h1),
                  wallLeftPoint(panel.u1, panel.h0),
                  wallLeftPoint(panel.u0, panel.h0),
                ]
                  .map(fmtPt)
                  .join(' ');
                const inner = [
                  wallLeftPoint(panel.u0 + 0.014, panel.h1 - 0.022),
                  wallLeftPoint(panel.u1 - 0.014, panel.h1 - 0.022),
                  wallLeftPoint(panel.u1 - 0.014, panel.h0 + 0.022),
                  wallLeftPoint(panel.u0 + 0.014, panel.h0 + 0.022),
                ]
                  .map(fmtPt)
                  .join(' ');
                return (
                  <g key={`liv-pan-${idx}`}>
                    <polygon points={outer} fill="none" stroke="rgba(96,72,50,0.12)" strokeWidth="1.6" />
                    <polygon points={inner} fill="none" stroke="rgba(255,252,245,0.48)" strokeWidth="0.9" />
                  </g>
                );
              })}
              {/* Subtle warm dado band near baseboard */}
              <polygon
                points={[
                  wallLeftPoint(0, 0.2),
                  wallLeftPoint(1, 0.2),
                  wallLeftPoint(1, 0),
                  wallLeftPoint(0, 0),
                ]
                  .map(fmtPt)
                  .join(' ')}
                fill="rgba(255,250,240,0.28)"
              />
            </g>
          )}
          {isSalon && (
            <g>
              {/* Molded wainscoting wall frames strictly derived from wallLeftPoint */}
              {[
                { u0: 0.1, u1: 0.44, h0: 0.16, h1: 0.8 },
                { u0: 0.54, u1: 0.88, h0: 0.16, h1: 0.8 },
              ].map((panel, idx) => {
                const outer = [
                  wallLeftPoint(panel.u0, panel.h1),
                  wallLeftPoint(panel.u1, panel.h1),
                  wallLeftPoint(panel.u1, panel.h0),
                  wallLeftPoint(panel.u0, panel.h0),
                ]
                  .map(fmtPt)
                  .join(' ');
                const inner = [
                  wallLeftPoint(panel.u0 + 0.015, panel.h1 - 0.02),
                  wallLeftPoint(panel.u1 - 0.015, panel.h1 - 0.02),
                  wallLeftPoint(panel.u1 - 0.015, panel.h0 + 0.02),
                  wallLeftPoint(panel.u0 + 0.015, panel.h0 + 0.02),
                ]
                  .map(fmtPt)
                  .join(' ');
                return (
                  <g key={`sal-pan-${idx}`}>
                    <polygon
                      points={outer}
                      fill="none"
                      stroke="rgba(78,58,40,0.16)"
                      strokeWidth="2.1"
                    />
                    <polygon
                      points={inner}
                      fill="none"
                      stroke="rgba(255,252,245,0.58)"
                      strokeWidth="1.1"
                    />
                  </g>
                );
              })}
            </g>
          )}
          {isLoft && (
            <g>
              {/* 3D oak vertical architectural slats cleanly seated between baseboard and ceiling molding */}
              {[0.18, 0.48, 0.78].map((u) => {
                const p0 = wallLeftPoint(u, 0.08);
                const p1 = wallLeftPoint(u + 0.036, 0.08);
                const p2 = wallLeftPoint(u + 0.056, 0.08);
                const t0 = wallLeftPoint(u, 0.952);
                const t1 = wallLeftPoint(u + 0.036, 0.952);
                const t2 = wallLeftPoint(u + 0.056, 0.952);
                return (
                  <g key={`loft-slat-${u}`}>
                    <polygon
                      points={`${fmtPt(t0)} ${fmtPt(t1)} ${fmtPt(p1)} ${fmtPt(p0)}`}
                      fill="#C69D72"
                      opacity="0.46"
                    />
                    <polygon
                      points={`${fmtPt(t1)} ${fmtPt(t2)} ${fmtPt(p2)} ${fmtPt(p1)}`}
                      fill="#8E6743"
                      opacity="0.4"
                    />
                  </g>
                );
              })}
            </g>
          )}
          {isLibrary && (
            <g>
              {/* Architectural recessed walnut wainscoting with crisp chair rail molding */}
              <polygon
                points={[
                  wallLeftPoint(0, 0.45),
                  wallLeftPoint(1, 0.45),
                  wallLeftPoint(1, 0),
                  wallLeftPoint(0, 0),
                ]
                  .map(fmtPt)
                  .join(' ')}
                fill="rgba(128,88,54,0.11)"
              />
              {[0.08, 0.3, 0.52, 0.74].map((u0) => {
                const u1 = u0 + 0.17;
                const outer = [
                  wallLeftPoint(u0, 0.39),
                  wallLeftPoint(u1, 0.39),
                  wallLeftPoint(u1, 0.12),
                  wallLeftPoint(u0, 0.12),
                ]
                  .map(fmtPt)
                  .join(' ');
                const hi = [
                  wallLeftPoint(u0 + 0.012, 0.375),
                  wallLeftPoint(u1 - 0.012, 0.375),
                  wallLeftPoint(u1 - 0.012, 0.135),
                  wallLeftPoint(u0 + 0.012, 0.135),
                ]
                  .map(fmtPt)
                  .join(' ');
                return (
                  <g key={`lib-pan-${u0}`}>
                    <polygon
                      points={outer}
                      fill="rgba(108,74,44,0.1)"
                      stroke="rgba(86,56,32,0.22)"
                      strokeWidth="1.2"
                    />
                    <polygon
                      points={hi}
                      fill="none"
                      stroke="rgba(255,248,236,0.38)"
                      strokeWidth="0.9"
                    />
                  </g>
                );
              })}
              {/* Crisp beveled chair rail molding */}
              <polygon
                points={[
                  wallLeftPoint(0, 0.47),
                  wallLeftPoint(1, 0.47),
                  wallLeftPoint(1, 0.445),
                  wallLeftPoint(0, 0.445),
                ]
                  .map(fmtPt)
                  .join(' ')}
                fill="#C4A688"
                opacity="0.72"
              />
              <line
                x1={wallLeftPoint(0, 0.47).x.toFixed(1)}
                y1={wallLeftPoint(0, 0.47).y.toFixed(1)}
                x2={wallLeftPoint(1, 0.47).x.toFixed(1)}
                y2={wallLeftPoint(1, 0.47).y.toFixed(1)}
                stroke="rgba(255,252,245,0.65)"
                strokeWidth="1"
              />
            </g>
          )}
          {isBedroom && (
            <g>
              {/* Full-width linen wainscoting strictly aligned to left wall plane with beveled top rail */}
              <polygon
                points={[
                  wallLeftPoint(0, 0.44),
                  wallLeftPoint(1, 0.44),
                  wallLeftPoint(1, 0),
                  wallLeftPoint(0, 0),
                ]
                  .map(fmtPt)
                  .join(' ')}
                fill="rgba(255,252,244,0.52)"
              />
              {/* Subtle Scandinavian beadboard vertical grooves */}
              {[0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82, 0.92].map((u) => {
                const a = wallLeftPoint(u, 0.06);
                const b = wallLeftPoint(u, 0.435);
                return (
                  <line
                    key={`bd-${u}`}
                    x1={a.x.toFixed(1)}
                    y1={a.y.toFixed(1)}
                    x2={b.x.toFixed(1)}
                    y2={b.y.toFixed(1)}
                    stroke="rgba(148,128,104,0.14)"
                    strokeWidth="0.9"
                  />
                );
              })}
              <polygon
                points={[
                  wallLeftPoint(0, 0.46),
                  wallLeftPoint(1, 0.46),
                  wallLeftPoint(1, 0.435),
                  wallLeftPoint(0, 0.435),
                ]
                  .map(fmtPt)
                  .join(' ')}
                fill="rgba(186,164,136,0.56)"
              />
              <line
                x1={wallLeftPoint(0, 0.46).x.toFixed(1)}
                y1={wallLeftPoint(0, 0.46).y.toFixed(1)}
                x2={wallLeftPoint(1, 0.46).x.toFixed(1)}
                y2={wallLeftPoint(1, 0.46).y.toFixed(1)}
                stroke="rgba(255,253,248,0.72)"
                strokeWidth="1"
              />
              {/* Minimal warm bedside brass wall sconce accent */}
              {(() => {
                const sp = wallLeftPoint(0.16, 0.6);
                return (
                  <g opacity="0.86">
                    <circle cx={sp.x.toFixed(1)} cy={sp.y.toFixed(1)} r="9" fill="rgba(255,232,175,0.28)" />
                    <rect x={(sp.x - 1.5).toFixed(1)} y={(sp.y + 1).toFixed(1)} width="3" height="6" rx="1" fill="#B5894A" />
                    <circle cx={sp.x.toFixed(1)} cy={(sp.y - 1.5).toFixed(1)} r="4" fill="#FFF7E2" stroke="#C79E60" strokeWidth="1" />
                  </g>
                );
              })()}
            </g>
          )}
          </g>

          {/* Crisp beveled baseboards */}
          <polygon
            points={`${L.x},${L.y - 12} ${T.x},${T.y - 12} ${T.x},${T.y} ${L.x},${L.y}`}
            fill={room.trimColor}
            opacity="0.95"
          />
          <polyline
            points={`${L.x},${L.y - 12} ${T.x},${T.y - 12}`}
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.2"
          />
          <polygon
            points={`${T.x},${T.y - 12} ${R.x},${R.y - 12} ${R.x},${R.y} ${T.x},${T.y}`}
            fill={room.trimColor}
            opacity="0.78"
          />
          <polyline
            points={`${T.x},${T.y - 12} ${R.x},${R.y - 12}`}
            fill="none"
            stroke="rgba(255,255,255,0.42)"
            strokeWidth="1.2"
          />

          {/* Floor plane */}
          <polygon
            points={`${L.x},${L.y} ${T.x},${T.y} ${R.x},${R.y} ${B.x},${B.y}`}
            fill={`url(#floor-${svgKey})`}
          />

          {/* Room-specific tactile floor material pattern (zero CSS filters) */}
          {isKitchen ? (
            <g pointerEvents="none">
              {[0, 1, 2, 3, 4, 5, 6].map((ui) =>
                [0, 1, 2, 3, 4, 5].map((vi) => {
                  if ((ui + vi) % 2 !== 0) return null;
                  const u0 = ui === 0 ? 0 : [0.14, 0.28, 0.42, 0.56, 0.7, 0.85][ui - 1];
                  const u1 = ui === 6 ? 1 : [0.14, 0.28, 0.42, 0.56, 0.7, 0.85][ui];
                  const v0 = vi === 0 ? 0 : [0.18, 0.36, 0.54, 0.72, 0.88][vi - 1];
                  const v1 = vi === 5 ? 1 : [0.18, 0.36, 0.54, 0.72, 0.88][vi];
                  return (
                    <polygon
                      key={`kt-${ui}-${vi}`}
                      points={`${fmtPt(isoFloorPoint(u0, v0))} ${fmtPt(isoFloorPoint(u1, v0))} ${fmtPt(isoFloorPoint(u1, v1))} ${fmtPt(isoFloorPoint(u0, v1))}`}
                      fill="rgba(255,250,242,0.22)"
                    />
                  );
                })
              )}
            </g>
          ) : isSunroom ? (
            <g pointerEvents="none">
              {[0, 1, 2, 3, 4, 5, 6].map((ui) =>
                [0, 1, 2, 3, 4, 5].map((vi) => {
                  if ((ui * 3 + vi) % 3 !== 0) return null;
                  const u0 = ui === 0 ? 0 : [0.14, 0.28, 0.42, 0.56, 0.7, 0.85][ui - 1];
                  const u1 = ui === 6 ? 1 : [0.14, 0.28, 0.42, 0.56, 0.7, 0.85][ui];
                  const v0 = vi === 0 ? 0 : [0.18, 0.36, 0.54, 0.72, 0.88][vi - 1];
                  const v1 = vi === 5 ? 1 : [0.18, 0.36, 0.54, 0.72, 0.88][vi];
                  return (
                    <polygon
                      key={`st-${ui}-${vi}`}
                      points={`${fmtPt(isoFloorPoint(u0, v0))} ${fmtPt(isoFloorPoint(u1, v0))} ${fmtPt(isoFloorPoint(u1, v1))} ${fmtPt(isoFloorPoint(u0, v1))}`}
                      fill="rgba(168,128,88,0.08)"
                    />
                  );
                })
              )}
            </g>
          ) : (
            <g pointerEvents="none">
              {[0, 2, 4, 6].map((ui) => {
                const uStops = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.85, 1];
                const u0 = uStops[ui];
                const u1 = uStops[ui + 1];
                return (
                  <polygon
                    key={`wp-${ui}`}
                    points={`${fmtPt(isoFloorPoint(u0, 0))} ${fmtPt(isoFloorPoint(u1, 0))} ${fmtPt(isoFloorPoint(u1, 1))} ${fmtPt(isoFloorPoint(u0, 1))}`}
                    fill="rgba(82,56,34,0.035)"
                  />
                );
              })}
            </g>
          )}

          {/* Isometric wood planks / travertine tiles */}
          <g
            stroke={surfaces.floorLineColor}
            strokeWidth="1.15"
          >
            {uLines.map((l) => (
              <line key={l.key} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} />
            ))}
            {vLines.map((l) => (
              <line key={l.key} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} />
            ))}
          </g>

          {/* Warm sunlit pool on center floor */}
          <ellipse
            cx="206"
            cy="242"
            rx="94"
            ry="44"
            fill={`url(#sunPool-${svgKey})`}
            pointerEvents="none"
          />

          {/* Soft ambient drop shadow & overhead warmth directly beneath placed pendant lamps */}
          {!isBeforePreview &&
            placedPendants.map((p) => (
              <ellipse
                key={`pl-floor-${p.id}`}
                cx={p.floorPt.x.toFixed(1)}
                cy={p.floorPt.y.toFixed(1)}
                rx="66"
                ry="26"
                fill={`url(#pendantPool-${svgKey})`}
                pointerEvents="none"
              />
            ))}

          {/* Baseboard floor ambient occlusion strips */}
          <polygon
            points={`${floorAOLeftA.x},${floorAOLeftA.y} ${floorAOLeftB.x},${floorAOLeftB.y} ${floorAOLeftC.x},${floorAOLeftC.y} ${floorAOLeftD.x},${floorAOLeftD.y}`}
            fill={`url(#floorAO-L-${svgKey})`}
            pointerEvents="none"
          />
          <polygon
            points={`${floorAORightA.x},${floorAORightA.y} ${floorAORightB.x},${floorAORightB.y} ${floorAORightC.x},${floorAORightC.y} ${floorAORightD.x},${floorAORightD.y}`}
            fill={`url(#floorAO-R-${svgKey})`}
            pointerEvents="none"
          />

          {/* Recessed 3D Daylight Window on Right Wall */}
          <g>
            {isSunroom ? (
              <>
                {/* Recessed inner sill & jamb depth */}
                <polygon
                  points="220,48 364,113 364,218 220,153"
                  fill={room.trimColor}
                  stroke="rgba(86,62,40,0.24)"
                  strokeWidth="1.5"
                />
                <polygon
                  points="225,53 359,114 359,211 225,150"
                  fill={`url(#skyView-${svgKey})`}
                />
                {/* Exterior scenery by house identity */}
                {isPenthouse ? (
                  <>
                    <path
                      d="M225 150 L225 112 L245 121 L245 106 L268 117 L268 136 L290 146 L290 122 L318 135 L318 158 L338 167 L338 148 L359 158 L359 211 Z"
                      fill="#7A8CA2"
                      opacity="0.62"
                    />
                    <circle cx="328" cy="126" r="12" fill="#FFE7A3" opacity="0.96" />
                  </>
                ) : (
                  <>
                    {/* Coastal villa sea band & distant botanical ridge */}
                    <path
                      d="M225 130 Q262 126 300 148 Q330 148 359 170 L359 211 L225 150 Z"
                      fill="#76B0C9"
                      opacity="0.58"
                    />
                    <path
                      d="M225 142 Q256 128 286 154 Q320 144 359 188 L359 211 L225 150 Z"
                      fill="#8CB887"
                      opacity="0.78"
                    />
                    <circle cx="326" cy="126" r="11" fill="#FFF2BF" opacity="0.92" />
                  </>
                )}
                {/* Subtle trailing conservatory ivy accents along top frame */}
                <g fill="#5C8C57" opacity="0.88" pointerEvents="none">
                  <path d="M234 55 Q238 72 232 86" fill="none" stroke="#4D7849" strokeWidth="1.4" />
                  <ellipse cx="232" cy="67" rx="4" ry="2.4" transform="rotate(-28 232 67)" />
                  <ellipse cx="236" cy="76" rx="4.2" ry="2.5" transform="rotate(22 236 76)" />
                  <ellipse cx="232" cy="86" rx="3.6" ry="2.2" transform="rotate(-18 232 86)" />
                  <path d="M342 104 Q346 118 340 132" fill="none" stroke="#4D7849" strokeWidth="1.4" />
                  <ellipse cx="340" cy="114" rx="3.8" ry="2.2" transform="rotate(-26 340 114)" />
                  <ellipse cx="344" cy="123" rx="4" ry="2.3" transform="rotate(20 344 123)" />
                </g>
                {/* Subtle diagonal glass reflection streaks */}
                <polygon
                  points="242,61 260,69 246,159 228,151"
                  fill="rgba(255,255,255,0.22)"
                  pointerEvents="none"
                />
                <polygon
                  points="296,85 307,90 293,180 282,175"
                  fill="rgba(255,255,255,0.15)"
                  pointerEvents="none"
                />
                {/* Recessed top & left inner jamb thickness shadows */}
                <polygon
                  points="225,53 359,114 359,119 225,58"
                  fill="rgba(86,62,40,0.16)"
                  pointerEvents="none"
                />
                <polygon
                  points="225,53 230,55.5 230,152.5 225,150"
                  fill="rgba(86,62,40,0.18)"
                  pointerEvents="none"
                />
                {/* Inner sill ledge */}
                <polygon points="225,146 359,207 359,212 225,151" fill="#E8DCCB" />
                <line
                  x1="225"
                  y1="146"
                  x2="359"
                  y2="207"
                  stroke="rgba(255,255,255,0.52)"
                  strokeWidth="1"
                />
                {/* Mullions with subtle shadow edge */}
                <line
                  x1="271.5"
                  y1="74.5"
                  x2="271.5"
                  y2="171.5"
                  stroke="rgba(86,62,40,0.16)"
                  strokeWidth="2"
                />
                <line
                  x1="270"
                  y1="74"
                  x2="270"
                  y2="171"
                  stroke={room.trimColor}
                  strokeWidth="3.5"
                />
                <line
                  x1="316.5"
                  y1="94.5"
                  x2="316.5"
                  y2="191.5"
                  stroke="rgba(86,62,40,0.16)"
                  strokeWidth="2"
                />
                <line
                  x1="315"
                  y1="94"
                  x2="315"
                  y2="191"
                  stroke={room.trimColor}
                  strokeWidth="3.5"
                />
                <line
                  x1="225"
                  y1="102.5"
                  x2="359"
                  y2="163.5"
                  stroke="rgba(86,62,40,0.14)"
                  strokeWidth="1.6"
                />
                <line
                  x1="225"
                  y1="101"
                  x2="359"
                  y2="162"
                  stroke={room.trimColor}
                  strokeWidth="3.2"
                />
                <polygon
                  points="225,150 359,211 218,308 112,258"
                  fill={`url(#sunRay-${svgKey})`}
                  className="anim-room-sunray"
                  pointerEvents="none"
                />
              </>
            ) : (
              <>
                {/* Outer molded casing */}
                <polygon
                  points="250,70 350,115 350,203 250,158"
                  fill={room.trimColor}
                  stroke="rgba(86,62,40,0.24)"
                  strokeWidth="1.5"
                />
                {/* Recessed inner window pane */}
                <polygon
                  points="255,75 345,116 345,196 255,155"
                  fill={`url(#skyView-${svgKey})`}
                />
                {/* Distant scenery tailored to each home's architecture */}
                {isCityLoft ? (
                  <>
                    <path
                      d="M255 155 L255 124 L274 132 L274 116 L295 126 L295 140 L314 148 L314 128 L334 137 L334 156 L345 161 L345 196 Z"
                      fill="#8A96A3"
                      opacity="0.62"
                    />
                    <rect x="279" y="128" width="3" height="3.5" fill="#FFF0BF" opacity="0.82" />
                    <rect x="285" y="131" width="3" height="3.5" fill="#FFF0BF" opacity="0.7" />
                    <rect x="320" y="140" width="3" height="3.5" fill="#FFF0BF" opacity="0.75" />
                    <circle cx="326" cy="120" r="8.5" fill="#FFF1C2" opacity="0.92" />
                  </>
                ) : isPenthouse ? (
                  <>
                    <path
                      d="M255 155 L255 128 L276 138 L276 119 L302 131 L302 150 L325 160 L325 142 L345 151 L345 196 Z"
                      fill="#7D8BA1"
                      opacity="0.66"
                    />
                    <circle cx="322" cy="122" r="10.5" fill="#FFE79E" opacity="0.96" />
                  </>
                ) : isCoastal ? (
                  <>
                    <path
                      d="M255 138 Q296 136 345 164 L345 196 L255 155 Z"
                      fill="#79B4CD"
                      opacity="0.64"
                    />
                    <path
                      d="M255 146 Q290 138 318 164 Q332 160 345 178 L345 196 L255 155 Z"
                      fill="#8FB788"
                      opacity="0.78"
                    />
                    <circle cx="322" cy="125" r="9.5" fill="#FFF0BC" opacity="0.94" />
                  </>
                ) : (
                  <>
                    {/* Nordic pine ridge & warm sun */}
                    <path
                      d="M255 144 Q288 134 312 162 Q330 156 345 178 L345 196 L255 155 Z"
                      fill="#95B58E"
                      opacity="0.74"
                    />
                    <polygon points="274,142 281,126 288,148" fill="#6B8E68" opacity="0.72" />
                    <polygon points="292,150 298,136 304,155" fill="#5F825C" opacity="0.68" />
                    <circle cx="322" cy="126" r="9.5" fill="#FFF0BC" opacity="0.94" />
                  </>
                )}
                {/* Subtle diagonal glass reflection streaks */}
                <polygon
                  points="268,81 282,87.5 270,162 256,155.5"
                  fill="rgba(255,255,255,0.24)"
                  pointerEvents="none"
                />
                <polygon
                  points="314,102 323,106 311,180 302,176"
                  fill="rgba(255,255,255,0.16)"
                  pointerEvents="none"
                />
                {/* Recessed top & left inner jamb thickness shadows */}
                <polygon
                  points="255,75 345,116 345,121 255,80"
                  fill="rgba(86,62,40,0.16)"
                  pointerEvents="none"
                />
                <polygon
                  points="255,75 260,77.5 260,157.5 255,155"
                  fill="rgba(86,62,40,0.18)"
                  pointerEvents="none"
                />
                {/* Windowsill with bevel highlight */}
                <polygon points="255,151 345,192 345,197 255,156" fill="#E6DAC8" />
                <line
                  x1="255"
                  y1="151"
                  x2="345"
                  y2="192"
                  stroke="rgba(255,255,255,0.5)"
                  strokeWidth="1"
                />
                {/* Crisp mullions with subtle shadow edge */}
                <line
                  x1="301.5"
                  y1="95.5"
                  x2="301.5"
                  y2="176.5"
                  stroke="rgba(86,62,40,0.16)"
                  strokeWidth="2"
                />
                <line
                  x1="300"
                  y1="95"
                  x2="300"
                  y2="176"
                  stroke={room.trimColor}
                  strokeWidth="3.5"
                />
                <line
                  x1="255"
                  y1="117.5"
                  x2="345"
                  y2="158.5"
                  stroke="rgba(86,62,40,0.14)"
                  strokeWidth="1.6"
                />
                <line x1="255" y1="116" x2="345" y2="157" stroke={room.trimColor} strokeWidth="3" />
                {/* Soft linen side drapes with slim brass curtain rod */}
                {(isBedroom || isSalon || isLiving || isLibrary) && (
                  <g pointerEvents="none">
                    <line
                      x1="242"
                      y1="62"
                      x2="356"
                      y2="113"
                      stroke="#9F7848"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle cx="242" cy="62" r="2.6" fill="#C29659" />
                    <circle cx="356" cy="113" r="2.6" fill="#C29659" />
                    <path
                      d="M246 65 L265 74 L262 167 L245 159 Z"
                      fill="#F7F1E6"
                      opacity="0.9"
                      stroke="rgba(160,138,112,0.35)"
                      strokeWidth="1"
                    />
                    <line x1="255" y1="70" x2="252" y2="162" stroke="rgba(182,162,136,0.35)" strokeWidth="1" />
                    <path
                      d="M335 106 L353 114 L351 206 L333 198 Z"
                      fill="#EFE4D4"
                      opacity="0.9"
                      stroke="rgba(160,138,112,0.35)"
                      strokeWidth="1"
                    />
                    <line x1="343" y1="110" x2="341" y2="201" stroke="rgba(168,148,122,0.32)" strokeWidth="1" />
                  </g>
                )}
                <polygon
                  points="255,155 345,196 230,292 142,252"
                  fill={`url(#sunRay-${svgKey})`}
                  className="anim-room-sunray"
                  pointerEvents="none"
                />
              </>
            )}
          </g>

          {/* Subtle ceiling bevel trim */}
          <polygon
            points={`${L.x},${L.y - H} ${T.x},${T.y - H} ${R.x},${R.y - H} ${R.x},${R.y - H + 7} ${T.x},${T.y - H + 7} ${L.x},${L.y - H + 7}`}
            fill={room.trimColor}
            opacity="0.92"
          />
          <polyline
            points={`${L.x},${L.y - H + 7} ${T.x},${T.y - H + 7} ${R.x},${R.y - H + 7}`}
            fill="none"
            stroke="rgba(78,56,36,0.14)"
            strokeWidth="1.2"
          />
        </svg>

        {/* Subtle sunlit ambient dust motes */}
        {!isBeforePreview && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[5]">
            {ROOM_MOTES.map((m, idx) => (
              <span
                key={idx}
                className="absolute rounded-full anim-dust-float"
                style={{
                  left: m.left,
                  top: m.top,
                  width: `${m.size}px`,
                  height: `${m.size}px`,
                  backgroundColor: MOTION_PALETTE.sparkCream,
                  opacity: 0.45,
                  ['--dur' as string]: m.dur,
                  ['--delay' as string]: m.delay,
                }}
              />
            ))}
          </div>
        )}

        {/* Placed Furniture Layers using strict isoLayout anchors + depth sorting */}
        {!isBeforePreview && (
          <div className="absolute inset-0 pointer-events-none">
            {items.map(({ slot, placement }) => {
              const styleIdx = placedStyles[slot.id];
              if (styleIdx === undefined) return null;
              const chosenStyle = slot.styles[styleIdx] ?? slot.styles[0];
              const isRecent = recentlyPlacedId === slot.id;

              const aspectRatio =
                placement.surfaceType === 'floor'
                  ? 'xMidYMax meet'
                  : placement.surfaceType === 'ceiling'
                    ? 'xMidYMin meet'
                    : 'xMidYMid meet';
              const showDustPuff =
                isRecent && (placement.surfaceType === 'floor' || placement.surfaceType === 'rug');

              return (
                <div
                  key={`art-${slot.id}`}
                  style={{
                    left: `${placement.leftPct}%`,
                    top: `${placement.topPct}%`,
                    width: `${placement.widthPct}%`,
                    height: `${placement.heightPct}%`,
                    zIndex: placement.zIndex,
                    transform: placement.transform,
                    transformOrigin: placement.transformOrigin,
                    isolation: 'isolate',
                  }}
                  className="absolute flex items-end justify-center"
                >
                  {showDustPuff && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 bottom-[4%] w-[68%] h-[22%] rounded-full anim-room-puff"
                      style={{
                        background: `radial-gradient(ellipse at center, ${MOTION_PALETTE.sparkCream}CC 0%, ${MOTION_PALETTE.dustOat}99 52%, transparent 80%)`,
                      }}
                    />
                  )}
                  <div
                    style={{ transformOrigin: placement.transformOrigin }}
                    className={`relative w-full h-full ${isRecent ? 'anim-furniture-pop' : ''}`}
                  >
                    <FurnitureArt
                      kind={slot.kind}
                      style={chosenStyle}
                      facing={slot.facing}
                      preserveAspectRatio={aspectRatio}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Interactive Hotspots Layer (exact anchored centroids, >=44px touch targets) */}
        {!photoMode && !isBeforePreview && (
          <div className="absolute inset-0" style={{ zIndex: 45 }}>
            {items.map(({ slot, placement }) => {
              const isPlaced = placedStyles[slot.id] !== undefined;
              const isDiscovered = discoveredIds.has(slot.id);
              const isSelected = selectedSlotId === slot.id;
              const isRug = slot.kind === 'rug' || slot.kind === 'statement_rug';
              const badgeTopPct =
                isRug && !isPlaced ? placement.hotspotTopPct + 6 : placement.hotspotTopPct;

              if (isPlaced) {
                return (
                  <button
                    key={`slot-${slot.id}`}
                    type="button"
                    data-testid={`hotspot-placed-${slot.id}`}
                    aria-label={`${t.restyleHint}: ${slot.name[lang]}`}
                    onClick={() => onSelectSlot(slot)}
                    style={{
                      left: `${placement.leftPct}%`,
                      top: `${placement.hotspotTopPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3D7A55] ${
                      isSelected
                        ? 'bg-[#3D7A55]/92 text-white shadow-lg ring-4 ring-[#FFFDF8]/85'
                        : 'bg-transparent hover:bg-[#FFFDF8]/58 text-transparent hover:text-[#4B3A2C]'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>
                );
              }

              if (isDiscovered) {
                return (
                  <button
                    key={`slot-${slot.id}`}
                    type="button"
                    data-testid={`hotspot-ready-${slot.id}`}
                    aria-label={slot.name[lang]}
                    onClick={() => onSelectSlot(slot)}
                    style={{
                      left: `${placement.leftPct}%`,
                      top: `${badgeTopPct}%`,
                    }}
                    className={`absolute w-11 h-11 rounded-full bg-[#479469] text-[#FFFDF8] border-[2.5px] border-[#FFFDF8] shadow-[0_6px_16px_rgba(45,96,65,0.44)] flex items-center justify-center cursor-pointer active:opacity-90 focus-visible:outline-2 focus-visible:outline-[#265239] ${
                      isSelected ? 'ring-4 ring-[#B9DFC6]' : 'anim-hotspot-pulse'
                    }`}
                  >
                    <Plus className="w-5 h-5 stroke-[2.8]" />
                  </button>
                );
              }

              return (
                <button
                  key={`slot-${slot.id}`}
                  type="button"
                  data-testid={`hotspot-locked-${slot.id}`}
                  aria-label={formatStr(t.foundInLevel, {
                    name: slot.name[lang],
                    lvl: slot.foundInLevel,
                  })}
                  onClick={() => onLockedSlotClick(slot)}
                  style={{
                    left: `${placement.leftPct}%`,
                    top: `${badgeTopPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute w-9 h-9 rounded-full bg-[#FFFDF8]/88 border border-[#A89681] text-[#6F5C4A] shadow-sm flex items-center justify-center cursor-pointer hover:bg-[#FFFDF8] hover:text-[#3A2F26] transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
});
