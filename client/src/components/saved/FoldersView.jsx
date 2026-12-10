import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { Menu, MenuItem } from '../ui/Menu';
import { EmptyState } from '../ui/Feedback';
import { SavedRow } from './SavedRow';
import { spring } from '../../lib/format';

// Folder list on the left (chips on small screens); posts of the selected folder on the right.
export function FoldersView({ items, folders, selected, onSelect, rowProps, onCreate, onRename, onDelete }) {
  const entries = [
    { _id: 'none', name: 'Unfiled', icon: 'inbox', count: items.filter((i) => !i.folder).length },
    ...folders.map((f) => ({ ...f, icon: 'folder', count: items.filter((i) => i.folder === f._id).length })),
  ];
  const current = entries.find((e) => e._id === selected) || entries[0];
  const shown = items.filter((i) => (current._id === 'none' ? !i.folder : i.folder === current._id));
  const isFolder = current._id !== 'none';

  return (
    <div className="folders-layout">
      <aside className="card folder-side" aria-label="Folders">
        {entries.map((e) => (
          <button key={e._id} type="button" className={`folder-item ${e._id === current._id ? 'active' : ''}`} onClick={() => onSelect(e._id)} aria-pressed={e._id === current._id}>
            {e._id === current._id && <motion.span layoutId="folder-pill" className="nav-pill" transition={spring} />}
            <Icon name={e.icon} size={18} />
            <span className="truncate">{e.name}</span>
            <span className="count">{e.count}</span>
          </button>
        ))}
        <Button variant="ghost" size="sm" icon="folderPlus" block onClick={() => onCreate()} style={{ marginTop: 6, justifyContent: 'flex-start' }}>New folder</Button>
      </aside>

      <div style={{ minWidth: 0 }}>
        <div className="folder-chips" role="group" aria-label="Folders">
          {entries.map((e) => (
            <button key={e._id} type="button" className={`folder-chip ${e._id === current._id ? 'active' : ''}`} onClick={() => onSelect(e._id)} aria-pressed={e._id === current._id}>
              {e._id === current._id && <motion.span layoutId="folder-chip-pill" className="chip-pill" transition={spring} />}
              <Icon name={e.icon} size={15} />{e.name}<span style={{ opacity: 0.7 }}>{e.count}</span>
            </button>
          ))}
          <button type="button" className="folder-chip" onClick={() => onCreate()}><Icon name="plus" size={15} />New</button>
        </div>

        <div className="card saved-list">
          <div className="folder-head">
            <h3 className="truncate">{current.name}</h3>
            {isFolder && (
              <Menu label="Folder options">
                <MenuItem icon="pencil" onSelect={() => onRename(current)}>Rename</MenuItem>
                <MenuItem icon="trash" danger onSelect={() => onDelete(current)}>Delete folder</MenuItem>
              </Menu>
            )}
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.length ? (
              shown.map((item) => <SavedRow key={item.post._id} item={item} {...rowProps} showFolder={false} />)
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <EmptyState
                  icon={isFolder ? 'folder' : 'inbox'}
                  title={isFolder ? 'This folder is empty' : 'Everything is filed'}
                  text={isFolder ? 'Use the folder button on any saved post to move it here.' : 'Every saved post is in a folder.'}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
