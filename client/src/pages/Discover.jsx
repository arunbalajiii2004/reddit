import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '../components/ui/Icon';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Page, Skeleton, ErrorBox, EmptyState } from '../components/ui/Feedback';
import { JoinButton } from '../components/groups/JoinButton';
import { api, errorMessage } from '../api/axiosInstance';
import { useFetch } from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { compact, softSpring, spring } from '../lib/format';

const slide = {
  enter: (dir) => ({ x: dir * 48, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir * -48, opacity: 0 }),
};

export default function Discover() {
  const { user } = useAuth();
  const quiz = useFetch('/recommendations/quiz');
  const latest = useFetch(user ? '/recommendations/latest' : null);
  const [phase, setPhase] = useState(null); // intro | quiz | loading | results
  const [path, setPath] = useState([]); // [{ q, option }]
  const [dir, setDir] = useState(1);
  const [picked, setPicked] = useState(null);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const timer = useRef();

  // Show the last saved results to returning users; everyone else starts at the intro.
  useEffect(() => {
    if (phase) return;
    if (!user) setPhase('intro');
    else if (latest.data) {
      if (latest.data.latest?.results?.length) { setResults({ results: latest.data.latest.results, basedOn: null, previous: true }); setPhase('results'); }
      else setPhase('intro');
    } else if (latest.error) setPhase('intro');
  }, [phase, user, latest.data, latest.error]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const q = quiz.data;
  const currentId = path.length ? q?.questions[path[path.length - 1].q].options.find((o) => o.id === path[path.length - 1].option)?.next : q?.start;
  const question = currentId ? q?.questions[currentId] : null;

  const start = () => { setPath([]); setDir(1); setPicked(null); setError(''); setPhase('quiz'); };

  async function finish(answers) {
    setPhase('loading');
    setError('');
    const started = Date.now();
    try {
      const { data } = await api.post('/recommendations/groups', { answers });
      // Keep the loading state on screen briefly so it reads as a transition, not a flicker.
      await new Promise((r) => setTimeout(r, Math.max(0, 550 - (Date.now() - started))));
      setResults(data);
      setPhase('results');
    } catch (err) {
      setError(errorMessage(err));
      setPhase('quiz');
    }
  }

  function choose(option) {
    if (picked) return;
    setPicked(option.id);
    timer.current = setTimeout(() => {
      const nextPath = [...path, { q: currentId, option: option.id }];
      setPicked(null);
      setDir(1);
      if (option.next) setPath(nextPath);
      else finish(nextPath.map((s) => s.option));
    }, 260);
  }

  const back = () => { if (picked) return; setDir(-1); setPath((p) => p.slice(0, -1)); };

  if (quiz.error) return <Page className="page discover"><ErrorBox message={quiz.error} onRetry={quiz.reload} /></Page>;

  return (
    <Page className="page discover">
      <AnimatePresence mode="wait" initial={false}>
        {(!phase || !q) && <motion.div key="wait" exit={{ opacity: 0 }}><DiscoverSkeleton /></motion.div>}

        {phase === 'intro' && q && (
          <motion.div key="intro" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10, transition: { duration: 0.15 } }} transition={softSpring}>
            <div className="hero">
              <motion.div className="hero-icon" initial={{ scale: 0.6, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...spring, delay: 0.05 }}>
                <Icon name="sparkles" size={30} />
              </motion.div>
              <h1>Find communities you'll love</h1>
              <p>Answer {q.steps} quick questions. Each answer shapes the next one, and we match you with communities using what you tell us{user ? ' and the posts you save' : ''}.</p>
              <div className="hero-actions">
                <Button size="lg" icon="sparkles" onClick={start} data-autofocus>Start the quiz</Button>
              </div>
              <div className="hero-steps">
                <span><Icon name="clock" size={16} />Under a minute</span>
                <span><Icon name="target" size={16} />Personal matches</span>
                <span><Icon name="info" size={16} />See why each one matched</span>
              </div>
            </div>
          </motion.div>
        )}

        {phase === 'quiz' && question && (
          <motion.div key="quiz" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10, transition: { duration: 0.15 } }} transition={softSpring}>
            <div className="card quiz-card">
              <div className="quiz-top">
                <div className="quiz-progress" role="progressbar" aria-valuemin={0} aria-valuemax={q.steps} aria-valuenow={path.length}>
                  <motion.div className="quiz-progress-fill" initial={false} animate={{ scaleX: (path.length + (picked ? 1 : 0)) / q.steps }} transition={softSpring} />
                </div>
                <span className="quiz-step">{path.length + 1} of {q.steps}</span>
              </div>
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <motion.div
                  key={currentId}
                  custom={dir}
                  variants={slide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ x: { type: 'spring', stiffness: 420, damping: 38 }, opacity: { duration: 0.16 } }}
                >
                  <div className="quiz-question">
                    <h2>{question.title}</h2>
                    <p>{question.subtitle}</p>
                  </div>
                  <div className="quiz-options">
                    {question.options.map((o, i) => (
                      <motion.button
                        key={o.id}
                        type="button"
                        className="quiz-option"
                        aria-pressed={picked === o.id}
                        onClick={() => choose(o)}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...spring, delay: 0.03 * i }}
                        whileTap={{ scale: 0.97 }}
                      >
                        <span className="quiz-option-icon"><Icon name={o.icon} size={22} /></span>
                        <span style={{ minWidth: 0 }}>
                          <span className="quiz-option-label">{o.label}</span>
                          <span className="quiz-option-hint">{o.hint}</span>
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
              {error && <div style={{ marginTop: 18 }}><ErrorBox message={error} onRetry={() => finish(path.map((s) => s.option))} /></div>}
              <div className="quiz-nav">
                {path.length ? <Button variant="ghost" icon="arrowLeft" onClick={back}>Back</Button> : <span />}
                <span className="muted" style={{ fontSize: 13 }}>Tap an answer to continue</span>
              </div>
            </div>
          </motion.div>
        )}

        {phase === 'loading' && (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
            <div className="results-head">
              <div>
                <h2>Finding your communities…</h2>
                <p className="page-sub">Comparing your answers with every community</p>
              </div>
            </div>
            <div className="results-list">{[0, 1, 2].map((i) => <ResultSkeleton key={i} />)}</div>
          </motion.div>
        )}

        {phase === 'results' && results && (
          <motion.div key="results" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={softSpring}>
            <Results data={results} onRetake={start} />
          </motion.div>
        )}
      </AnimatePresence>
    </Page>
  );
}

