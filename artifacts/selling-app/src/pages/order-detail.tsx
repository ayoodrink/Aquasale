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

type Lang = "ar" | "fr" | "en";

const statuses: UpdateOrderStatusStatus[] = ["new", "paid", "packed", "shipped", "completed", "cancelled"];

const copy = {
  ar: { brand: "أناقة ستور", dashboard: "لوحة المتجر", loading: "جاري تحميل الطلب...", missing: "الطلب غير موجود", detail: "تفاصيل الطلب", order: "طلب", by: "باسم", ship: "عنوان التوصيل", total: "المجموع" },
  fr: { brand: "Anaqa Store", dashboard: "Tableau vendeur", loading: "Chargement de la commande...", missing: "Commande introuvable", detail: "Détail de commande", order: "Commande", by: "Par", ship: "Adresse de livraison", total: "Total" },
  en: { brand: "Anaqa Store", dashboard: "Seller dashboard", loading: "Loading order...", missing: "Order not found", detail: "Order detail", order: "Order", by: "By", ship: "Delivery address", total: "Total" },
};

const getLang = (): Lang => {
  if (typeof window === "undefined") return "ar";
  const stored = window.localStorage.getItem("storeLang");
  return stored === "fr" || stored === "en" || stored === "ar" ? stored : "ar";
};

const formatMoney = (cents: number, lang: Lang) =>
  new Intl.NumberFormat(lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US", { style: "currency", currency: "MAD" }).format(cents / 100);

export default function OrderDetail() {
  const params = useParams();
  const id = Number(params.id);
  const [lang] = useState<Lang>(getLang);
  const t = copy[lang];
  const queryClient = useQueryClient();
  const { data: order, isLoading } = useGetOrder(id, { query: { enabled: !!id, queryKey: getGetOrderQueryKey(id) } });
  const updateOrderStatus = useUpdateOrderStatus({ mutation: { onSuccess: async () => { await Promise.all([queryClient.invalidateQueries({ queryKey: getGetOrderQueryKey(id) }), queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() })]); } } });

  if (isLoading) return <div className="min-h-screen bg-white p-8 font-black text-[#064e3b]">{t.loading}</div>;
  if (!order) return <div className="min-h-screen bg-white p-8 font-black text-[#064e3b]">{t.missing}</div>;

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-white text-[#063f30]">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="text-2xl font-black">{t.brand}</Link>
        <Link href="/admin" className="rounded-full bg-[#047857] px-4 py-2 text-sm font-black text-white">{t.dashboard}</Link>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
        <section className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><p className="text-sm font-black text-emerald-700">{t.detail}</p><h1 className="mt-2 text-4xl font-black text-[#064e3b]">{t.order} #{order.id}</h1><p className="mt-3 text-[#42675b]">{t.by} {order.customerName} · {order.customerEmail}</p></div>
            <select value={order.status} onChange={(event) => updateOrderStatus.mutate({ id: order.id, data: { status: event.target.value as UpdateOrderStatusStatus } })} className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-3 font-black text-emerald-800">{statuses.map((status) => <option key={status} value={status}>{status}</option>)}</select>
          </div>
          <div className="mt-6 rounded-3xl bg-emerald-50 p-5"><p className="text-sm font-black text-emerald-700">{t.ship}</p><p className="mt-2 text-lg font-bold">{order.shippingAddress}</p></div>
          <div className="mt-6 space-y-3">{order.items.map((item) => <div key={item.id} className="flex items-center justify-between rounded-3xl border border-emerald-100 p-4"><div><p className="font-black">{item.productName}</p><p className="text-sm text-[#42675b]">{item.quantity} × {formatMoney(item.unitPriceCents, lang)}</p></div><p className="font-black text-emerald-700">{formatMoney(item.lineTotalCents, lang)}</p></div>)}</div>
          <div className="mt-6 flex justify-between border-t border-emerald-100 pt-6 text-3xl font-black"><span>{t.total}</span><span>{formatMoney(order.totalCents, lang)}</span></div>
        </section>
      </main>
    </div>
  );
}
