/**
 * Mint Accounting list pages in DiziCashier's layout (AC-12, backend docs/accounting): per page its
 * title, add button, columns (in DiziCashier's order and words), the quick status buttons above the
 * table, the filter boxes in one row, and the noun of the "Total <noun>: N" line under it.
 *
 * Keyed by the address the sidebar opens (customers, payments/supplier…), which can be an alias of a
 * shared model (panel.ts ACCOUNTING_ALIASES): `fixed` then keeps that page to its own rows
 * (kind=customer). A column whose key the route's table doesn't have is skipped.
 */

export type ListBox =
	/** Types into the list's search (every text field of the model). */
	| { kind: 'search'; label: string }
	/** Picks one record of another model: `field=<id>`. */
	| { kind: 'ref'; label: string; field: string; model: string; filters?: Record<string, string> }
	/** From / to dates: `<field>_btwn=from_to`. */
	| { kind: 'date'; label: string; field?: string }
	/** From / to numbers: `<field>_gte` and `<field>_lte`. */
	| { kind: 'range'; label: string; field: string };

export type ListQuick = { label: string; filters: Record<string, string> };

export type ListSpec = {
	title: string;
	add?: string;
	noun: string;
	columns: [key: string, label: string][];
	quick?: ListQuick[];
	boxes?: ListBox[];
	fixed?: Record<string, string>;
};

const customer = { kind: 'ref', label: 'Customer', field: 'customer', model: 'traders', filters: { kind: 'customer' } } as const;
const supplier = { kind: 'ref', label: 'Supplier', field: 'supplier', model: 'traders', filters: { kind: 'supplier' } } as const;
const dates: ListBox = { kind: 'date', label: 'Date range' };
const paid: ListQuick[] = [
	{ label: 'All', filters: { status: '' } },
	{ label: 'Paid', filters: { status: 'paid' } },
	{ label: 'Unpaid', filters: { status: 'unpaid' } },
	{ label: 'Partial Paid', filters: { status: 'partial' } },
];
const traderQuick: ListQuick[] = [
	{ label: 'All', filters: { isActive: '', balance_ne: '' } },
	{ label: 'Active', filters: { isActive: 'true', balance_ne: '' } },
	{ label: 'Inactive', filters: { isActive: 'false', balance_ne: '' } },
	{ label: 'Show with Balance', filters: { isActive: '', balance_ne: '0' } },
];
const traderCols = (name: string): ListSpec['columns'] => [
	['name', name],
	['contactPerson', 'Contact Person'],
	['contactNo', 'Contact No'],
	['traderCode', 'Code'],
	['lastTradingDate', 'Last Trading Date'],
	['balance', 'Balance(৳)'],
	['isActive', 'Status'],
];
const returnCols = (who: string): ListSpec['columns'] => [
	['date', 'Date'],
	['code', 'Return Slip #'],
	[`${who}.name`, who === 'customer' ? 'Customer' : 'Supplier'],
	['total', 'Total Amount'],
];

