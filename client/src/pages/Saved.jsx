import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGroup } from 'motion/react';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Menu, MenuItem, MenuLabel } from '../components/ui/Menu';
import { Button, ButtonLink } from '../components/ui/Button';
import { Sheet } from '../components/ui/Sheet';
import { Page, RowSkeleton, EmptyState, ErrorBox } from '../components/ui/Feedback';
import { SavedRow } from '../components/saved/SavedRow';
import { ClusterView } from '../components/saved/ClusterView';
import { FoldersView } from '../components/saved/FoldersView';
import { api, errorMessage } from '../api/axiosInstance';
import { useFetch, patchPost } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';

const VIEWS = [
  { value: 'all', label: 'All', icon: 'list' },
  { value: 'topics', label: 'Topics', icon: 'layers' },
  { value: 'folders', label: 'Folders', icon: 'folder' },
];
const SORTS = { date: 'Newest', score: 'Top score', group: 'Community' };

export default function Saved() {
  const [params, setParams] = useSearchParams();
  const view = VIEWS.some((v) => v.value === params.get('view')) ? params.get('view') : 'all';
  const sort = SORTS[params.get('sort')] ? params.get('sort') : 'date';
  const selected = params.get('folder') || 'none';
  const setParam = (key, value) => setParamsAll({ [key]: value });
  const setParamsAll = (values) => setParams((p) => {
    const n = new URLSearchParams(p);
    for (const [k, v] of Object.entries(values)) n.set(k, v);
    return n;
  }, { replace: true });

  const saved = useFetch(`/saved?sort=${sort}`);
  const folderData = useFetch('/folders');
  const folders = folderData.data?.folders || [];
  const items = saved.data?.items;
  const toast = useToast();

  const [clustering, setClustering] = useState(false);
  const [prompt, setPrompt] = useState(null); // { mode: 'create' | 'rename', folder?, item? }
  const [confirm, setConfirm] = useState(null);

  const setItems = (fn) => saved.setData((d) => ({ ...d, items: fn(d.items) }));

  async function move(item, folderId, folderName) {
    if (item.folder === folderId) return;
    const before = item.folder;
    setItems((list) => list.map((i) => (i.post._id === item.post._id ? { ...i, folder: folderId } : i)));
    try {
      await api.put(`/saved/${item.post._id}`, { folderId });
      const name = folderId ? (folderName || folders.find((f) => f._id === folderId)?.name || 'folder') : 'Unfiled';
      toast(`Moved to ${name}`);
    } catch (err) {
      setItems((list) => list.map((i) => (i.post._id === item.post._id ? { ...i, folder: before } : i)));
      toast(errorMessage(err), { tone: 'error' });
    }
  }

  async function unsave(item) {
    setItems((list) => list.filter((i) => i.post._id !== item.post._id));
    try {
      await api.delete(`/saved/${item.post._id}`);
      patchPost(item.post._id, { saved: false });
      toast('Removed from saved', {
        action: {
          label: 'Undo',
          onClick: async () => {
            try {
              await api.post('/saved', { postId: item.post._id });
              if (item.folder) await api.put(`/saved/${item.post._id}`, { folderId: item.folder });
              patchPost(item.post._id, { saved: true });
              saved.reload();
            } catch (err) { toast(errorMessage(err), { tone: 'error' }); }
          },
        },
      });
    } catch (err) {
      saved.reload();
      toast(errorMessage(err), { tone: 'error' });
    }
  }

  async function cluster() {
    setClustering(true);
    try {
      const { data } = await api.post('/saved/cluster');
      const byPost = new Map();
      for (const c of data.clusters) for (const id of c.postIds) byPost.set(id, c);
      setItems((list) => list.map((i) => {
        const c = byPost.get(i.post._id);
        return c ? { ...i, clusterId: c.id, clusterTerms: c.terms } : i;
      }));
      setParam('view', 'topics');
      toast(`Grouped into ${data.clusters.length} topics`);
    } catch (err) {
      toast(errorMessage(err), { tone: 'error' });
    } finally {
      setClustering(false);
    }
  }

  async function deleteFolder(folder) {
    setConfirm(null);
    try {
      await api.delete(`/folders/${folder._id}`);
      folderData.setData((d) => ({ ...d, folders: d.folders.filter((f) => f._id !== folder._id) }));
      setItems((list) => list.map((i) => (i.folder === folder._id ? { ...i, folder: null } : i)));
      if (selected === folder._id) setParam('folder', 'none');
      toast(`Deleted "${folder.name}"`);
    } catch (err) {
      toast(errorMessage(err), { tone: 'error' });
    }
  }

  const rowProps = { folders, onMove: move, onUnsave: unsave, onNewFolder: (item) => setPrompt({ mode: 'create', item }) };

  let body;
  if (saved.error && !items) body = <ErrorBox message={saved.error} onRetry={saved.reload} />;
  else if (!items) body = <div className="card saved-list">{Array.from({ length: 6 }, (_, i) => <RowSkeleton key={i} />)}</div>;
  else if (!items.length) {
    body = (
      <div className="card">
        <EmptyState icon="bookmark" title="Nothing saved yet" text="Tap Save on any post to keep it here. Then let us sort them into topics for you.">
          <ButtonLink to="/" variant="primary" icon="home">Browse posts</ButtonLink>
        </EmptyState>
      </div>
    );
  } else if (view === 'topics') body = <ClusterView items={items} rowProps={rowProps} onCluster={cluster} clustering={clustering} />;
  else if (view === 'folders') {
    body = (
      <FoldersView
        items={items}
        folders={folders}
        selected={selected}
        onSelect={(id) => setParam('folder', id)}
        rowProps={rowProps}
        onCreate={() => setPrompt({ mode: 'create' })}
        onRename={(folder) => setPrompt({ mode: 'rename', folder })}
        onDelete={(folder) => setConfirm(folder)}
      />
    );
  } else body = <div className="card saved-list">{items.map((item) => <SavedRow key={item.post._id} item={item} {...rowProps} />)}</div>;

  return (
    <Page className="page" >
      <div style={{ maxWidth: 980, margin: '0 auto' }}>
        <div className="section-head" style={{ marginBottom: 6 }}>
          <div>
            <h1 className="page-title">Saved</h1>
            <p className="page-sub">{items ? `${items.length} post${items.length === 1 ? '' : 's'} · sort, file into folders, or group by topic` : 'Loading your saved posts…'}</p>
          </div>
        </div>
        <div className="saved-toolbar">
          <SegmentedControl id="saved-view" label="View" options={VIEWS} value={view} onChange={(v) => setParam('view', v)} />
          <span className="spacer" />
          <Menu
            label="Sort"
            renderTrigger={(props) => (
              <Button variant="secondary" size="sm" icon="chart" {...props}>{SORTS[sort]}</Button>
            )}
          >
            <MenuLabel>Sort by</MenuLabel>
            {Object.entries(SORTS).map(([k, label]) => (
              <MenuItem key={k} checked={k === sort} onSelect={() => setParam('sort', k)}>{label}</MenuItem>
            ))}
          </Menu>
        </div>
        <LayoutGroup>{body}</LayoutGroup>
      </div>

      <FolderPrompt
        prompt={prompt}
        onClose={() => setPrompt(null)}
        onDone={(folder, mode, item) => {
          folderData.setData((d) => {
            const list = d?.folders || [];
            return { ...d, folders: mode === 'create' ? [...list, folder] : list.map((f) => (f._id === folder._id ? { ...f, name: folder.name } : f)) };
          });
          if (item) move(item, folder._id, folder.name);
          else if (mode === 'create') setParamsAll({ view: 'folders', folder: folder._id });
        }}
      />

      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="Delete folder?" size="sm">
        <p className="lead">"{confirm?.name}" will be deleted. Its posts stay saved and move to Unfiled.</p>
        <div className="sheet-footer">
          <Button variant="secondary" onClick={() => setConfirm(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => deleteFolder(confirm)} data-autofocus>Delete</Button>
        </div>
      </Sheet>
    </Page>
  );
}

function FolderPrompt({ prompt, onClose, onDone }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastPrompt, setLastPrompt] = useState(null);
  if (prompt !== lastPrompt) { setLastPrompt(prompt); setName(prompt?.folder?.name || ''); setError(''); }
  const renaming = prompt?.mode === 'rename';

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) { setError('Give the folder a name.'); return; }
    setBusy(true);
    try {
      const { data } = renaming
        ? await api.put(`/folders/${prompt.folder._id}`, { name })
        : await api.post('/folders', { name });
      onDone(data.folder, prompt.mode, prompt.item);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={!!prompt} onClose={onClose} title={renaming ? 'Rename folder' : 'New folder'} size="sm">
      <form className="form" onSubmit={submit} noValidate>
        <div className="field" data-invalid={!!error}>
          <input id="folder-name" placeholder=" " maxLength={40} value={name} onChange={(e) => { setName(e.target.value); setError(''); }} />
          <label htmlFor="folder-name">Folder name</label>
          {error && <div className="field-error">{error}</div>}
        </div>
        <div className="sheet-footer" style={{ marginTop: 6 }}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={busy}>{renaming ? 'Save' : prompt?.item ? 'Create & move' : 'Create'}</Button>
        </div>
      </form>
    </Sheet>
  );
}
