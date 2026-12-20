import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { api, getToken, setToken } from '../lib/api';

const nav = [
  { to: '/admin', label: 'نظرة عامة', icon: '▦', end: true },
  { to: '/admin/orders', label: 'الطلبات', icon: '🧾' },
  { to: '/admin/products', label: 'المنتجات', icon: '📦' },
  { to: '/admin/categories', label: 'الأقسام', icon: '🗂' },
  { to: '/admin/shipping', label: 'الشحن', icon: '🚚' }
];

const ownerNav = [{ to: '/admin/users', label: 'المستخدمين', icon: '👥' }];
const editorNav = [{ to: '/admin/password', label: 'كلمة المرور', icon: '🔒' }];

export default function AdminLayout() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      setChecking(false);
      return;
    }
    api.me()
      .then((data) => setUser(data.user))
      .catch(() => setToken(null))
      .finally(() => setChecking(false));
  }, []);

  if (!getToken()) return <Navigate to="/admin/login" replace />;
  if (checking) {
    return <div className="grid min-h-screen place-items-center text-sm text-ink/50">جاري التحقق من الجلسة...</div>;
  }

  const logout = () => {
    setToken(null);
    navigate('/admin/login', { replace: true });
  };

  const canEdit = user?.role !== 'viewer';

  return (
    <div className="min-h-screen min-w-0 bg-[#f6f3ec] lg:grid lg:grid-cols-[260px_1fr]">
      <aside className={`bg-ink text-cream lg:sticky lg:top-0 lg:h-screen ${open ? 'block' : 'hidden'} lg:block`}>
        <div className="flex h-16 items-center gap-2.5 px-5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-cream font-display font-extrabold text-ink">م</span>
          <div>
            <p className="font-display text-sm font-extrabold leading-none">مي ستور</p>
            <p className="mt-1 text-[10px] uppercase tracking-widest text-cream/45">لوحة التحكم</p>
          </div>
        </div>
        <nav className="space-y-1 px-3 py-4">
          {[...nav, ...(canEdit ? editorNav : []), ...(user?.role === 'owner' ? ownerNav : [])].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-cream/10 text-cream' : 'text-cream/55 hover:bg-cream/5 hover:text-cream'}`
              }
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 space-y-1 border-t border-cream/10 px-3 py-4">
          <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-cream/55 hover:bg-cream/5 hover:text-cream">
            <span>↩</span> المتجر
          </Link>
          <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-cream/55 hover:bg-cream/5 hover:text-cream">
            <span>⎋</span> تسجيل الخروج
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-ink/10 bg-[#f6f3ec]/90 px-4 backdrop-blur sm:px-6">
          <button type="button" className="rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm lg:hidden" onClick={() => setOpen((value) => !value)}>☰</button>
          <div className="hidden text-xs text-ink/45 sm:block">مرحباً، {user?.name || 'مدير المتجر'}</div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 sm:inline">البيانات مباشرة من الـ API</span>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-xs font-bold text-cream">{(user?.name || 'م').slice(0, 1)}</span>
          </div>
        </header>
        {!canEdit && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-semibold text-amber-800 sm:px-6">
            وضع العرض فقط: الطلبات والمنتجات ظاهرة، بس بيانات العملاء (الاسم والتليفون والعنوان) مخفية، والتعديل أو الإضافة أو الحذف مش متاح في الجلسة دي.
          </div>
        )}
        <div className="min-w-0 flex-1 px-3 py-5 sm:px-6 sm:py-6">
          <Outlet context={{ canEdit }} />
        </div>
      </div>
    </div>
  );
}
