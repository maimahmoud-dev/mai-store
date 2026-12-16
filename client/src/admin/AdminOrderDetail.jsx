import { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { currency, dateTime, STATUS_LABELS, STATUS_ORDER } from '../lib/format';
import { ErrorNote, Spinner, StatusBadge } from '../components/ui';

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { canEdit = true } = useOutletContext() || {};
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = () => api.adminOrder(id).then(setData).catch((err) => setError(err.message));

  useEffect(() => { load(); }, [id]);

  const changeStatus = async (status) => {
    setBusy(status);
    setError('');
    try {
      await api.setOrderStatus(id, status);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  if (error && !data) return <ErrorNote message={error} />;
  if (!data) return <Spinner />;

  const { order, items } = data;
  const currentIndex = STATUS_ORDER.indexOf(order.status);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/orders" className="text-xs font-bold text-ink/45 hover:text-ink">← كل الطلبات</Link>
          <h1 className="mt-1 font-display text-2xl font-extrabold">{order.order_number}</h1>
          <p className="text-sm text-ink/55">{dateTime(order.created_at)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <ErrorNote message={error} />

      <div className="card p-5">
        <h2 className="mb-3 font-display text-base font-bold">تحديث الحالة</h2>
        <div className="flex flex-wrap gap-2">
          {STATUS_ORDER.map((status) => (
            <button
              key={status}
              type="button"
              disabled={!canEdit || busy === status || order.status === status}
              onClick={() => changeStatus(status)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                order.status === status ? 'bg-forest text-cream' : 'border border-ink/15 bg-white text-ink/65 hover:border-ink/40'
              }`}
            >
              {STATUS_LABELS[status]}
            </button>
          ))}
        </div>
        {order.status !== 'cancelled' && (
          <p className="mt-3 text-[11px] text-ink/45">
            الخطوة الحالية {currentIndex + 1} من {STATUS_ORDER.length - 1}. إلغاء الطلب بيرجّع الكميات للمخزون تلقائياً.
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <h2 className="mb-3 font-display text-base font-bold">المنتجات</h2>
          <ul className="divide-y divide-ink/10">
            {items.map((item) => (
              <li key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-[11px] text-ink/45">{item.qty} × {currency(item.price)}</p>
                </div>
                <span className="font-bold">{currency(item.qty * item.price)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
            <div className="flex justify-between"><span className="text-ink/55">الإجمالي الفرعي</span><span>{currency(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink/55">الشحن</span><span>{order.shipping_fee === 0 ? 'مجاني' : currency(order.shipping_fee)}</span></div>
            <div className="flex justify-between text-base font-bold"><span>الإجمالي</span><span className="text-forest">{currency(order.total)}</span></div>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 font-display text-base font-bold">بيانات العميل</h2>
          <dl className="space-y-2 text-sm">
            <div><dt className="text-[11px] font-semibold text-ink/45">الاسم</dt><dd className="font-semibold">{order.customer_name}</dd></div>
            <div><dt className="text-[11px] font-semibold text-ink/45">الموبايل</dt><dd className="font-semibold" dir="ltr">{order.phone}</dd></div>
            <div><dt className="text-[11px] font-semibold text-ink/45">المحافظة</dt><dd>{order.governorate}</dd></div>
            <div><dt className="text-[11px] font-semibold text-ink/45">العنوان</dt><dd className="leading-relaxed text-ink/70">{order.address}</dd></div>
            {order.notes ? <div><dt className="text-[11px] font-semibold text-ink/45">ملاحظات</dt><dd className="text-ink/70">{order.notes}</dd></div> : null}
            <div><dt className="text-[11px] font-semibold text-ink/45">آخر تحديث</dt><dd className="text-ink/60">{dateTime(order.updated_at)}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}
