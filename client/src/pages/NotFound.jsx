import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <p className="font-display text-6xl font-extrabold text-forest">404</p>
        <h1 className="mt-3 font-display text-2xl font-bold">الصفحة مش موجودة</h1>
        <p className="mt-2 text-sm text-ink/55">الرابط اللي فتحته مش تابع لأي صفحة في المتجر.</p>
        <Link to="/" className="btn-primary mt-6">ارجع للرئيسية</Link>
      </div>
    </div>
  );
}
