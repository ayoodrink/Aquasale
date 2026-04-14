import { useMemo, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListOrdersQueryKey,
  getListProductsQueryKey,
  useCreateProduct,
  useDeleteProduct,
  useGetDashboardSummary,
  useListOrders,
  useListProducts,
  useListRecentActivity,
  useUpdateOrderStatus,
  useUpdateProduct,
} from "@workspace/api-client-react";
import type { CreateProduct, Product, UpdateOrderStatusStatus } from "@workspace/api-client-react";

const formatMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

const emptyProduct: CreateProduct = {
  name: "",
  description: "",
  priceCents: 1000,
  imageUrl: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80",
  category: "New arrivals",
  stock: 10,
  featured: false,
};

const statuses: UpdateOrderStatusStatus[] = ["new", "paid", "packed", "shipped", "completed", "cancelled"];

export default function Admin() {
  const queryClient = useQueryClient();
  const { data: summary } = useGetDashboardSummary();
  const { data: products = [] } = useListProducts();
  const { data: orders = [] } = useListOrders();
  const { data: activity = [] } = useListRecentActivity();
  const [form, setForm] = useState<CreateProduct>(emptyProduct);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const invalidateStore = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() }),
    ]);
  };

  const createProduct = useCreateProduct({ mutation: { onSuccess: invalidateStore } });
  const updateProduct = useUpdateProduct({ mutation: { onSuccess: invalidateStore } });
  const deleteProduct = useDeleteProduct({ mutation: { onSuccess: invalidateStore } });
  const updateOrderStatus = useUpdateOrderStatus({ mutation: { onSuccess: invalidateStore } });

  const lowStockProducts = useMemo(
    () => products.filter((product) => product.stock <= 5),
    [products],
  );

  const startEditing = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      description: product.description,
      priceCents: product.priceCents,
      imageUrl: product.imageUrl,
      category: product.category,
      stock: product.stock,
      featured: product.featured,
    });
  };

  const resetForm = () => {
    setEditingProduct(null);
    setForm(emptyProduct);
  };

  const submitProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editingProduct) {
      await updateProduct.mutateAsync({ id: editingProduct.id, data: form });
    } else {
      await createProduct.mutateAsync({ data: form });
    }
    resetForm();
  };

  return (
    <div className="min-h-screen bg-white text-[#21160f]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link href="/" className="text-2xl font-black tracking-tight">Goodshelf</Link>
        <Link href="/" className="rounded-full bg-[#047857] px-4 py-2 text-sm font-black text-white">Open storefront</Link>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-6 pb-16">
        <section className="rounded-[2rem] bg-[#047857] p-8 text-white shadow-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.3em] text-emerald-50">Seller dashboard</p>
          <h1 className="mt-2 text-5xl font-black">Keep the shop moving.</h1>
          <div className="mt-8 grid gap-4 md:grid-cols-5">
            <div className="rounded-2xl bg-white/15 p-4"><p className="text-sm text-emerald-50">Revenue</p><p className="text-2xl font-black">{formatMoney(summary?.totalRevenueCents ?? 0)}</p></div>
            <div className="rounded-2xl bg-white/15 p-4"><p className="text-sm text-emerald-50">Orders</p><p className="text-2xl font-black">{summary?.orderCount ?? 0}</p></div>
            <div className="rounded-2xl bg-white/15 p-4"><p className="text-sm text-emerald-50">Products</p><p className="text-2xl font-black">{summary?.productCount ?? 0}</p></div>
            <div className="rounded-2xl bg-white/15 p-4"><p className="text-sm text-emerald-50">Low stock</p><p className="text-2xl font-black">{summary?.lowStockCount ?? 0}</p></div>
            <div className="rounded-2xl bg-white/15 p-4"><p className="text-sm text-emerald-50">Top category</p><p className="text-2xl font-black">{summary?.topCategory ?? "None"}</p></div>
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-[420px_1fr]">
          <form onSubmit={submitProduct} className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-xl">
            <h2 className="text-2xl font-black">{editingProduct ? "Edit product" : "Add product"}</h2>
            <div className="mt-5 space-y-3">
              <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Name" className="w-full rounded-2xl border border-emerald-200 px-4 py-3" />
              <textarea required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Description" className="min-h-24 w-full rounded-2xl border border-emerald-200 px-4 py-3" />
              <input required value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} placeholder="Image URL" className="w-full rounded-2xl border border-emerald-200 px-4 py-3" />
              <div className="grid grid-cols-2 gap-3">
                <input required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Category" className="rounded-2xl border border-emerald-200 px-4 py-3" />
                <input required type="number" min={1} value={form.priceCents} onChange={(event) => setForm({ ...form, priceCents: Number(event.target.value) })} placeholder="Price cents" className="rounded-2xl border border-emerald-200 px-4 py-3" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required type="number" min={0} value={form.stock} onChange={(event) => setForm({ ...form, stock: Number(event.target.value) })} placeholder="Stock" className="rounded-2xl border border-emerald-200 px-4 py-3" />
                <label className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 px-4 py-3 font-bold"><input type="checkbox" checked={form.featured} onChange={(event) => setForm({ ...form, featured: event.target.checked })} /> Featured</label>
              </div>
              <button className="w-full rounded-2xl bg-[#047857] px-5 py-4 font-black text-white">{editingProduct ? "Save changes" : "Create product"}</button>
              {editingProduct && <button type="button" onClick={resetForm} className="w-full rounded-2xl border border-emerald-200 px-5 py-3 font-black">Cancel edit</button>}
            </div>
          </form>

          <div className="space-y-6">
            <div className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-xl">
              <div className="mb-4 flex items-center justify-between"><h2 className="text-2xl font-black">Inventory</h2><span className="font-bold text-emerald-700">{lowStockProducts.length} low stock</span></div>
              <div className="grid gap-4 md:grid-cols-2">
                {products.map((product) => (
                  <article key={product.id} className="rounded-3xl border border-emerald-100 p-4">
                    <div className="flex gap-4">
                      <img src={product.imageUrl} alt={product.name} className="h-24 w-24 rounded-2xl object-cover" />
                      <div className="flex-1"><h3 className="font-black">{product.name}</h3><p className="text-sm text-[#6f5d4f]">{product.category}</p><p className="font-black text-emerald-700">{formatMoney(product.priceCents)}</p><p className="text-sm font-bold">{product.stock} in stock</p></div>
                    </div>
                    <div className="mt-4 flex gap-2"><button onClick={() => startEditing(product)} className="flex-1 rounded-full bg-[#047857] px-4 py-2 text-sm font-black text-white">Edit</button><button onClick={() => deleteProduct.mutate({ id: product.id })} className="rounded-full border border-emerald-200 px-4 py-2 text-sm font-black">Delete</button></div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-2xl font-black">Orders</h2>
            <div className="space-y-3">
              {orders.map((order) => (
                <div key={order.id} className="rounded-3xl bg-white p-4">
                  <div className="flex items-start justify-between gap-4"><div><Link href={`/orders/${order.id}`} className="font-black underline">Order #{order.id}</Link><p className="text-sm text-[#6f5d4f]">{order.customerName} · {formatMoney(order.totalCents)}</p></div><select value={order.status} onChange={(event) => updateOrderStatus.mutate({ id: order.id, data: { status: event.target.value as UpdateOrderStatusStatus } })} className="rounded-full border border-emerald-200 bg-white px-3 py-2 text-sm font-bold">{statuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-2xl font-black">Recent activity</h2>
            <div className="space-y-3">
              {activity.map((item) => (
                <div key={`${item.kind}-${item.id}`} className="rounded-3xl border border-emerald-100 p-4"><p className="font-black">{item.title}</p><p className="text-sm text-[#6f5d4f]">{item.detail}</p><p className="mt-2 font-black text-emerald-700">{formatMoney(item.amountCents)}</p></div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
