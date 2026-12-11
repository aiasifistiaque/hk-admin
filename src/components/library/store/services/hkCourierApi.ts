import mainApi, { routeTags } from './mainApi';

/**
 * HK's couriers (backend lib/couriers, copied from Mint): Steadfast, Pathao and RedX on HK's own merchant keys.
 * `GET/PUT/DELETE accounting/couriers[/:id]`, `POST …/:id/test`, `GET …/:id/options/:what`;
 * `GET/POST accounting/orders/:id/courier`, `POST accounting/deliveries/:id/refresh|cancel`.
 * Endpoint names start with `hk` — RTK drops a name another service already has.
 */

export type HkCourierField = { key: string; label: string; secret?: boolean; helper?: string; kind?: string; options?: { value: string; label: string }[]; from?: string; placeholder?: string };
export type HkCourierCard = {
	id: string;
	name: string;
	ready: boolean;
	sandbox?: boolean;
	links?: Record<string, string>;
	fields: { credentials: HkCourierField[]; settings: HkCourierField[]; sandboxKeys?: Record<string, string> };
	warnings?: string[];
	connection: null | {
		mode: 'test' | 'live';
		keys: Record<string, { set: boolean; value?: string }>;
		settings: Record<string, any>;
		tested: boolean;
		test?: { ok: boolean; message: string; at: string; rejected?: boolean };
		webhook?: { url: string; secret?: string; lastAt?: string; refusedCalls?: number; panel?: string };
		cache?: { stores?: { value: string; label: string }[] };
		connectedBy?: string;
		updatedAt?: string;
	};
};
export type HkDelivery = {
	_id: string;
	courier: string;
	courierName: string;
	status: string;
	statusLabel: string;
	invoice: string;
	consignment: string;
	trackingCode: string;
	trackingUrl: string;
	courierStatus: string;
	charge: number | null;
	collected: number | null;
	cod: number;
	weight: number;
	items: number;
	note: string;
	recipient: Record<string, string>;
	error: string;
	uncertain: boolean;
	canCancel: boolean;
	canRefresh: boolean;
	bookedAt: string | null;
	createdAt: string;
	events: { at: string; status: string; label: string; courierStatus: string; message: string; source: string; by: string }[];
};
export type HkCourierPanel = {
	order: { _id: string; invoice: string; total: number; due: number; status: string };
	couriers: { id: string; name: string; mode: string; settings: Record<string, any>; canCancel: boolean; stores: { value: string; label: string }[] }[];
	connectedAny: boolean;
	active: HkDelivery | null;
	deliveries: HkDelivery[];
	prefill: { courier: string; recipient: Record<string, string>; cod: number; maxCod: number; weight: number; items: number; note: string };
};

const ORDER_TAGS = () => routeTags('hk-couriers', 'hk-deliveries', 'sales', 'online-orders', 'accounting-dashboard');

export const hkCourierApi = mainApi.injectEndpoints({
	endpoints: builder => ({
		hkCouriers: builder.query<{ couriers: HkCourierCard[] }, void>({
			query: () => ({ url: 'accounting/couriers' }),
			providesTags: () => routeTags('hk-couriers'),
		}),
		hkSaveCourier: builder.mutation<{ doc: HkCourierCard }, { id: string; keys?: Record<string, string>; settings?: Record<string, any>; mode?: string; webhookSecret?: string }>({
			query: ({ id, ...body }) => ({ url: `accounting/couriers/${id}`, method: 'PUT', body }),
			invalidatesTags: () => routeTags('hk-couriers'),
		}),
		hkTestCourier: builder.mutation<{ doc: HkCourierCard }, string>({
			query: id => ({ url: `accounting/couriers/${id}/test`, method: 'POST' }),
			invalidatesTags: () => routeTags('hk-couriers'),
		}),
		hkDisconnectCourier: builder.mutation<any, string>({
			query: id => ({ url: `accounting/couriers/${id}`, method: 'DELETE' }),
			invalidatesTags: () => routeTags('hk-couriers'),
		}),
		hkCourierOptions: builder.query<{ choices: { value: string; label: string }[] }, { id: string; what: string; parent?: string }>({
			query: ({ id, what, parent }) => ({ url: `accounting/couriers/${id}/options/${what}`, params: parent ? { parent } : {} }),
		}),
		hkOrderCourier: builder.query<HkCourierPanel, string>({
			query: id => ({ url: `accounting/orders/${id}/courier` }),
			providesTags: () => routeTags('hk-deliveries'),
		}),
		hkSendToCourier: builder.mutation<HkCourierPanel, { id: string; [k: string]: any }>({
			query: ({ id, ...body }) => ({ url: `accounting/orders/${id}/courier`, method: 'POST', body }),
			invalidatesTags: ORDER_TAGS,
		}),
		hkRefreshDelivery: builder.mutation<HkCourierPanel, string>({
			query: id => ({ url: `accounting/deliveries/${id}/refresh`, method: 'POST' }),
			invalidatesTags: ORDER_TAGS,
		}),
		hkCancelDelivery: builder.mutation<HkCourierPanel, { id: string; reason?: string }>({
			query: ({ id, reason }) => ({ url: `accounting/deliveries/${id}/cancel`, method: 'POST', body: { reason } }),
			invalidatesTags: ORDER_TAGS,
		}),
	}),
});

export const {
	useHkCouriersQuery,
	useHkSaveCourierMutation,
	useHkTestCourierMutation,
	useHkDisconnectCourierMutation,
	useHkCourierOptionsQuery,
	useHkOrderCourierQuery,
	useHkSendToCourierMutation,
	useHkRefreshDeliveryMutation,
	useHkCancelDeliveryMutation,
} = hkCourierApi;
