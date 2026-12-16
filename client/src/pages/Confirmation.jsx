import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { currency, dateTime } from '../lib/format';
import { StatusBadge } from '../components/ui';

export default function Confirmation() {
  const { number } = useParams();
  const location = useLocation();
  const initial = location.state;
  const [data, setData] = useState(initial || null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initial) return;
    const phone = sessionStorage.getItem(`order_phone_${number}`) || '';
    if (!phone) {
      setError('عشان تشوف تفاصيل الطلب، استخدم صفحة تتبع الطلب برقم الطلب والموبايل.');
      return;
    }
    api.trackOrder(number, phone).then(setData).catch((err) => setError(err.message));
  }, [initial, number]);

  if (error) {
    return (
      <div className="container-x py-16">
        <div className="card mx-auto max-w-lg p-8 text-center">
          <p className="font-display text-xl font-bold">{error}</p>
          <Link to="/track" className="btn-primary mt-5">تتبع طلب</Link>
        </div>
      </div>
    );
  }

  if (!data) return null;
  const { order, items } = data;

  return (
    <div className="container-x py-12">
      <div className="mx-auto max-w-2xl">
        <div className="card p-8 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-2xl text-emerald-600">✓</div>
          <h1 className="font-display text-2xl font-extrabold">تم استلام طلبك</h1>
          <p className="mt-2 text-sm text-ink/60">هنتواصل معاك على {order.phone} لتأكيد الطلب قبل الشحن.</p>
          <div className="mt-6 inline-flex flex-col items-center rounded-2xl border border-dashed border-ink/20 bg-sand/40 px-8 py-4">
            <span className="text-[11px] font-bold uppercase tracking-widest text-ink/45">رقم الطلب</span>
            <span className="font-display text-xl font-extrabold tracking-wider">{order.order_number}</span>
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-ink/50">
            <StatusBadge status={order.status} />
            <span>{dateTime(order.created_at)}</span>
          </div>
        </div>

        <div className="card mt-6 p-6">
          <h2 className="mb-4 font-display text-lg font-bold">تفاصيل الطلب</h2>
          <ul className="divide-y divide-ink/10">
            {items.map((item, index) => (
              <li key={index} className="flex items-center justify-between py-2.5 text-sm">
                <span>{item.name} <span className="text-ink/45">× {item.qty}</span></span>
                <span className="font-semibold">{currency(item.price * item.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
            <div className="flex justify-between"><span className="text-ink/55">الإجمالي الفرعي</span><span>{currency(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink/55">الشحن ({order.governorate})</span><span>{order.shipping_fee === 0 ? 'مجاني' : currency(order.shipping_fee)}</span></div>
            <div className="flex justify-between text-base"><span className="font-bold">الإجمالي</span><span className="font-display font-extrabold text-forest">{currency(order.total)}</span></div>
          </div>
          <div className="mt-5 rounded-xl bg-sand/50 p-4 text-xs leading-relaxed text-ink/60">
            <p className="font-bold text-ink">العنوان</p>
            <p className="mt-1">{order.address} — {order.governorate}</p>
            {order.notes ? <p className="mt-1">ملاحظات: {order.notes}</p> : null}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/track" className="btn-outline">تتبع الطلب</Link>
          <Link to="/shop" className="btn-primary">كمّل تسوق</Link>
        </div>
      </div>
    </div>
  );
}
