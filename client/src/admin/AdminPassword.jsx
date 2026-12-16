import { useState } from 'react';
import { api } from '../lib/api';
import { ErrorNote, SectionTitle } from '../components/ui';

export default function AdminPassword() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setDone('');
    if (next.length < 10) {
      setError('كلمة المرور الجديدة لازم تكون 10 حروف أو أكتر');
      return;
    }
    if (next !== confirm) {
      setError('كلمة المرور الجديدة والتأكيد مش متطابقين');
      return;
    }
    setLoading(true);
    try {
      await api.changePassword(current, next);
      setDone('تم تغيير كلمة المرور. استخدمي الكلمة الجديدة في الدخول من المرة الجاية.');
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <SectionTitle eyebrow="الأمان" title="تغيير كلمة المرور" hint="كلمة المرور بتاعت حساب الأدمن بتاع المتجر." />
      <form onSubmit={submit} className="card space-y-4 p-6">
        <ErrorNote message={error} />
        {done && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{done}</div>
        )}
        <div>
          <label className="label" htmlFor="current">كلمة المرور الحالية</label>
          <input id="current" className="field" type="password" value={current} onChange={(event) => setCurrent(event.target.value)} required autoComplete="current-password" />
        </div>
        <div>
          <label className="label" htmlFor="next">كلمة المرور الجديدة</label>
          <input id="next" className="field" type="password" value={next} onChange={(event) => setNext(event.target.value)} required autoComplete="new-password" />
          <p className="mt-1 text-xs text-ink/45">10 حروف على الأقل.</p>
        </div>
        <div>
          <label className="label" htmlFor="confirm">تأكيد كلمة المرور الجديدة</label>
          <input id="confirm" className="field" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required autoComplete="new-password" />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? 'جاري الحفظ...' : 'حفظ كلمة المرور'}
        </button>
      </form>
    </div>
  );
}
