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
import { Plus, Package, Activity, Store, TrendingUp, AlertCircle, Search, Edit2, Trash2, ArrowLeft, Loader2, CheckCircle2, ChevronRight, BarChart3, Clock, LayoutGrid, ShoppingBag } from "lucide-react";

const formatMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "MAD", minimumFractionDigits: 0 }).format(cents / 100);

const emptyProduct: CreateProduct = {
  name: "",
  description: "",
  priceCents: 1000,
  imageUrl: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80",
  category: "New arrivals",
  stock: 10,
  featured: false,
};

const statuses: { value: UpdateOrderStatusStatus, label: string, color: string }[] = [
  { value: "new", label: "New", color: "bg-blue-100 text-blue-700 border-blue-200" },
  { value: "paid", label: "Paid", color: "bg-purple-100 text-purple-700 border-purple-200" },
  { value: "packed", label: "Packed", color: "bg-amber-100 text-amber-700 border-amber-200" },
  { value: "shipped", label: "Shipped", color: "bg-orange-100 text-orange-700 border-orange-200" },
  { value: "completed", label: "Completed", color: "bg-primary/20 text-primary border-primary/30" },
  { value: "cancelled", label: "Cancelled", color: "bg-red-100 text-red-700 border-red-200" }
];

export default function Admin() {
  const queryClient = useQueryClient();
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: products = [], isLoading: isLoadingProducts } = useListProducts();
  const { data: orders = [], isLoading: isLoadingOrders } = useListOrders();
  const { data: activity = [], isLoading: isLoadingActivity } = useListRecentActivity();
  const [form, setForm] = useState<CreateProduct>(emptyProduct);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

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
  
  const filteredProducts = useMemo(
    () => products.filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.category.toLowerCase().includes(searchQuery.toLowerCase())),
    [products, searchQuery]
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-background to-background text-foreground font-sans selection:bg-primary/20 pb-20">
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-sky-100 shadow-sm shadow-sky-100/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 h-16 sm:h-20">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-xl shadow-lg shadow-primary/20 hover:scale-105 transition-transform">
              JA
            </Link>
            <div className="hidden sm:block">
              <h1 className="text-xl font-bold tracking-tight leading-none text-foreground">Admin Portal</h1>
              <p className="text-xs text-muted-foreground font-medium">Store Management</p>
            </div>
          </div>
          
          <Link href="/" className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-all duration-300">
            <Store className="h-4 w-4" />
            <span className="hidden sm:inline">Storefront</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 pt-8">
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-sky-400 via-cyan-400 to-blue-500 text-white p-6 sm:p-10 shadow-2xl shadow-sky-200/60">
          <div className="absolute top-0 right-0 -mr-20 -mt-20 h-64 w-64 rounded-full bg-white/25 blur-3xl mix-blend-soft-light"></div>
          <div className="absolute bottom-0 left-0 -ml-20 -mb-20 h-64 w-64 rounded-full bg-blue-200/25 blur-3xl mix-blend-soft-light"></div>
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Overview</h2>
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white bg-white/20 px-3 py-1.5 rounded-full border border-white/25">
                <Activity className="h-3.5 w-3.5" />
                Live
              </span>
            </div>
            
            {isLoadingSummary ? (
              <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : (
              <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
                <div className="col-span-2 lg:col-span-1 rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-sm transition-all hover:bg-white/10">
                  <div className="flex items-center gap-2 text-white/60 mb-2">
                    <TrendingUp className="h-4 w-4" />
                    <p className="text-sm font-bold">Revenue</p>
                  </div>
                  <p className="text-3xl font-black text-white truncate" title={formatMoney(summary?.totalRevenueCents ?? 0)}>{formatMoney(summary?.totalRevenueCents ?? 0)}</p>
                </div>
                <div className="rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-sm transition-all hover:bg-white/10">
                  <div className="flex items-center gap-2 text-white/60 mb-2">
                    <ShoppingBag className="h-4 w-4" />
                    <p className="text-sm font-bold">Orders</p>
                  </div>
                  <p className="text-3xl font-black">{summary?.orderCount ?? 0}</p>
                </div>
                <div className="rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-sm transition-all hover:bg-white/10">
                  <div className="flex items-center gap-2 text-white/60 mb-2">
                    <Package className="h-4 w-4" />
                    <p className="text-sm font-bold">Products</p>
                  </div>
                  <p className="text-3xl font-black">{summary?.productCount ?? 0}</p>
                </div>
                <div className="rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-sm transition-all hover:bg-white/10 relative overflow-hidden group">
                  <div className={`absolute inset-0 bg-red-500/10 transition-opacity ${(summary?.lowStockCount ?? 0) > 0 ? 'opacity-100' : 'opacity-0'}`}></div>
                  <div className="flex items-center gap-2 text-white/60 mb-2 relative z-10">
                    <AlertCircle className={`h-4 w-4 ${(summary?.lowStockCount ?? 0) > 0 ? 'text-red-400' : ''}`} />
                    <p className="text-sm font-bold">Low Stock</p>
                  </div>
                  <p className={`text-3xl font-black relative z-10 ${(summary?.lowStockCount ?? 0) > 0 ? 'text-red-400' : ''}`}>{summary?.lowStockCount ?? 0}</p>
                </div>
                <div className="rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-sm transition-all hover:bg-white/10">
                  <div className="flex items-center gap-2 text-white/60 mb-2">
                    <LayoutGrid className="h-4 w-4" />
                    <p className="text-sm font-bold">Top Category</p>
                  </div>
                  <p className="text-xl font-bold truncate mt-2 leading-tight">{summary?.topCategory ?? "None"}</p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-[420px_1fr] items-start">
          <form onSubmit={submitProduct} className="rounded-[2rem] border border-border/50 bg-background p-6 shadow-xl shadow-black/5 sticky top-24">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                {editingProduct ? <><Edit2 className="h-5 w-5 text-primary" /> Edit Product</> : <><Plus className="h-5 w-5 text-primary" /> Add Product</>}
              </h2>
              {editingProduct && (
                <button type="button" onClick={resetForm} className="text-xs font-bold text-muted-foreground hover:text-foreground">
                  Cancel
                </button>
              )}
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Product Info</label>
                <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Product Name" className="w-full rounded-xl border border-input bg-muted/30 px-4 py-3 text-sm font-medium transition-colors focus:border-primary focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary" />
                <textarea required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Description" className="min-h-24 w-full rounded-xl border border-input bg-muted/30 px-4 py-3 text-sm font-medium transition-colors focus:border-primary focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
                <input required value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} placeholder="Image URL (https://...)" className="w-full rounded-xl border border-input bg-muted/30 px-4 py-3 text-sm font-medium transition-colors focus:border-primary focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              
              <div className="space-y-2 pt-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Classification & Pricing</label>
                <div className="grid grid-cols-2 gap-3">
                  <input required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Category" className="rounded-xl border border-input bg-muted/30 px-4 py-3 text-sm font-medium transition-colors focus:border-primary focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary" />
                  <div className="relative">
                    <span className="absolute left-3 top-3 text-muted-foreground text-sm font-bold">MAD</span>
                    <input required type="number" min={1} value={form.priceCents / 100} onChange={(event) => setForm({ ...form, priceCents: Number(event.target.value) * 100 })} placeholder="0.00" step="0.01" className="w-full rounded-xl border border-input bg-muted/30 pl-12 pr-4 py-3 text-sm font-medium transition-colors focus:border-primary focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary" />
                  </div>
                </div>
              </div>
              
              <div className="space-y-2 pt-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Inventory</label>
                <div className="grid grid-cols-2 gap-3">
                  <input required type="number" min={0} value={form.stock} onChange={(event) => setForm({ ...form, stock: Number(event.target.value) })} placeholder="Stock Quantity" className="rounded-xl border border-input bg-muted/30 px-4 py-3 text-sm font-medium transition-colors focus:border-primary focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary" />
                  <label className={`flex items-center justify-center gap-2 rounded-xl border ${form.featured ? 'border-primary bg-primary/5 text-primary' : 'border-input bg-muted/30 text-muted-foreground'} px-4 py-3 font-bold text-sm cursor-pointer transition-colors hover:border-primary/50`}>
                    <input type="checkbox" checked={form.featured} onChange={(event) => setForm({ ...form, featured: event.target.checked })} className="sr-only" /> 
                    <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${form.featured ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground'}`}>
                      {form.featured && <CheckCircle2 className="w-3 h-3" />}
                    </div>
                    Featured
                  </label>
                </div>
              </div>
              
              <div className="pt-4">
                <button 
                  disabled={createProduct.isPending || updateProduct.isPending}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-4 text-sm font-bold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/20 disabled:opacity-70 group"
                >
                  {(createProduct.isPending || updateProduct.isPending) ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : editingProduct ? (
                    <>Save Changes <CheckCircle2 className="w-4 h-4 group-hover:scale-110 transition-transform" /></>
                  ) : (
                    <>Add Product <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" /></>
                  )}
                </button>
              </div>
            </div>
          </form>

          <div className="space-y-6">
            <div className="rounded-[2rem] border border-border/50 bg-background p-6 shadow-xl shadow-black/5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold tracking-tight">Inventory</h2>
                  {lowStockProducts.length > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-red-100 px-2 py-1 text-xs font-bold text-red-700 border border-red-200">
                      <AlertCircle className="h-3 w-3" />
                      {lowStockProducts.length} low
                    </span>
                  )}
                </div>
                <div className="relative max-w-xs w-full">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input 
                    type="text" 
                    placeholder="Search products..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-full border border-input bg-muted/30 pl-9 pr-4 py-2 text-sm font-medium transition-colors focus:border-primary focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              {isLoadingProducts ? (
                <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
              ) : filteredProducts.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground border border-dashed border-border rounded-[1.5rem] bg-muted/20">
                  <Package className="h-8 w-8 mx-auto mb-3 opacity-20" />
                  <p className="font-medium">No products found matching your search.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredProducts.map((product) => (
                    <article key={product.id} className={`group flex flex-col rounded-[1.5rem] border p-3 transition-all hover:shadow-md ${product.stock <= 5 ? 'border-red-200 bg-red-50/30' : 'border-border/50 bg-background'}`}>
                      <div className="flex gap-4">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary/30 relative">
                          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                          {product.featured && (
                            <div className="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary" title="Featured"></div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                          <h3 className="font-bold text-sm truncate leading-tight mb-1">{product.name}</h3>
                          <div className="flex items-center justify-between mt-auto">
                            <p className="font-black text-primary text-sm">{formatMoney(product.priceCents)}</p>
                            <p className={`text-xs font-bold px-2 py-0.5 rounded-md ${product.stock <= 5 ? 'bg-red-100 text-red-700' : 'bg-secondary text-secondary-foreground'}`}>
                              {product.stock} left
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex gap-2 pt-3 border-t border-border/40">
                        <button onClick={() => startEditing(product)} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-xs font-bold text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-colors">
                          <Edit2 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button onClick={() => { if(confirm('Are you sure you want to delete this product?')) deleteProduct.mutate({ id: product.id }) }} className="flex items-center justify-center rounded-lg border border-border/60 bg-background px-3 py-2 text-muted-foreground hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-colors shrink-0">
                          {deleteProduct.isPending && deleteProduct.variables?.id === product.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-border/50 bg-background p-6 shadow-xl shadow-black/5 flex flex-col">
            <div className="flex items-center justify-between mb-6 shrink-0">
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-primary" />
                Recent Orders
              </h2>
              <span className="text-sm font-bold text-muted-foreground">{orders.length} total</span>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar max-h-[600px]">
              {isLoadingOrders ? (
                <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
              ) : orders.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">No orders yet.</div>
              ) : (
                orders.map((order) => {
                  const statusConfig = statuses.find(s => s.value === order.status) || statuses[0];
                  
                  return (
                    <div key={order.id} className="rounded-[1.5rem] border border-border/40 bg-muted/20 p-4 transition-all hover:bg-muted/40">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Link href={`/orders/${order.id}`} className="font-black text-foreground hover:text-primary transition-colors">
                              #{order.id.toString().padStart(4, '0')}
                            </Link>
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${statusConfig.color}`}>
                              {statusConfig.label}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-foreground truncate">{order.customerName}</p>
                          <p className="text-xs text-muted-foreground truncate">{order.customerEmail}</p>
                        </div>
                        
                        <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 sm:pl-4 border-t sm:border-t-0 sm:border-l border-border/50 pt-3 sm:pt-0">
                          <p className="font-black text-primary">{formatMoney(order.totalCents)}</p>
                          <select 
                            value={order.status} 
                            onChange={(event) => updateOrderStatus.mutate({ id: order.id, data: { status: event.target.value as UpdateOrderStatusStatus } })} 
                            className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-bold text-foreground cursor-pointer focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary min-w-[110px]"
                          >
                            {statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-[2rem] border border-border/50 bg-background p-6 shadow-xl shadow-black/5 flex flex-col">
            <div className="flex items-center justify-between mb-6 shrink-0">
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Activity Log
              </h2>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-4 -mr-4 custom-scrollbar max-h-[600px]">
              {isLoadingActivity ? (
                <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
              ) : activity.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">No recent activity.</div>
              ) : (
                <div className="relative border-l border-border/60 ml-3 space-y-6 pb-4">
                  {activity.map((item, i) => (
                    <div key={`${item.kind}-${item.id}-${i}`} className="relative pl-6">
                      <span className="absolute -left-1.5 top-1.5 flex h-3 w-3 rounded-full bg-primary ring-4 ring-background"></span>
                      <div className="flex flex-col gap-1">
                        <p className="text-sm font-bold text-foreground leading-tight">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.detail}</p>
                        {item.amountCents > 0 && (
                          <p className="text-sm font-black text-primary mt-1">{formatMoney(item.amountCents)}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
