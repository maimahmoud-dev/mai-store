import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { currency, dateTime, STATUS_LABELS, STATUS_ORDER } from '../lib/format';
import { Spinner, StatusBadge } from '../components/ui';

export default function AdminOrders() {
  const [orders, setOrders] = useState(null);
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api.adminOrders({ status, q: query })
      .then((data) => alive && setOrders(data.orders))
      .catch((err) => alive && setError(err.message));
    return () => { alive = false; };
  }, [status, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">الطلبات</h1>
          <p className="mt-1 text-sm text-ink/55">تابع الطلبات وغيّر حالتها من هنا.</p>
        </div>
        <input className="field max-w-xs" placeholder="ابحث برقم الطلب أو الاسم أو الموبايل" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>

      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setStatus('')} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${!status ? 'bg-ink text-cream' : 'border border-ink/15 bg-white text-ink/60 hover:border-ink/35'}`}>كل الطلبات</button>
        {STATUS_ORDER.map((item) => (
          <button key={item} type="button" onClick={() => setStatus(item)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${status === item ? 'bg-ink text-cream' : 'border border-ink/15 bg-white text-ink/60 hover:border-ink/35'}`}>
            {STATUS_LABELS[item]}
          </button>
        ))}
      </div>

      {!orders ? <Spinner /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-sand/40">
                <tr>
                  <th className="table-th">رقم الطلب</th>
                  <th className="table-th">العميل</th>
                  <th className="table-th hidden sm:table-cell">المحافظة</th>
                  <th className="table-th hidden sm:table-cell">القطع</th>
                  <th className="table-th">الإجمالي</th>
                  <th className="table-th">الحالة</th>
                  <th className="table-th hidden md:table-cell">التاريخ</th>
                  <th className="table-th"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-sand/20">
                    <td className="table-td whitespace-nowrap font-semibold text-ink">{order.order_number}</td>
                    <td className="table-td">
                      <p className="font-semibold text-ink">{order.customer_name}</p>
                      <p className="text-[11px] text-ink/45">{order.phone}</p>
                    </td>
                    <td className="table-td hidden text-ink/60 sm:table-cell">{order.governorate}</td>
                    <td className="table-td hidden text-ink/60 sm:table-cell">{order.items_count}</td>
                    <td className="table-td whitespace-nowrap font-semibold">{currency(order.total)}</td>
                    <td className="table-td"><StatusBadge status={order.status} /></td>
                    <td className="table-td hidden text-xs text-ink/50 md:table-cell">{dateTime(order.created_at)}</td>
                    <td className="table-td">
                      <Link to={`/admin/orders/${order.id}`} className="whitespace-nowrap text-xs font-bold text-forest hover:underline">تفاصيل</Link>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr><td className="table-td py-10 text-center text-ink/45" colSpan={8}>مفيش طلبات مطابقة</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
