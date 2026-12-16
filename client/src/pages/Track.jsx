import { useState } from 'react';
import { api } from '../lib/api';
import { currency, dateTime, STATUS_LABELS, STATUS_ORDER } from '../lib/format';
import { ErrorNote, StatusBadge } from '../components/ui';

const steps = ['pending', 'confirmed', 'preparing', 'shipped', 'delivered'];

export default function Track() {
  const [form, setForm] = useState({ number: '', phone: '' });
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setData(null);
    setLoading(true);
    try {
      const result = await api.trackOrder(form.number.trim(), form.phone.trim());
      setData(result);
      sessionStorage.setItem(`order_phone_${result.order.order_number}`, form.phone.trim());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const currentIndex = data ? steps.indexOf(data.order.status) : -1;

  return (
    <div className="container-x py-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="font-display text-3xl font-extrabold">تتبع طلبك</h1>
        <p className="mt-1 text-sm text-ink/55">ادخل رقم الطلب ورقم الموبايل اللي استخدمتهم في الطلب.</p>

        <form onSubmit={submit} className="card mt-6 grid gap-4 p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="number">رقم الطلب</label>
            <input id="number" className="field" placeholder="NR-261216-1234" value={form.number} onChange={(event) => setForm({ ...form, number: event.target.value })} required />
          </div>
          <div>
            <label className="label" htmlFor="phone">رقم الموبايل</label>
            <input id="phone" className="field" placeholder="01xxxxxxxxx" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary h-11">{loading ? '...' : 'اعرض'}</button>
        </form>

        <div className="mt-4"><ErrorNote message={error} /></div>

        {data && (
          <div className="card mt-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-ink/45">طلب رقم</p>
                <p className="font-display text-lg font-extrabold">{data.order.order_number}</p>
              </div>
              <StatusBadge status={data.order.status} />
            </div>

            {data.order.status === 'cancelled' ? (
              <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">الطلب ده اتلغى. لو محتاج مساعدة كلمنا.</p>
            ) : (
              <ol className="mt-6 space-y-4">
                {steps.map((step, index) => {
                  const done = index <= currentIndex;
                  return (
                    <li key={step} className="flex items-start gap-3">
                      <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${done ? 'bg-forest text-cream' : 'bg-sand text-ink/40'}`}>
                        {done ? '✓' : index + 1}
                      </span>
                      <div>
                        <p className={`text-sm font-bold ${done ? 'text-ink' : 'text-ink/40'}`}>{STATUS_LABELS[step]}</p>
                        {index === currentIndex && <p className="text-xs text-forest">الحالة الحالية</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="mt-6 border-t border-ink/10 pt-4">
              <ul className="space-y-2 text-sm">
                {data.items.map((item, index) => (
                  <li key={index} className="flex justify-between"><span>{item.name} × {item.qty}</span><span className="font-semibold">{currency(item.price * item.qty)}</span></li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between border-t border-ink/10 pt-3 text-sm font-bold">
                <span>الإجمالي</span>
                <span className="text-forest">{currency(data.order.total)}</span>
              </div>
              <p className="mt-3 text-xs text-ink/45">آخر تحديث: {dateTime(data.order.updated_at)}</p>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-ink/40">
          نسيت رقم الطلب؟ أي طلب بتعمله بيظهر في لوحة التحكم تحت «الطلبات».
        </p>
      </div>
    </div>
  );
}
