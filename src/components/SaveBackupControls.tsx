import { useRef, useState } from 'react';
import { createSaveBackup, MAX_BACKUP_BYTES, parseSaveBackup, restoreSaveBackup } from '../game/saveBackup';
import type { Language, PersistedProgress } from '../game/types';

export function SaveBackupControls({ lang, progress }: { lang: Language; progress: PersistedProgress }) {
  const tr = lang === 'tr';
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<ReturnType<typeof parseSaveBackup>>(null);
  const [message, setMessage] = useState('');
  const button = 'min-h-10 rounded-xl border border-[#c7b090] bg-[#fffdf8] px-3 text-xs font-bold text-[#49321e]';
  const download = () => {
    try {
      const blob = new Blob([createSaveBackup(progress, window.localStorage)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'tile-style-save.json'; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(tr ? 'Yedek dosyası hazırlandı.' : 'Backup file prepared.');
    } catch { setMessage(tr ? 'Yedek oluşturulamadı.' : 'Could not create backup.'); }
  };
  const read = async (file?: File) => {
    setPending(null); setMessage('');
    if (!file) return;
    try {
      const backup = file.size <= MAX_BACKUP_BYTES ? parseSaveBackup(await file.text()) : null;
      if (!backup) throw new Error('Invalid backup');
      setPending(backup);
    } catch { setMessage(tr ? 'Geçerli bir Tile & Style yedeği seç.' : 'Select a valid Tile & Style backup.'); }
    finally { if (input.current) input.current.value = ''; }
  };
  return <section className="space-y-2 border-t border-[#dfd1bc] px-4 py-3">
    <h3 className="text-sm font-extrabold text-[#49321e]">{tr ? 'Kayıt yedeği' : 'Save backup'}</h3>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} onClick={download}>{tr ? 'Yedeği indir' : 'Download backup'}</button>
      <button type="button" className={button} onClick={() => input.current?.click()}>{tr ? 'Yedek yükle' : 'Load backup'}</button>
      <input ref={input} type="file" accept=".json,application/json" className="sr-only" onChange={(e) => void read(e.target.files?.[0])} />
    </div>
    {pending && <div className="rounded-xl border border-[#c7b090] p-2 text-xs text-[#49321e]">
      <p>{tr ? 'Yükleme mevcut ilerleme ve odaların üzerine yazar. Devam edilsin mi?' : 'Restoring replaces current progress and rooms. Continue?'}</p>
      <div className="mt-2 flex gap-2"><button type="button" className={button} onClick={() => {
        try {
          if (restoreSaveBackup(pending, window.localStorage)) { window.location.reload(); return; }
        } catch { /* Storage may be unavailable. */ }
        setMessage(tr ? 'Yedek yüklenemedi.' : 'Could not restore backup.'); setPending(null);
      }}>{tr ? 'Yüklemeyi onayla' : 'Confirm restore'}</button>
      <button type="button" className={button} onClick={() => setPending(null)}>{tr ? 'İptal' : 'Cancel'}</button></div>
    </div>}
    {message && <p role="status" className="text-xs text-[#71573c]">{message}</p>}
  </section>;
}
