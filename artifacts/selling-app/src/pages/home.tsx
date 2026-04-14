import { useMemo, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListOrdersQueryKey,
  getListProductsQueryKey,
  useCreateOrder,
  useGetDashboardSummary,
  useListProducts,
} from "@workspace/api-client-react";
import type { Product } from "@workspace/api-client-react";

type Lang = "ar" | "fr" | "en";

type CartLine = {
  product: Product;
  quantity: number;
};

const languageNames: Record<Lang, string> = {
  ar: "العربية",
  fr: "Français",
  en: "English",
};

const copy = {
  ar: {
    brand: "أناقة ستور",
    admin: "لوحة المتجر",
    badge: "ملابس، عطور، ساعات",
    title: "تسوّق بسهولة كأنك داخل تطبيق.",
    subtitle: "واجهة بسيطة وسريعة لشراء الملابس والعطور والساعات، مع سلة واضحة وخطوات طلب سهلة للجميع.",
    products: "منتجات",
    orders: "طلبات",
    sales: "مبيعات",
    categories: "الأقسام",
    featured: "مختارات مميزة",
    catalog: "كل المنتجات",
    cart: "السلة",
    emptyCart: "أضف منتجاً للبدء في الطلب.",
    items: "منتجات",
    total: "المجموع",
    name: "الاسم الكامل",
    email: "البريد الإلكتروني",
    address: "عنوان التوصيل",
    placeOrder: "إرسال الطلب",
    placing: "جاري إرسال الطلب...",
    viewOrder: "عرض الطلب",
    add: "أضف",
    details: "التفاصيل",
    inStock: "متوفر",
    loading: "جاري تحميل المنتجات...",
    remove: "حذف",
    success: "تم إنشاء الطلب بنجاح",
  },
  fr: {
    brand: "Anaqa Store",
    admin: "Tableau vendeur",
    badge: "Vêtements, parfums, montres",
    title: "Achetez simplement, comme dans une application.",
    subtitle: "Une boutique facile pour vêtements, parfums et montres, avec panier clair et commande rapide pour tout le monde.",
    products: "Produits",
    orders: "Commandes",
    sales: "Ventes",
    categories: "Catégories",
    featured: "Sélection",
    catalog: "Tous les produits",
    cart: "Panier",
    emptyCart: "Ajoutez un produit pour commencer.",
    items: "articles",
    total: "Total",
    name: "Nom complet",
    email: "Email",
    address: "Adresse de livraison",
    placeOrder: "Passer la commande",
    placing: "Commande en cours...",
    viewOrder: "Voir la commande",
    add: "Ajouter",
    details: "Détails",
    inStock: "en stock",
    loading: "Chargement des produits...",
    remove: "Retirer",
    success: "Commande créée avec succès",
  },
  en: {
    brand: "Anaqa Store",
    admin: "Seller dashboard",
    badge: "Clothing, perfumes, watches",
    title: "Shop easily, like using an app.",
    subtitle: "A simple store for clothing, perfumes, and watches with a clear cart and easy ordering for everyone.",
    products: "Products",
    orders: "Orders",
    sales: "Sales",
    categories: "Categories",
    featured: "Featured picks",
    catalog: "All products",
    cart: "Cart",
    emptyCart: "Add a product to start an order.",
    items: "items",
    total: "Total",
    name: "Full name",
    email: "Email",
    address: "Delivery address",
    placeOrder: "Place order",
    placing: "Placing order...",
    viewOrder: "View order",
    add: "Add",
    details: "Details",
    inStock: "in stock",
    loading: "Loading products...",
    remove: "Remove",
    success: "Order created successfully",
  },
} satisfies Record<Lang, Record<string, string>>;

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

const getInitialLang = (): Lang => {
  if (typeof window === "undefined") return "ar";
  const stored = window.localStorage.getItem("storeLang");
  return stored === "fr" || stored === "en" || stored === "ar" ? stored : "ar";
};

const formatMoney = (cents: number, lang: Lang) =>
  new Intl.NumberFormat(lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US", {
    style: "currency",
    currency: "MAD",
  }).format(cents / 100);

const localizeProduct = (product: Product, lang: Lang) =>
  productCopy[product.name]?.[lang] ?? {
    name: product.name,
    description: product.description,
    category: product.category,
  };