function Results({ data, onRetake }) {
  const { results, basedOn, previous } = data;
  const best = results[0]?.score || 1;
  return (
    <>
      <div className="results-head">
        <div>
          <h2>{previous ? 'Your last matches' : 'Your top matches'}</h2>
          <p className="page-sub">
            {basedOn
              ? `Based on your ${basedOn.answers} answers${basedOn.posts ? ` and ${basedOn.posts} posts you saved or upvoted` : ''}.`
              : 'From the last time you took the quiz.'}
          </p>
        </div>
        <Button variant="secondary" icon="refresh" onClick={onRetake}>Retake quiz</Button>
      </div>
      {results.length ? (
        <div className="results-list">
          {results.map((r, i) => <ResultCard key={r.group._id} r={r} rank={i + 1} strength={r.score / best} index={i} />)}
        </div>
      ) : (
        <div className="card">
          <EmptyState icon="compass" title="You've joined them all" text="Every community that matches your answers is already in your list. Try different answers.">
            <Button onClick={onRetake} icon="refresh">Retake quiz</Button>
          </EmptyState>
        </div>
      )}
    </>
  );
}

function ResultCard({ r, rank, strength, index }) {
  const [members, setMembers] = useState(r.group.memberCount);
  const g = r.group;
  return (
    <motion.article
      className="card result-card"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...softSpring, delay: 0.06 * index }}
    >
      <div className="result-inner">
        <div style={{ position: 'relative' }}>
          <Avatar name={g.name} color={g.color} size={52} square />
          <span className="rank-badge">{rank}</span>
        </div>
        <div style={{ minWidth: 0 }}>
          <Link to={`/r/${g.name}`} className="result-name">r/{g.name}</Link>
          <div className="result-sub">{g.title} · {compact(members)} members</div>
        </div>
        <div className="join-slot"><JoinButton group={g} size="md" onCount={setMembers} /></div>
      </div>
      <p className="result-desc">{g.description}</p>
      {r.terms?.length > 0 && (
        <div className="chip-row" aria-label="Why it matched">
          <span className="chip" style={{ background: 'transparent', paddingLeft: 0 }}>Matched on</span>
          {r.terms.map((t) => <span key={t} className="chip chip-accent">{t}</span>)}
        </div>
      )}
      <div className="match" title="Match strength compared with your best match">
        <div className="match-bar">
          <motion.div className="match-fill" initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0.06, strength) }} transition={{ ...softSpring, delay: 0.15 + 0.06 * index }} />
        </div>
        <span className="match-label">{Math.round(strength * 100)}% match strength</span>
      </div>
    </motion.article>
  );
}

function ResultSkeleton() {
  return (
    <div className="card result-card" aria-hidden="true">
      <div className="result-inner">
        <Skeleton w={52} h={52} r={16} />
        <div><Skeleton w="45%" h={15} style={{ marginBottom: 8 }} /><Skeleton w="30%" h={11} /></div>
        <Skeleton w={96} h={40} r={20} />
      </div>
      <Skeleton h={12} w="90%" style={{ margin: '14px 0 8px' }} />
      <Skeleton h={12} w="60%" />
    </div>
  );
}

function DiscoverSkeleton() {
  return (
    <div className="hero" aria-hidden="true">
      <Skeleton w={64} h={64} r={20} style={{ margin: '0 auto 18px' }} />
      <Skeleton w="60%" h={36} r={10} style={{ margin: '0 auto 14px' }} />
      <Skeleton w="72%" h={14} style={{ margin: '0 auto 8px' }} />
      <Skeleton w="50%" h={14} style={{ margin: '0 auto' }} />
    </div>
  );
}
