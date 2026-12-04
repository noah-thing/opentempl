import { t as tr } from '../i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, type Editor } from '../editor/Editor';
import { Icon } from '../ui/icons';
import { QUICK } from '../editor/shortcuts';
import { SHAPE_KINDS } from '../render/shapes';
import { makeShape, makeChart, makeQr, makeTable } from '../doc/factory';
import { navigate } from '../App';
import { toggleTheme } from '../ui/theme';
import { COBALT } from '../doc/colors';

interface Command {
  label: string;
  group: string;
  kbd?: string;
  run: (ed: Editor) => void;
}

function commands(): Command[] {
  const list: Command[] = [
    { label: tr("Add a heading"), group: 'Add', run: QUICK.heading },
    { label: tr("Add a subheading"), group: 'Add', run: QUICK.subheading },
    { label: tr("Add body text"), group: 'Add', run: QUICK.body },
    { label: tr("Add a line"), group: 'Add', run: QUICK.line },
    { label: tr("Add a bar chart"), group: 'Add', run: (ed) => ed.add([makeChart('column')]) },
    { label: tr("Add a line chart"), group: 'Add', run: (ed) => ed.add([makeChart('line')]) },
    { label: tr("Add a pie chart"), group: 'Add', run: (ed) => ed.add([makeChart('donut')]) },
    { label: tr("Add a table"), group: 'Add', run: (ed) => ed.add([makeTable()]) },
    { label: tr("Add a QR code"), group: 'Add', run: (ed) => ed.add([makeQr('https://opentempl.org')]) },
    ...SHAPE_KINDS.map((s) => ({
      label: `Add ${s.label.toLowerCase()}`,
      group: 'Shapes',
     
      run: (ed: Editor) => ed.add([makeShape(s.kind, { fill: { type: 'solid', color: COBALT } })]),
    })),
    { label: tr("Undo"), group: 'Edit', kbd: '⌘Z', run: (ed) => ed.undo() },
    { label: tr("Redo"), group: 'Edit', kbd: '⌘⇧Z', run: (ed) => ed.redo() },
    { label: tr("Duplicate selection"), group: 'Edit', kbd: '⌘D', run: (ed) => ed.duplicateSelected() },
    { label: tr("Delete selection"), group: 'Edit', kbd: '⌫', run: (ed) => ed.deleteSelected() },
    { label: tr("Copy style"), group: 'Edit', kbd: '⌥⌘C', run: (ed) => ed.copyStyle() },
    { label: tr("Paste style"), group: 'Edit', kbd: '⌥⌘V', run: (ed) => ed.pasteStyle() },
    { label: tr("Find and replace"), group: 'Edit', kbd: '⌘F', run: (ed) => ed.ui.set({ findOpen: true }) },
    { label: tr("Add selection to every page"), group: 'Pages', run: (ed) => ed.addToAllPages() },
    { label: tr("Toggle dark theme"), group: 'View', run: () => toggleTheme() },
    { label: tr("Group selection"), group: 'Arrange', kbd: '⌘G', run: (ed) => ed.group() },
    { label: tr("Ungroup"), group: 'Arrange', kbd: '⌘⇧G', run: (ed) => ed.ungroup() },
    { label: tr("Combine shapes: union"), group: 'Arrange', run: (ed) => ed.combine('union') },
    { label: tr("Combine shapes: subtract"), group: 'Arrange', run: (ed) => ed.combine('subtract') },
    { label: tr("Combine shapes: intersect"), group: 'Arrange', run: (ed) => ed.combine('intersect') },
    { label: tr("Combine shapes: exclude"), group: 'Arrange', run: (ed) => ed.combine('exclude') },
    { label: tr("Styles: palettes and font pairs"), group: 'Pages', run: (ed) => ed.openPanel('styles') },
    { label: tr("Check the design for problems"), group: 'File', run: (ed) => ed.openPanel('check') },
    { label: tr("Pen tool"), group: 'Add', kbd: 'P', run: (ed) => ed.ui.set({ tool: 'pen', selection: [] }) },
    { label: tr("Tidy up into a grid"), group: 'Arrange', run: (ed) => ed.tidy() },
    { label: tr("Align left"), group: 'Arrange', run: (ed) => ed.align('left') },
    { label: tr("Align centre"), group: 'Arrange', run: (ed) => ed.align('hcenter') },
    { label: tr("Align right"), group: 'Arrange', run: (ed) => ed.align('right') },
    { label: tr("Align top"), group: 'Arrange', run: (ed) => ed.align('top') },
    { label: tr("Align middle"), group: 'Arrange', run: (ed) => ed.align('vcenter') },
    { label: tr("Align bottom"), group: 'Arrange', run: (ed) => ed.align('bottom') },
    { label: tr("Distribute horizontally"), group: 'Arrange', run: (ed) => ed.distribute('x') },
    { label: tr("Distribute vertically"), group: 'Arrange', run: (ed) => ed.distribute('y') },
    { label: tr("Bring to front"), group: 'Arrange', run: (ed) => ed.reorder('front') },
    { label: tr("Send to back"), group: 'Arrange', run: (ed) => ed.reorder('back') },
    { label: tr("Flip horizontal"), group: 'Arrange', run: (ed) => ed.flip('x') },
    { label: tr("Flip vertical"), group: 'Arrange', run: (ed) => ed.flip('y') },
    { label: tr("Lock or unlock"), group: 'Arrange', run: (ed) => ed.toggleLock() },
    { label: tr("Add page"), group: 'Pages', run: (ed) => ed.addPage() },
    { label: tr("Duplicate page"), group: 'Pages', run: (ed) => ed.duplicatePage() },
    { label: tr("Delete page"), group: 'Pages', run: (ed) => ed.deletePage() },
    { label: tr("Page background"), group: 'Pages', run: (ed) => ed.openPanel('background') },
    { label: tr("Export"), group: 'File', kbd: '⌘E', run: (ed) => ed.ui.set({ exportOpen: true }) },
    { label: tr("Present"), group: 'File', kbd: '⌘⌥P', run: (ed) => ed.ui.set({ presenting: true }) },
    { label: tr("Share live"), group: 'File', run: (ed) => ed.ui.set({ shareOpen: true }) },
    { label: tr("Resize design"), group: 'File', run: (ed) => ed.openPanel('resize') },
    { label: tr("Bulk create"), group: 'File', run: (ed) => ed.openPanel('bulk') },
    { label: tr("Version history"), group: 'File', run: (ed) => ed.openPanel('history') },
    { label: tr("All designs"), group: 'File', run: () => navigate('/') },
    { label: tr("Toggle rulers"), group: 'View', kbd: '⌘⇧R', run: (ed) => ed.ui.set({ showRulers: !ed.state.showRulers }) },
    { label: tr("Toggle layout grid"), group: 'View', kbd: "⌘'", run: (ed) => ed.ui.set({ showGrid: !ed.state.showGrid }) },
    { label: tr("Toggle snapping"), group: 'View', run: (ed) => ed.ui.set({ snap: !ed.state.snap }) },
    { label: tr("Fit page to screen"), group: 'View', kbd: '⌘0', run: () => window.dispatchEvent(new Event('tavla:fit')) },
    { label: tr("Keyboard shortcuts"), group: 'View', kbd: '?', run: (ed) => ed.ui.set({ shortcutsOpen: true }) },
  ];
  const panels: [string, Parameters<Editor['openPanel']>[0]][] = [
    ['Templates', 'templates'],
    ['Elements', 'elements'],
    ['Text', 'text'],
    ['Photos', 'photos'],
    ['Uploads', 'uploads'],
    ['Draw', 'draw'],
    ['Brand kit', 'brand'],
    ['Layers', 'layers'],
    ['Tools', 'apps'],
  ];
  for (const [label, id] of panels) list.push({ label: `Open ${label}`, group: 'Panels', run: (ed) => ed.openPanel(id) });
  return list;
}

