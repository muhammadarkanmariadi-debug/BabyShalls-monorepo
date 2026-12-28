import { Hono } from 'hono';
import { AgeGroup, OrderStatus } from '@/server/generated/prisma/client';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth, type AuthVariables } from '../middleware/auth';

const adminAnalyticsRouter = new Hono<{ Variables: AuthVariables }>();
adminAnalyticsRouter.use('*', requireAuth, requireAdmin);

const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  NEWBORN_PLUS: '0–12 mos',
  AGES_1_3: '1–3 yrs',
  AGES_3_PLUS: '3+ yrs',
  AGES_6_PLUS: '6+ yrs',
  ALL_AGES: 'All Ages',
};

const PAID_STATUSES = new Set<OrderStatus>([
  OrderStatus.PAID,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.COMPLETED,
]);

const ORDER_STATUS_ORDER: OrderStatus[] = [
  OrderStatus.PENDING_PAYMENT,
  OrderStatus.PAID,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.COMPLETED,
  OrderStatus.CANCELLED,
];

function parseRangeToDays(rangeParam?: string): number | null {
  if (!rangeParam) return null;
  const trimmed = rangeParam.trim().toLowerCase();
  if (trimmed === '7d') return 7;
  if (trimmed === '30d') return 30;
  if (trimmed === '90d') return 90;
  if (trimmed === '12m') return 365;
  const dayMatch = trimmed.match(/^(\d+)d$/);
  if (dayMatch) {
    const n = Number(dayMatch[1]);
    return Number.isFinite(n) && n > 0 ? Math.min(n, 365) : null;
  }
  const monthMatch = trimmed.match(/^(\d+)m$/);
  if (monthMatch) {
    const n = Number(monthMatch[1]);
    return Number.isFinite(n) && n > 0 ? Math.min(n * 30, 365) : null;
  }
  return null;
}

function parseDateRange(
  startDateParam?: string,
  endDateParam?: string,
  daysParam?: string,
  rangeParam?: string
): { start: Date; end: Date; diffDays: number } {
  if (startDateParam && endDateParam) {
    const startCandidate = new Date(`${startDateParam}T00:00:00.000Z`);
    const endCandidate = new Date(`${endDateParam}T23:59:59.999Z`);
    if (!Number.isNaN(startCandidate.getTime()) && !Number.isNaN(endCandidate.getTime())) {
      const start = startCandidate <= endCandidate ? startCandidate : endCandidate;
      let end = startCandidate <= endCandidate ? endCandidate : startCandidate;
      const rawDiff = Math.max(
        1,
        Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000))
      );
      if (rawDiff > 366) {
        end = new Date(start.getTime() + 366 * 24 * 60 * 60 * 1000 - 1);
      }
      const diffDays = Math.max(
        1,
        Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000))
      );
      return { start, end, diffDays };
    }
  }

  const rangeDays = parseRangeToDays(rangeParam);
  const parsedDays = rangeDays ?? Number(daysParam || '30');
  const days = Number.isFinite(parsedDays) && parsedDays > 0 ? Math.min(parsedDays, 365) : 30;
  const end = new Date();
  end.setUTCHours(23, 59, 59, 999);
  const start = new Date(end.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  start.setUTCHours(0, 0, 0, 0);
  return { start, end, diffDays: days };
}

