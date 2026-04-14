import { Router, type IRouter } from "express";
import { count, desc, eq, inArray, sql } from "drizzle-orm";
import { db, orderItemsTable, ordersTable, productsTable } from "@workspace/db";
import {
  CreateOrderBody,
  CreateProductBody,
  DeleteProductParams,
  GetDashboardSummaryResponse,
  GetOrderParams,
  GetOrderResponse,
  GetProductParams,
  GetProductResponse,
  ListOrdersResponse,
  ListProductsResponse,
  ListRecentActivityResponse,
  UpdateOrderStatusBody,
  UpdateOrderStatusParams,
  UpdateOrderStatusResponse,
  UpdateProductBody,
  UpdateProductParams,
  UpdateProductResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const validStatuses = new Set(["new", "paid", "packed", "shipped", "completed", "cancelled"]);

type OrderRow = typeof ordersTable.$inferSelect;
type OrderItemRow = typeof orderItemsTable.$inferSelect;

function attachItems(orders: OrderRow[], items: OrderItemRow[]) {
  return orders.map((order) => ({
    ...order,
    items: items.filter((item) => item.orderId === order.id).map(({ orderId: _orderId, ...item }) => item),
  }));
}

async function getOrderWithItems(id: number) {
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!order) {
    return null;
  }

  const items = await db
    .select()
    .from(orderItemsTable)
    .where(eq(orderItemsTable.orderId, id))
    .orderBy(orderItemsTable.id);

  return attachItems([order], items)[0];
}

router.get("/products", async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable).orderBy(desc(productsTable.featured), desc(productsTable.createdAt));
  res.json(ListProductsResponse.parse(products));
});

router.post("/products", async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid product create body");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db.insert(productsTable).values(parsed.data).returning();
  res.status(201).json(GetProductResponse.parse(product));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, params.data.id));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(GetProductResponse.parse(product));
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid product update body");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db
    .update(productsTable)
    .set(parsed.data)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(UpdateProductResponse.parse(product));
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db.delete(productsTable).where(eq(productsTable.id, params.data.id)).returning();
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/orders", async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
  const items = await db.select().from(orderItemsTable).orderBy(orderItemsTable.id);
  res.json(ListOrdersResponse.parse(attachItems(orders, items)));
});

router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid order create body");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const requestedIds = [...new Set(parsed.data.items.map((item) => item.productId))];
  const products = await db.select().from(productsTable).where(inArray(productsTable.id, requestedIds));
  const productsById = new Map(products.map((product) => [product.id, product]));

  for (const requestedItem of parsed.data.items) {
    const product = productsById.get(requestedItem.productId);
    if (!product) {
      res.status(400).json({ error: `Product ${requestedItem.productId} was not found` });
      return;
    }

    if (product.stock < requestedItem.quantity) {
      res.status(400).json({ error: `${product.name} does not have enough stock` });
      return;
    }
  }

  const orderItems = parsed.data.items.map((item) => {
    const product = productsById.get(item.productId);
    if (!product) {
      throw new Error("Product lookup failed after validation");
    }

    return {
      productId: product.id,
      productName: product.name,
      unitPriceCents: product.priceCents,
      quantity: item.quantity,
      lineTotalCents: product.priceCents * item.quantity,
    };
  });

  const totalCents = orderItems.reduce((sum, item) => sum + item.lineTotalCents, 0);

  const [order] = await db
    .insert(ordersTable)
    .values({
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      shippingAddress: parsed.data.shippingAddress,
      status: "new",
      totalCents,
    })
    .returning();

  await db.insert(orderItemsTable).values(orderItems.map((item) => ({ ...item, orderId: order.id })));

  for (const item of orderItems) {
    await db
      .update(productsTable)
      .set({ stock: sql`${productsTable.stock} - ${item.quantity}` })
      .where(eq(productsTable.id, item.productId));
  }

  const createdOrder = await getOrderWithItems(order.id);
  res.status(201).json(GetOrderResponse.parse(createdOrder));
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const order = await getOrderWithItems(params.data.id);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(GetOrderResponse.parse(order));
});

router.patch("/orders/:id/status", async (req, res): Promise<void> => {
  const params = UpdateOrderStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success || !validStatuses.has(parsed.data.status)) {
    res.status(400).json({ error: parsed.success ? "Invalid status" : parsed.error.message });
    return;
  }

  const [order] = await db
    .update(ordersTable)
    .set({ status: parsed.data.status })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const updatedOrder = await getOrderWithItems(order.id);
  res.json(UpdateOrderStatusResponse.parse(updatedOrder));
});

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable);
  const products = await db.select().from(productsTable);
  const totalRevenueCents = orders.reduce((sum, order) => sum + (order.status === "cancelled" ? 0 : order.totalCents), 0);
  const lowStockCount = products.filter((product) => product.stock <= 5).length;
  const categoryCounts = products.reduce<Record<string, number>>((counts, product) => {
    counts[product.category] = (counts[product.category] ?? 0) + 1;
    return counts;
  }, {});
  const topCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "None";

  res.json(
    GetDashboardSummaryResponse.parse({
      totalRevenueCents,
      orderCount: orders.length,
      productCount: products.length,
      lowStockCount,
      averageOrderCents: orders.length ? Math.round(totalRevenueCents / orders.length) : 0,
      topCategory,
    }),
  );
});

router.get("/dashboard/activity", async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
  const [productTotal] = await db.select({ value: count() }).from(productsTable);
  const activity = orders.slice(0, 8).map((order) => ({
    id: order.id,
    kind: "order",
    title: `Order #${order.id}`,
    detail: `${order.customerName} placed a ${order.status} order`,
    amountCents: order.totalCents,
    createdAt: order.createdAt,
  }));

  if (activity.length === 0) {
    activity.push({
      id: 0,
      kind: "catalog",
      title: "Catalog ready",
      detail: `${productTotal?.value ?? 0} products are ready to sell`,
      amountCents: 0,
      createdAt: new Date(),
    });
  }

  res.json(ListRecentActivityResponse.parse(activity));
});

export default router;