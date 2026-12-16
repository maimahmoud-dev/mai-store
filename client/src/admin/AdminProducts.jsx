import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api } from '../lib/api';
import { currency } from '../lib/format';
import { Spinner } from '../components/ui';

export default function AdminProducts() {
  const { canEdit = true } = useOutletContext() || {};
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    api.adminProducts().then((data) => setProducts(data.products)).catch((err) => setError(err.message));
  };

  useEffect(() => {
    load();
    api.adminCategories().then((data) => setCategories(data.categories)).catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    if (!products) return [];
    return products.filter((product) => {
      const matchQuery = !query || product.name.includes(query) || product.slug.includes(query.toLowerCase());
      const matchCategory = !category || String(product.category_id) === category;
      return matchQuery && matchCategory;
    });
  }, [products, query, category]);

  const toggleActive = async (product) => {
    setError('');
    try {
      await api.updateProduct(product.id, { ...product, active: !product.active });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (product) => {
    if (!window.confirm(`متأكد إنك عايز تحذف «${product.name}»؟`)) return;
    setError('');
    setNotice('');
    try {
      const result = await api.deleteProduct(product.id);
      setNotice(result.archived ? result.message : 'تم حذف المنتج');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!products) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">المنتجات</h1>
          <p className="mt-1 text-sm text-ink/55">{products.length} منتج في المتجر</p>
        </div>
        {canEdit && <Link to="/admin/products/new" className="btn-primary">+ منتج جديد</Link>}
      </div>

      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}
      {notice && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{notice}</p>}

      <div className="card overflow-hidden">
        <div className="flex flex-wrap gap-2 border-b border-ink/10 p-4">
          <input className="field max-w-xs" placeholder="ابحث بالاسم..." value={query} onChange={(event) => setQuery(event.target.value)} />
          <select className="field max-w-[200px]" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">كل الأقسام</option>
            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-sand/40">
              <tr>
                <th className="table-th">المنتج</th>
                <th className="table-th hidden sm:table-cell">القسم</th>
                <th className="table-th">السعر</th>
                <th className="table-th">المخزون</th>
                <th className="table-th">الحالة</th>
                <th className="table-th">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {filtered.map((product) => (
                <tr key={product.id} className="hover:bg-sand/20">
                  <td className="table-td">
                    <div className="flex items-center gap-3">
                      <img src={product.image_url} alt="" className="h-10 w-10 rounded-lg object-cover" />
                      <div>
                        <Link to={`/admin/products/${product.id}`} className="font-semibold text-ink hover:underline">{product.name}</Link>
                        <p className="text-[11px] text-ink/40">{product.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="table-td hidden text-ink/60 sm:table-cell">{product.category_name || '—'}</td>
                  <td className="table-td font-semibold">{currency(product.price)}</td>
                  <td className="table-td">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${product.stock === 0 ? 'bg-rose-50 text-rose-700' : product.stock <= 8 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      {product.stock}
                    </span>
                  </td>
                  <td className="table-td">
                    <button type="button" disabled={!canEdit} onClick={() => toggleActive(product)} className={`rounded-full px-2.5 py-1 text-xs font-bold ${product.active ? 'bg-emerald-50 text-emerald-700' : 'bg-ink/5 text-ink/50'}`}>
                      {product.active ? 'ظاهر' : 'مخفي'}
                    </button>
                  </td>
                  <td className="table-td">
                    <div className="flex items-center gap-3 text-xs font-bold">
                      <Link to={`/admin/products/${product.id}`} className="text-forest hover:underline">{canEdit ? 'تعديل' : 'عرض'}</Link>
                      {canEdit && (
                        <button type="button" onClick={() => remove(product)} className="text-rose-600 hover:underline">حذف</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td className="table-td py-10 text-center text-ink/45" colSpan={6}>مفيش منتجات مطابقة للفلتر</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
