import type { Product } from "@/data/catalog";
import type {
  Customer,
  Order,
  ReportSnapshot,
  Settings,
  Settlement,
  StockAllocation,
} from "@/lib/pos-store";

export type SyncableState = {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  settlements: Settlement[];
  allocations: StockAllocation[];
  archives: ReportSnapshot[];
  settings: Settings;
};

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function isLegacySeedProduct(name: string) {
  const lower = name.toLowerCase();
  return lower.includes("caramel") || lower.includes("popcorn");
}

/**
 * Merges any legacy browser-local records into the shared cloud state
 * without creating duplicate products, orders, customers, settlements,
 * allocations, or report snapshots.
 */
export function mergeLocalIntoRemote(
  remote: SyncableState,
  local: SyncableState,
): { merged: SyncableState; addedCount: number } {
  let addedCount = 0;

  const productIds = new Set(remote.products.map((p) => p.id));
  const productSlugs = new Set(remote.products.map((p) => slug(p.name)));
  const newProducts = local.products.filter((p) => {
    if (!p?.id || !p?.name || isLegacySeedProduct(p.name)) return false;
    const key = slug(p.name);
    if (productIds.has(p.id) || productSlugs.has(key)) return false;
    productIds.add(p.id);
    productSlugs.add(key);
    return true;
  });
  addedCount += newProducts.length;

  const orderIds = new Set(remote.orders.map((o) => o.id));
  const orderCodes = new Set(remote.orders.map((o) => o.code.toLowerCase()));
  const newOrders = local.orders.filter((o) => {
    if (!o?.id || !o?.code || o.id.startsWith("o-seed-")) return false;
    const codeKey = o.code.toLowerCase();
    if (orderIds.has(o.id) || orderCodes.has(codeKey)) return false;
    orderIds.add(o.id);
    orderCodes.add(codeKey);
    return true;
  });
  addedCount += newOrders.length;

  const customerIds = new Set(remote.customers.map((c) => c.id));
  const customerSlugs = new Set(remote.customers.map((c) => slug(c.name)));
  const newCustomers = local.customers.filter((c) => {
    if (!c?.id || !c?.name) return false;
    const key = slug(c.name);
    if (customerIds.has(c.id) || customerSlugs.has(key)) return false;
    customerIds.add(c.id);
    customerSlugs.add(key);
    return true;
  });
  addedCount += newCustomers.length;

  const settlementIds = new Set(remote.settlements.map((s) => s.id));
  const newSettlements = local.settlements.filter((s) => {
    if (!s?.id || settlementIds.has(s.id)) return false;
    settlementIds.add(s.id);
    return true;
  });
  addedCount += newSettlements.length;

  const allocationIds = new Set(remote.allocations.map((a) => a.id));
  const newAllocations = local.allocations.filter((a) => {
    if (!a?.id || allocationIds.has(a.id)) return false;
    allocationIds.add(a.id);
    return true;
  });
  addedCount += newAllocations.length;

  const archiveIds = new Set(remote.archives.map((a) => a.id));
  const archiveKeys = new Set(remote.archives.map((a) => `${a.label}|${a.start}|${a.end}`));
  const newArchives = local.archives.filter((a) => {
    if (!a?.id) return false;
    const key = `${a.label}|${a.start}|${a.end}`;
    if (archiveIds.has(a.id) || archiveKeys.has(key)) return false;
    archiveIds.add(a.id);
    archiveKeys.add(key);
    return true;
  });
  addedCount += newArchives.length;

  if (addedCount === 0) return { merged: remote, addedCount: 0 };

  return {
    addedCount,
    merged: {
      ...remote,
      products: [...remote.products, ...newProducts],
      orders: [...newOrders, ...remote.orders].sort((a, b) =>
        a.createdAt < b.createdAt ? 1 : -1,
      ),
      customers: [...remote.customers, ...newCustomers].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
      settlements: [...newSettlements, ...remote.settlements],
      allocations: [...newAllocations, ...remote.allocations],
      archives: [...newArchives, ...remote.archives].slice(0, 400),
    },
  };
}