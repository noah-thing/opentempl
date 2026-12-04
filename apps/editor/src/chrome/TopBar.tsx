import { getLocale, t as tr, toggleLocale } from '../i18n';
import { useEffect, useState } from 'react';
import { useEditor } from '../editor/Editor';
import { useDoc, useUI } from '../editor/hooks';
import { Icon } from '../ui/icons';
import { Mark } from '../ui/Logo';
import { Menu, Popover, usePopover, type MenuItem } from '../ui/Popover';
import { navigate } from '../App';
import { duplicateDesign, importDesign, deleteDesign } from '../io/designs';
import { pickFiles, importFiles } from '../io/upload';
import { usePeers } from '../collab/collab';
import { SyncStatus } from './SyncStatus';
import { saveVersion } from '../io/versions';
import { isDark, toggleTheme } from '../ui/theme';
import { setSharing, sharingOn } from '../stats/client';

// On a phone the bar keeps only what fits; the rest moves into the File menu.
function useNarrow() {
  const query = '(max-width: 760px)';
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return narrow;
}

export function TopBar() {
  const editor = useEditor();
  const narrow = useNarrow();
  const title = useDoc((s) => s.meta.title);
  const size = useDoc((s) => `${s.meta.width} × ${s.meta.height}`);
  const canUndo = useUndoState();
  const showRulers = useUI((s) => s.showRulers);
  const file = usePopover();
  const peers = usePeers();

  const present = () => editor.ui.set({ presenting: true, presentStart: editor.s.pageOrder.indexOf(editor.state.activePageId ?? '') });
  const fileItems: MenuItem[] = [
    ...(narrow
      ? [
          { label: tr("Resize"), onClick: () => editor.openPanel('resize') },
          { label: tr("Share"), onClick: () => editor.ui.set({ shareOpen: true }) },
          { label: tr("Present"), onClick: present },
          { separator: true },
        ]
      : []),
    { label: tr("New design"), icon: 'plus', onClick: () => navigate('/start') },
    {
      label: tr("Make a copy"),
      icon: 'duplicate',
      onClick: async () => {
        const id = await duplicateDesign(editor.s.meta.id);
        if (id) navigate(`/d/${id}`);
      },
    },
    {
      label: tr("Open an .opentempl file"),
      icon: 'folder',
      onClick: async () => {
        const [f] = await pickFiles('.opentempl,.tavla');
        if (!f) return;
        const id = await importDesign(f);
        if (id) navigate(`/d/${id}`);
        else editor.toast(tr("That file is not an OpenTempl design"));
      },
    },
    { label: tr("Upload photos or videos"), icon: 'upload', onClick: async () => importFiles(editor, await pickFiles()) },
    {
      label: tr("Import a PDF with editable text"),
      icon: 'file',
      onClick: async () => {
        const [f] = await pickFiles('.pdf');
        if (!f) return;
        editor.toast(tr("Reading the PDF: pages, then every line of text"));
        const { importPdf } = await import('../io/pdfImport');
        navigate(`/d/${await importPdf(f)}`);
      },
    },
    {
      label: tr("Import a PowerPoint"),
      icon: 'file',
      onClick: async () => {
        const [f] = await pickFiles('.pptx');
        if (!f) return;
        editor.toast(tr("Reading the slides"));
        const { importPptx } = await import('../io/pptxImport');
        try {
          navigate(`/d/${await importPptx(f)}`);
        } catch {
          editor.toast(tr("That file could not be read as a PowerPoint presentation"));
        }
      },
    },
    {
      label: tr("Import a PDF as pictures"),
      icon: 'file',
      onClick: async () => {
        const [f] = await pickFiles('.pdf');
        if (!f) return;
        editor.toast(tr("Importing PDF pages"));
        const { importPdf } = await import('../io/pdfImport');
        navigate(`/d/${await importPdf(f, { editable: false })}`);
      },
    },
    { separator: true },
    { label: tr("Save version"), icon: 'history', kbd: '', onClick: async () => (await saveVersion(editor.doc, 'Saved by hand'), editor.toast(tr("Version saved"))) },
    { label: tr("Version history"), icon: 'history', onClick: () => editor.openPanel('history') },
    { label: tr("Bulk create from a table"), icon: 'bulk', onClick: () => editor.openPanel('bulk') },
    { separator: true },
    { label: tr("Show rulers and guides"), checked: showRulers, kbd: '⌘⇧R', onClick: () => editor.ui.set({ showRulers: !showRulers }) },
    { label: tr("Show layout grid"), checked: editor.state.showGrid, kbd: "⌘'", onClick: () => editor.ui.set({ showGrid: !editor.state.showGrid }) },
    { label: tr("Snap to guides"), checked: editor.state.snap, onClick: () => editor.ui.set({ snap: !editor.state.snap }) },
    { label: tr("Dark theme"), checked: isDark(), onClick: () => toggleTheme() },
    { label: tr('Switch language'), checked: getLocale() === 'zh-CN', onClick: toggleLocale },
    { label: tr("Share anonymous counts"), checked: sharingOn(), onClick: () => setSharing(!sharingOn()) },
    { label: tr("Find and replace"), icon: 'search', kbd: '⌘F', onClick: () => editor.ui.set({ findOpen: true }) },
    { separator: true },
    { label: tr("Download as .opentempl file"), icon: 'download', onClick: async () => (await import('../export/exporters')).exportDesign(editor.doc, { format: 'tavla', pageIds: [], scale: 1, transparent: false, quality: 0.9, pdfQuality: 'standard' }) },
    { label: tr("Keyboard shortcuts"), icon: 'keyboard', kbd: '?', onClick: () => editor.ui.set({ shortcutsOpen: true }) },
    { separator: true },
    {
      label: tr("Delete this design"),
      icon: 'trash',
      onClick: async () => {
        if (!window.confirm(`Delete “${editor.s.meta.title || 'Untitled'}” from this device? This cannot be undone.`)) return;
        const id = editor.s.meta.id;
        navigate('/start');
        await deleteDesign(id);
      },
    },
    { label: tr("Command palette"), icon: 'command', kbd: '⌘K', onClick: () => editor.ui.set({ commandOpen: true }) },
  ];

  return (
    <header className="topbar">
      <button className="mark" onClick={() => navigate('/')} title={tr("All designs")}>
        <Mark size={30} />
      </button>
      <button className="btn" onClick={file.toggle}>
        <span className="btn-label">{tr("File")}</span> <Icon name="chevron-down" size={12} />
      </button>
      <button className="btn topbar-wide" onClick={() => editor.openPanel('resize')}>
        <Icon name="resize" /> <span className="btn-label">{tr("Resize")}</span>
      </button>
      <div className="sep" />
      <button className="icon-btn" title="Undo (⌘Z)" disabled={!canUndo.undo} onClick={() => editor.undo()}>
        <Icon name="undo" />
      </button>
      <button className="icon-btn" title="Redo (⌘⇧Z)" disabled={!canUndo.redo} onClick={() => editor.redo()}>
        <Icon name="redo" />
      </button>
      <div className="sep" />
      <input
        className="title"
        value={title}
        size={Math.max(8, title.length)}
        onChange={(e) => editor.doc.setMeta({ title: e.target.value })}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        }}
        onBlur={() => (document.title = `${editor.s.meta.title} · OpenTempl`)}
        aria-label={tr("Design title")}
      />
      <span className="saved">
        <Icon name="check" size={12} /> {tr("On this device")}
      </span>
      <SyncStatus />
      <div className="spacer" />
      <span className="size-chip">{size}</span>
      {peers.length ? (
        <div className="row peers" style={{ gap: 0, marginLeft: 6 }}>
          {peers.slice(0, 4).map((p, i) => (
            <span
              key={p.id}
              title={p.name}
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: p.color,
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 600,
                fontSize: 12,
                marginLeft: i ? -6 : 0,
                boxShadow: '0 0 0 2px #fff',
              }}
            >
              {p.name.slice(0, 1).toUpperCase()}
            </span>
          ))}
        </div>
      ) : null}
      <CommentsButton />
      <button className="btn topbar-wide" onClick={() => editor.ui.set({ shareOpen: true })}>
        <Icon name="users" /> <span className="btn-label">{tr("Share")}</span>
      </button>
      <button className="btn topbar-wide" onClick={present}>
        <Icon name="play" /> <span className="btn-label">{tr("Present")}</span>
      </button>
      <button className="btn btn-primary" onClick={() => editor.ui.set({ exportOpen: true })}>
        <Icon name="download" /> <span className="btn-label">{tr("Export")}</span>
      </button>
      {file.anchor ? (
        <Popover anchor={file.anchor} onClose={file.close} className="menu">
          <Menu items={fileItems} onClose={file.close} />
        </Popover>
      ) : null}
    </header>
  );
}

function CommentsButton() {
  const editor = useEditor();
  const open = useDoc((s) => Object.values(s.comments).filter((c) => !c.resolved).length);
  const panel = useUI((s) => s.panel);
  return (
    <button className={`icon-btn ${panel === 'comments' ? 'is-on' : ''}`} title={tr("Comments")} onClick={() => editor.openPanel('comments')}>
      <Icon name="comment" />
      {open ? <span className="badge-dot tabular">{open}</span> : null}
    </button>
  );
}

function useUndoState() {
  const editor = useEditor();
  const [s, set] = useState({ undo: false, redo: false });
  useEffect(() => {
    const um = editor.doc.undo;
    const update = () => set({ undo: um.undoStack.length > 0, redo: um.redoStack.length > 0 });
    update();
    um.on('stack-item-added', update);
    um.on('stack-item-popped', update);
    um.on('stack-cleared', update);
    return () => {
      um.off('stack-item-added', update);
      um.off('stack-item-popped', update);
      um.off('stack-cleared', update);
    };
  }, [editor]);
  return s;
}

