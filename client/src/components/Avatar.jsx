import { media } from '../services/api';

const TINTS = ['#14746f', '#b4532a', '#4c5fd5', '#8a3fa0', '#2e7d32', '#c2185b', '#00838f'];

export default function Avatar({ user, size = 40 }) {
  const style = { width: size, height: size, fontSize: size * 0.4 };
  if (user?.avatarUrl) return <img src={media(user.avatarUrl)} alt="" style={style} className="shrink-0 rounded-full object-cover" />;
  const seed = (user?.username || '?').charCodeAt(0) + (user?.username || '').length;
  return (
    <span style={{ ...style, background: TINTS[seed % TINTS.length] }} className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white" aria-hidden="true">
      {(user?.name || '?').trim().charAt(0).toUpperCase()}
    </span>
  );
}
