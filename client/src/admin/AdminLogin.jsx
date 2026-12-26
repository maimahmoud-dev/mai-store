import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, setToken } from '../lib/api';
import { ErrorNote } from '../components/ui';

const DEMO_EMAIL = 'demo@maistore.dev';
const DEMO_PASSWORD = 'demo1234';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoNote, setDemoNote] = useState(false);

  const fillDemo = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError('');
    setDemoNote(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.login(email, password);
      setToken(data.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-ink px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center text-cream">
          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-cream font-display text-xl font-extrabold text-ink">م</span>
          <h1 className="font-display text-2xl font-extrabold">لوحة تحكم مي ستور</h1>
          <p className="mt-1 text-sm text-cream/50">سجل الدخول لإدارة المنتجات والطلبات والشحن</p>
        </div>
        <form onSubmit={submit} className="card space-y-4 p-6">
          <ErrorNote message={error} />
          <div>
            <label className="label" htmlFor="email">الإيميل</label>
            <input id="email" className="field" value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </div>
          <div>
            <label className="label" htmlFor="password">كلمة المرور</label>
            <input id="password" className="field" value={password} onChange={(event) => setPassword(event.target.value)} type="password" required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">{loading ? 'جاري الدخول...' : 'دخول'}</button>
          <button type="button" onClick={fillDemo} className="btn-outline w-full py-3">دخول بحساب تجريبي (عرض فقط)</button>
          {demoNote && (
            <div className="rounded-xl border border-forest/20 bg-sand/60 px-4 py-3 text-xs leading-relaxed text-ink/70">
              <p className="mb-1 font-semibold text-ink">ده حساب تجريبي للعرض فقط</p>
              <p>الإيميل <span dir="ltr" className="font-semibold">demo@maistore.dev</span> وكلمة المرور <span dir="ltr" className="font-semibold">demo1234</span> اتملوا فوق لوحدهم.</p>
              <p className="mt-1">الجلسة دي للقراءة بس: تقدر تتفرج على الطلبات والمنتجات من غير ما تعدّل أو تمسح أي حاجة.</p>
            </div>
          )}
          <Link to="/" className="block text-center text-xs font-semibold text-ink/45 hover:text-ink">رجوع للمتجر</Link>
        </form>
      </div>
    </div>
  );
}
