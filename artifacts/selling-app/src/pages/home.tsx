import { useMemo, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListOrdersQueryKey,
  getListProductsQueryKey,
  useCreateOrder,
  useGetDashboardSummary,
  useHealthCheck,
  useListProducts,
} from "@workspace/api-client-react";
import type { Product } from "@workspace/api-client-react";

type CartLine = {
  product: Product;
  quantity: number;
};

const formatMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function Home() {
  const queryClient = useQueryClient();
  const { data: health } = useHealthCheck();
  const { data: products = [], isLoading } = useListProducts();
  const { data: summary } = useGetDashboardSummary();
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
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);

  const featuredProducts = useMemo(
    () => products.filter((product) => product.featured),
    [products],
  );
  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))],
    [products],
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

  const updateQuantity = (productId: number, quantity: number) => {
    setCart((current) =>
      current.map((line) =>
        line.product.id === productId
          ? { ...line, quantity: Math.max(1, Math.min(quantity, line.product.stock)) }
          : line,
      ),
    );
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (cart.length === 0) {
      return;
    }

    const order = await createOrder.mutateAsync({
      data: {
        customerName,
        customerEmail,
        shippingAddress,
        items: cart.map((line) => ({
          productId: line.product.id,
          quantity: line.quantity,
        })),
      },
    });

    setCreatedOrderId(order.id);
    setCart([]);
    setCustomerName("");
    setCustomerEmail("");
    setShippingAddress("");
  };

  return (
    <div className="min-h-screen bg-[#f7efe3] text-[#21160f]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link href="/" className="text-2xl font-black tracking-tight">
          Goodshelf
        </Link>
        <nav className="flex items-center gap-3 text-sm font-semibold">
          <span className="rounded-full border border-[#d8c0a1] bg-white/60 px-3 py-1">
            API {health?.status === "ok" ? "online" : "checking"}
          </span>
          <Link className="rounded-full bg-[#21160f] px-4 py-2 text-white transition hover:-translate-y-0.5" href="/admin">
            Seller dashboard
          </Link>
        </nav>
      </header>

      <main className="mx-auto grid max-w-7xl gap-8 px-6 pb-16 lg:grid-cols-[1fr_380px]">
        <section className="space-y-8">
          <div className="overflow-hidden rounded-[2rem] bg-[#21160f] p-8 text-white shadow-2xl">
            <div className="max-w-3xl">
              <p className="mb-4 inline-flex rounded-full bg-[#ff9e42]/20 px-4 py-2 text-sm font-bold text-[#ffd1a3]">
                Independent shop command center
              </p>
              <h1 className="text-5xl font-black leading-tight md:text-7xl">
                Sell beautiful goods without losing track of the details.
              </h1>
              <p className="mt-6 max-w-2xl text-lg text-[#e9d5bd]">
                A live storefront with inventory, checkout, order tracking, and seller controls built into one focused workspace.
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-3xl font-black">{summary?.productCount ?? 0}</p>
                  <p className="text-sm text-[#e9d5bd]">products ready</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-3xl font-black">{summary?.orderCount ?? 0}</p>
                  <p className="text-sm text-[#e9d5bd]">orders logged</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-3xl font-black">{formatMoney(summary?.totalRevenueCents ?? 0)}</p>
                  <p className="text-sm text-[#e9d5bd]">tracked revenue</p>
                </div>
              </div>
            </div>
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <span key={category} className="rounded-full border border-[#d8c0a1] bg-white/70 px-4 py-2 text-sm font-bold">
                  {category}
                </span>
              ))}
            </div>
          )}

          {featuredProducts.length > 0 && (
            <section>
              <div className="mb-4 flex items-end justify-between">
                <div>
                  <p className="text-sm font-bold uppercase tracking-[0.3em] text-[#9a5a24]">Featured</p>
                  <h2 className="text-3xl font-black">Owner picks</h2>
                </div>
              </div>
              <div className="grid gap-5 md:grid-cols-3">
                {featuredProducts.map((product) => (
                  <article key={product.id} className="group overflow-hidden rounded-3xl bg-white shadow-lg transition hover:-translate-y-1 hover:shadow-2xl">
                    <img src={product.imageUrl} alt={product.name} className="h-52 w-full object-cover transition duration-500 group-hover:scale-105" />
                    <div className="space-y-3 p-5">
                      <div className="flex items-start justify-between gap-4">
                        <h3 className="text-xl font-black">{product.name}</h3>
                        <p className="font-black text-[#c65f17]">{formatMoney(product.priceCents)}</p>
                      </div>
                      <p className="line-clamp-2 text-sm text-[#6f5d4f]">{product.description}</p>
                      <div className="flex gap-2">
                        <button onClick={() => addToCart(product)} className="flex-1 rounded-full bg-[#f26a1b] px-4 py-2 font-black text-white transition hover:bg-[#d8560b]">
                          Add to cart
                        </button>
                        <Link href={`/products/${product.id}`} className="rounded-full border border-[#d8c0a1] px-4 py-2 font-bold transition hover:bg-[#f7efe3]">
                          Details
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section>
            <div className="mb-4">
              <p className="text-sm font-bold uppercase tracking-[0.3em] text-[#9a5a24]">Catalog</p>
              <h2 className="text-3xl font-black">Everything for sale</h2>
            </div>
            {isLoading ? (
              <div className="rounded-3xl bg-white p-8 font-bold">Loading products...</div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {products.map((product) => (
                  <article key={product.id} className="flex overflow-hidden rounded-3xl bg-white shadow-md transition hover:-translate-y-1 hover:shadow-xl">
                    <img src={product.imageUrl} alt={product.name} className="h-40 w-36 object-cover sm:w-48" />
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-xl font-black">{product.name}</h3>
                          <p className="font-black text-[#c65f17]">{formatMoney(product.priceCents)}</p>
                        </div>
                        <p className="mt-2 text-sm text-[#6f5d4f]">{product.description}</p>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span className="text-sm font-bold text-[#6f5d4f]">{product.stock} in stock</span>
                        <button onClick={() => addToCart(product)} disabled={product.stock === 0} className="rounded-full bg-[#21160f] px-4 py-2 text-sm font-black text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-[#a99786]">
                          Add
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-[2rem] bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl font-black">Cart</h2>
              <span className="rounded-full bg-[#f7efe3] px-3 py-1 text-sm font-bold">{cart.length} items</span>
            </div>
            {cart.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#d8c0a1] p-6 text-center text-[#6f5d4f]">
                Add a product to start an order.
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map((line) => (
                  <div key={line.product.id} className="rounded-2xl bg-[#f7efe3] p-4">
                    <div className="flex justify-between gap-3">
                      <p className="font-black">{line.product.name}</p>
                      <p className="font-black">{formatMoney(line.product.priceCents * line.quantity)}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <input
                        type="number"
                        min={1}
                        max={line.product.stock}
                        value={line.quantity}
                        onChange={(event) => updateQuantity(line.product.id, Number(event.target.value))}
                        className="w-20 rounded-xl border border-[#d8c0a1] bg-white px-3 py-2 font-bold"
                      />
                      <button onClick={() => setCart((current) => current.filter((item) => item.product.id !== line.product.id))} className="text-sm font-bold text-[#9a3f24]">
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
                <div className="flex justify-between border-t border-[#eadac6] pt-4 text-xl font-black">
                  <span>Total</span>
                  <span>{formatMoney(cartTotal)}</span>
                </div>
              </div>
            )}

            <form onSubmit={submitOrder} className="mt-6 space-y-3">
              <input value={customerName} onChange={(event) => setCustomerName(event.target.value)} required placeholder="Customer name" className="w-full rounded-2xl border border-[#d8c0a1] px-4 py-3" />
              <input value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} required placeholder="Email" className="w-full rounded-2xl border border-[#d8c0a1] px-4 py-3" />
              <textarea value={shippingAddress} onChange={(event) => setShippingAddress(event.target.value)} required placeholder="Shipping address" className="min-h-24 w-full rounded-2xl border border-[#d8c0a1] px-4 py-3" />
              <button disabled={cart.length === 0 || createOrder.isPending} className="w-full rounded-2xl bg-[#f26a1b] px-5 py-4 font-black text-white shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-[#c8ad91]">
                {createOrder.isPending ? "Placing order..." : "Place order"}
              </button>
              {createdOrderId && (
                <Link href={`/orders/${createdOrderId}`} className="block rounded-2xl bg-[#e6f2d5] px-4 py-3 text-center font-black text-[#385018]">
                  View order #{createdOrderId}
                </Link>
              )}
            </form>
          </div>
        </aside>
      </main>
    </div>
  );
}
