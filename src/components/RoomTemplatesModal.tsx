import React, { useState } from 'react';
import { LayoutTemplate, Trash2, X } from 'lucide-react';
import {
  BUILT_IN_ROOM_TEMPLATES, MAX_SAVED_TEMPLATES, createBuiltInRoomLayout,
  loadSavedRoomTemplates, prepareSavedRoomLayout, saveRoomTemplates,
} from '../game/roomTemplates';
import type { RoomLayoutState } from '../game/freePlacementTypes';
import type { Language } from '../game/types';

interface Props {
  layout: RoomLayoutState;
  unlocked?: ReadonlySet<string>;
  lang: Language;
  onClose: () => void;
  onApply: (layout: RoomLayoutState) => void;
}

export const RoomTemplatesModal: React.FC<Props> = ({ layout, unlocked, lang, onClose, onApply }) => {
  const [saved, setSaved] = useState(loadSavedRoomTemplates);
  const [name, setName] = useState('');
  const [pending, setPending] = useState<{ name: string; layout: RoomLayoutState } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const tr = lang === 'tr';
  const persist = (next: typeof saved) => {
    if (!saveRoomTemplates(next)) {
      setMessage(tr ? 'Şablon kaydedilemedi. Tarayıcı depolamasını kontrol et.' : 'Could not save templates. Check browser storage.');
      return false;
    }
    setSaved(next);
    setMessage('');
    return true;
  };
  const saveCurrent = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = name.trim().slice(0, 32);
    if (!clean || saved.length >= MAX_SAVED_TEMPLATES) return;
    const entry = {
      id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: clean,
      layout: { ...layout, items: layout.items.map((item) => ({ ...item })) },
    };
    if (persist([entry, ...saved])) {
      setName('');
      setMessage(tr ? 'Oda şablonu kaydedildi.' : 'Room template saved.');
    }
  };
  const choose = (title: string, next: RoomLayoutState | null) => {
    setDeleteId(null);
    if (!next) {
      setPending(null);
      setMessage(tr ? 'Bu şablon oda boyutuyla veya açık mobilyalarla uyumlu değil.' : 'This template is incompatible with the room size or unlocked furniture.');
      return;
    }
    setMessage('');
    setPending({ name: title, layout: next });
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={tr ? 'Oda şablonları' : 'Room templates'}
      className="absolute inset-0 z-[75] flex items-center justify-center bg-[#30251c]/65 p-3">
      <div className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-2xl border-2 border-[#9d876d] bg-[#fffdf8] text-[#432712] shadow-xl">
        <header className="flex items-center justify-between border-b border-[#e0d1bb] px-4 py-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
            <LayoutTemplate className="h-5 w-5 text-[#3d7a55]" />{tr ? 'Oda şablonları' : 'Room templates'}
          </h2>
          <button type="button" onClick={onClose} aria-label={tr ? 'Kapat' : 'Close'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c7b090]"><X className="h-5 w-5" /></button>
        </header>
        <div className="space-y-4 overflow-y-auto p-4">
          {pending ? (
            <div className="space-y-3 rounded-xl bg-[#f4e8d6] p-3">
              <p className="font-bold">{pending.name} · {pending.layout.items.length} {tr ? 'öğe' : 'items'}</p>
              <p className="text-sm">{tr ? 'Bu şablon mevcut oda düzeninin yerini alır. Geri al ile önceki düzene dönebilirsin.' : 'This replaces the current room layout. You can undo the change.'}</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => onApply(pending.layout)}
                  className="min-h-10 rounded-xl bg-[#3d7a55] px-4 font-bold text-white">{tr ? 'Uygula' : 'Apply'}</button>
                <button type="button" onClick={() => setPending(null)}
                  className="min-h-10 rounded-xl border border-[#c7b090] px-4 font-bold">{tr ? 'Vazgeç' : 'Cancel'}</button>
              </div>
            </div>
          ) : (
            <>
              <section>
                <h3 className="mb-2 text-sm font-bold">{tr ? 'Hazır düzenler' : 'Built-in layouts'}</h3>
                <div className="grid grid-cols-2 gap-2">
                  {BUILT_IN_ROOM_TEMPLATES.map((template) => (
                    <button key={template.id} type="button"
                      onClick={() => choose(template.name[lang], createBuiltInRoomLayout(template.id, layout, unlocked))}
                      className="min-h-11 rounded-xl border border-[#c7b090] bg-[#f4e8d6] px-3 text-left text-sm font-bold">
                      {template.name[lang]}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-[#5c3d24]">{tr ? 'Hazır düzenler açık mobilyalara göre uyarlanır.' : 'Built-in layouts adapt to your unlocked furniture.'}</p>
              </section>
              <section>
                <h3 className="mb-2 text-sm font-bold">{tr ? 'Şablonlarım' : 'My templates'} · {saved.length}/{MAX_SAVED_TEMPLATES}</h3>
                <div className="space-y-2">
                  {saved.map((template) => (
                    <div key={template.id} className="flex items-center gap-2">
                      <button type="button" onClick={() => choose(template.name, prepareSavedRoomLayout(template, layout, unlocked))}
                        className="min-h-10 flex-1 rounded-xl border border-[#c7b090] px-3 text-left text-sm font-bold">
                        {template.name} · {template.layout.gridCols}×{template.layout.gridRows}
                      </button>
                      {deleteId === template.id ? (
                        <><button type="button" onClick={() => { if (persist(saved.filter((entry) => entry.id !== template.id))) setDeleteId(null); }}
                          className="min-h-10 rounded-xl bg-[#c85b47] px-3 text-xs font-bold text-white">{tr ? 'Sil' : 'Delete'}</button>
                        <button type="button" onClick={() => setDeleteId(null)} className="min-h-10 px-2 text-xs font-bold">{tr ? 'Vazgeç' : 'Cancel'}</button></>
                      ) : <button type="button" onClick={() => setDeleteId(template.id)}
                        aria-label={tr ? `${template.name} şablonunu sil` : `Delete ${template.name} template`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c7b090]"><Trash2 className="h-4 w-4" /></button>}
                    </div>
                  ))}
                </div>
                <form onSubmit={saveCurrent} className="mt-3 flex gap-2">
                  <input value={name} onChange={(event) => setName(event.target.value)} maxLength={32}
                    aria-label={tr ? 'Şablon adı' : 'Template name'} placeholder={tr ? 'Şablon adı' : 'Template name'}
                    className="min-h-10 min-w-0 flex-1 rounded-xl border border-[#c7b090] bg-white px-3 text-sm" />
                  <button type="submit" disabled={!name.trim() || saved.length >= MAX_SAVED_TEMPLATES}
                    className="min-h-10 rounded-xl bg-[#3d7a55] px-3 text-sm font-bold text-white disabled:opacity-45">
                    {tr ? 'Odayı kaydet' : 'Save room'}
                  </button>
                </form>
              </section>
            </>
          )}
          {message && <p role="status" className="text-sm font-semibold text-[#5c3d24]">{message}</p>}
        </div>
      </div>
    </div>
  );
};
