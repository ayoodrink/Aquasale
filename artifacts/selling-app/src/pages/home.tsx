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
import { ShoppingBag, ChevronRight, Loader2, Minus, Plus, Trash2, ShieldCheck, CheckCircle2, TrendingUp, Package, Store, MessageCircle } from "lucide-react";

type Lang = "ar" | "fr" | "en";

type CartLine = {
  product: Product;
  quantity: number;
};

const WHATSAPP_PHONE_NUMBER = "212783722806";

const languageNames: Record<Lang, string> = {
  ar: "العربية",
  fr: "Français",
  en: "English",
};

const copy = {
  ar: {
    brand: "JA",
    admin: "البائع",
    badge: "أزياء، عطور، ساعات",
    title: "تسوّق بأناقة وسهولة.",
    subtitle: "اكتشف مجموعتنا المختارة من الملابس والعطور والساعات، بتجربة تسوق سريعة وموثوقة.",
    products: "المنتجات",
    orders: "الطلبات",
    sales: "المبيعات",
    categories: "الأقسام",
    featured: "الأكثر مبيعاً",
    catalog: "جميع المنتجات",
    cart: "سلة المشتريات",
    emptyCart: "السلة فارغة. ابدأ التسوق الآن!",
    items: "عناصر",
    total: "الإجمالي",
    name: "الاسم الكامل",
    email: "البريد الإلكتروني",
    address: "عنوان التوصيل",
    placeOrder: "إتمام الطلب",
    placing: "جاري المعالجة...",
    viewOrder: "تتبع الطلب",
    add: "أضف للسلة",
    details: "عرض التفاصيل",
    inStock: "متوفر",
    loading: "جاري التحميل...",
    remove: "إزالة",
    success: "تم تأكيد طلبك بنجاح!",
    secure: "تسوق آمن ١٠٠٪",
    whatsapp: "اطلب عبر واتساب",
  },
  fr: {
    brand: "JA",
    admin: "Vendeur",
    badge: "Mode, Parfums, Montres",
    title: "Achetez avec élégance.",
    subtitle: "Découvrez notre sélection de vêtements, parfums et montres avec une expérience d'achat rapide et fiable.",
    products: "Produits",
    orders: "Commandes",
    sales: "Ventes",
    categories: "Catégories",
    featured: "Sélectionnés pour vous",
    catalog: "Tous les articles",
    cart: "Votre Panier",
    emptyCart: "Votre panier est vide. Commencez à faire vos achats !",
    items: "articles",
    total: "Total",
    name: "Nom complet",
    email: "Adresse e-mail",
    address: "Adresse de livraison",
    placeOrder: "Commander",
    placing: "Traitement...",
    viewOrder: "Suivre la commande",
    add: "Ajouter",
    details: "Détails",
    inStock: "en stock",
    loading: "Chargement...",
    remove: "Retirer",
    success: "Commande confirmée avec succès !",
    secure: "Paiement 100% sécurisé",
    whatsapp: "Commander sur WhatsApp",
  },
  en: {
    brand: "JA",
    admin: "Seller",
    badge: "Fashion, Perfumes, Watches",
    title: "Shop with elegance.",
    subtitle: "Discover our curated collection of clothing, perfumes, and watches with a fast and reliable shopping experience.",
    products: "Products",
    orders: "Orders",
    sales: "Sales",
    categories: "Categories",
    featured: "Featured Picks",
    catalog: "All Items",
    cart: "Your Cart",
    emptyCart: "Your cart is empty. Start shopping now!",
    items: "items",
    total: "Total",
    name: "Full Name",
    email: "Email Address",
    address: "Delivery Address",
    placeOrder: "Place Order",
    placing: "Processing...",
    viewOrder: "Track Order",
    add: "Add to Cart",
    details: "View Details",
    inStock: "in stock",
    loading: "Loading...",
    remove: "Remove",
    success: "Order confirmed successfully!",
    secure: "100% Secure Checkout",
    whatsapp: "Order on WhatsApp",
  },
} satisfies Record<Lang, Record<string, string>>;

