import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../lib/api';
import { ErrorNote, Spinner } from '../components/ui';

export default function AdminCategories() {
  const { canEdit = true } = useOutletContext() || {};
  const [categories, setCategories] = useState(null);
  const [form, setForm] = useState({ name: '', tagline: '', sort_order: 0 });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.adminCategories().then((data) => setCategories(data.categories)).catch((err) => setError(err.message));

  useEffect(() => { load(); }, []);

  const create = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await api.createCategory(form);
      setForm({ name: '', tagline: '', sort_order: 0 });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const saveEdit = async () => {
    setError('');
    try {
      await api.updateCategory(editing.id, editing);
      setEditing(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (category) => {
    if (!window.confirm(`حذف قسم «${category.name}»؟`)) return;
    setError('');
    try {
      await api.deleteCategory(category.id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!categories) return <Spinner />;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold">الأقسام</h1>
        <p className="mt-1 text-sm text-ink/55">الأقسام بتظهر في الصفحة الرئيسية وفي فلتر المتجر.</p>
      </div>
      <ErrorNote message={error} />

      <form onSubmit={create} className="card grid gap-3 p-5 sm:grid-cols-[1fr_1.4fr_100px_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="cat-name">اسم القسم</label>
          <input id="cat-name" className="field" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
        </div>
        <div>
          <label className="label" htmlFor="cat-tagline">وصف قصير</label>
          <input id="cat-tagline" className="field" value={form.tagline} onChange={(event) => setForm({ ...form, tagline: event.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="cat-sort">الترتيب</label>
          <input id="cat-sort" className="field" type="number" value={form.sort_order} onChange={(event) => setForm({ ...form, sort_order: Number(event.target.value) })} />
        </div>
        <button type="submit" disabled={!canEdit} className="btn-primary h-11">إضافة</button>
      </form>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-sand/40">
            <tr>
              <th className="table-th">القسم</th>
              <th className="table-th hidden sm:table-cell">الوصف</th>
              <th className="table-th">المنتجات</th>
              <th className="table-th">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {categories.map((category) => (
              <tr key={category.id}>
                <td className="table-td hidden sm:table-cell">
                  {editing?.id === category.id ? (
                    <input className="field py-1.5" value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
                  ) : (
                    <span className="font-semibold text-ink">{category.name}</span>
                  )}
                </td>
                <td className="table-td hidden sm:table-cell">
                  {editing?.id === category.id ? (
                    <input className="field py-1.5" value={editing.tagline || ''} onChange={(event) => setEditing({ ...editing, tagline: event.target.value })} />
                  ) : (
                    <span className="text-ink/55">{category.tagline || '—'}</span>
                  )}
                </td>
                <td className="table-td text-ink/60">{category.product_count}</td>
                <td className="table-td">
                  <div className="flex items-center gap-3 text-xs font-bold">
                    {editing?.id === category.id ? (
                      <>
                        <button type="button" onClick={saveEdit} className="text-forest hover:underline">حفظ</button>
                        <button type="button" onClick={() => setEditing(null)} className="text-ink/45 hover:underline">إلغاء</button>
                      </>
                    ) : (
                      <>
                        {canEdit && (
                          <>
                            <button type="button" onClick={() => setEditing({ ...category })} className="text-forest hover:underline">تعديل</button>
                            <button type="button" onClick={() => remove(category)} className="text-rose-600 hover:underline">حذف</button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
