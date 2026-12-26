import { useEffect, useRef, type Dispatch, type PointerEvent, type RefObject, type SetStateAction } from 'react';
import { moveCamera, zoomCamera, type RoomCamera } from '../game/roomCamera';

type Point = { x: number; y: number };
function gesture(points: Point[]): { center: Point; distance: number } {
  if (points.length < 2) return { center: points[0] ?? { x: 0, y: 0 }, distance: 0 };
  const [a, b] = points;
  return { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, distance: Math.hypot(a.x - b.x, a.y - b.y) };
}

export function useRoomCameraGestures(
  host: RefObject<HTMLDivElement | null>, camera: RoomCamera | undefined,
  setCamera: Dispatch<SetStateAction<RoomCamera>> | undefined, cancelEdit?: () => void, locked = false
) {
  const pointers = useRef(new Map<number, Point>());
  const active = useRef(false);
  useEffect(() => {
    const el = host.current;
    if (!el || !setCamera) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if (locked) return;
      const rect = el.getBoundingClientRect();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1);
      const factor = Math.exp(-Math.max(-200, Math.min(200, delta)) * .002);
      setCamera((current) => zoomCamera(current, factor, rect.width, rect.height,
        { x: event.clientX - rect.left, y: event.clientY - rect.top }));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [host, setCamera, locked]);

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (!camera || !setCamera) return;
    if (event.pointerType !== 'touch' && !camera.panMode && event.button !== 1) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (camera.panMode || event.button === 1 || pointers.current.size >= 2) {
      if (!active.current) cancelEdit?.();
      active.current = true;
      for (const id of pointers.current.keys()) {
        try { event.currentTarget.setPointerCapture(id); } catch { /* Pointer may already be released. */ }
      }
      event.preventDefault();
      event.stopPropagation();
    }
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    const before = gesture([...pointers.current.values()]);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (!active.current || !setCamera) return;
    const after = gesture([...pointers.current.values()]);
    const rect = event.currentTarget.getBoundingClientRect();
    setCamera((current) => {
      const zoomed = before.distance > 0 && after.distance > 0
        ? zoomCamera(current, after.distance / before.distance, rect.width, rect.height,
            { x: before.center.x - rect.left, y: before.center.y - rect.top }) : current;
      return moveCamera(zoomed, after.center.x - before.center.x, after.center.y - before.center.y, rect.width, rect.height);
    });
    event.preventDefault();
    event.stopPropagation();
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (!active.current) return;
    if (!pointers.current.size) active.current = false;
    event.preventDefault();
    event.stopPropagation();
  };
  return { onPointerDownCapture: down, onPointerMoveCapture: move, onPointerUpCapture: up, onPointerCancelCapture: up };
}
