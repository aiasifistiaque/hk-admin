import mainApi, { routeTags } from './mainApi';

/**
 * Receive Payment / Give Payment (HK-19): a trader's open sales or purchases, and the payment saved against them.
 * Backend `GET /api/accounting/open-docs?customer=|supplier=`, `POST .../receive-payment`, `POST .../give-payment`
 * (PLAN_V2 HK-12). Until the open-docs route is deployed the list is read from the sales / purchases themselves, so the
 * page works the same; saving needs the new route (it updates every document's paid / due and posts one journal entry).
 */

export type OpenDoc = {
	_id: string;
	/** Slip number (invoice). */
	invoice: string;
	date: string;
	total: number;
	paid: number;
	due: number;
	daysOld?: number;
};

export type OpenDocs = {
	docs: OpenDoc[];
	/** What the trader owed before any document (opening balance, Due). */
	openingDue: number;
	/** Money taken or given on account and not yet used. */
	advance: number;
	/** What the journal holds for the trader (positive: they owe us / we owe them). */
	balance?: number;
	/** True when the dedicated route answered (false: read from the documents). */
	fromRoute: boolean;
};

export type DepositAccount = { _id: string; name: string; code?: string; group?: string; balance?: number };

export type PaymentBody = {
	date: string;
	account: string;
	method?: string;
	amount: number;
	note?: string;
	attachment?: string;
	allocations: { sale?: string; purchase?: string; amount: number }[];
	customer?: string;
	supplier?: string;
};

const n = (v: any) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const tags = () => routeTags('sales', 'purchases', 'customers', 'suppliers', 'customerpayments', 'supplierpayments', 'accounts', 'accounting-dashboard');

export const paymentsApi = mainApi.injectEndpoints({
	endpoints: builder => ({
		getOpenDocs: builder.query<OpenDocs, { kind: 'customer' | 'supplier'; id: string }>({
			async queryFn({ kind, id }, _api, _extra, baseQuery) {
				const res: any = await baseQuery({ url: 'accounting/open-docs', params: { [kind]: id } });
				if (!res.error) {
					const d = res.data || {};
					const rows: any[] = d.docs || d.sales || d.purchases || d.doc || [];
					return {
						data: {
							docs: rows.map(r => ({
								_id: String(r._id),
								invoice: String(r.invoice ?? r.code ?? ''),
								date: r.date || r.orderDate || r.createdAt,
								total: n(r.total),
								paid: n(r.paid ?? r.paidAmount),
								due: n(r.due ?? r.dueAmount),
								daysOld: r.daysOld,
							})),
							openingDue: n(d.openingDue ?? d.openingBalanceDue),
							advance: n(d.advance),
							balance: d.balance === undefined ? undefined : n(d.balance),
							fromRoute: true,
						},
					};
				}
				if (res.error.status !== 404) return { error: res.error };
				// Fallback: the trader's own documents with something left to pay, oldest first.
				const route = kind === 'customer' ? 'sales' : 'purchases';
				const list: any = await baseQuery({ url: route, params: { [kind]: id, dueAmount_gt: 0, limit: 200, sort: 'createdAt' } });
				if (list.error) return { error: list.error };
				const rows: any[] = list.data?.doc || [];
				return {
					data: {
						docs: rows.map(r => ({
							_id: String(r._id),
							invoice: String(r.invoice ?? ''),
							date: r.orderDate || r.createdAt,
							total: n(r.total),
							paid: n(r.paidAmount),
							due: n(r.dueAmount),
						})),
						openingDue: 0,
						advance: 0,
						fromRoute: false,
					},
				};
			},
			providesTags: result => routeTags('sales', 'purchases', 'customerpayments', 'supplierpayments'),
		}),
		getDepositAccounts: builder.query<DepositAccount[], void>({
			query: () => ({ url: 'accounting/accounts', params: { kind: 'deposit' } }),
			transformResponse: (r: any) => (r?.doc || []) as DepositAccount[],
		}),
		savePayment: builder.mutation<any, { kind: 'receive' | 'give'; body: PaymentBody }>({
			query: ({ kind, body }) => ({ url: `accounting/${kind}-payment`, method: 'POST', body }),
			invalidatesTags: () => tags(),
		}),
	}),
});

export const { useGetOpenDocsQuery, useGetDepositAccountsQuery, useSavePaymentMutation } = paymentsApi;
