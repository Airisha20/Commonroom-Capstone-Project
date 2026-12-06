import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';

// Loads a paginated endpoint and supports "load more". Re-fetches when url/params change.
export default function usePaged(url, params = {}, enabled = true) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const key = JSON.stringify([url, params]);

  const load = useCallback(async (p) => {
    setLoading(true); setError('');
    try {
      const { data } = await api.get(url, { params: { ...params, page: p } });
      setItems((prev) => (p === 1 ? data.items : [...prev, ...data.items]));
      setPage(data.page); setPages(data.pages);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => { if (enabled) { setItems([]); load(1); } }, [load, enabled]);
  return { items, setItems, loading, error, hasMore: page < pages, loadMore: () => load(page + 1), reload: () => load(1) };
}
