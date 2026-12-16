import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setToken } from '../lib/api';
import { Spinner } from '../components/ui';

// Portfolio entry: opens the admin in a read-only session, no credentials.
export default function AdminDemo() {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api.demoLogin()
      .then((data) => {
        if (!alive) return;
        setToken(data.token);
        navigate('/admin/orders', { replace: true });
      })
      .catch((err) => {
        if (alive) setError(err.message);
      });
    return () => { alive = false; };
  }, [navigate]);

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center bg-ink px-6 text-center">
        <div className="max-w-sm">
          <p className="mb-3 font-display text-lg font-bold text-cream">نسخة العرض مش متاحة دلوقتي</p>
          <p className="text-sm text-cream/60">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen place-items-center">
      <Spinner label="بنجهز نسخة العرض..." />
    </div>
  );
}