const productCopy: Record<string, Record<Lang, { name: string; description: string; category: string }>> = {
  "Modern Linen Shirt": {
    ar: { name: "قميص كتان عصري", description: "قميص خفيف ومريح مناسب للعمل والخروج اليومي.", category: "أزياء" },
    fr: { name: "Chemise en lin moderne", description: "Chemise légère et confortable pour le travail et les sorties.", category: "Mode" },
    en: { name: "Modern Linen Shirt", description: "A light, comfortable shirt for work and daily outings.", category: "Fashion" },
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
    ar: { name: "حذاء رياضي يومي", description: "حذاء بسيط ومريح للمشي والاستخدام اليومي.", category: "أزياء" },
    fr: { name: "Baskets quotidiennes", description: "Des baskets simples et confortables pour tous les jours.", category: "Mode" },
    en: { name: "Everyday Sneakers", description: "Simple comfortable sneakers for walking and daily use.", category: "Fashion" },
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
    minimumFractionDigits: 0,
  }).format(cents / 100);

const localizeProduct = (product: Product, lang: Lang) =>
  productCopy[product.name]?.[lang] ?? {
    name: product.name,
    description: product.description,
    category: product.category,
  };

const getProductUrl = (productId: number) => {
  if (typeof window === "undefined") {
    return "";
  }
  return new URL(`${import.meta.env.BASE_URL}products/${productId}`.replace(/\/+/g, "/"), window.location.origin).toString();
};

const getWhatsAppProductUrl = (
  product: Product,
  item: { name: string; description: string; category: string },
  lang: Lang,
) => {
  const productUrl = getProductUrl(product.id);
  const price = formatMoney(product.priceCents, lang);
  const message =
    lang === "ar"
      ? `مرحبا، أريد طلب هذا المنتج من JA:\n${item.name}\nالقسم: ${item.category}\nالسعر: ${price}\n${productUrl}`
      : lang === "fr"
        ? `Bonjour, je veux commander ce produit de JA :\n${item.name}\nCatégorie : ${item.category}\nPrix : ${price}\n${productUrl}`
        : `Hello, I want to order this JA product:\n${item.name}\nCategory: ${item.category}\nPrice: ${price}\n${productUrl}`;
  return `https://wa.me/${WHATSAPP_PHONE_NUMBER}?text=${encodeURIComponent(message)}`;
};

