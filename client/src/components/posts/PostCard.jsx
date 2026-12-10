import { memo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Avatar } from '../ui/Avatar';
import { Icon } from '../ui/Icon';
import { VoteButtons } from './VoteButtons';
import { SaveButton, ShareButton } from './PostActions';
import { patchPost } from '../../hooks/useFetch';
import { compact, softSpring, timeAgo } from '../../lib/format';

// The whole card opens the post, except clicks on its own links and buttons.
export const PostCard = memo(function PostCard({ post, index = 0 }) {
  const navigate = useNavigate();
  const open = (e) => {
    if (e.target.closest('a, button, .menu')) return;
    if (window.getSelection()?.toString()) return; // let people select text
    navigate(`/post/${post._id}`);
  };

  return (
    <motion.article
      className="card post-card"
      onClick={open}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...softSpring, delay: Math.min(index % 10, 6) * 0.035 }}
    >
      <div className="post-meta">
        <Avatar name={post.group.name} color={post.group.color} size={22} square />
        <Link to={`/r/${post.group.name}`} className="group-link truncate">r/{post.group.name}</Link>
        <span className="dot-sep" />
        <span style={{ whiteSpace: 'nowrap' }}>{timeAgo(post.createdAt)}</span>
        <span className="truncate hide-mobile">· u/{post.author.username}</span>
      </div>
      <Link to={`/post/${post._id}`} className="post-title">{post.title}</Link>
      {post.body && <p className="post-body">{post.body}</p>}
      <div className="post-actions">
        <VoteButtons
          endpoint={`/posts/${post._id}/vote`}
          score={post.score}
          myVote={post.myVote}
          onChange={({ score, vote }) => patchPost(post._id, { score, myVote: vote })}
        />
        <Link to={`/post/${post._id}#comments`} className="action">
          <Icon name="message" size={18} />
          <span>{compact(post.commentCount)}</span>
        </Link>
        <SaveButton postId={post._id} saved={post.saved} />
        <ShareButton postId={post._id} title={post.title} />
      </div>
    </motion.article>
  );
});
