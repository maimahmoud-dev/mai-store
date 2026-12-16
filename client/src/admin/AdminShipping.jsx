import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../lib/api';
import { currency } from '../lib/format';
import { ErrorNote, Spinner } from '../components/ui';

export default function AdminShipping() {
  const { canEdit = true } = useOutletContext() || {};
  const [zones, setZones] = useState(null);
  const [form, setForm] = useState({ governorate: '', fee: 65, free_over: '', eta_days: '2-4' });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.adminZones().then((data) => setZones(data.zones)).catch((err) => setError(err.message));

  useEffect(() => { load(); }, []);

  const create = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await api.createZone({ ...form, fee: Number(form.fee), free_over: form.free_over ? Number(form.free_over) : null });
      setForm({ governorate: '', fee: 65, free_over: '', eta_days: '2-4' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const saveEdit = async () => {
    setError('');
    try {
      await api.updateZone(editing.id, {
        ...editing,
        fee: Number(editing.fee),
        free_over: editing.free_over ? Number(editing.free_over) : null
      });
      setEditing(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (zone) => {
    if (!window.confirm(`حذف شحن «${zone.governorate}»؟`)) return;
    setError('');
    try {
      await api.deleteZone(zone.id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!zones) return <Spinner />;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold">الشحن</h1>
        <p className="mt-1 text-sm text-ink/55">حدد سعر الشحن لكل محافظة وحد الشحن المجاني.</p>
      </div>
      <ErrorNote message={error} />

      <form onSubmit={create} className="card grid gap-3 p-5 sm:grid-cols-[1.2fr_90px_110px_100px_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="zone-gov">المحافظة</label>
          <input id="zone-gov" className="field" value={form.governorate} onChange={(event) => setForm({ ...form, governorate: event.target.value })} required />
        </div>
        <div>
          <label className="label" htmlFor="zone-fee">السعر</label>
          <input id="zone-fee" className="field" type="number" min="0" value={form.fee} onChange={(event) => setForm({ ...form, fee: event.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="zone-free">مجاني فوق</label>
          <input id="zone-free" className="field" type="number" min="0" value={form.free_over} onChange={(event) => setForm({ ...form, free_over: event.target.value })} placeholder="اختياري" />
        </div>
        <div>
          <label className="label" htmlFor="zone-eta">أيام التسليم</label>
          <input id="zone-eta" className="field" value={form.eta_days} onChange={(event) => setForm({ ...form, eta_days: event.target.value })} />
        </div>
        <button type="submit" disabled={!canEdit} className="btn-primary h-11">إضافة</button>
      </form>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-sand/40">
            <tr>
              <th className="table-th">المحافظة</th>
              <th className="table-th">سعر الشحن</th>
              <th className="table-th hidden sm:table-cell">مجاني فوق</th>
              <th className="table-th">أيام التسليم</th>
              <th className="table-th">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {zones.map((zone) => (
              <tr key={zone.id}>
                <td className="table-td font-semibold text-ink">
                  {editing?.id === zone.id ? (
                    <input className="field py-1.5" value={editing.governorate} onChange={(event) => setEditing({ ...editing, governorate: event.target.value })} />
                  ) : zone.governorate}
                </td>
                <td className="table-td">
                  {editing?.id === zone.id ? (
                    <input className="field w-24 py-1.5" type="number" value={editing.fee} onChange={(event) => setEditing({ ...editing, fee: event.target.value })} />
                  ) : currency(zone.fee)}
                </td>
                <td className="table-td hidden text-ink/60 sm:table-cell">
                  {editing?.id === zone.id ? (
                    <input className="field w-28 py-1.5" type="number" value={editing.free_over || ''} onChange={(event) => setEditing({ ...editing, free_over: event.target.value })} />
                  ) : zone.free_over ? currency(zone.free_over) : '—'}
                </td>
                <td className="table-td hidden text-ink/60 sm:table-cell">
                  {editing?.id === zone.id ? (
                    <input className="field w-24 py-1.5" value={editing.eta_days || ''} onChange={(event) => setEditing({ ...editing, eta_days: event.target.value })} />
                  ) : `${zone.eta_days} أيام`}
                </td>
                <td className="table-td">
                  <div className="flex items-center gap-3 text-xs font-bold">
                    {editing?.id === zone.id ? (
                      <>
                        <button type="button" onClick={saveEdit} className="text-forest hover:underline">حفظ</button>
                        <button type="button" onClick={() => setEditing(null)} className="text-ink/45 hover:underline">إلغاء</button>
                      </>
                    ) : (
                      <>
                        {canEdit && (
                          <>
                            <button type="button" onClick={() => setEditing({ ...zone })} className="text-forest hover:underline">تعديل</button>
                            <button type="button" onClick={() => remove(zone)} className="text-rose-600 hover:underline">حذف</button>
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
