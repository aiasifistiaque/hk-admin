import mainApi, { routeTags } from './mainApi';

/**
 * Online orders (HK-20): the storefront's orders, moved through their statuses.
 * Backend (PLAN_V2 HK-14): `PUT /api/accounting/orders/:id/status` `{ status, note, ... }` and
 * `GET /api/accounting/orders/counts`. The list is `GET /api/accounting/orders` when the server has it; until then it is
 * read from the sales list (an online order is one with no `addedBy`) and counted here, so the page works either way.
 */

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'ready-to-ship', 'shipped', 'delivered', 'cancelled', 'returned'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
	pending: 'Pending',
	confirmed: 'Confirmed',
	processing: 'Processing',
	'ready-to-ship': 'Ready to ship',
	shipped: 'Shipped',
	delivered: 'Delivered',
	cancelled: 'Cancelled',
	returned: 'Returned',
};

export const STATUS_TONE: Record<OrderStatus, 'orange' | 'blue' | 'purple' | 'teal' | 'cyan' | 'green' | 'red' | 'gray'> = {
	pending: 'orange',
	confirmed: 'blue',
	processing: 'purple',
	'ready-to-ship': 'teal',
	shipped: 'cyan',
	delivered: 'green',
	cancelled: 'red',
	returned: 'gray',
};

/** Old stored values read as their new names: `order-placed` is pending, `completed` is delivered. */
export const normalizeStatus = (v: any): OrderStatus => {
	const s = String(v || 'pending').toLowerCase().replace(/\s+/g, '-');
	if (s === 'order-placed' || s === 'placed' || s === 'new') return 'pending';
	if (s === 'completed' || s === 'complete') return 'delivered';
	if (s === 'canceled') return 'cancelled';
	if (s === 'ready_to_ship') return 'ready-to-ship';
	return (ORDER_STATUSES as readonly string[]).includes(s) ? (s as OrderStatus) : 'pending';
};

export type OrdersQuery = { status?: string; page?: number; limit?: number; search?: string };

const isOnline = (o: any) => !o?.addedBy && o?.source !== 'offline';

export const onlineOrdersApi = mainApi.injectEndpoints({
	endpoints: builder => ({
		getOnlineOrders: builder.query<{ doc: any[]; totalDocs: number; counts: Record<string, number>; fromRoute: boolean }, OrdersQuery>({
			async queryFn({ status, page = 1, limit = 20, search = '' }, _api, _extra, baseQuery) {
				const res: any = await baseQuery({ url: 'accounting/orders', params: { page, limit, status: status || 'all', ...(search ? { q: search } : {}) } });
				if (!res.error) {
					const d = res.data || {};
					const summary: any[] = d.doc || [];
					const cnt: any = await baseQuery({ url: 'accounting/orders/counts' });
					// The list is a summary: the lines, address and totals come from the sales documents.
					const full: any = summary.length ? await baseQuery({ url: 'sales', params: { _id_in: summary.map(o => o._id).join(','), limit: summary.length + 5 } }) : { data: { doc: [] } };
					const byId = new Map<string, any>(((full.data?.doc || []) as any[]).map(x => [String(x._id), x]));
					const doc = summary.map(o => ({ ...(byId.get(String(o._id)) || {}), ...o, dueAmount: o.due ?? byId.get(String(o._id))?.dueAmount, paidAmount: o.paid ?? byId.get(String(o._id))?.paidAmount, orderDate: o.date, customer: byId.get(String(o._id))?.customer || { name: o.customer, phone: o.phone }, trackingId: o.trackingNo }));
					return { data: { doc, totalDocs: d.total ?? doc.length, counts: cnt.error ? {} : cnt.data?.counts || cnt.data || {}, fromRoute: true } };
				}
				if (res.error.status !== 404) return { error: res.error };
				// Fallback: the sales list, online orders only, counted and paged here.
				const all: any = await baseQuery({ url: 'sales', params: { limit: 500, sort: '-createdAt', ...(search ? { search } : {}) } });
				if (all.error) return { error: all.error };
				const online = ((all.data?.doc || []) as any[]).filter(isOnline);
				const counts: Record<string, number> = { all: online.length };
				online.forEach(o => {
					const s = normalizeStatus(o.status);
					counts[s] = (counts[s] || 0) + 1;
				});
				const rows = status ? online.filter(o => normalizeStatus(o.status) === status) : online;
				return { data: { doc: rows.slice((page - 1) * limit, page * limit), totalDocs: rows.length, counts, fromRoute: false } };
			},
			providesTags: () => routeTags('sales', 'online-orders'),
		}),
		// Product / variant pictures for the lines of the orders on screen: { "<item>:<variant>": url, "<item>": url }.
		getOrderImages: builder.query<Record<string, string>, string[]>({
			async queryFn(ids, _api, _extra, baseQuery) {
				if (!ids.length) return { data: {} };
				const res: any = await baseQuery({ url: 'items', params: { _id_in: ids.join(','), limit: ids.length + 5, fields: 'name,image,images,variant' } });
				if (res.error) return { data: {} };
				const out: Record<string, string> = {};
				((res.data?.doc || []) as any[]).forEach(it => {
					const base = it.image || it.images?.[0];
					if (base) out[String(it._id)] = base;
					(it.variant || []).forEach((v: any) => {
						const img = v.images?.[0] || v.image;
						if (img) out[`${it._id}:${v._id}`] = img;
					});
				});
				return { data: out };
			},
		}),
		// The full product records of an order's lines, with the stock each variant holds: { items, stocks }.
		getOrderProducts: builder.query<{ items: any[]; stocks: any[] }, string[]>({
			async queryFn(ids, _api, _extra, baseQuery) {
				if (!ids.length) return { data: { items: [], stocks: [] } };
				const [items, stocks]: any[] = await Promise.all([
					baseQuery({ url: 'items', params: { _id_in: ids.join(','), limit: ids.length + 5 } }),
					baseQuery({ url: 'stocks', params: { item_in: ids.join(','), limit: 5000 } }),
				]);
				if (items.error) return { error: items.error };
				const want = new Set(ids);
				const stockDocs = ((stocks.data?.doc || []) as any[]).filter(st => want.has(String(st.item?._id || st.item)));
				return { data: { items: items.data?.doc || [], stocks: stockDocs } };
			},
		}),
		setOrderStatus: builder.mutation<any, { id: string; status: OrderStatus; note?: string; courier?: string; trackingNo?: string }>({
			query: ({ id, ...body }) => ({ url: `accounting/orders/${id}/status`, method: 'PUT', body }),
			invalidatesTags: () => routeTags('sales', 'online-orders', 'customers', 'accounts', 'stocks', 'accounting-dashboard', 'hk-couriers', 'hk-deliveries'),
		}),
	}),
});

export const { useGetOnlineOrdersQuery, useGetOrderImagesQuery, useGetOrderProductsQuery, useSetOrderStatusMutation } = onlineOrdersApi;
