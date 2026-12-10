import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { Avatar } from '../ui/Avatar';
import { ButtonLink } from '../ui/Button';
import { Skeleton } from '../ui/Feedback';
import { JoinButton } from './JoinButton';
import { useFetch } from '../../hooks/useFetch';
import { compact } from '../../lib/format';

export function DiscoverPromo({ inline }) {
  if (inline) {
    return (
      <div className="promo-card promo-inline">
        <div className="promo-icon"><Icon name="sparkles" size={20} /></div>
        <div style={{ minWidth: 0 }}>
          <h3>Find your communities</h3>
          <p>4 quick questions, personal matches.</p>
        </div>
        <ButtonLink to="/discover" size="sm">Start</ButtonLink>
      </div>
    );
  }
  return (
    <div className="promo-card">
      <div className="promo-icon"><Icon name="sparkles" size={20} /></div>
      <h3>Find your communities</h3>
      <p>Answer 4 quick questions and we'll match you with communities you'll actually enjoy.</p>
      <ButtonLink to="/discover" size="sm" icon="sparkles">Take the quiz</ButtonLink>
    </div>
  );
}

export function PopularCommunities() {
  const { data } = useFetch('/groups');
  return (
    <div className="card rail-card">
      <div className="rail-title">Popular communities</div>
      <div className="community-list">
        {!data && [0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="community-row"><Skeleton w={34} h={34} r={11} /><div className="names"><Skeleton w="70%" h={12} /></div></div>
        ))}
        {data?.groups.slice(0, 5).map((g) => (
          <div key={g._id} className="community-row">
            <Avatar name={g.name} color={g.color} size={34} square />
            <Link to={`/r/${g.name}`} className="names">
              <b className="truncate">r/{g.name}</b>
              <span>{compact(g.memberCount)} members</span>
            </Link>
            <JoinButton group={g} size="sm" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutCommunity({ group, onCount }) {
  return (
    <div className="card rail-card">
      <div className="about-row">
        <Avatar name={group.name} color={group.color} size={44} square />
        <div style={{ minWidth: 0 }}>
          <Link to={`/r/${group.name}`} style={{ fontWeight: 700 }} className="truncate">r/{group.name}</Link>
          <div className="muted" style={{ fontSize: 13 }}>{group.title}</div>
        </div>
      </div>
      {group.description && <p className="about-desc">{group.description}</p>}
      {group.memberCount != null && (
        <div className="about-stats">
          <div><b>{compact(group.memberCount)}</b><span>Members</span></div>
          {group.tags?.length > 0 && <div><b>{group.tags.length}</b><span>Topics</span></div>}
        </div>
      )}
      <JoinButton group={group} size="md" block onCount={onCount} />
    </div>
  );
}

export function RailFooter() {
  return (
    <div className="footer-links">
      <span>reddit+ student project</span><span>·</span><span>React · Express · MongoDB</span>
    </div>
  );
}
