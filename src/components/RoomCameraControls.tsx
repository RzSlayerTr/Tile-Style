import React, { type Dispatch, type SetStateAction } from 'react';
import { Hand, Maximize, Minus, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { DEFAULT_ROOM_CAMERA, rotateCamera, type RoomCamera } from '../game/roomCamera';
import type { Language } from '../game/types';

interface Props {
  camera: RoomCamera;
  setCamera: Dispatch<SetStateAction<RoomCamera>>;
  lang: Language;
  disabled: boolean;
  onViewChange: () => void;
}

export const RoomCameraControls: React.FC<Props> = ({ camera, setCamera, lang, disabled, onViewChange }) => {
  const tr = lang === 'tr';
  const buttonClass = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#c7b090] bg-[#fffdf8] text-[#432712] hover:bg-[#f2e6d4] focus-visible:outline-2 focus-visible:outline-[#3d7a55] disabled:opacity-40';
  const zoom = (factor: number) => {
    setCamera((current) => ({ ...current, zoom: Math.max(.75, Math.min(3, current.zoom * factor)) }));
  };
  return (
    <div role="toolbar" aria-label={tr ? 'Oda görünümü' : 'Room view'}
      className="absolute right-2 top-2 z-30 flex max-w-[calc(100%-1rem)] items-center gap-1 rounded-xl border border-[#c7b090] bg-[#faf4ea]/95 p-1 shadow-md">
      <button type="button" className={buttonClass} disabled={disabled || camera.zoom <= .75}
        aria-label={tr ? 'Uzaklaştır' : 'Zoom out'} title={tr ? 'Uzaklaştır' : 'Zoom out'} onClick={() => zoom(1 / 1.2)}><Minus className="h-4 w-4" /></button>
      <span className="min-w-9 text-center text-[11px] font-bold tabular-nums text-[#5c3d24]" aria-live="polite">{Math.round(camera.zoom * 100)}%</span>
      <button type="button" className={buttonClass} disabled={disabled || camera.zoom >= 3}
        aria-label={tr ? 'Yaklaştır' : 'Zoom in'} title={tr ? 'Yaklaştır' : 'Zoom in'} onClick={() => zoom(1.2)}><Plus className="h-4 w-4" /></button>
      <button type="button" className={buttonClass} disabled={disabled}
        aria-label={tr ? 'Odayı sola döndür' : 'Rotate room left'} title={tr ? 'Odayı sola döndür' : 'Rotate room left'}
        onClick={() => { setCamera((current) => rotateCamera(current, -1)); onViewChange(); }}><RotateCcw className="h-4 w-4" /></button>
      <button type="button" className={buttonClass} disabled={disabled}
        aria-label={tr ? 'Odayı sağa döndür' : 'Rotate room right'} title={tr ? 'Odayı sağa döndür' : 'Rotate room right'}
        onClick={() => { setCamera((current) => rotateCamera(current, 1)); onViewChange(); }}><RotateCw className="h-4 w-4" /></button>
      <button type="button" className={`${buttonClass} ${camera.panMode ? 'bg-[#3d7a55] text-white' : ''}`} disabled={disabled}
        aria-pressed={camera.panMode} aria-label={tr ? 'Görünümü kaydır' : 'Pan view'} title={tr ? 'Görünümü kaydır' : 'Pan view'}
        onClick={() => setCamera((current) => ({ ...current, panMode: !current.panMode }))}><Hand className="h-4 w-4" /></button>
      <button type="button" className={buttonClass} disabled={disabled}
        aria-label={tr ? 'Görünümü sıfırla' : 'Reset view'} title={tr ? 'Görünümü sıfırla' : 'Reset view'}
        onClick={() => { setCamera(DEFAULT_ROOM_CAMERA); onViewChange(); }}><Maximize className="h-4 w-4" /></button>
    </div>
  );
};
