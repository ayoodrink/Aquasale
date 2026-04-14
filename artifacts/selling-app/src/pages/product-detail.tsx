import { useState, type FormEvent } from "react";
import { Link, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetProductQueryKey,
  getListOrdersQueryKey,
  getListProductsQueryKey,
  useCreateOrder,
  useGetProduct,
} from "@workspace/api-client-react";

type Lang = "ar" | "fr" | "en";

const copy = {
  ar: { brand: "أناقة ستور", back: "العودة", dashboard: "لوحة المتجر", loading: "جاري تحميل المنتج...", missing: "المنتج غير موجود", checkout: "شراء سريع", name: "الاسم الكامل", email: "البريد الإلكتروني", address: "عنوان التوصيل", total: "المجموع", buy: "اطلب الآن", placing: "جاري إرسال الطلب...", view: "عرض الطلب", available: "متوفر", quantity: "الكمية" },
  fr: { brand: "Anaqa Store", back: "Retour", dashboard: "Tableau vendeur", loading: "Chargement du produit...", missing: "Produit introuvable", checkout: "Achat rapide", name: "Nom complet", email: "Email", address: "Adresse de livraison", total: "Total", buy: "Commander", placing: "Commande en cours...", view: "Voir la commande", available: "disponible", quantity: "Quantité" },
  en: { brand: "Anaqa Store", back: "Back", dashboard: "Seller dashboard", loading: "Loading product...", missing: "Product not found", checkout: "Quick checkout", name: "Full name", email: "Email", address: "Delivery address", total: "Total", buy: "Buy now", placing: "Placing order...", view: "View order", available: "available", quantity: "Quantity" },
};

const productCopy: Record<string, Record<Lang, { name: string; description: string; category: string }>> = {
  "Modern Linen Shirt": {
    ar: { name: "قميص كتان عصري", description: "قميص خفيف ومريح مناسب للعمل والخروج اليومي.", category: "ملابس" },
    fr: { name: "Chemise en lin moderne", description: "Chemise légère et confortable pour le travail et les sorties.", category: "Vêtements" },
    en: { name: "Modern Linen Shirt", description: "A light, comfortable shirt for work and daily outings.", category: "Clothing" },
  },
  "Classic Leather Watch": {
    ar: { name: "ساعة جلد كلاسيكية", description: "ساعة أنيقة بسوار جلد تناسب كل يوم والمناسبات.", category: "ساعات" },
    fr: { name: "Montre cuir classique", description: "Une montre élégante avec bracelet en cuir pour chaque jour.", category: "Montres" },
    en: { name: "Classic Leather Watch", description: "An elegant leather strap watch for every day and occasions.", category: "Watches" },
  },
  "Luxury Oud Perfume": {
    ar: { name: "عطر عود فاخر", description: "رائحة عود دافئة وفخمة بثبات جميل طوال اليوم.", category: "عطور" },
    fr: { name: "Parfum oud luxe", description: "Un parfum oud chaud et élégant avec une belle tenue.", category: "Parfums" },
    en: { name: "Luxury Oud Perfume", description: "A warm and elegant oud fragrance with lasting presence.", category: "Perfumes" },
  },
  "Everyday Sneakers": {
    ar: { name: "حذاء رياضي يومي", description: "حذاء بسيط ومريح للمشي والاستخدام اليومي.", category: "ملابس" },
    fr: { name: "Baskets quotidiennes", description: "Des baskets simples et confortables pour tous les jours.", category: "Vêtements" },
    en: { name: "Everyday Sneakers", description: "Simple comfortable sneakers for walking and daily use.", category: "Clothing" },
  },
  "Rose Musk Perfume": {
    ar: { name: "عطر مسك الورد", description: "مزيج ناعم من الورد والمسك لإطلالة راقية.", category: "عطور" },
    fr: { name: "Parfum rose musc", description: "Un mélange doux de rose et de musc pour une touche raffinée.", category: "Parfums" },
    en: { name: "Rose Musk Perfume", description: "A soft blend of rose and musk for a refined finish.", category: "Perfumes" },
  },
  "Silver Minimal Watch": {
    ar: { name: "ساعة فضية بسيطة", description: "تصميم نظيف وخفيف يناسب كل الأذواق.", category: "ساعات" },
    fr: { name: "Montre argent minimaliste", description: "Un design propre et léger pour tous les goûts.", category: "Montres" },
    en: { name: "Silver Minimal Watch", description: "A clean lightweight design that fits every style.", category: "Watches" },
  },
};