adminAnalyticsRouter.get('/', async (c) => {
  try {
    const { start, end, diffDays } = parseDateRange(
      c.req.query('startDate'),
      c.req.query('endDate'),
      c.req.query('days'),
      c.req.query('range')
    );

    const range: '7d' | '30d' | '12m' =
      diffDays <= 7 ? '7d' : diffDays <= 31 ? '30d' : '12m';

    const [orders, lowStockProducts, events, wishlistedProducts] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: start, lte: end } },
        select: {
          id: true,
          userId: true,
          status: true,
          grandTotal: true,
          createdAt: true,
          items: {
            select: {
              price: true,
              quantity: true,
              product: {
                select: {
                  id: true,
                  name: true,
                  category: true,
                  ageGroup: true,
                  stock: true,
                  images: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.product.findMany({
        where: { deletedAt: null, stock: { lte: 5 } },
        select: { id: true, name: true, stock: true, category: true },
        orderBy: [{ stock: 'asc' }, { name: 'asc' }],
        take: 10,
      }),
      prisma.event.findMany({
        where: { deletedAt: null },
        orderBy: { eventDate: 'desc' },
        take: 6,
        select: {
          id: true,
          title: true,
          quota: true,
          price: true,
          eventDate: true,
          registrations: {
            select: {
              status: true,
              paymentStatus: true,
              ticketQuantity: true,
            },
          },
        },
      }),
      prisma.product.findMany({
        where: { deletedAt: null, wishlists: { some: {} } },
        select: {
          id: true,
          name: true,
          category: true,
          stock: true,
          _count: { select: { wishlists: true } },
        },
        orderBy: { wishlists: { _count: 'desc' } },
        take: 5,
      }),
    ]);

    const useMonthlyBuckets = diffDays > 90;
    const seriesMap = new Map<string, { label: string; revenue: number; orders: number }>();

    if (!useMonthlyBuckets) {
      const cursor = new Date(start);
      cursor.setUTCHours(0, 0, 0, 0);
      while (cursor <= end) {
        const key = cursor.toISOString().slice(0, 10);
        const label = cursor.toLocaleDateString('en-US', {
          month: 'short',
          day: '2-digit',
          timeZone: 'UTC',
        });
        seriesMap.set(key, { label, revenue: 0, orders: 0 });
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
    }

    const statusCountMap = new Map<OrderStatus, number>();
    const buyerOrderCount = new Map<string, number>();
    const topProductMap = new Map<
      string,
      { id: string; name: string; category: string; stock: number; soldQty: number; revenue: number; image: string }
    >();
    const categorySalesMap = new Map<string, { category: string; soldQty: number; revenue: number }>();
    const ageGroupSalesMap = new Map<
      AgeGroup,
      { ageGroup: AgeGroup; label: string; soldQty: number; revenue: number }
    >();

    let paidOrdersCount = 0;
    let totalRevenueInRange = 0;

    for (const order of orders) {
      statusCountMap.set(order.status, (statusCountMap.get(order.status) ?? 0) + 1);

      if (!PAID_STATUSES.has(order.status)) continue;

      const orderRevenue = Number(order.grandTotal);
      paidOrdersCount += 1;
      totalRevenueInRange += orderRevenue;
      buyerOrderCount.set(order.userId, (buyerOrderCount.get(order.userId) ?? 0) + 1);

      const bucketKey = useMonthlyBuckets
        ? order.createdAt.toISOString().slice(0, 7)
        : order.createdAt.toISOString().slice(0, 10);
      const bucketLabel = useMonthlyBuckets
        ? order.createdAt.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' })
        : order.createdAt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' });

      const seriesEntry = seriesMap.get(bucketKey) || { label: bucketLabel, revenue: 0, orders: 0 };
      seriesEntry.revenue += orderRevenue;
      seriesEntry.orders += 1;
      seriesMap.set(bucketKey, seriesEntry);

      for (const item of order.items) {
        const prod = item.product;
        if (!prod) continue;
        const itemRevenue = Number(item.price) * item.quantity;
        const image =
          Array.isArray(prod.images) && typeof prod.images[0] === 'string' && prod.images[0]
            ? prod.images[0]
            : '/images/placeholder-book.jpg';

        const prodAgg = topProductMap.get(prod.id) || {
          id: prod.id,
          name: prod.name,
          category: prod.category,
          stock: prod.stock,
          soldQty: 0,
          revenue: 0,
          image,
        };
        prodAgg.soldQty += item.quantity;
        prodAgg.revenue += itemRevenue;
        topProductMap.set(prod.id, prodAgg);

        const catAgg = categorySalesMap.get(prod.category) || {
          category: prod.category,
          soldQty: 0,
          revenue: 0,
        };
        catAgg.soldQty += item.quantity;
        catAgg.revenue += itemRevenue;
        categorySalesMap.set(prod.category, catAgg);

        const ageAgg = ageGroupSalesMap.get(prod.ageGroup) || {
          ageGroup: prod.ageGroup,
          label: AGE_GROUP_LABELS[prod.ageGroup] || prod.ageGroup,
          soldQty: 0,
          revenue: 0,
        };
        ageAgg.soldQty += item.quantity;
        ageAgg.revenue += itemRevenue;
        ageGroupSalesMap.set(prod.ageGroup, ageAgg);
      }
    }

    const totalUniqueBuyers = buyerOrderCount.size;
    let repeatBuyers = 0;
    for (const count of buyerOrderCount.values()) {
      if (count >= 2) repeatBuyers += 1;
    }

    const statusBreakdown = ORDER_STATUS_ORDER
      .map((status) => ({ status, count: statusCountMap.get(status) ?? 0 }))
      .filter((entry) => entry.count > 0);

    const topProducts = Array.from(topProductMap.values())
      .sort((a, b) => b.soldQty - a.soldQty || b.revenue - a.revenue)
      .slice(0, 5);

    const categorySales = Array.from(categorySalesMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    );

    const ageGroupSales = Array.from(ageGroupSalesMap.values()).sort(
      (a, b) => b.soldQty - a.soldQty
    );

    const workshopOccupancy = events.map((ev) => {
      const unitPrice = Number(ev.price);
      let registeredCount = 0;
      let checkedInCount = 0;
      let paidRevenue = 0;
      for (const reg of ev.registrations) {
        const qty = reg.ticketQuantity || 1;
        registeredCount += qty;
        if (reg.status === 'CHECKED_IN') checkedInCount += qty;
        if (reg.paymentStatus === 'PAID') paidRevenue += unitPrice * qty;
      }
      return {
        id: ev.id,
        title: ev.title,
        quota: ev.quota,
        registeredCount,
        checkedInCount,
        paidRevenue,
        eventDate: ev.eventDate.toISOString(),
      };
    });

    const topWishlisted = wishlistedProducts.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      stock: p.stock,
      wishlistCount: p._count.wishlists,
    }));

    return c.json({
      success: true,
      data: {
        range,
        series: Array.from(seriesMap.values()),
        statusBreakdown,
        lowStockProducts,
        summary: {
          paidOrdersCount,
          totalRevenueInRange,
          averageOrderValue:
            paidOrdersCount > 0 ? Math.round(totalRevenueInRange / paidOrdersCount) : 0,
          repeatBuyerRate:
            totalUniqueBuyers > 0 ? Math.round((repeatBuyers / totalUniqueBuyers) * 100) : 0,
        },
        topProducts,
        categorySales,
        ageGroupSales,
        workshopOccupancy,
        topWishlisted,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load admin analytics.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default adminAnalyticsRouter;
