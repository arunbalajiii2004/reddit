import { memo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Avatar } from '../ui/Avatar';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/Button';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '../ui/Menu';
import { compact, spring, timeAgo } from '../../lib/format';

// One saved post. layoutId lets the row glide to its new place when the view or grouping changes.
export const SavedRow = memo(function SavedRow({ item, folders, onMove, onUnsave, onNewFolder, showFolder = true }) {
  const { post } = item;
  const folder = folders.find((f) => f._id === item.folder);
  return (
    <motion.div
      layout="position"
      layoutId={`saved-${post._id}`}
      className="saved-row"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.16 } }}
      transition={spring}
    >
      <Avatar name={post.group.name} color={post.group.color} size={44} square />
      <div style={{ minWidth: 0 }}>
        <Link to={`/post/${post._id}`} className="saved-title">{post.title}</Link>
        <div className="saved-meta">
          <b>r/{post.group.name}</b>
          <span className="meta-part">saved {timeAgo(item.savedAt)}</span>
          <span className="meta-part tabular">{compact(post.score)} votes</span>
          {showFolder && folder && (
            <span className="meta-part folder-tag"><Icon name="folder" size={13} />{folder.name}</span>
          )}
        </div>
      </div>
      <div className="saved-actions">
        <Menu icon="folder" label="Move to folder">
          <MenuLabel>Move to folder</MenuLabel>
          <MenuItem icon="inbox" checked={!item.folder} onSelect={() => onMove(item, null)}>Unfiled</MenuItem>
          {folders.map((f) => (
            <MenuItem key={f._id} icon="folder" checked={item.folder === f._id} onSelect={() => onMove(item, f._id)}>{f.name}</MenuItem>
          ))}
          <MenuSeparator />
          <MenuItem icon="folderPlus" onSelect={() => onNewFolder(item)}>New folder…</MenuItem>
        </Menu>
        <IconButton icon="bookmark" fill="currentColor" label="Remove from saved" size="sm" onClick={() => onUnsave(item)} style={{ color: 'var(--accent-text)' }} />
      </div>
    </motion.div>
  );
});