export default function Home() {
  const queryClient = useQueryClient();
  const [lang, setLangState] = useState<Lang>(getInitialLang);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  const { data: products = [], isLoading } = useListProducts();
  const { data: summary } = useGetDashboardSummary();
  const t = copy[lang];
  const isRtl = lang === "ar";

  const createOrder = useCreateOrder({
    mutation: {
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() }),
        ]);
      },
    },
  });

  const changeLang = (nextLang: Lang) => {
    setLangState(nextLang);
    window.localStorage.setItem("storeLang", nextLang);
  };

  const featuredProducts = useMemo(
    () => products.filter((product) => product.featured),
    [products],
  );
  const categories = useMemo(
    () => [...new Set(products.map((product) => localizeProduct(product, lang).category))],
    [products, lang],
  );
  const cartTotal = cart.reduce(
    (total, line) => total + line.product.priceCents * line.quantity,
    0,
  );

  const addToCart = (product: Product) => {
    setCart((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) {
        return current.map((line) =>
          line.product.id === product.id
            ? { ...line, quantity: Math.min(line.quantity + 1, product.stock) }
            : line,
        );
      }
      return [...current, { product, quantity: 1 }];
    });
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (cart.length === 0) return;
    const order = await createOrder.mutateAsync({
      data: {
        customerName,
        customerEmail,
        shippingAddress,
        items: cart.map((line) => ({ productId: line.product.id, quantity: line.quantity })),
      },
    });
    setCreatedOrderId(order.id);
    setCart([]);
    setCustomerName("");
    setCustomerEmail("");
    setShippingAddress("");
  };

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="min-h-screen bg-white text-[#063f30]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="text-2xl font-black tracking-tight">
          {t.brand}
        </Link>
        <div className="flex items-center gap-2">
          <div className="rounded-full bg-emerald-50 p-1 shadow-sm">
            {(Object.keys(languageNames) as Lang[]).map((language) => (
              <button
                key={language}
                onClick={() => changeLang(language)}
                className={`rounded-full px-3 py-2 text-xs font-black transition ${lang === language ? "bg-[#047857] text-white" : "text-emerald-700 hover:bg-emerald-50"}`}
              >
                {languageNames[language]}
              </button>
            ))}
          </div>
          <Link className="hidden rounded-full bg-[#047857] px-4 py-2 text-sm font-black text-white sm:block" href="/admin">
            {t.admin}
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-5 px-4 pb-24 sm:px-6 lg:grid-cols-[1fr_360px]">
        <section className="space-y-5">
          <div className="rounded-[2rem] bg-[#047857] p-6 text-white shadow-xl sm:p-8">
            <p className="mb-4 inline-flex rounded-full bg-white/15 px-4 py-2 text-sm font-black text-emerald-50">{t.badge}</p>
            <h1 className="max-w-3xl text-4xl font-black leading-tight sm:text-6xl">{t.title}</h1>
            <p className="mt-4 max-w-2xl text-base leading-8 text-emerald-50 sm:text-lg">{t.subtitle}</p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-3xl bg-white/15 p-4"><p className="text-2xl font-black">{summary?.productCount ?? 0}</p><p className="text-xs text-emerald-50">{t.products}</p></div>
              <div className="rounded-3xl bg-white/15 p-4"><p className="text-2xl font-black">{summary?.orderCount ?? 0}</p><p className="text-xs text-emerald-50">{t.orders}</p></div>
              <div className="rounded-3xl bg-white/15 p-4"><p className="text-xl font-black sm:text-2xl">{formatMoney(summary?.totalRevenueCents ?? 0, lang)}</p><p className="text-xs text-emerald-50">{t.sales}</p></div>
            </div>
          </div>

          <section className="rounded-[2rem] bg-white p-4 shadow-lg sm:p-5">
            <h2 className="mb-3 text-xl font-black">{t.categories}</h2>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {categories.map((category) => (
                <span key={category} className="whitespace-nowrap rounded-full bg-emerald-50 px-4 py-2 text-sm font-black text-emerald-800">
                  {category}
                </span>
              ))}
            </div>
          </section>

          {featuredProducts.length > 0 && (
            <section>
              <h2 className="mb-3 px-1 text-2xl font-black">{t.featured}</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {featuredProducts.map((product) => {
                  const item = localizeProduct(product, lang);
                  return (
                    <article key={product.id} className="overflow-hidden rounded-[1.7rem] border border-emerald-100 bg-white shadow-lg">
                      <img src={product.imageUrl} alt={item.name} className="h-48 w-full object-cover" />
                      <div className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-black">{item.name}</h3>
                          <p className="font-black text-emerald-700">{formatMoney(product.priceCents, lang)}</p>
                        </div>
                        <p className="line-clamp-2 text-sm leading-6 text-[#42675b]">{item.description}</p>
                        <div className="flex gap-2">
                          <button onClick={() => addToCart(product)} className="flex-1 rounded-2xl bg-[#047857] px-4 py-3 text-sm font-black text-white">{t.add}</button>
                          <Link href={`/products/${product.id}`} className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-black">{t.details}</Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 px-1 text-2xl font-black">{t.catalog}</h2>
            {isLoading ? (
              <div className="rounded-[2rem] bg-white p-6 font-black shadow-lg">{t.loading}</div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {products.map((product) => {
                  const item = localizeProduct(product, lang);
                  return (
                    <article key={product.id} className="flex gap-3 rounded-[1.7rem] bg-white p-3 shadow-md">
                      <img src={product.imageUrl} alt={item.name} className="h-28 w-28 rounded-[1.2rem] object-cover" />
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <p className="text-xs font-black text-emerald-700">{item.category}</p>
                          <h3 className="font-black">{item.name}</h3>
                          <p className="mt-1 text-xs leading-5 text-[#42675b]">{item.description}</p>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div><p className="font-black text-emerald-700">{formatMoney(product.priceCents, lang)}</p><p className="text-xs text-[#42675b]">{product.stock} {t.inStock}</p></div>
                          <button onClick={() => addToCart(product)} className="rounded-2xl bg-[#047857] px-4 py-2 text-sm font-black text-white">{t.add}</button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </section>

        <aside className="lg:sticky lg:top-5 lg:self-start">
          <div className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-black">{t.cart}</h2>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-black">{cart.length} {t.items}</span>
            </div>
            {cart.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-emerald-200 p-6 text-center text-[#42675b]">{t.emptyCart}</div>
            ) : (
              <div className="space-y-3">
                {cart.map((line) => {
                  const item = localizeProduct(line.product, lang);
                  return (
                    <div key={line.product.id} className="rounded-3xl bg-white p-3">
                      <div className="flex justify-between gap-2"><p className="font-black">{item.name}</p><p className="font-black">{formatMoney(line.product.priceCents * line.quantity, lang)}</p></div>
                      <div className="mt-2 flex items-center justify-between">
                        <input type="number" min={1} max={line.product.stock} value={line.quantity} onChange={(event) => setCart((current) => current.map((cartLine) => cartLine.product.id === line.product.id ? { ...cartLine, quantity: Number(event.target.value) } : cartLine))} className="w-20 rounded-2xl border border-emerald-200 px-3 py-2 font-black" />
                        <button onClick={() => setCart((current) => current.filter((cartLine) => cartLine.product.id !== line.product.id))} className="font-black text-[#9b3f2d]">{t.remove}</button>
                      </div>
                    </div>
                  );
                })}
                <div className="flex justify-between border-t border-emerald-100 pt-4 text-xl font-black"><span>{t.total}</span><span>{formatMoney(cartTotal, lang)}</span></div>
              </div>
            )}
            <form onSubmit={submitOrder} className="mt-5 space-y-3">
              <input value={customerName} onChange={(event) => setCustomerName(event.target.value)} required placeholder={t.name} className="w-full rounded-2xl border border-emerald-200 px-4 py-3" />
              <input value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} required placeholder={t.email} className="w-full rounded-2xl border border-emerald-200 px-4 py-3" />
              <textarea value={shippingAddress} onChange={(event) => setShippingAddress(event.target.value)} required placeholder={t.address} className="min-h-24 w-full rounded-2xl border border-emerald-200 px-4 py-3" />
              <button disabled={cart.length === 0 || createOrder.isPending} className="w-full rounded-2xl bg-[#047857] px-5 py-4 font-black text-white disabled:bg-emerald-200">
                {createOrder.isPending ? t.placing : t.placeOrder}
              </button>
              {createdOrderId && <Link href={`/orders/${createdOrderId}`} className="block rounded-2xl bg-emerald-50 px-4 py-3 text-center font-black text-emerald-800">{t.success} · {t.viewOrder} #{createdOrderId}</Link>}
            </form>
          </div>
        </aside>
      </main>

      <nav className="fixed bottom-4 left-1/2 z-20 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 justify-around rounded-full bg-[#047857] px-3 py-3 text-sm font-black text-white shadow-2xl lg:hidden">
        <a href="#top">{t.catalog}</a>
        <span>{t.cart}</span>
        <Link href="/admin">{t.admin}</Link>
      </nav>
    </div>
  );
}
