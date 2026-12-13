import mainApi from './mainApi';

/**
 * Mint Accounting's own endpoints (backend library/functions/accounting): the dashboard's figures and each login's
 * Dashboard Settings (AC-06). Backend: /p/:project/accounting/dashboard.
 */

const TAG = 'accounting-dashboard';

export const ACC_CARDS = ['todays_sale', 'todays_expense', 'receivable', 'payable', 'cash', 'bank'] as const;
export const ACC_CHARTS = ['top_customers', 'top_items', 'asset_analysis', 'sale_analysis', 'profit_loss'] as const;
export type AccCard = (typeof ACC_CARDS)[number];
export type AccChart = (typeof ACC_CHARTS)[number];
export type AccPeriod = 'week' | 'month' | 'year';

export const ACC_CARD_LABELS: Record<AccCard, string> = {
	todays_sale: "Today's Sale",
	todays_expense: "Today's Expense",
	receivable: 'Receivable',
	payable: 'Payable',
	cash: 'Cash',
	bank: 'Bank',
};
export const ACC_CHART_LABELS: Record<AccChart, string> = {
	top_customers: 'Top 5 Customers',
	top_items: 'Top 5 Sale Items',
	asset_analysis: 'Asset Analysis',
	sale_analysis: 'Sale Analysis',
	profit_loss: 'Profit Loss',
};

export type AccPrefs = { cards: AccCard[]; charts: AccChart[]; period: AccPeriod };
export type AccDashboard = {
	period: AccPeriod;
	currency: string;
	cards: Partial<{
		todays_sale: { total: number; paid: number; credit: number; count: number };
		todays_expense: { total: number; count: number };
		receivable: { total: number; count?: number };
		payable: { total: number; count?: number };
		cash: { total: number };
		bank: { total: number };
	}>;
	charts: Partial<{
		top_customers: { id: string; label: string; value: number; count: number }[];
		top_items: { id: string; label: string; value: number; amount: number }[];
		asset_analysis: { label: string; value: number }[];
		sale_analysis: { label: string; value: number; paid: number }[];
		profit_loss: { label: string; income: number; expense: number; profit: number }[];
	}>;
	prefs: AccPrefs;
};

export type AccStatementRow = { _id: string; date: string; voucherNo: string; sourceType: string; sourceId: string; reference: string; in: number; out: number; balance: number };
export type AccStatement = {
	account: { _id: string; name: string; type: string; group: string };
	from: string | null;
	to: string | null;
	previous: number;
	rows: AccStatementRow[];
	totalIn: number;
	totalOut: number;
	closing: number;
	more: boolean;
	currency: string;
};


/** Mint Accounting's reports (backend accounting/reports.ts, AC-16): the list with each report's filters, and one run. */
export type AccReportFilter = {
	key: string;
	kind: 'range' | 'date' | 'month' | 'trader' | 'product' | 'account' | 'category' | 'warehouse' | 'check' | 'choice';
	label: string;
	required?: boolean;
	of?: string;
	where?: Record<string, string>;
	options?: { value: string; label: string }[];
	on?: boolean;
};
export type AccReportMeta = { key: string; title: string; group: string; filters: AccReportFilter[] };
export type AccReportColumn = { key: string; label: string; kind?: 'text' | 'date' | 'code' | 'money' | 'qty' | 'percent'; group?: string };
export type AccReport = {
	key: string;
	title: string;
	group: string;
	subtitle?: string;
	from: string | null;
	to: string | null;
	on: string | null;
	columns: AccReportColumn[];
	rows: (Record<string, any> & { _style?: 'heading' | 'sub' | 'subtotal' | 'total'; _link?: { route: string; id: string }; _indent?: number })[];
	totals: Record<string, any> | null;
	notes: string[];
	currency: string;
	company: { name: string; address: string; contactNo: string };
};

/** One sellable / purchasable row of GET /api/accounting/lines: an item, or one of its variants. */
export type AccLine = {
	key: string;
	item: string;
	variantId: string | null;
	stockId: string | null;
	name: string;
	variantName?: string;
	barcode?: string;
	sku?: string;
	unit?: string;
	price: number;
	buyPrice: number;
	/** The live discount's price, or null (backend lib/discounts/engine.ts). */
	salePrice?: number | null;
	saleTax?: any;
	buyTax?: any;
	inStock: number;
	avgCost?: number;
};

export const accountingApi = mainApi.enhanceEndpoints({ addTagTypes: [TAG] }).injectEndpoints({
	endpoints: builder => ({
		getAccountingDashboard: builder.query<AccDashboard, { period?: AccPeriod }>({
			query: ({ period }) => ({ url: 'accounting/dashboard', params: { tz: new Date().getTimezoneOffset(), ...(period ? { period } : {}) } }),
			providesTags: [TAG],
		}),
		// One account's journal lines with the running balance (AC-12): /p/:project/accounting/statement.
		getAccountStatement: builder.query<AccStatement, { account: string; from?: string; to?: string }>({
			query: ({ account, from, to }) => ({
				url: 'accounting/statement',
				params: { account, tz: new Date().getTimezoneOffset(), ...(from ? { from } : {}), ...(to ? { to } : {}) },
			}),
			providesTags: [TAG],
		}),
		getAccountingReportList: builder.query<{ reports: AccReportMeta[] }, void>({
			query: () => 'accounting/reports',
		}),
		// One report's run: its filters straight from the page's address, plus the browser's time zone.
		getAccountingReportRun: builder.query<AccReport, { key: string; params: Record<string, string> }>({
			query: ({ key, params }) => ({ url: `accounting/reports/${key}`, params: { tz: new Date().getTimezoneOffset(), ...params } }),
			providesTags: [TAG],
		}),
		getAccountingLines: builder.query<{ doc: AccLine[] }, { search?: string; warehouse?: string; kind: 'sale' | 'purchase'; limit?: number }>({
			query: ({ search, warehouse, kind, limit }) => ({
				url: 'accounting/lines',
				params: { kind, limit: limit || 20, ...(search ? { search } : {}), ...(warehouse ? { warehouse } : {}) },
			}),
		}),
		getAccountingDashboardPrefs: builder.query<AccPrefs, void>({
			query: () => 'accounting/dashboard/prefs',
			providesTags: [TAG],
		}),
		saveAccountingDashboardPrefs: builder.mutation<AccPrefs, Partial<AccPrefs>>({
			query: body => ({ url: 'accounting/dashboard/prefs', method: 'PUT', body }),
			invalidatesTags: [TAG],
		}),
	}),
});

export const { useGetAccountingLinesQuery, useLazyGetAccountingLinesQuery, useGetAccountingDashboardQuery, useGetAccountStatementQuery, useGetAccountingDashboardPrefsQuery, useSaveAccountingDashboardPrefsMutation, useGetAccountingReportListQuery, useGetAccountingReportRunQuery } = accountingApi;
