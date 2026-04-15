import { Link, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetOrderQueryKey,
  getListOrdersQueryKey,
  useGetOrder,
  useUpdateOrderStatus,
} from "@workspace/api-client-react";
import type { UpdateOrderStatusStatus } from "@workspace/api-client-react";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Clock, Loader2, MapPin, Package, ShieldCheck, ShoppingBag, Store, User } from "lucide-react";

type Lang = "ar" | "fr" | "en";

const statuses: { value: UpdateOrderStatusStatus, label: string, color: string, icon: React.ReactNode }[] = [
  { value: "new", label: "New", color: "bg-blue-100 text-blue-700 border-blue-200", icon: <CheckCircle2 className="w-4 h-4" /> },
  { value: "paid", label: "Paid", color: "bg-purple-100 text-purple-700 border-purple-200", icon: <CheckCircle2 className="w-4 h-4" /> },
  { value: "packed", label: "Packed", color: "bg-amber-100 text-amber-700 border-amber-200", icon: <Package className="w-4 h-4" /> },
  { value: "shipped", label: "Shipped", color: "bg-orange-100 text-orange-700 border-orange-200", icon: <Clock className="w-4 h-4" /> },
  { value: "completed", label: "Completed", color: "bg-primary/20 text-primary border-primary/30", icon: <CheckCircle2 className="w-4 h-4" /> },
  { value: "cancelled", label: "Cancelled", color: "bg-red-100 text-red-700 border-red-200", icon: <CheckCircle2 className="w-4 h-4" /> }
];

const copy = {
  ar: { brand: "JA", back: "العودة", dashboard: "البائع", loading: "جاري التحميل...", missing: "الطلب غير موجود", detail: "تتبع الطلب", order: "الطلب", by: "العميل", ship: "معلومات التوصيل", total: "الإجمالي", status: "حالة الطلب", date: "تاريخ الطلب", items: "المنتجات المطلوبة" },
  fr: { brand: "JA", back: "Retour", dashboard: "Vendeur", loading: "Chargement...", missing: "Commande introuvable", detail: "Détail de la commande", order: "Commande", by: "Client", ship: "Adresse de livraison", total: "Total", status: "Statut", date: "Date", items: "Articles commandés" },
  en: { brand: "JA", back: "Back", dashboard: "Seller", loading: "Loading...", missing: "Order not found", detail: "Order Tracker", order: "Order", by: "Customer", ship: "Delivery Information", total: "Total", status: "Order Status", date: "Order Date", items: "Ordered Items" },
};

const getLang = (): Lang => {
  if (typeof window === "undefined") return "ar";
  const stored = window.localStorage.getItem("storeLang");
  return stored === "fr" || stored === "en" || stored === "ar" ? stored : "ar";
};

const formatMoney = (cents: number, lang: Lang) =>
  new Intl.NumberFormat(lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US", { style: "currency", currency: "MAD", minimumFractionDigits: 0 }).format(cents / 100);

export default function OrderDetail() {
  const params = useParams();
  const id = Number(params.id);
  const [lang] = useState<Lang>(getLang);
  const t = copy[lang];
  const isRtl = lang === "ar";
  const queryClient = useQueryClient();
  
  const { data: order, isLoading } = useGetOrder(id, { query: { enabled: !!id, queryKey: getGetOrderQueryKey(id) } });
  const updateOrderStatus = useUpdateOrderStatus({ 
    mutation: { 
      onSuccess: async () => { 
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetOrderQueryKey(id) }), 
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() })
        ]); 
      } 
    } 
  });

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

  if (!order) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-6 p-8 bg-background rounded-3xl shadow-xl max-w-md w-full text-center">
          <div className="h-20 w-20 bg-muted/50 rounded-full flex items-center justify-center text-muted-foreground">
            <Package className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-black">{t.missing}</h2>
          <Link href="/" className="px-6 py-3 bg-primary text-primary-foreground rounded-full font-bold hover:bg-primary/90 transition-colors w-full">
            {t.back}
          </Link>
        </div>
      </div>
    );
  }

  const currentStatus = statuses.find(s => s.value === order.status) || statuses[0];

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="min-h-screen bg-gradient-to-b from-sky-50 via-background to-background font-sans selection:bg-primary/20 pb-20">
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-sky-100 shadow-sm shadow-sky-100/60">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6 h-16 sm:h-20">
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

      <main className="mx-auto max-w-5xl px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground">{t.detail}</h1>
            <p className="text-sm font-medium text-muted-foreground">{t.order} #{order.id.toString().padStart(4, '0')}</p>
          </div>
        </div>

        <section className="rounded-[2.5rem] border border-border/60 bg-background p-6 sm:p-8 shadow-xl shadow-black/5">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4" /> {t.status}
                </h3>
                <div className="flex items-center gap-3">
                  <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-bold ${currentStatus.color}`}>
                    {currentStatus.icon}
                    {currentStatus.label}
                  </div>
                  
                  {/* Admin Status Override */}
                  <select 
                    value={order.status} 
                    onChange={(event) => updateOrderStatus.mutate({ id: order.id, data: { status: event.target.value as UpdateOrderStatusStatus } })} 
                    className="rounded-xl border border-input bg-background px-3 py-2.5 text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                  >
                    {statuses.map((status) => <option key={status.value} value={status.value}>Change: {status.label}</option>)}
                  </select>
                </div>
              </div>
              
              <div>
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                  <User className="w-4 h-4" /> {t.by}
                </h3>
                <p className="font-bold text-foreground text-lg leading-tight">{order.customerName}</p>
                <p className="text-sm text-muted-foreground">{order.customerEmail}</p>
              </div>
            </div>
            
            <div className="lg:col-span-2">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4" /> {t.ship}
              </h3>
              <div className="rounded-2xl bg-secondary/30 border border-border/50 p-5 h-[calc(100%-2rem)]">
                <p className="font-medium text-foreground whitespace-pre-wrap leading-relaxed">{order.shippingAddress}</p>
              </div>
            </div>
            
          </div>
        </section>

        <section className="rounded-[2.5rem] border border-border/60 bg-background p-6 sm:p-8 shadow-xl shadow-black/5">
          <h2 className="text-xl font-bold tracking-tight mb-6 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-primary" />
            {t.items}
          </h2>
          
          <div className="space-y-4">
            {order.items.map((item) => (
              <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border/50 bg-secondary/10 p-4 transition-colors hover:bg-secondary/30">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-background border border-border/50 shadow-sm text-primary font-bold text-sm">
                    {item.quantity}x
                  </div>
                  <div>
                    <p className="font-bold text-foreground">{item.productName}</p>
                    <p className="text-sm text-muted-foreground">{formatMoney(item.unitPriceCents, lang)} each</p>
                  </div>
                </div>
                <p className="font-black text-primary text-lg self-end sm:self-auto">
                  {formatMoney(item.lineTotalCents, lang)}
                </p>
              </div>
            ))}
          </div>
          
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl bg-primary p-6 text-primary-foreground shadow-lg shadow-primary/20">
            <div className="flex items-center gap-2 opacity-80">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-sm font-bold uppercase tracking-wider">{t.secure}</span>
            </div>
            <div className="flex items-end gap-4 text-center sm:text-right">
              <span className="text-sm font-bold text-primary-foreground/70 mb-1">{t.total}</span>
              <span className="text-4xl font-black">{formatMoney(order.totalCents, lang)}</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
