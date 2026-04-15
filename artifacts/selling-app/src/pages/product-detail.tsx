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
import { ArrowLeft, CheckCircle2, ChevronRight, Loader2, Minus, Plus, ShieldCheck, ShoppingBag, Store, MessageCircle } from "lucide-react";

type Lang = "ar" | "fr" | "en";

const WHATSAPP_PHONE_NUMBER = "212783722806";

const copy = {
  ar: { brand: "JA", back: "العودة للتسوق", dashboard: "البائع", loading: "جاري التحميل...", missing: "المنتج غير موجود", checkout: "إتمام الطلب السريع", name: "الاسم الكامل", email: "البريد الإلكتروني", address: "عنوان التوصيل", total: "الإجمالي", buy: "اطلب الآن", placing: "جاري المعالجة...", view: "تتبع الطلب", available: "متوفر", quantity: "الكمية", success: "تم تأكيد طلبك بنجاح!", secure: "تسوق آمن ١٠٠٪", whatsapp: "اطلب عبر واتساب" },
  fr: { brand: "JA", back: "Retour", dashboard: "Vendeur", loading: "Chargement...", missing: "Produit introuvable", checkout: "Achat rapide", name: "Nom complet", email: "Email", address: "Adresse de livraison", total: "Total", buy: "Commander", placing: "Traitement...", view: "Suivre la commande", available: "en stock", quantity: "Quantité", success: "Commande confirmée !", secure: "Paiement 100% sécurisé", whatsapp: "Commander sur WhatsApp" },
  en: { brand: "JA", back: "Back to Shop", dashboard: "Seller", loading: "Loading...", missing: "Product not found", checkout: "Quick Checkout", name: "Full Name", email: "Email Address", address: "Delivery Address", total: "Total", buy: "Buy Now", placing: "Processing...", view: "Track Order", available: "in stock", quantity: "Quantity", success: "Order confirmed!", secure: "100% Secure Checkout", whatsapp: "Order on WhatsApp" },
};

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

const getLang = (): Lang => {
  if (typeof window === "undefined") return "ar";
  const stored = window.localStorage.getItem("storeLang");
  return stored === "fr" || stored === "en" || stored === "ar" ? stored : "ar";
};

