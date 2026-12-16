import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { ErrorNote, SectionTitle, Spinner } from '../components/ui';

const EMPTY = { name: '', email: '', password: '' };

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () =>
    api.adminUsers()
      .then((data) => setUsers(data.users || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setDone('');
    setSaving(true);
    try {
      await api.createUser(form);
      setForm(EMPTY);
      setDone('تمت إضافة المستخدم.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (user) => {
    setError('');
    setDone('');
    try {
      await api.setUserActive(user.id, !user.active);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (user) => {
    if (!window.confirm(`متأكدة إنك عايزة تشيلي ${user.email}؟`)) return;
    setError('');
    setDone('');
    try {
      await api.deleteUser(user.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <SectionTitle eyebrow="الصلاحيات" title="المستخدمين" hint="كل مستخدم بيدخل بإيميله وكلمة المرور بتاعته، ويشوف نفس لوحة التحكم." />
      <ErrorNote message={error} />
      {done && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{done}</div>}

      <form onSubmit={submit} className="card mb-6 space-y-4 p-6">
        <p className="font-display text-lg font-bold">إضافة مستخدم</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">الاسم</label>
            <input id="name" className="field" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="email">الإيميل</label>
            <input id="email" className="field" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="password">كلمة المرور</label>
          <input id="password" className="field" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required autoComplete="new-password" />
          <p className="mt-1 text-xs text-ink/45">10 حروف على الأقل. مش هتظهر تاني بعد الحفظ.</p>
        </div>
        <button type="submit" disabled={saving} className="btn-primary w-full py-3 sm:w-auto sm:px-8">
          {saving ? 'جاري الإضافة...' : 'إضافة المستخدم'}
        </button>
      </form>

      {loading ? (
        <Spinner />
      ) : (
        <div className="card divide-y divide-ink/5">
          {users.map((user) => (
            <div key={user.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.name}</p>
                <p className="truncate text-xs text-ink/50">{user.email}</p>
              </div>
              <div className="flex items-center gap-2">
                {user.role === 'owner' && (
                  <span className="rounded-full bg-forest/10 px-2.5 py-1 text-[11px] font-bold text-forest">صاحب المتجر</span>
                )}
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${user.active ? 'bg-emerald-50 text-emerald-700' : 'bg-ink/5 text-ink/45'}`}>
                  {user.active ? 'نشط' : 'موقوف'}
                </span>
                {user.role !== 'owner' && (
                  <>
                    <button type="button" onClick={() => toggle(user)} className="rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-semibold text-ink/70 hover:bg-ink/5">
                      {user.active ? 'إيقاف' : 'تفعيل'}
                    </button>
                    <button type="button" onClick={() => remove(user)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                      حذف
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
