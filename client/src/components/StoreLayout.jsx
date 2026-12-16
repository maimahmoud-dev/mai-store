import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useCart } from '../store/cart';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

const links = [
  { to: '/', label: 'الرئيسية', end: true },
  { to: '/shop', label: 'المتجر' },
  { to: '/track', label: 'تتبع طلبك' }
];

export default function StoreLayout() {
  const { count } = useCart();
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-cream/85 backdrop-blur">
        <div className="container-x flex h-16 min-w-0 items-center justify-between gap-3">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest font-display text-lg font-extrabold text-cream">م</span>
            <span className="truncate font-display text-lg font-extrabold tracking-tight">مي ستور</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-2 text-sm font-semibold transition ${isActive ? 'bg-ink/5 text-ink' : 'text-ink/60 hover:text-ink'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/admin" className="hidden rounded-full border border-ink/15 px-3.5 py-2 text-xs font-bold text-ink/70 hover:border-ink/35 hover:text-ink sm:inline-flex">
              لوحة التحكم
            </Link>
            <Link to="/cart" className="relative inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-bold text-cream hover:bg-black">
              السلة
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-cream px-1 text-[11px] font-extrabold text-ink">{count}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-ink/10 bg-sand/60">
        <div className="container-x grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest font-display font-extrabold text-cream">م</span>
              <span className="font-display text-base font-extrabold">مي ستور</span>
            </div>
            <p className="text-sm leading-relaxed text-ink/55">
              مشروع تجريبي كامل: متجر إلكتروني عربي بلوحة تحكم لإدارة المنتجات والطلبات والشحن. مبني بـ React وNode وSQLite.
            </p>
          </div>
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-ink/40">المتجر</p>
            <ul className="space-y-2 text-sm text-ink/60">
              <li><Link className="hover:text-ink" to="/shop">كل المنتجات</Link></li>
              <li><Link className="hover:text-ink" to="/cart">سلة المشتريات</Link></li>
              <li><Link className="hover:text-ink" to="/track">تتبع طلب</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-ink/40">المشروع</p>
            <ul className="space-y-2 text-sm text-ink/60">
              <li><Link className="hover:text-ink" to="/admin">لوحة التحكم</Link></li>
              <li><a className="hover:text-ink" href="/api/health" target="_blank" rel="noreferrer">حالة الـ API</a></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-ink/40">الدفع والشحن</p>
            <ul className="space-y-2 text-sm text-ink/60">
              <li>الدفع عند الاستلام</li>
              <li>شحن لكل محافظات مصر</li>
              <li>استرجاع خلال 14 يوم</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-ink/10 py-5 text-center text-xs text-ink/45">
          © {new Date().getFullYear()} مي ستور — كل الحقوق محفوظة. مشروع بورتفوليو تجريبي، والمنتجات والأسعار لأغراض العرض فقط.
        </div>
      </footer>
    </div>
  );
}
