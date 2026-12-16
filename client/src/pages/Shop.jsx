import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import ProductCard from '../components/ProductCard';
import { Empty, Spinner } from '../components/ui';

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const [search, setSearch] = useState(params.get('q') || '');
  const [sort, setSort] = useState('featured');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.categories().then((data) => setCategories(data.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api.products({ category, q: params.get('q') || '', sort: sort === 'featured' ? '' : sort })
      .then((data) => alive && setProducts(data.products))
      .catch(() => alive && setProducts([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [category, params, sort]);

  const submitSearch = (event) => {
    event.preventDefault();
    const next = new URLSearchParams(params);
    if (search.trim()) next.set('q', search.trim());
    else next.delete('q');
    setParams(next);
  };

  return (
    <div className="container-x py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-clay">المتجر</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold">كل المنتجات</h1>
          <p className="mt-1 text-sm text-ink/55">{loading ? 'جاري التحميل...' : `${products.length} منتج`}</p>
        </div>
        <form onSubmit={submitSearch} className="flex w-full max-w-sm gap-2">
          <input
            className="field"
            placeholder="ابحث عن منتج..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit" className="btn-dark shrink-0">بحث</button>
        </form>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { const next = new URLSearchParams(params); next.delete('category'); setParams(next); }}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${!category ? 'bg-ink text-cream' : 'border border-ink/15 bg-white text-ink/70 hover:border-ink/35'}`}
        >
          الكل
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => { const next = new URLSearchParams(params); next.set('category', cat.slug); setParams(next); }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${category === cat.slug ? 'bg-ink text-cream' : 'border border-ink/15 bg-white text-ink/70 hover:border-ink/35'}`}
          >
            {cat.name}
          </button>
        ))}
        <select className="field mr-auto w-auto py-1.5 text-xs" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="featured">الترتيب: المميز أولاً</option>
          <option value="price_asc">الأرخص أولاً</option>
          <option value="price_desc">الأغلى أولاً</option>
          <option value="name">الاسم أبجدياً</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : products.length === 0 ? (
        <Empty title="مفيش منتجات مطابقة" hint="جرب كلمة بحث تانية أو اختار قسم مختلف." />
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      )}
    </div>
  );
}
