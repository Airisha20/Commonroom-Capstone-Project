import { useState } from 'react';
import api, { errMsg } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function FollowButton({ username, isFollowing, onChange }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const click = async () => {
    setBusy(true);
    try {
      const { data } = await (isFollowing ? api.delete(`/users/${username}/follow`) : api.post(`/users/${username}/follow`));
      onChange(data.isFollowing, data.followers);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return <button onClick={click} disabled={busy} className={isFollowing ? 'btn-ghost' : 'btn-primary'}>{isFollowing ? 'Following' : 'Follow'}</button>;
}