function score(q: string, s: string) {
  if (!q) return 1;
  const a = s.toLowerCase();
  const b = q.toLowerCase();
  if (a.includes(b)) return 2 + (a.startsWith(b) ? 1 : 0);
  // Fuzzy: all query letters in order.
  let i = 0;
  for (const ch of a) if (ch === b[i]) i++;
  return i === b.length ? 1 : 0;
}

export function CommandPalette() {
  const editor = useEditor();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const all = useMemo(commands, []);
  const list = useMemo(
    () =>
      all
        .map((c) => ({ c, s: Math.max(score(q, c.label), score(q, c.group) * 0.5) }))
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s)
        .slice(0, 60)
        .map((x) => x.c),
    [all, q],
  );
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => setActive(0), [q]);
  const close = () => editor.ui.set({ commandOpen: false });
  const run = (c: Command) => {
    close();
    c.run(editor);
  };
  return (
    <div className="scrim" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className="cmdk" role="dialog" aria-label={tr("Command palette")}>
        <div className="cmdk-input">
          <Icon name="search" />
          <input
            ref={inputRef}
            value={q}
            placeholder={tr("Type a command, a shape, a tool")}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') close();
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(list.length - 1, a + 1));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              }
              if (e.key === 'Enter' && list[active]) run(list[active]);
            }}
          />
          <kbd>esc</kbd>
        </div>
        <div className="cmdk-list">
          {list.map((c, i) => (
            <button key={c.label} className={`cmdk-item ${i === active ? 'is-active' : ''}`} onMouseEnter={() => setActive(i)} onClick={() => run(c)}>
              <span>{c.label}</span>
              {c.kbd ? <kbd>{c.kbd}</kbd> : null}
            </button>
          ))}
          {!list.length ? <div className="hint" style={{ padding: 16 }}>{tr("Nothing matches. Try “chart”, “align” or “background”.")}</div> : null}
        </div>
      </div>
    </div>
  );
}