export const LIST_SPECS: Record<string, ListSpec> = {
	'payment-methods': {
		title: 'Payment Method List',
		add: 'Add',
		noun: 'Items',
		columns: [
			['name', 'Name'],
			['paymentType', 'Payment Type'],
			['depositTo.name', 'Account'],
			['charge', 'Charge'],
		],
	},
	products: {
		title: 'Product List',
		add: 'Add',
		noun: 'Items',
		fixed: { kind: 'product' },
		columns: [
			['name', 'Product Name'],
			['barcode', 'Barcode'],
			['category.name', 'Category'],
			['sellingPrice', 'Selling Price'],
			['inStock', 'In Stock'],
			['isActive', 'Status'],
		],
		boxes: [
			{ kind: 'search', label: 'Product name or barcode' },
			{ kind: 'ref', label: 'Category', field: 'category', model: 'product-categories' },
			{ kind: 'range', label: 'Selling price', field: 'sellingPrice' },
		],
	},
	services: {
		title: 'Service List',
		add: 'Add',
		noun: 'Services',
		fixed: { kind: 'service' },
		columns: [
			['name', 'Service Name'],
			['sellingPrice', 'Price'],
		],
		boxes: [{ kind: 'search', label: 'Service name' }],
	},
	'product-categories': { title: 'Product Category List', add: 'Add', noun: 'Categories', columns: [['name', 'Name']] },
	units: {
		title: 'Measurement Unit List',
		add: 'Add',
		noun: 'Units',
		columns: [
			['name', 'Name'],
			['symbol', 'Symbol'],
		],
	},
	sales: {
		title: 'Sales List',
		add: 'Make Sale',
		noun: 'Sales',
		quick: paid,
		columns: [
			['date', 'Date'],
			['code', 'Slip No'],
			['customer.name', 'Customer'],
			['contactNo', 'Contact No'],
			['netReceivable', 'Total(৳)'],
			['due', 'Due(৳)'],
			['deliveryDate', 'Delivery Date'],
		],
		boxes: [customer, { kind: 'search', label: 'Slip no or contact no' }, dates],
	},
	quotations: {
		title: 'Quotation List',
		add: 'New Quotation',
		noun: 'Quotations',
		columns: [
			['date', 'Date'],
			['customer.name', 'Customer'],
			['code', 'Quotation No'],
			['total', 'Total(৳)'],
		],
		boxes: [customer],
	},
	'sale-returns': {
		title: 'Sales Return List',
		add: 'New Return',
		noun: 'Returns',
		columns: returnCols('customer'),
		boxes: [customer, { kind: 'search', label: 'Return slip #' }],
	},
	'product-returns': {
		title: 'Product Return List',
		add: 'New Product Return',
		noun: 'Returns',
		columns: returnCols('customer'),
		boxes: [customer, { kind: 'search', label: 'Return slip #' }],
	},
	exchanges: {
		title: 'Sales Exchange List',
		add: 'New Exchange',
		noun: 'Exchanges',
		columns: [
			['date', 'Date'],
			['customer.name', 'Customer'],
			['sale.code', 'Slip No#'],
			['code', 'Exchange Slip No#'],
			['difference', 'Total Amount(৳)'],
		],
		boxes: [customer],
	},
	customers: {
		title: 'Customer List',
		add: 'Add',
		noun: 'Customers',
		fixed: { kind: 'customer' },
		quick: traderQuick,
		columns: traderCols('Name'),
		boxes: [{ kind: 'search', label: 'Customer name, code, contact person or no' }],
	},
	suppliers: {
		title: 'Supplier List',
		add: 'Add',
		noun: 'Suppliers',
		fixed: { kind: 'supplier' },
		quick: traderQuick,
		columns: traderCols('Name'),
		boxes: [{ kind: 'search', label: 'Supplier name, code, contact person or no' }],
	},
	purchases: {
		title: 'Purchase List',
		add: 'Make Purchase',
		noun: 'Purchases',
		quick: paid,
		columns: [
			['date', 'Date'],
			['supplier.name', 'Supplier'],
			['code', 'Slip No#'],
			['supplierInvoiceNo', 'Supplier Invoice No#'],
			['netPayable', 'Total(৳)'],
			['due', 'Due(৳)'],
		],
		boxes: [dates, supplier, { kind: 'search', label: 'Slip no' }],
	},
	'purchase-orders': {
		title: 'Purchase Order List',
		add: 'Make Purchase Order',
		noun: 'Orders',
		columns: [
			['date', 'Date'],
			['supplier.name', 'Supplier'],
			['code', 'Slip No#'],
			['total', 'Total(৳)'],
		],
		boxes: [dates, supplier, { kind: 'search', label: 'Slip no' }],
	},
	'purchase-returns': {
		title: 'Purchase Return List',
		add: 'New Return',
		noun: 'Returns',
		columns: returnCols('supplier'),
		boxes: [supplier, { kind: 'search', label: 'Return slip #' }],
	},
	'payments/supplier': {
		title: 'Supplier Payment List',
		add: 'Pay Supplier',
		noun: 'Payments',
		fixed: { direction: 'given' },
		columns: [
			['date', 'Date'],
			['trader.name', 'Paid to (Supplier)'],
			['code', 'Payment Slip No'],
			['account.name', 'Account'],
			['amount', 'Amount(৳)'],
			['note', 'Note'],
		],
		boxes: [dates, { ...supplier, field: 'trader', label: 'Suppliers' }, { kind: 'search', label: 'Payment slip no' }],
	},
	'payments/customer': {
		title: 'Customer Payment List',
		add: 'Receive Payment',
		noun: 'Payments',
		fixed: { direction: 'received' },
		columns: [
			['date', 'Date'],
			['trader.name', 'Received from (Customer)'],
			['code', 'Payment Slip No'],
			['account.name', 'Account'],
			['amount', 'Amount(৳)'],
			['note', 'Note'],
		],
		boxes: [dates, { ...customer, field: 'trader', label: 'Customers' }, { kind: 'search', label: 'Payment slip no' }],
	},
	warehouses: { title: 'Warehouse List', add: 'Add', noun: 'Warehouses', columns: [['name', 'Name']] },
	stocks: {
		title: 'Stock List',
		noun: 'Items',
		quick: [
			{ label: 'Include items with zero stock', filters: { inHand_gt: '' } },
			{ label: 'Show only items in stock', filters: { inHand_gt: '0' } },
		],
		columns: [
			['product.name', 'Product'],
			['barcode', 'Barcode'],
			['warehouse.name', 'Warehouse'],
			['stockValue', 'Stock Value'],
			['inHand', 'In Hand'],
			['avgCost', 'Weighted Avg Cost'],
		],
		boxes: [
			{ kind: 'search', label: 'Product name or barcode' },
			{ kind: 'ref', label: 'Warehouse', field: 'warehouse', model: 'warehouses' },
		],
	},
	'stock-adjustments': {
		title: 'Stock Adjustments',
		add: 'Add',
		noun: 'Adjustments',
		columns: [
			['date', 'Date'],
			['code', 'Adjustment No'],
			['warehouse.name', 'Warehouse'],
			['reason', 'Reason'],
			['note', 'Note'],
		],
		boxes: [dates, { kind: 'ref', label: 'Warehouse', field: 'warehouse', model: 'warehouses' }],
	},
	'stock-transfers': {
		title: 'Stock Transfers',
		add: 'Add',
		noun: 'Transfers',
		columns: [
			['date', 'Date'],
			['fromWarehouse.name', 'From'],
			['toWarehouse.name', 'To'],
			['note', 'Note'],
		],
		boxes: [
			dates,
			{ kind: 'ref', label: 'From', field: 'fromWarehouse', model: 'warehouses' },
			{ kind: 'ref', label: 'To', field: 'toWarehouse', model: 'warehouses' },
		],
	},
	productions: {
		title: 'Productions List',
		add: 'Add',
		noun: 'Productions',
		columns: [
			['date', 'Date'],
			['code', 'Production No#'],
			['template.name', 'Template'],
			['totalCost', 'Total Cost(৳)'],
		],
	},
	'production-templates': {
		title: 'Productions Template List',
		add: 'Add',
		noun: 'Templates',
		columns: [
			['createdAt', 'Date'],
			['name', 'Name'],
		],
	},
	vouchers: {
		title: 'Voucher List',
		add: 'New Voucher',
		noun: 'Vouchers',
		columns: [
			['date', 'Date'],
			['code', 'Voucher No'],
			['voucherType', 'Tran. Type'],
			['totalDebit', 'Amount'],
			['note', 'Note'],
		],
		boxes: [{ kind: 'search', label: 'Voucher no' }],
	},
	transfers: {
		title: 'Withdraw/Deposit/Transfer/Cash Out List',
		add: 'New Transaction',
		noun: 'Transactions',
		columns: [
			['date', 'Date'],
			['code', 'Voucher No'],
			['fromAccount.name', 'From Account'],
			['toAccount.name', 'To Account'],
			['amount', 'Amount(৳)'],
			['note', 'Note'],
		],
		boxes: [
			{ kind: 'ref', label: 'From account', field: 'fromAccount', model: 'accounts' },
			{ kind: 'ref', label: 'To account', field: 'toAccount', model: 'accounts' },
			{ kind: 'search', label: 'Voucher no' },
		],
	},
	expenses: {
		title: 'Pay Expense',
		add: 'Pay Expense',
		noun: 'Expenses',
		columns: [
			['date', 'Date'],
			['code', 'Voucher No'],
			['payFrom.name', 'Pay From'],
			['total', 'Amount(৳)'],
			['note', 'Note'],
		],
		boxes: [{ kind: 'ref', label: 'Pay from', field: 'payFrom', model: 'accounts' }, dates],
	},
	incomes: {
		title: 'Add Income',
		add: 'Add Income',
		noun: 'Incomes',
		columns: [
			['date', 'Date'],
			['code', 'Voucher No'],
			['depositTo.name', 'Deposit To'],
			['total', 'Amount(৳)'],
			['note', 'Note'],
		],
		boxes: [{ kind: 'ref', label: 'Deposit to', field: 'depositTo', model: 'accounts' }, dates],
	},
	cheques: {
		title: 'Cheque List',
		add: 'Add',
		noun: 'Cheques',
		quick: [
			{ label: 'All', filters: { status: '' } },
			{ label: 'Open', filters: { status: 'open' } },
			{ label: 'Close', filters: { status: 'cleared' } },
			{ label: 'Cancel', filters: { status: 'cancelled' } },
		],
		columns: [
			['trader.name', 'Customer/ Supplier'],
			['direction', 'Type'],
			['issueDate', 'Cheque Issue Date'],
			['encashDate', 'Encash Date'],
			['chequeNo', 'Cheque No'],
			['status', 'Status'],
			['amount', 'Amount(৳)'],
		],
	},
	'tax-categories': {
		title: 'Tax Category List',
		add: 'Add',
		noun: 'Taxes',
		columns: [
			['name', 'Name'],
			['percentage', 'Percentage (%)'],
		],
	},
};