const formatMoney = (cents: number, lang: Lang) =>
  new Intl.NumberFormat(lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US", { style: "currency", currency: "MAD", minimumFractionDigits: 0 }).format(cents / 100);

const getProductUrl = (productId: number) => {
  if (typeof window === "undefined") {
    return "";
  }
  return new URL(`${import.meta.env.BASE_URL}products/${productId}`.replace(/\/+/g, "/"), window.location.origin).toString();
};

const getWhatsAppProductUrl = (
  productId: number,
  priceCents: number,
  item: { name: string; description: string; category: string },
  lang: Lang,
) => {
  const productUrl = getProductUrl(productId);
  const price = formatMoney(priceCents, lang);
  const message =
    lang === "ar"
      ? `مرحبا، أريد طلب هذا المنتج من JA:\n${item.name}\nالقسم: ${item.category}\nالسعر: ${price}\n${productUrl}`
      : lang === "fr"
        ? `Bonjour, je veux commander ce produit de JA :\n${item.name}\nCatégorie : ${item.category}\nPrix : ${price}\n${productUrl}`
        : `Hello, I want to order this JA product:\n${item.name}\nCategory: ${item.category}\nPrice: ${price}\n${productUrl}`;
  return `https://wa.me/${WHATSAPP_PHONE_NUMBER}?text=${encodeURIComponent(message)}`;
};

export default function ProductDetail() {
  const params = useParams();
  const id = Number(params.id);
  const [lang] = useState<Lang>(getLang);
  const t = copy[lang];
  const isRtl = lang === "ar";
  const queryClient = useQueryClient();
  const { data: product, isLoading } = useGetProduct(id, { query: { enabled: !!id, queryKey: getGetProductQueryKey(id) } });
  
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  
  const createOrder = useCreateOrder({ 
    mutation: { 
      onSuccess: async () => { 
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }), 
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() }), 
          queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id) })
        ]); 
      } 
    } 
  });

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!product) return;
    const order = await createOrder.mutateAsync({ 
      data: { 
        customerName, 
        customerEmail, 
        shippingAddress, 
        items: [{ productId: product.id, quantity }] 
      } 
    });
    setCreatedOrderId(order.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateQuantity = (delta: number) => {
    if (!product) return;
    setQuantity(current => Math.max(1, Math.min(product.stock, current + delta)));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-4 text-primary">
          <Loader2 className="h-10 w-10 animate-spin" />
          <p className="font-bold text-lg">{t.loading}</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-6 p-8 bg-background rounded-3xl shadow-xl max-w-md w-full text-center">
          <div className="h-20 w-20 bg-muted/50 rounded-full flex items-center justify-center text-muted-foreground">
            <ShoppingBag className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-black">{t.missing}</h2>
          <Link href="/" className="px-6 py-3 bg-primary text-primary-foreground rounded-full font-bold hover:bg-primary/90 transition-colors w-full">
            {t.back}
          </Link>
        </div>
      </div>
    );
  }

  const item = productCopy[product.name]?.[lang] ?? product;
  const whatsAppUrl = getWhatsAppProductUrl(product.id, product.priceCents, item, lang);

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="min-h-screen bg-gradient-to-b from-sky-50 via-background to-background font-sans selection:bg-primary/20 pb-20">
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-sky-100 shadow-sm shadow-sky-100/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 h-16 sm:h-20">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center justify-center h-10 w-10 rounded-full bg-secondary/80 text-foreground hover:bg-primary hover:text-primary-foreground transition-colors group border border-border/50">
              <ArrowLeft className={`h-5 w-5 transition-transform ${isRtl ? 'rotate-180 group-hover:translate-x-1' : 'group-hover:-translate-x-1'}`} />
            </Link>
            <Link href="/" className="hidden sm:flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-black text-sm shadow-md shadow-primary/20">
                JA
              </div>
              <span className="font-bold tracking-tight text-foreground">{t.brand}</span>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/admin" className="flex items-center gap-2 rounded-full bg-secondary/80 px-4 py-2 text-sm font-semibold text-secondary-foreground hover:bg-secondary transition-colors border border-border/50">
              <Store className="h-4 w-4" />
              <span className="hidden sm:inline">{t.dashboard}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-8">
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
                  {t.view}
                </Link>
                <Link 
                  href="/"
                  className="w-full sm:w-auto rounded-xl bg-secondary px-8 py-4 font-bold text-secondary-foreground hover:bg-secondary/80 transition-colors"
                >
                  {t.back}
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] items-start">
            <section className="relative overflow-hidden rounded-[2.5rem] bg-background shadow-xl shadow-black/5 border border-border/50 group">
              <div className="absolute top-4 right-4 z-10 rounded-full bg-background/90 backdrop-blur-sm px-4 py-2 text-sm font-bold text-foreground border border-border/50 shadow-sm flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse"></span>
                {product.stock} {t.available}
              </div>
              
              <div className="aspect-[4/3] sm:aspect-square lg:aspect-[4/3] overflow-hidden bg-secondary/30 relative">
                <img 
                  src={product.imageUrl} 
                  alt={item.name} 
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" 
                />
              </div>
              
              <div className="p-6 sm:p-10 space-y-6 relative z-10 bg-background">
                <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-xs font-bold uppercase tracking-wider text-secondary-foreground border border-border/50">
                  {item.category}
                </div>
                <div>
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-black leading-tight text-foreground mb-4">
                    {item.name}
                  </h1>
                  <p className="text-3xl font-black text-primary">
                    {formatMoney(product.priceCents, lang)}
                  </p>
                </div>
                <div className="h-px w-full bg-border/60"></div>
                <p className="text-lg leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 py-4 font-black text-white transition-all hover:bg-[#1ebe5d] hover:shadow-lg sm:w-auto"
                >
                  <MessageCircle className="h-5 w-5" />
                  {t.whatsapp}
                </a>
              </div>
            </section>
            
            <aside className="rounded-[2.5rem] border border-border/60 bg-background p-6 sm:p-8 shadow-2xl shadow-black/5 sticky top-24">
              <div className="flex items-center gap-3 mb-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <ShoppingBag className="h-6 w-6" />
                </div>
                <h2 className="text-2xl font-black text-foreground">{t.checkout}</h2>
              </div>
              
              <form onSubmit={submitOrder} className="space-y-6">
                <div className="rounded-2xl border border-border/60 bg-secondary/30 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider">{t.quantity}</label>
                    <span className="text-sm font-bold text-foreground">
                      {formatMoney(product.priceCents * quantity, lang)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-background rounded-xl p-1 border border-border/50 shadow-sm">
                    <button 
                      type="button"
                      onClick={() => updateQuantity(-1)}
                      className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/50 text-foreground hover:bg-secondary hover:text-primary transition-colors disabled:opacity-50"
                      disabled={quantity <= 1}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-16 text-center text-lg font-black">{quantity}</span>
                    <button 
                      type="button"
                      onClick={() => updateQuantity(1)}
                      className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/50 text-foreground hover:bg-secondary hover:text-primary transition-colors disabled:opacity-50"
                      disabled={quantity >= product.stock}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <input 
                    required 
                    value={customerName} 
                    onChange={(event) => setCustomerName(event.target.value)} 
                    placeholder={t.name} 
                    className="w-full rounded-xl border border-input bg-background px-4 py-4 text-sm font-medium transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground" 
                  />
                  <input 
                    required 
                    type="email"
                    value={customerEmail} 
                    onChange={(event) => setCustomerEmail(event.target.value)} 
                    placeholder={t.email} 
                    className="w-full rounded-xl border border-input bg-background px-4 py-4 text-sm font-medium transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground" 
                  />
                  <textarea 
                    required 
                    value={shippingAddress} 
                    onChange={(event) => setShippingAddress(event.target.value)} 
                    placeholder={t.address} 
                    className="min-h-[100px] w-full rounded-xl border border-input bg-background px-4 py-4 text-sm font-medium transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground resize-none" 
                  />
                </div>
                
                <div className="pt-2 border-t border-border/60">
                  <div className="flex justify-between items-end mb-6">
                    <span className="text-muted-foreground font-bold">{t.total}</span>
                    <span className="text-3xl font-black text-foreground">{formatMoney(product.priceCents * quantity, lang)}</span>
                  </div>
                  
                  <button 
                    disabled={createOrder.isPending || product.stock === 0} 
                    className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary px-6 py-5 font-bold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/20 disabled:opacity-70"
                  >
                    {createOrder.isPending ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        {t.placing}
                      </>
                    ) : (
                      <>
                        {t.buy}
                        <ChevronRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                  <a
                    href={whatsAppUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 py-4 font-bold text-white transition-all hover:bg-[#1ebe5d] hover:shadow-lg"
                  >
                    <MessageCircle className="h-5 w-5" />
                    {t.whatsapp}
                  </a>
                  
                  <div className="flex items-center justify-center gap-1.5 mt-4 text-sm text-muted-foreground font-medium">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    {t.secure}
                  </div>
                </div>
              </form>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
