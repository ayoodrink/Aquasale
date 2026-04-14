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

const formatMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function ProductDetail() {
  const params = useParams();
  const id = Number(params.id);
  const queryClient = useQueryClient();
  const { data: product, isLoading } = useGetProduct(id, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) },
  });
  const createOrder = useCreateOrder({
    mutation: {
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id) }),
        ]);
      },
    },
  });
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!product) {
      return;
    }

    const order = await createOrder.mutateAsync({
      data: {
        customerName,
        customerEmail,
        shippingAddress,
        items: [{ productId: product.id, quantity }],
      },
    });
    setCreatedOrderId(order.id);
  };

  if (isLoading) {
    return <div className="min-h-screen bg-[#f7efe3] p-8 font-black">Loading product...</div>;
  }

  if (!product) {
    return <div className="min-h-screen bg-[#f7efe3] p-8 font-black">Product not found.</div>;
  }

  return (
    <div className="min-h-screen bg-[#f7efe3] text-[#21160f]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6"><Link href="/" className="text-2xl font-black">Goodshelf</Link><Link href="/admin" className="rounded-full bg-[#21160f] px-4 py-2 text-sm font-black text-white">Seller dashboard</Link></header>
      <main className="mx-auto grid max-w-7xl gap-8 px-6 pb-16 lg:grid-cols-[1fr_420px]">
        <section className="overflow-hidden rounded-[2rem] bg-white shadow-2xl">
          <img src={product.imageUrl} alt={product.name} className="h-[520px] w-full object-cover" />
          <div className="p-8"><p className="text-sm font-bold uppercase tracking-[0.3em] text-[#9a5a24]">{product.category}</p><h1 className="mt-2 text-5xl font-black">{product.name}</h1><p className="mt-4 text-2xl font-black text-[#c65f17]">{formatMoney(product.priceCents)}</p><p className="mt-5 max-w-3xl text-lg text-[#6f5d4f]">{product.description}</p><p className="mt-6 rounded-full bg-[#f7efe3] px-4 py-2 text-sm font-black inline-flex">{product.stock} available</p></div>
        </section>
        <aside className="rounded-[2rem] bg-white p-6 shadow-2xl lg:self-start">
          <h2 className="text-2xl font-black">Quick checkout</h2>
          <form onSubmit={submitOrder} className="mt-5 space-y-3">
            <input type="number" min={1} max={product.stock} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} className="w-full rounded-2xl border border-[#d8c0a1] px-4 py-3 font-bold" />
            <input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Customer name" className="w-full rounded-2xl border border-[#d8c0a1] px-4 py-3" />
            <input required value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} placeholder="Email" className="w-full rounded-2xl border border-[#d8c0a1] px-4 py-3" />
            <textarea required value={shippingAddress} onChange={(event) => setShippingAddress(event.target.value)} placeholder="Shipping address" className="min-h-24 w-full rounded-2xl border border-[#d8c0a1] px-4 py-3" />
            <div className="flex justify-between border-t border-[#eadac6] pt-4 text-xl font-black"><span>Total</span><span>{formatMoney(product.priceCents * quantity)}</span></div>
            <button disabled={createOrder.isPending} className="w-full rounded-2xl bg-[#f26a1b] px-5 py-4 font-black text-white">{createOrder.isPending ? "Placing order..." : "Buy this item"}</button>
            {createdOrderId && <Link href={`/orders/${createdOrderId}`} className="block rounded-2xl bg-[#e6f2d5] px-4 py-3 text-center font-black text-[#385018]">View order #{createdOrderId}</Link>}
          </form>
        </aside>
      </main>
    </div>
  );
}
