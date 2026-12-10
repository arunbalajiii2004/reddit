import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { TopBar, BrandMark } from './components/layout/TopBar';
import { SideNav } from './components/layout/SideNav';
import { TabBar } from './components/layout/TabBar';
import { CreatePostSheet } from './components/posts/CreatePostSheet';
import { IconButton, ButtonLink } from './components/ui/Button';
import { Page, PostSkeleton, EmptyState } from './components/ui/Feedback';
import { useAuth } from './context/AuthContext';
import { useRequireAuth } from './hooks/useRequireAuth';
import Home from './pages/Home';
import PostPage from './pages/PostPage';
import Discover from './pages/Discover';
import Saved from './pages/Saved';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Community from './pages/Community';

// Logged-out users are sent to /login and come back here afterwards.
function ProtectedRoute({ children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <Page><div className="post-list"><PostSkeleton /><PostSkeleton /></div></Page>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

function NotFound() {
  return (
    <Page className="page page-narrow">
      <div className="card"><EmptyState icon="compass" title="Page not found" text="That page doesn't exist or was moved."><ButtonLink to="/" icon="home">Go home</ButtonLink></EmptyState></div>
    </Page>
  );
}

// New pages start at the top; Back and Forward return to where you were.
const positions = new Map();
function useScrollRestoration() {
  const location = useLocation();
  const navType = useNavigationType();
  const keyRef = useRef(location.key);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const save = () => positions.set(keyRef.current, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, []);

  useLayoutEffect(() => {
    keyRef.current = location.key;
    if (location.hash) return;
    window.scrollTo({ top: navType === 'POP' ? positions.get(location.key) ?? 0 : 0, behavior: 'instant' });
  }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps
}

export default function App() {
  const location = useLocation();
  const { ready } = useAuth();
  const requireAuth = useRequireAuth();
  const [drawer, setDrawer] = useState(false);
  const [compose, setCompose] = useState(false);
  useScrollRestoration();

  useEffect(() => setDrawer(false), [location.pathname]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e) => e.key === 'Escape' && setDrawer(false);
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.documentElement.style.overflow = ''; };
  }, [drawer]);

  const openCompose = () => requireAuth('create a post') && setCompose(true);

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only">Skip to content</a>
      <TopBar onMenu={() => setDrawer(true)} onCompose={openCompose} />
      <div className="shell">
        <aside className="sidenav" aria-label="Sidebar navigation"><SideNav /></aside>
        <main className="main" id="main">
          {ready ? (
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<Home />} />
              <Route path="/post/:id" element={<PostPage />} />
              <Route path="/r/:name" element={<Community />} />
              <Route path="/discover" element={<Discover />} />
              <Route path="/saved" element={<ProtectedRoute><Saved /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/login" element={<Login />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          ) : (
            <Page><div className="post-list"><PostSkeleton /><PostSkeleton /></div></Page>
          )}
        </main>
      </div>
      <TabBar onCompose={openCompose} />

      <AnimatePresence>
        {drawer && [
          <motion.div key="scrim" className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />,
          <motion.aside
            key="drawer"
            className="drawer"
            aria-label="Navigation"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 0.6, right: 0 }}
            onDragEnd={(_e, info) => { if (info.offset.x < -80 || info.velocity.x < -500) setDrawer(false); }}
          >
            <div className="drawer-head">
              <span className="brand"><BrandMark /><span className="brand-text">reddit<span>+</span></span></span>
              <IconButton icon="x" label="Close navigation" onClick={() => setDrawer(false)} />
            </div>
            <SideNav pillPrefix="drawer" />
          </motion.aside>,
        ]}
      </AnimatePresence>

      <CreatePostSheet open={compose} onClose={() => setCompose(false)} />
    </MotionConfig>
  );
}
