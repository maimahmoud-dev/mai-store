import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { currency, STATUS_LABELS, STATUS_STYLES } from '../lib/format';
import { Spinner } from '../components/ui';

const cards = [
  { key: 'revenue', label: 'إجمالي الإيرادات', hint: 'بدون الطلبات الملغية' },
  { key: 'orders_total', label: 'عدد الطلبات', hint: 'كل الطلبات المسجلة' },
  { key: 'pending', label: 'قيد الانتظار', hint: 'محتاجة تأكيد' },
  { key: 'in_progress', label: 'جاري التنفيذ', hint: 'مؤكد / تجهيز / شحن' }
];

export default function Overview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.stats().then(setStats).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>;
  if (!stats) return <Spinner />;

  const maxRevenue = Math.max(...stats.last7.map((day) => day.revenue), 1);
  const totalOrders = stats.byStatus.reduce((sum, row) => sum + row.count, 0) || 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold">نظرة عامة</h1>
        <p className="mt-1 text-sm text-ink/55">
          النهاردة: {stats.today.orders} طلب بقيمة {currency(stats.today.revenue)}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.key} className="card p-5">
            <p className="text-xs font-semibold text-ink/50">{card.label}</p>
            <p className="mt-2 font-display text-2xl font-extrabold text-ink">
              {card.key === 'revenue' ? currency(stats.totals.revenue) : stats.totals[card.key]}
            </p>
            <p className="mt-1 text-[11px] text-ink/40">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="card p-5">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-base font-bold">الإيرادات آخر 7 أيام</h2>
            <span className="text-xs text-ink/45">بالجنيه المصري</span>
          </div>
          <div className="flex h-48 items-stretch gap-2">
            {stats.last7.map((day) => (
              <div key={day.day} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[10px] font-semibold text-ink/45">{Math.round(day.revenue / 1000) || ''}</span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-lg bg-forest/85 transition-all"
                    style={{ height: `${Math.max(6, (day.revenue / maxRevenue) * 100)}%` }}
                    title={`${day.day}: ${currency(day.revenue)}`}
                  />
                </div>
                <span className="text-[10px] text-ink/45">{day.day.slice(5)}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-ink/40">الأرقام بالآلاف (ك) على المحور الرأسي.</p>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 font-display text-base font-bold">الطلبات حسب الحالة</h2>
          <ul className="space-y-3">
            {stats.byStatus.map((row) => (
              <li key={row.status}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className={`rounded-full border px-2 py-0.5 font-semibold ${STATUS_STYLES[row.status]}`}>{STATUS_LABELS[row.status]}</span>
                  <span className="font-bold text-ink/60">{row.count}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-sand">
                  <div className="h-full rounded-full bg-ink/70" style={{ width: `${(row.count / totalOrders) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold">الأكثر مبيعاً</h2>
            <Link to="/admin/products" className="text-xs font-bold text-forest hover:underline">كل المنتجات</Link>
          </div>
          <ul className="divide-y divide-ink/10">
            {stats.topProducts.map((product, index) => (
              <li key={product.name} className="flex items-center justify-between py-2.5 text-sm">
                <span className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-sand text-[11px] font-bold text-ink/60">{index + 1}</span>
                  {product.name}
                </span>
                <span className="text-xs text-ink/55">{product.units} قطعة · {currency(product.revenue)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold">مخزون قليل</h2>
            <span className="text-xs text-ink/45">8 قطع أو أقل</span>
          </div>
          {stats.lowStock.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink/45">كل المنتجات مخزونها كويس.</p>
          ) : (
            <ul className="divide-y divide-ink/10">
              {stats.lowStock.map((product) => (
                <li key={product.id} className="flex items-center justify-between py-2.5 text-sm">
                  <Link to={`/admin/products/${product.id}`} className="hover:text-forest">{product.name}</Link>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${product.stock === 0 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{product.stock} قطعة</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
