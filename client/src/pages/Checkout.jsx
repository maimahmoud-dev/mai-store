import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { currency } from '../lib/format';
import { useCart } from '../store/cart';
import { Empty, ErrorNote } from '../components/ui';

export default function Checkout() {
  const { items, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState({ customer_name: '', phone: '', governorate: '', address: '', notes: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.zones().then((data) => {
      setZones(data.zones);
      if (data.zones.length) setForm((current) => ({ ...current, governorate: current.governorate || data.zones[0].governorate }));
    }).catch(() => {});
  }, []);

  const zone = useMemo(() => zones.find((item) => item.governorate === form.governorate), [zones, form.governorate]);
  const shipping = zone ? (zone.free_over && subtotal >= zone.free_over ? 0 : zone.fee) : 0;
  const total = subtotal + shipping;

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = { ...form, items: items.map((item) => ({ product_id: item.id, qty: item.qty })) };
      const data = await api.createOrder(payload);
      clear();
      navigate(`/order/${data.order.order_number}`, { state: { order: data.order, items: data.items } });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container-x py-16">
        <Empty title="مفيش حاجة تدفعها" hint="السلة فاضية، اختار منتجات الأول." action={<Link to="/shop" className="btn-primary">اتفرج على المتجر</Link>} />
      </div>
    );
  }

  return (
    <div className="container-x py-10">
      <h1 className="mb-1 font-display text-3xl font-extrabold">إتمام الطلب</h1>
      <p className="mb-8 text-sm text-ink/55">املأ البيانات وهنكلمك لتأكيد الطلب قبل الشحن.</p>

      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="card space-y-4 p-6">
          <ErrorNote message={error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="name">الاسم بالكامل</label>
              <input id="name" className="field" value={form.customer_name} onChange={update('customer_name')} placeholder="مثال: سارة عبد الرحمن" required />
            </div>
            <div>
              <label className="label" htmlFor="phone">رقم الموبايل</label>
              <input id="phone" className="field" value={form.phone} onChange={update('phone')} placeholder="01xxxxxxxxx" inputMode="numeric" maxLength={11} required />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="gov">المحافظة</label>
            <select id="gov" className="field" value={form.governorate} onChange={update('governorate')} required>
              {zones.map((item) => (
                <option key={item.id} value={item.governorate}>
                  {item.governorate} — {currency(item.fee)} (تسليم {item.eta_days} أيام)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="address">العنوان بالتفصيل</label>
            <textarea id="address" className="field min-h-24" value={form.address} onChange={update('address')} placeholder="الشارع، رقم العمارة، الدور، علامة مميزة" required />
          </div>
          <div>
            <label className="label" htmlFor="notes">ملاحظات (اختياري)</label>
            <input id="notes" className="field" value={form.notes} onChange={update('notes')} placeholder="مثال: الاتصال قبل الوصول" />
          </div>
          <div className="rounded-xl border border-ink/10 bg-sand/50 p-4 text-sm text-ink/65">
            <p className="font-bold text-ink">الدفع عند الاستلام</p>
            <p className="mt-1 text-xs">مفيش دفع أونلاين في النسخة التجريبية. بتدفع للمندوب لما الطلب يوصلك.</p>
          </div>
        </div>

        <aside className="card h-fit p-5">
          <h2 className="mb-4 font-display text-lg font-bold">طلبك</h2>
          <ul className="space-y-3 border-b border-ink/10 pb-4">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <img src={item.image_url} alt={item.name} className="h-12 w-12 rounded-lg object-cover" />
                <div className="flex-1">
                  <p className="text-xs font-bold">{item.name}</p>
                  <p className="text-[11px] text-ink/50">{item.qty} × {currency(item.price)}</p>
                </div>
                <span className="text-xs font-bold">{currency(item.qty * item.price)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-ink/55">الإجمالي الفرعي</span><span className="font-semibold">{currency(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink/55">الشحن</span><span className="font-semibold">{shipping === 0 ? 'مجاني' : currency(shipping)}</span></div>
            <div className="flex justify-between border-t border-ink/10 pt-2 text-base"><span className="font-bold">الإجمالي</span><span className="font-display font-extrabold text-forest">{currency(total)}</span></div>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full py-3">
            {submitting ? 'جاري إرسال الطلب...' : 'تأكيد الطلب'}
          </button>
          <Link to="/cart" className="btn-ghost mt-2 w-full">رجوع للسلة</Link>
        </aside>
      </form>
    </div>
  );
}
