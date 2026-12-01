import { useEffect, useState } from 'react';
import { api } from '../api';
import { useStore } from '../store';
import { Button, control, cx } from '../ui';
import { askPlaylist } from '../askPlaylist';
import { AddNotice, summarize, type Notice } from './AddNotice';

export function AddPanel() {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const upsert = useStore((state) => state.upsert);

  /**
   * 링크를 넣는다. fromPaste: 앱 어디서나 붙여넣은 글자를 넣는 경우로,
   * 링크가 하나도 없으면 아무 일도 없었던 것처럼 넘어간다.
   */
  async function addText(source: string, fromPaste: boolean) {
    if (!source.trim() || busy) {
      return;
    }

    setBusy(true);

    try {
      // 재생목록 안의 영상 링크가 있으면 재생목록 전체를 넣을지 먼저 묻는다
      const inPlaylist = await api.playlistVideoLinks(source);
      let expand = false;
      if (inPlaylist.length) {
        const choice = await askPlaylist(inPlaylist);
        if (!choice) return;
        expand = choice === 'playlist';
      }
      const r = await api.addLinks(source, expand);
      upsert(r.added);

      const foundAnyLink = r.added.length || r.duplicates.length || r.pasteDuplicates.length || r.playlistErrors.length;
      if (fromPaste && !foundAnyLink) return;

      setNotice(summarize(r));
      if (!fromPaste && (r.added.length || r.duplicates.length)) {
        setText('');
      }
    } catch (e) {
      setNotice({ text: String(e), tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  const add = () => addText(text, false);

  // 입력칸이나 창이 열려 있지 않을 때 Ctrl/⌘+V 하면 클립보드의 링크를 바로 넣는다
  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (document.querySelector('dialog[open]')) return;

      const pasted = event.clipboardData?.getData('text/plain') ?? '';
      if (!pasted.trim()) return;

      event.preventDefault();
      void addText(pasted, true);
    }

    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  });

  return (
    <header>
      <div className='flex gap-2'>
        <textarea
          className={cx(control, 'min-h-16 flex-1 resize-y')}
          value={text}
          placeholder={
            'Paste YouTube links or video IDs (e.g. dQw4w9WgXcQ). You can paste many at once.\n(Playlist links are expanded into their videos · Ctrl/⌘+Enter to add)'
          }
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              add();
            }
          }}
          rows={3}
        />
        <Button variant='primary' className='min-w-22' onClick={add} disabled={busy || !text.trim()}>
          {busy ? 'Adding…' : 'Add'}
        </Button>
      </div>

      {notice && <AddNotice notice={notice} onClose={() => setNotice(null)} />}
    </header>
  );
}
