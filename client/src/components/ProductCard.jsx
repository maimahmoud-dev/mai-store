import { Link } from 'react-router-dom';
import { currency } from '../lib/format';
import { useCart } from '../store/cart';

export default function ProductCard({ product }) {
  const { add } = useCart();
  const discount = product.compare_at_price ? Math.round((1 - product.price / product.compare_at_price) * 100) : 0;
  return (
    <article className="group card overflow-hidden">
      <Link to={`/product/${product.slug}`} className="block overflow-hidden bg-sand">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-56 w-full object-cover transition duration-500 group-hover:scale-[1.04]"
        />
      </Link>
      <div className="space-y-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-ink/45">{product.category_name}</span>
          {discount > 0 && <span className="rounded-full bg-clay/10 px-2 py-0.5 text-[11px] font-bold text-clay">خصم {discount}%</span>}
        </div>
        <h3 className="font-display text-base font-bold leading-snug">
          <Link to={`/product/${product.slug}`} className="hover:text-forest">{product.name}</Link>
        </h3>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-lg font-extrabold text-forest">{currency(product.price)}</span>
          {product.compare_at_price ? <span className="text-xs text-ink/40 line-through">{currency(product.compare_at_price)}</span> : null}
        </div>
        <button
          type="button"
          onClick={() => add(product, 1)}
          disabled={product.stock === 0}
          className="btn-outline w-full text-xs"
        >
          {product.stock === 0 ? 'خلص من المخزن' : 'أضف للسلة'}
        </button>
      </div>
    </article>
  );
}
