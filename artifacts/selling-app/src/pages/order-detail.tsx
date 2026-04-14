import { Link, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetOrderQueryKey,
  getListOrdersQueryKey,
  useGetOrder,
  useUpdateOrderStatus,
} from "@workspace/api-client-react";
import type { UpdateOrderStatusStatus } from "@workspace/api-client-react";

const statuses: UpdateOrderStatusStatus[] = ["new", "paid", "packed", "shipped", "completed", "cancelled"];

const formatMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function OrderDetail() {
  const params = useParams();
  const id = Number(params.id);
  const queryClient = useQueryClient();
  const { data: order, isLoading } = useGetOrder(id, {
    query: { enabled: !!id, queryKey: getGetOrderQueryKey(id) },
  });
  const updateOrderStatus = useUpdateOrderStatus({
    mutation: {
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetOrderQueryKey(id) }),
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() }),
        ]);
      },
    },
  });

  if (isLoading) {
    return <div className="min-h-screen bg-[#f7efe3] p-8 font-black">Loading order...</div>;
  }

  if (!order) {
    return <div className="min-h-screen bg-[#f7efe3] p-8 font-black">Order not found.</div>;
  }

  return (
    <div className="min-h-screen bg-[#f7efe3] text-[#21160f]">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6"><Link href="/" className="text-2xl font-black">Goodshelf</Link><Link href="/admin" className="rounded-full bg-[#21160f] px-4 py-2 text-sm font-black text-white">Back to dashboard</Link></header>
      <main className="mx-auto max-w-5xl px-6 pb-16">
        <section className="rounded-[2rem] bg-white p-8 shadow-2xl">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.3em] text-[#9a5a24]">Order detail</p><h1 className="mt-2 text-5xl font-black">Order #{order.id}</h1><p className="mt-3 text-[#6f5d4f]">Placed by {order.customerName} · {order.customerEmail}</p></div><select value={order.status} onChange={(event) => updateOrderStatus.mutate({ id: order.id, data: { status: event.target.value as UpdateOrderStatusStatus } })} className="rounded-full border border-[#d8c0a1] bg-[#f7efe3] px-4 py-3 font-black">{statuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></div>
          <div className="mt-8 rounded-3xl bg-[#f7efe3] p-5"><p className="text-sm font-bold uppercase tracking-[0.2em] text-[#9a5a24]">Ship to</p><p className="mt-2 text-lg font-bold">{order.shippingAddress}</p></div>
          <div className="mt-8 space-y-4">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-3xl border border-[#eadac6] p-4"><div><p className="font-black">{item.productName}</p><p className="text-sm text-[#6f5d4f]">{item.quantity} × {formatMoney(item.unitPriceCents)}</p></div><p className="font-black text-[#c65f17]">{formatMoney(item.lineTotalCents)}</p></div>
            ))}
          </div>
          <div className="mt-8 flex justify-between border-t border-[#eadac6] pt-6 text-3xl font-black"><span>Total</span><span>{formatMoney(order.totalCents)}</span></div>
        </section>
      </main>
    </div>
  );
}
