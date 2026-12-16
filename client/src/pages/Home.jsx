import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import ProductCard from '../components/ProductCard';
import { SectionTitle, Spinner } from '../components/ui';

const perks = [
  { title: 'الدفع عند الاستلام', text: 'تدفع لما الطلب يوصلك، في كل المحافظات.' },
  { title: 'شحن سريع', text: 'القاهرة والجيزة خلال يوم إلى يومين.' },
  { title: 'استرجاع 14 يوم', text: 'لو المقاس أو اللون مش مناسب، ترجعه.' }
];

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.all([api.products({ featured: '1' }), api.categories()])
      .then(([products, cats]) => {
        if (!alive) return;
        setFeatured(products.products.slice(0, 8));
        setCategories(cats.categories);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-ink/10">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-clay/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-forest/10 blur-3xl" />
        <div className="container-x grid items-center gap-8 py-10 lg:grid-cols-2 lg:gap-10 lg:py-20">
          <div>
            <span className="chip mb-5">✦ توصيل لكل محافظات مصر</span>
            <h1 className="font-display text-3xl font-extrabold leading-[1.2] sm:text-5xl">
              كل اللي محتاجه بيتك
              <br />
              <span className="text-forest">في مكان واحد.</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-ink/60">
              إلكترونيات، شنط وأحذية، ساعات وإكسسوارات. اختار، ضيف للسلة، وادفع عند الاستلام.
              متجر تجريبي متكامل بلوحة تحكم لإدارة كل حاجة من مكان واحد.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/shop" className="btn-primary px-6 py-3">اتفرج على المتجر</Link>
              <Link to="/track" className="btn-outline px-6 py-3">تتبع طلبك</Link>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-ink/10 pt-6">
              {[['17', 'منتج متاح'], ['10', 'محافظات'], ['14', 'يوم استرجاع']].map(([value, label]) => (
                <div key={label}>
                  <dt className="font-display text-2xl font-extrabold text-forest">{value}</dt>
                  <dd className="text-xs text-ink/50">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative">
            <div className="overflow-hidden rounded-[2rem] border border-ink/10 bg-sand shadow-card">
              <img src="/products/watch-classic.jpg" alt="ساعة كلاسيك" className="h-[300px] w-full object-cover sm:h-[460px]" />
            </div>
            <div className="absolute bottom-5 right-5 left-5 rounded-2xl border border-ink/10 bg-white/95 p-4 shadow-card backdrop-blur sm:right-auto sm:w-64">
              <p className="text-[11px] font-bold uppercase tracking-widest text-clay">الأكثر مبيعاً</p>
              <p className="mt-1 font-display text-lg font-bold">ساعة كلاسيك جلد</p>
              <p className="text-sm text-ink/50">3,200 ج.م</p>
            </div>
          </div>
        </div>
      </section>

      <section className="container-x py-14">
        <SectionTitle eyebrow="الأقسام" title="ابحث باللي محتاجه" hint="أربع أقسام تغطي احتياجاتك اليومية" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="card group flex items-center justify-between gap-3 p-5 transition hover:-translate-y-0.5 hover:border-forest/30"
            >
              <div>
                <p className="font-display text-base font-bold group-hover:text-forest">{cat.name}</p>
                <p className="mt-1 text-xs text-ink/50">{cat.product_count} منتج</p>
              </div>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-sand text-forest transition group-hover:bg-forest group-hover:text-cream">←</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-x pb-14">
        <SectionTitle
          eyebrow="مختارة ليك"
          title="منتجات مميزة"
          action={<Link to="/shop" className="text-sm font-bold text-forest hover:underline">كل المنتجات ←</Link>}
        />
        {loading ? <Spinner /> : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {featured.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </section>

      <section className="border-y border-ink/10 bg-white/60">
        <div className="container-x grid gap-6 py-12 sm:grid-cols-3">
          {perks.map((perk) => (
            <div key={perk.title} className="flex gap-3">
              <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest/10 text-forest">✓</span>
              <div>
                <p className="font-display text-sm font-bold">{perk.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink/55">{perk.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x py-14">
        <div className="overflow-hidden rounded-3xl bg-ink px-6 py-10 text-cream sm:px-12">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">لوحة التحكم</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">إدارة كاملة للمتجر من مكان واحد</h2>
              <p className="mt-3 text-sm leading-relaxed text-cream/70">
                إضافة وتعديل المنتجات والأقسام، متابعة الطلبات وتغيير حالتها، وضبط أسعار الشحن لكل محافظة.
              </p>
            </div>
            <Link to="/admin" className="btn bg-cream px-6 py-3 text-ink hover:bg-white">افتح لوحة التحكم</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
