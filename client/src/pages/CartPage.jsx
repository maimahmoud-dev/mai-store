import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { currency } from '../lib/format';
import { useCart } from '../store/cart';
import { Empty } from '../components/ui';

export default function CartPage() {
  const { items, setQty, remove, subtotal, count } = useCart();
  const [zones, setZones] = useState([]);

  useEffect(() => {
    api.zones().then((data) => setZones(data.zones)).catch(() => {});
  }, []);

  const cheapest = zones.length ? Math.min(...zones.map((zone) => zone.fee)) : 60;

  if (items.length === 0) {
    return (
      <div className="container-x py-16">
        <Empty
          title="السلة فاضية"
          hint="اختار منتجات من المتجر وأضفها للسلة الأول."
          action={<Link to="/shop" className="btn-primary">اتفرج على المتجر</Link>}
        />
      </div>
    );
  }

  return (
    <div className="container-x py-10">
      <h1 className="mb-1 font-display text-3xl font-extrabold">سلة المشتريات</h1>
      <p className="mb-8 text-sm text-ink/55">{count} قطعة في السلة</p>

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="card divide-y divide-ink/10">
          {items.map((item) => (
            <div key={item.id} className="flex gap-4 p-4">
              <img src={item.image_url} alt={item.name} className="h-24 w-24 rounded-xl object-cover" />
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link to={`/product/${item.slug}`} className="font-display text-sm font-bold hover:text-forest">{item.name}</Link>
                    <p className="mt-1 text-xs text-ink/50">{currency(item.price)} للقطعة</p>
                  </div>
                  <button type="button" onClick={() => remove(item.id)} className="text-xs font-semibold text-rose-600 hover:underline">إزالة</button>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center rounded-full border border-ink/15 bg-white">
                    <button type="button" className="h-8 w-8 text-sm font-bold text-ink/60 hover:text-ink" onClick={() => setQty(item.id, item.qty - 1)}>−</button>
                    <span className="w-8 text-center text-xs font-bold">{item.qty}</span>
                    <button type="button" className="h-8 w-8 text-sm font-bold text-ink/60 hover:text-ink" onClick={() => setQty(item.id, item.qty + 1)}>+</button>
                  </div>
                  <span className="font-display text-sm font-extrabold text-forest">{currency(item.price * item.qty)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="card h-fit p-5">
          <h2 className="mb-4 font-display text-lg font-bold">ملخص الطلب</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-ink/55">الإجمالي الفرعي</span><span className="font-semibold">{currency(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink/55">الشحن</span><span className="font-semibold">من {currency(cheapest)}</span></div>
            <div className="flex justify-between border-t border-ink/10 pt-3 text-base"><span className="font-bold">الإجمالي التقديري</span><span className="font-display font-extrabold text-forest">{currency(subtotal)} + شحن</span></div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink/45">سعر الشحن بيتحدد حسب المحافظة في صفحة الدفع.</p>
          <Link to="/checkout" className="btn-primary mt-5 w-full py-3">إتمام الطلب</Link>
          <Link to="/shop" className="btn-ghost mt-2 w-full">كمّل تسوق</Link>
        </aside>
      </div>
    </div>
  );
}
