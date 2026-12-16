import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { currency } from '../lib/format';
import { useCart } from '../store/cart';
import ProductCard from '../components/ProductCard';
import { Empty, Spinner } from '../components/ui';

export default function ProductPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setLoading(true);
    setAdded(false);
    setQty(1);
    api.product(slug)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="container-x py-10"><Spinner /></div>;
  if (!data) {
    return (
      <div className="container-x py-16">
        <Empty title="المنتج مش موجود" hint="يمكن يكون اتشال من المتجر." action={<Link to="/shop" className="btn-primary">ارجع للمتجر</Link>} />
      </div>
    );
  }

  const { product, related } = data;
  const discount = product.compare_at_price ? Math.round((1 - product.price / product.compare_at_price) * 100) : 0;

  return (
    <div className="container-x py-10">
      <nav className="mb-6 flex items-center gap-2 text-xs text-ink/45">
        <Link to="/" className="hover:text-ink">الرئيسية</Link>
        <span>/</span>
        <Link to={`/shop?category=${product.category_slug}`} className="hover:text-ink">{product.category_name}</Link>
        <span>/</span>
        <span className="text-ink/70">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-ink/10 bg-sand">
          <img src={product.image_url} alt={product.name} className="h-[420px] w-full object-cover sm:h-[520px]" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-clay">{product.category_name}</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold">{product.name}</h1>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-display text-3xl font-extrabold text-forest">{currency(product.price)}</span>
            {product.compare_at_price ? (
              <>
                <span className="text-sm text-ink/40 line-through">{currency(product.compare_at_price)}</span>
                <span className="rounded-full bg-clay/10 px-2 py-0.5 text-xs font-bold text-clay">خصم {discount}%</span>
              </>
            ) : null}
          </div>
          <p className="mt-5 text-sm leading-relaxed text-ink/65">{product.description}</p>

          <div className="mt-6 flex items-center gap-2 text-xs">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${product.stock > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${product.stock > 0 ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              {product.stock > 0 ? `متاح (${product.stock} قطعة)` : 'غير متاح حالياً'}
            </span>
            <span className="chip">شحن 1-3 أيام</span>
            <span className="chip">دفع عند الاستلام</span>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-ink/15 bg-white">
              <button type="button" className="h-11 w-11 text-lg font-bold text-ink/60 hover:text-ink" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <span className="w-10 text-center text-sm font-bold">{qty}</span>
              <button type="button" className="h-11 w-11 text-lg font-bold text-ink/60 hover:text-ink" onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}>+</button>
            </div>
            <button
              type="button"
              disabled={product.stock === 0}
              onClick={() => { add(product, qty); setAdded(true); }}
              className="btn-primary px-7 py-3"
            >
              أضف للسلة
            </button>
            <button
              type="button"
              disabled={product.stock === 0}
              onClick={() => { add(product, qty); navigate('/checkout'); }}
              className="btn-outline px-6 py-3"
            >
              اشتري الآن
            </button>
          </div>
          {added && (
            <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
              اتضاف للسلة. <Link to="/cart" className="underline">راجع السلة</Link>
            </p>
          )}

          <dl className="mt-8 grid gap-3 border-t border-ink/10 pt-6 text-sm sm:grid-cols-2">
            <div className="flex justify-between gap-4"><dt className="text-ink/50">كود المنتج</dt><dd className="font-semibold">{product.slug.toUpperCase()}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink/50">القسم</dt><dd className="font-semibold">{product.category_name}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink/50">الشحن</dt><dd className="font-semibold">من 60 ج.م حسب المحافظة</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink/50">الاسترجاع</dt><dd className="font-semibold">خلال 14 يوم</dd></div>
          </dl>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 font-display text-2xl font-bold">منتجات مشابهة</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}
    </div>
  );
}