export default function Home() {
  const queryClient = useQueryClient();
  const [lang, setLangState] = useState<Lang>(getInitialLang);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  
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
    document.documentElement.dir = nextLang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = nextLang;
  };

  const featuredProducts = useMemo(
    () => products.filter((product) => product.featured),
    [products],
  );
  
  const categories = useMemo(
    () => [...new Set(products.map((product) => localizeProduct(product, lang).category))],
    [products, lang],
  );
  
  const filteredProducts = useMemo(
    () => activeCategory ? products.filter(p => localizeProduct(p, lang).category === activeCategory) : products,
    [products, activeCategory, lang]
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

  const updateQuantity = (productId: number, delta: number, max: number) => {
    setCart(current => current.map(line => {
      if (line.product.id === productId) {
        const newQ = Math.max(1, Math.min(max, line.quantity + delta));
        return { ...line, quantity: newQ };
      }
      return line;
    }));
  };

  const removeFromCart = (productId: number) => {
    setCart(current => current.filter(line => line.product.id !== productId));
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="min-h-screen bg-gradient-to-b from-sky-50 via-background to-background font-sans selection:bg-primary/20">
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-sky-100 shadow-sm shadow-sky-100/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 h-16 sm:h-20">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-xl shadow-lg shadow-primary/20">
              JA
            </div>
            <span className="hidden sm:block text-xl font-bold tracking-tight text-foreground">{t.brand}</span>
          </Link>
          
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center rounded-full bg-secondary/80 p-1 border border-border/50">
              {(Object.keys(languageNames) as Lang[]).map((language) => (
                <button
                  key={language}
                  onClick={() => changeLang(language)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all duration-200 ${
                    lang === language 
                      ? "bg-background text-foreground shadow-sm" 
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {languageNames[language]}
                </button>
              ))}
            </div>
            
            <Link 
              href="/admin" 
              className="hidden items-center gap-2 rounded-full bg-secondary/80 px-4 py-2 text-sm font-semibold text-secondary-foreground hover:bg-secondary transition-colors border border-border/50 sm:flex"
            >
              <Store className="h-4 w-4" />
              {t.admin}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 pb-32 sm:pb-24">
        {createdOrderId ? (
          <div className="max-w-2xl mx-auto mt-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="rounded-[2rem] bg-background border border-primary/20 p-8 sm:p-12 text-center shadow-2xl shadow-primary/5">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-primary/10 text-primary mb-6">
                <CheckCircle2 className="h-12 w-12" />
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-foreground mb-4">{t.success}</h2>
              <p className="text-muted-foreground mb-8">
                Your order #{createdOrderId} has been received and is being processed.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link 
                  href={`/orders/${createdOrderId}`} 
                  className="w-full sm:w-auto rounded-xl bg-primary px-8 py-4 font-bold text-primary-foreground hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
                >
                  {t.viewOrder}
                </Link>
                <button 
                  onClick={() => setCreatedOrderId(null)}
                  className="w-full sm:w-auto rounded-xl bg-secondary px-8 py-4 font-bold text-secondary-foreground hover:bg-secondary/80 transition-colors"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px] items-start">
            <div className="space-y-12">
              <section className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-sky-400 via-cyan-400 to-blue-500 text-white p-8 sm:p-12 shadow-2xl shadow-sky-200/60">
                <div className="absolute top-0 right-0 -mr-20 -mt-20 h-64 w-64 rounded-full bg-white/25 blur-3xl mix-blend-soft-light"></div>
                <div className="absolute bottom-0 left-0 -ml-20 -mb-20 h-64 w-64 rounded-full bg-blue-200/25 blur-3xl mix-blend-soft-light"></div>
                
                <div className="relative z-10 max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-md px-4 py-2 text-xs font-bold uppercase tracking-wider text-white mb-6 border border-white/30">
                    <span className="flex h-2 w-2 rounded-full bg-white animate-pulse"></span>
                    {t.badge}
                  </div>
                  <h1 className="text-4xl sm:text-5xl md:text-6xl font-black leading-[1.1] mb-6 tracking-tight">
                    {t.title}
                  </h1>
                  <p className="text-lg sm:text-xl text-white/85 leading-relaxed mb-10 max-w-xl">
                    {t.subtitle}
                  </p>
                  
                  {summary && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-white/25 pt-8">
                      <div>
                        <div className="text-3xl font-black text-white mb-1">{summary.productCount}</div>
                        <div className="text-sm font-medium text-white/75">{t.products}</div>
                      </div>
                      <div>
                        <div className="text-3xl font-black text-white mb-1">{summary.orderCount}</div>
                        <div className="text-sm font-medium text-white/75">{t.orders}</div>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <div className="text-2xl font-black text-white mb-1 mt-1 truncate">
                          {formatMoney(summary.totalRevenueCents, lang)}
                        </div>
                        <div className="text-sm font-medium text-white/75">{t.sales}</div>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {categories.length > 0 && (
                <section>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold tracking-tight text-foreground">{t.categories}</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setActiveCategory(null)}
                      className={`rounded-full px-6 py-2.5 text-sm font-bold transition-all duration-200 ${
                        activeCategory === null 
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                          : "bg-background text-muted-foreground border border-border hover:border-primary/30 hover:text-foreground"
                      }`}
                    >
                      {t.catalog}
                    </button>
                    {categories.map((category) => (
                      <button 
                        key={category}
                        onClick={() => setActiveCategory(category)}
                        className={`rounded-full px-6 py-2.5 text-sm font-bold transition-all duration-200 ${
                          activeCategory === category 
                            ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                            : "bg-background text-muted-foreground border border-border hover:border-primary/30 hover:text-foreground"
                        }`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {activeCategory === null && featuredProducts.length > 0 && (
                <section>
                  <h2 className="mb-6 text-2xl font-bold tracking-tight text-foreground">{t.featured}</h2>
                  <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
                    {featuredProducts.map((product) => {
                      const item = localizeProduct(product, lang);
                      const whatsAppUrl = getWhatsAppProductUrl(product, item, lang);
                      return (
                        <div key={product.id} className="group relative flex flex-col overflow-hidden rounded-[2rem] bg-background border border-border/50 shadow-sm transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1">
                          <a href={whatsAppUrl} target="_blank" rel="noreferrer" className="absolute inset-0 z-0" aria-label={t.whatsapp} />
                          <div className="relative aspect-[4/3] overflow-hidden bg-secondary/30">
                            <div className="absolute top-4 right-4 z-10 rounded-full bg-background/90 backdrop-blur-sm px-3 py-1 text-xs font-bold text-foreground border border-border/50">
                              {product.stock > 0 ? (
                                <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-primary"></span>{t.inStock}</span>
                              ) : (
                                <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-red-500"></span>Out</span>
                              )}
                            </div>
                            <img 
                              src={product.imageUrl} 
                              alt={item.name} 
                              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" 
                            />
                          </div>
                          <div className="flex flex-1 flex-col p-5 sm:p-6 relative z-10 pointer-events-none">
                            <p className="text-xs font-bold tracking-wider text-primary mb-2 uppercase">{item.category}</p>
                            <h3 className="text-lg font-bold text-foreground leading-tight mb-2">{item.name}</h3>
                            <p className="line-clamp-2 text-sm text-muted-foreground mb-4 flex-1">{item.description}</p>
                            
                            <div className="flex items-center justify-between mt-auto pointer-events-auto">
                              <p className="text-xl font-black text-foreground">{formatMoney(product.priceCents, lang)}</p>
                              <div className="flex items-center gap-2">
                                <a
                                  href={whatsAppUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white transition-transform hover:scale-110 hover:shadow-lg"
                                  aria-label={t.whatsapp}
                                >
                                  <MessageCircle className="h-5 w-5" />
                                </a>
                                <button
                                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(product); }}
                                  disabled={product.stock === 0}
                                  className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-110 hover:shadow-lg hover:shadow-primary/20 disabled:opacity-50 disabled:hover:scale-100"
                                  aria-label={t.add}
                                >
                                  <Plus className="h-5 w-5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <section id="catalog">
                <h2 className="mb-6 text-2xl font-bold tracking-tight text-foreground">
                  {activeCategory ? activeCategory : t.catalog}
                </h2>
                
                {isLoading ? (
                  <div className="flex h-64 items-center justify-center rounded-[2rem] border border-border border-dashed bg-background">
                    <div className="flex flex-col items-center text-muted-foreground">
                      <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
                      <p className="font-medium">{t.loading}</p>
                    </div>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="flex h-64 items-center justify-center rounded-[2rem] border border-border border-dashed bg-background">
                    <p className="font-medium text-muted-foreground">No products found.</p>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {filteredProducts.map((product) => {
                      const item = localizeProduct(product, lang);
                      const whatsAppUrl = getWhatsAppProductUrl(product, item, lang);
                      return (
                        <div key={product.id} className="group relative flex gap-4 rounded-[1.5rem] bg-background p-3 border border-border/50 shadow-sm transition-all hover:shadow-md hover:border-primary/20">
                          <a href={whatsAppUrl} target="_blank" rel="noreferrer" className="absolute inset-0 z-0" aria-label={t.whatsapp} />
                          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[1rem] bg-secondary/30">
                            <img 
                              src={product.imageUrl} 
                              alt={item.name} 
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" 
                            />
                          </div>
                          <div className="flex flex-1 flex-col py-1 relative z-10 pointer-events-none">
                            <p className="text-[10px] font-bold tracking-wider text-primary mb-1 uppercase">{item.category}</p>
                            <h3 className="font-bold text-foreground leading-tight line-clamp-1">{item.name}</h3>
                            <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{item.description}</p>
                            
                            <div className="mt-auto flex items-center justify-between pointer-events-auto">
                              <p className="font-black text-foreground">{formatMoney(product.priceCents, lang)}</p>
                              <div className="flex items-center gap-2">
                                <a
                                  href={whatsAppUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-1 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1ebe5d]"
                                  aria-label={t.whatsapp}
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  <span className="hidden sm:inline">{t.whatsapp}</span>
                                </a>
                                <button
                                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(product); }}
                                  disabled={product.stock === 0}
                                  className="rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
                                >
                                  {t.add}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            <aside className="sticky top-24 z-30">
              <div className="rounded-[2.5rem] bg-background border border-border/60 p-6 sm:p-8 shadow-xl shadow-black/5 flex flex-col max-h-[calc(100vh-8rem)]">
                <div className="flex items-center justify-between mb-8 shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <ShoppingBag className="h-5 w-5" />
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight text-foreground">{t.cart}</h2>
                  </div>
                  <span className="flex h-7 min-w-[1.75rem] items-center justify-center rounded-full bg-primary px-2 text-xs font-bold text-primary-foreground">
                    {cart.reduce((acc, line) => acc + line.quantity, 0)}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-4 custom-scrollbar">
                  {cart.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                      <Package className="h-12 w-12 mb-4 opacity-20" />
                      <p className="font-medium">{t.emptyCart}</p>
                    </div>
                  ) : (
                    cart.map((line) => {
                      const item = localizeProduct(line.product, lang);
                      return (
                        <div key={line.product.id} className="flex gap-4">
                          <img src={line.product.imageUrl} alt={item.name} className="h-16 w-16 rounded-xl object-cover border border-border/50" />
                          <div className="flex flex-1 flex-col justify-between py-0.5">
                            <div className="flex justify-between gap-2 items-start">
                              <p className="font-bold text-sm leading-tight text-foreground line-clamp-2">{item.name}</p>
                              <button 
                                onClick={() => removeFromCart(line.product.id)}
                                className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            <div className="flex items-center justify-between mt-2">
                              <p className="font-bold text-sm text-primary">
                                {formatMoney(line.product.priceCents * line.quantity, lang)}
                              </p>
                              <div className="flex items-center rounded-full border border-border/60 bg-secondary/30 p-0.5">
                                <button 
                                  onClick={() => updateQuantity(line.product.id, -1, line.product.stock)}
                                  className="flex h-6 w-6 items-center justify-center rounded-full bg-background shadow-sm text-foreground hover:text-primary transition-colors disabled:opacity-50"
                                  disabled={line.quantity <= 1}
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-6 text-center text-xs font-bold">{line.quantity}</span>
                                <button 
                                  onClick={() => updateQuantity(line.product.id, 1, line.product.stock)}
                                  className="flex h-6 w-6 items-center justify-center rounded-full bg-background shadow-sm text-foreground hover:text-primary transition-colors disabled:opacity-50"
                                  disabled={line.quantity >= line.product.stock}
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-border shrink-0">
                    <div className="flex items-center justify-between mb-6">
                      <span className="text-muted-foreground font-medium">{t.total}</span>
                      <span className="text-2xl font-black text-foreground">{formatMoney(cartTotal, lang)}</span>
                    </div>
                    
                    <form onSubmit={submitOrder} className="space-y-3">
                      <div className="space-y-3 relative">
                        <input 
                          value={customerName} 
                          onChange={(event) => setCustomerName(event.target.value)} 
                          required 
                          placeholder={t.name} 
                          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm font-medium transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground" 
                        />
                        <input 
                          type="email"
                          value={customerEmail} 
                          onChange={(event) => setCustomerEmail(event.target.value)} 
                          required 
                          placeholder={t.email} 
                          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm font-medium transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground" 
                        />
                        <textarea 
                          value={shippingAddress} 
                          onChange={(event) => setShippingAddress(event.target.value)} 
                          required 
                          placeholder={t.address} 
                          className="min-h-[80px] w-full rounded-xl border border-input bg-background px-4 py-3 text-sm font-medium transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground resize-none" 
                        />
                      </div>
                      
                      <button 
                        disabled={createOrder.isPending} 
                        className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary px-6 py-4 font-bold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/20 disabled:opacity-70 mt-2"
                      >
                        {createOrder.isPending ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin" />
                            {t.placing}
                          </>
                        ) : (
                          <>
                            {t.placeOrder}
                            <ChevronRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                          </>
                        )}
                      </button>
                      
                      <div className="flex items-center justify-center gap-1.5 mt-4 text-xs text-muted-foreground font-medium">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                        {t.secure}
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      <nav className="fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-3rem)] max-w-sm -translate-x-1/2 items-center justify-around rounded-full border border-sky-100 bg-background/95 backdrop-blur-xl px-2 py-2 text-xs font-bold text-muted-foreground shadow-2xl shadow-sky-100/80 lg:hidden">
        <a href="#catalog" className="flex flex-col items-center gap-1 p-2 hover:text-primary transition-colors">
          <Store className="h-5 w-5" />
          <span>{t.catalog}</span>
        </a>
        <div className="relative">
          <button 
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex h-12 w-12 -translate-y-4 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 ring-4 ring-background transition-transform active:scale-95"
          >
            <ShoppingBag className="h-5 w-5" />
            {cart.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-foreground text-[10px] font-black text-background">
                {cart.reduce((a, c) => a + c.quantity, 0)}
              </span>
            )}
          </button>
        </div>
        <Link href="/admin" className="flex flex-col items-center gap-1 p-2 hover:text-primary transition-colors">
          <TrendingUp className="h-5 w-5" />
          <span>{t.admin}</span>
        </Link>
      </nav>
    </div>
  );
}
