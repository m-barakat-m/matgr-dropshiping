import { isLogo } from "./profile";

/** صورة المنتج، أو مكان محجوز بحرف اسمه إلى أن يتوفر رفع الصور */
export function ProductImage({ src, name }: { src?: string; name: string }) {
  return src && isLogo(src) ? (
    // eslint-disable-next-line @next/next/no-img-element -- مصدر الصور يحدده الخادم
    <img src={src} alt="" className="aspect-square w-full rounded-lg object-cover" />
  ) : (
    <span aria-hidden="true" className="flex aspect-square w-full items-center justify-center rounded-lg bg-surface text-5xl font-bold text-muted">
      {name.slice(0, 1)}
    </span>
  );
}