const getLang = (): Lang => {
  if (typeof window === "undefined") return "ar";
  const stored = window.localStorage.getItem("storeLang");
  return stored === "fr" || stored === "en" || stored === "ar" ? stored : "ar";
};

const formatMoney = (cents: number, lang: Lang) =>
  new Intl.NumberFormat(lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US", { style: "currency", currency: "MAD" }).format(cents / 100);

export default function ProductDetail() {
  const params = useParams();
  const id = Number(params.id);
  const [lang] = useState<Lang>(getLang);
  const t = copy[lang];
  const queryClient = useQueryClient();
  const { data: product, isLoading } = useGetProduct(id, { query: { enabled: !!id, queryKey: getGetProductQueryKey(id) } });
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  const createOrder = useCreateOrder({ mutation: { onSuccess: async () => { await Promise.all([queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }), queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() }), queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id) })]); } } });

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!product) return;
    const order = await createOrder.mutateAsync({ data: { customerName, customerEmail, shippingAddress, items: [{ productId: product.id, quantity }] } });
    setCreatedOrderId(order.id);
  };

  if (isLoading) return <div className="min-h-screen bg-white p-8 font-black text-[#064e3b]">{t.loading}</div>;
  if (!product) return <div className="min-h-screen bg-white p-8 font-black text-[#064e3b]">{t.missing}</div>;

  const item = productCopy[product.name]?.[lang] ?? product;

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-white text-[#063f30]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="text-2xl font-black">{t.brand}</Link>
        <Link href="/admin" className="rounded-full bg-[#047857] px-4 py-2 text-sm font-black text-white">{t.dashboard}</Link>
      </header>
      <main className="mx-auto grid max-w-6xl gap-5 px-4 pb-10 sm:px-6 lg:grid-cols-[1fr_360px]">
        <section className="overflow-hidden rounded-[2rem] border border-emerald-100 bg-white shadow-xl">
          <img src={product.imageUrl} alt={item.name} className="h-[420px] w-full object-cover" />
          <div className="space-y-4 p-6">
            <p className="inline-flex rounded-full bg-emerald-50 px-4 py-2 text-sm font-black text-emerald-700">{item.category}</p>
            <h1 className="text-4xl font-black text-[#064e3b]">{item.name}</h1>
            <p className="text-2xl font-black text-emerald-700">{formatMoney(product.priceCents, lang)}</p>
            <p className="leading-8 text-[#42675b]">{item.description}</p>
            <p className="inline-flex rounded-full bg-emerald-50 px-4 py-2 text-sm font-black text-emerald-700">{product.stock} {t.available}</p>
          </div>
        </section>
        <aside className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-xl lg:self-start">
          <h2 className="text-2xl font-black text-[#064e3b]">{t.checkout}</h2>
          <form onSubmit={submitOrder} className="mt-5 space-y-3">
            <label className="block text-sm font-black text-emerald-800">{t.quantity}</label>
            <input type="number" min={1} max={product.stock} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} className="w-full rounded-2xl border border-emerald-200 px-4 py-3 font-bold" />
            <input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder={t.name} className="w-full rounded-2xl border border-emerald-200 px-4 py-3" />
            <input required value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} placeholder={t.email} className="w-full rounded-2xl border border-emerald-200 px-4 py-3" />
            <textarea required value={shippingAddress} onChange={(event) => setShippingAddress(event.target.value)} placeholder={t.address} className="min-h-24 w-full rounded-2xl border border-emerald-200 px-4 py-3" />
            <div className="flex justify-between border-t border-emerald-100 pt-4 text-xl font-black"><span>{t.total}</span><span>{formatMoney(product.priceCents * quantity, lang)}</span></div>
            <button disabled={createOrder.isPending} className="w-full rounded-2xl bg-[#047857] px-5 py-4 font-black text-white disabled:bg-emerald-200">{createOrder.isPending ? t.placing : t.buy}</button>
            {createdOrderId && <Link href={`/orders/${createdOrderId}`} className="block rounded-2xl bg-emerald-50 px-4 py-3 text-center font-black text-emerald-800">{t.view} #{createdOrderId}</Link>}
          </form>
        </aside>
      </main>
    </div>
  );
}
