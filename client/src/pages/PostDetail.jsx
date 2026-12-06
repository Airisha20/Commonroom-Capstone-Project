import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PostCard from '../components/PostCard';
import CommentSection from '../components/CommentSection';
import { ErrorBox, Spinner } from '../components/ui';
import api, { errMsg } from '../services/api';

export default function PostDetail() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setPost(null); setError('');
    api.get(`/posts/${id}`).then((r) => setPost(r.data.post)).catch((e) => setError(e.response?.status === 404 ? 'This post was removed or never existed.' : errMsg(e)));
  }, [id]);

  if (error) return <div><ErrorBox message={error} /><Link to="/home" className="btn-ghost mt-3">Back to home</Link></div>;
  if (!post) return <Spinner />;
  return (
    <div>
      <PostCard post={post} detail onChange={setPost} />
      <CommentSection postId={id} onCount={(n) => setPost((p) => (p ? { ...p, commentCount: n } : p))} />
    </div>
  );
}
