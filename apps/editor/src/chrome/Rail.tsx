import { t as tr } from '../i18n';
import { useEditor } from '../editor/Editor';
import { useUI } from '../editor/hooks';
import type { PanelId } from '../editor/state';
import { Icon } from '../ui/icons';

const ITEMS: { id: PanelId; label: string; icon: string }[] = [
  { id: 'templates', label: tr("Templates"), icon: 'nav-templates' },
  { id: 'elements', label: tr("Elements"), icon: 'nav-elements' },
  { id: 'text', label: tr("Text"), icon: 'nav-text' },
  { id: 'photos', label: tr("Photos"), icon: 'nav-photos' },
  { id: 'uploads', label: tr("Uploads"), icon: 'nav-uploads' },
  { id: 'draw', label: tr("Draw"), icon: 'nav-draw' },
  { id: 'audio', label: 'Audio', icon: 'nav-audio' },
  { id: 'brand', label: tr("Brand"), icon: 'nav-brand' },
  { id: 'layers', label: tr("Layers"), icon: 'nav-layers' },
  { id: 'apps', label: 'Tools', icon: 'nav-tools' },
];

export function Rail() {
  const editor = useEditor();
  const panel = useUI((s) => s.panel);
  return (
    <nav className="rail" aria-label="Panels">
      {ITEMS.map((it) => (
        <button
          key={it.id}
          className={`rail-item ${panel === it.id ? 'is-on' : ''}`}
          onClick={() => {
            editor.openPanel(it.id);
            if (it.id === 'draw' && editor.state.panel === 'draw') editor.ui.set({ tool: 'draw' });
            if (it.id !== 'draw' && editor.state.tool === 'draw') editor.ui.set({ tool: 'select' });
          }}
        >
          <Icon name={it.icon} size={20} />
          {it.label}
        </button>
      ))}
      <div className="grow" />
      <button className="rail-item" onClick={() => editor.ui.set({ shortcutsOpen: true })}>
        <Icon name="nav-shortcuts" size={20} />
        Shortcuts
      </button>
    </nav>
  );
}
