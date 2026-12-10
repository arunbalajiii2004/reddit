export function Avatar({ name = '?', color = '#8e8e93', size = 32, square = false, className = '' }) {
  return (
    <span
      className={`avatar ${square ? 'square' : ''} ${className}`}
      style={{ width: size, height: size, backgroundColor: color, fontSize: Math.round(size * 0.42) }}
      aria-hidden="true"
    >
      {name.replace(/[^a-z0-9]/gi, '').charAt(0) || '?'}
    </span>
  );
}
