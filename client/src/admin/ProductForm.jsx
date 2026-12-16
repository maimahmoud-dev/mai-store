import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { ErrorNote, Spinner } from '../components/ui';

const IMAGE_CHOICES = [
  '/products/headphones-yellow.jpg', '/products/headphones-black.jpg', '/products/phone.jpg',
  '/products/laptop.jpg', '/products/mouse.jpg', '/products/backpack.jpg',
  '/products/shoes-leather.jpg', '/products/bag-red.jpg', '/products/sneakers.jpg',
  '/products/watch-classic.jpg', '/products/watch-chrono.jpg', '/products/watch-sport.jpg',
  '/products/smartwatch.jpg', '/products/tshirt.jpg', '/products/sunglasses-black.jpg',
  '/products/sunglasses-round.jpg', '/products/earrings.jpg'
];

const empty = {
  name: '', slug: '', description: '', price: '', compare_at_price: '', category_id: '',
  stock: '', image_url: '/products/tshirt.jpg', active: true, featured: false
};

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { canEdit = true } = useOutletContext() || {};
  const isEdit = Boolean(id);
  const [form, setForm] = useState(empty);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.adminCategories().then((data) => setCategories(data.categories)).catch(() => {});
    if (!isEdit) return;
    api.adminProducts()
      .then((data) => {
        const product = data.products.find((item) => String(item.id) === String(id));
        if (product) {
          setForm({
            name: product.name,
            slug: product.slug,
            description: product.description || '',
            price: product.price,
            compare_at_price: product.compare_at_price || '',
            category_id: product.category_id ? String(product.category_id) : '',
            stock: product.stock,
            image_url: product.image_url || '',
            active: Boolean(product.active),
            featured: Boolean(product.featured)
          });
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const update = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null,
        category_id: form.category_id ? Number(form.category_id) : null,
        stock: Number(form.stock)
      };
      if (isEdit) await api.updateProduct(id, payload);
      else await api.createProduct(payload);
      navigate('/admin/products');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold">{!canEdit ? 'بيانات المنتج' : isEdit ? 'تعديل منتج' : 'منتج جديد'}</h1>
          <p className="mt-1 text-sm text-ink/55">{canEdit ? 'البيانات دي هي اللي بتظهر في المتجر فوراً.' : 'عرض فقط، مش متاح تعديل في الجلسة دي.'}</p>
        </div>
        <Link to="/admin/products" className="btn-ghost">رجوع</Link>
      </div>

      <form onSubmit={submit} className="card space-y-4 p-6">
        <ErrorNote message={error} />
        <fieldset disabled={!canEdit} className="space-y-4 border-0 p-0 disabled:opacity-90">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">اسم المنتج</label>
            <input id="name" className="field" value={form.name} onChange={update('name')} required />
          </div>
          <div>
            <label className="label" htmlFor="slug">الرابط (slug)</label>
            <input id="slug" className="field" value={form.slug} onChange={update('slug')} placeholder="يتم توليده تلقائياً لو فاضي" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="description">الوصف</label>
          <textarea id="description" className="field min-h-24" value={form.description} onChange={update('description')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="price">السعر (ج.م)</label>
            <input id="price" className="field" type="number" min="1" step="1" value={form.price} onChange={update('price')} required />
          </div>
          <div>
            <label className="label" htmlFor="compare">السعر قبل الخصم</label>
            <input id="compare" className="field" type="number" min="0" step="1" value={form.compare_at_price} onChange={update('compare_at_price')} />
          </div>
          <div>
            <label className="label" htmlFor="stock">المخزون</label>
            <input id="stock" className="field" type="number" min="0" step="1" value={form.stock} onChange={update('stock')} required />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="category">القسم</label>
          <select id="category" className="field" value={form.category_id} onChange={update('category_id')}>
            <option value="">بدون قسم</option>
            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>

        <div>
          <label className="label">صورة المنتج</label>
          <input className="field mb-3" value={form.image_url} onChange={update('image_url')} placeholder="/products/tshirt.jpg أو رابط صورة" />
          <div className="grid grid-cols-6 gap-2">
            {IMAGE_CHOICES.map((image) => (
              <button
                key={image}
                type="button"
                onClick={() => setForm((current) => ({ ...current, image_url: image }))}
                className={`overflow-hidden rounded-lg border-2 transition ${form.image_url === image ? 'border-forest' : 'border-transparent hover:border-ink/20'}`}
              >
                <img src={image} alt="" className="h-14 w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-6 border-t border-ink/10 pt-4">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={form.active} onChange={update('active')} className="h-4 w-4 accent-forest" />
            ظاهر في المتجر
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={form.featured} onChange={update('featured')} className="h-4 w-4 accent-forest" />
            يظهر في «منتجات مميزة»
          </label>
        </div>

        </fieldset>
        <div className="flex gap-3 pt-2">
          {canEdit && (
            <button type="submit" disabled={saving} className="btn-primary px-6 py-3">{saving ? 'جاري الحفظ...' : 'حفظ المنتج'}</button>
          )}
          <Link to="/admin/products" className="btn-outline px-6 py-3">{canEdit ? 'إلغاء' : 'رجوع'}</Link>
        </div>
      </form>
    </div>
  );
}
