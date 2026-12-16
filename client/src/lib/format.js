export const currency = (value) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(Number(value) || 0)) + ' ج.م';

const toDate = (value) => new Date(String(value).replace(' ', 'T') + (String(value).includes('Z') ? '' : 'Z'));

export const shortDate = (value) => {
  if (!value) return '—';
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: '2-digit', month: 'short', year: 'numeric' }).format(toDate(value));
};

export const dateTime = (value) => {
  if (!value) return '—';
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(toDate(value));
};

export const STATUS_LABELS = {
  pending: 'قيد الانتظار',
  confirmed: 'تم التأكيد',
  preparing: 'جاري التجهيز',
  shipped: 'تم الشحن',
  delivered: 'تم التسليم',
  cancelled: 'ملغي'
};

export const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  preparing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  shipped: 'bg-violet-50 text-violet-700 border-violet-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200'
};

export const STATUS_ORDER = ['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'];