/** The spec of the list at this address (/customers, /payments/supplier, /t/sales…), or null. */
export const listSpecOf = (pathname: string, route: string): ListSpec | null => {
	const segments = pathname.split('/').filter(Boolean);
	const path = segments[0] === 't' ? segments.slice(1).join('/') : segments.join('/');
	return LIST_SPECS[path] || LIST_SPECS[route] || null;
};

/** The route's table schema in the spec's order and words; columns it doesn't name follow, hidden by default. */
export const specSchema = (schema: any[] | null, spec: ListSpec | null) => {
	if (!schema || !spec) return schema;
	const byKey = new Map(schema.map(item => [item.dataKey, item]));
	const named = spec.columns.filter(([key]) => byKey.has(key)).map(([key, title]) => ({ ...byKey.get(key), title }));
	const keys = new Set(named.map(item => item.dataKey));
	const rest = schema.filter(item => item.type !== 'menu' && !keys.has(item.dataKey));
	const menu = schema.filter(item => item.type === 'menu').map(item => ({ ...item, title: 'Action' }));
	return [...named, ...rest, ...menu];
};

/** The spec's columns the schema has: the default view of the table. */
export const specColumns = (schema: any[] | null, spec: ListSpec | null): string[] | null => {
	if (!schema || !spec) return null;
	const have = new Set(schema.map(item => item.dataKey));
	return spec.columns.map(([key]) => key).filter(key => have.has(key));
};
