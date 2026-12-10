/**
 * HK accounting list pages in DiziCashier's layout (HK-07; ported from Mint's AC-12): per page its
 * title, add button, columns (in DiziCashier's order and words), the quick status buttons above the
 * table, the filter boxes in one row, and the noun of the "Total <noun>: N" line under it.
 *
 * Keyed by the HK route the sidebar opens (items, customerpayments, expensetransactions…); the
 * Services page shares the items route and is keyed `items?kind=service`. `fixed` keeps a page to its
 * own rows. A column whose key the route's table doesn't have is skipped.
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
	/** Filters always applied to the rows, but not the values a new record starts with (kind_ne=service). */
	where?: Record<string, string>;
};

const customer = { kind: 'ref', label: 'Customer', field: 'customer', model: 'customers' } as const;
const supplier = { kind: 'ref', label: 'Supplier', field: 'supplier', model: 'suppliers' } as const;
const dateOn = (field: string): ListBox => ({ kind: 'date', label: 'Date range', field });
const paid: ListQuick[] = [
	{ label: 'All', filters: { isPaid: '', dueAmount_gt: '' } },
	{ label: 'Paid', filters: { isPaid: 'true', dueAmount_gt: '' } },
	{ label: 'Unpaid / Due', filters: { isPaid: '', dueAmount_gt: '0' } },
];
const activeQuick: ListQuick[] = [
	{ label: 'All', filters: { isActive: '' } },
	{ label: 'Active', filters: { isActive: 'true' } },
	{ label: 'Inactive', filters: { isActive: 'false' } },
];
const returnCols = (who: 'customer' | 'supplier', invoiceKey: string): ListSpec['columns'] => [
	['returnDate', 'Date'],
	['invoice', 'Return Slip #'],
	[invoiceKey, 'Slip No#'],
	[`${who}.name`, who === 'customer' ? 'Customer' : 'Supplier'],
	['total', 'Total Amount'],
	['status', 'Status'],
];
const warehouse: ListBox = { kind: 'ref', label: 'Warehouse', field: 'warehouse', model: 'warehouses' };

export const LIST_SPECS: Record<string, ListSpec> = {
	paymentmethods: {
		title: 'Payment Method List',
		add: 'Add',
		noun: 'Items',
		columns: [
			['name', 'Name'],
			['type', 'Payment Type'],
			['depositTo.name', 'Account'],
			['charge', 'Charge'],
		],
	},
	items: {
		title: 'Product List',
		add: 'Add',
		noun: 'Items',
		where: { kind_ne: 'service' },
		columns: [
			['name', 'Product Name'],
			['barcode', 'Barcode'],
			['categories.name', 'Category'],
			['price', 'Selling Price'],
			['buyPrice', 'Buying Price'],
			['status', 'Status'],
		],
		boxes: [
			{ kind: 'search', label: 'Product name, code or barcode' },
			{ kind: 'ref', label: 'Category', field: 'categories', model: 'categories' },
			{ kind: 'range', label: 'Selling price', field: 'price' },
		],
	},
	'items?kind=service': {
		title: 'Service List',
		add: 'Add',
		noun: 'Services',
		fixed: { kind: 'service' },
		columns: [
			['name', 'Service Name'],
			['price', 'Price'],
		],
		boxes: [{ kind: 'search', label: 'Service name' }],
	},
	categories: { title: 'Product Category List', add: 'Add', noun: 'Categories', columns: [['name', 'Name']] },
	units: {
		title: 'Measurement Unit List',
		add: 'Add',
		noun: 'Units',
		columns: [
			['name', 'Name'],
			['symbol', 'Symbol'],
		],
	},
	taxes: {
		title: 'Tax Category List',
		add: 'Add',
		noun: 'Taxes',
		columns: [
			['name', 'Name'],
			['percentage', 'Percentage (%)'],
		],
	},
	sales: {
		title: 'Sales List',
		add: 'Make Sale',
		noun: 'Sales',
		quick: paid,
		columns: [
			['orderDate', 'Date'],
			['invoice', 'Slip No'],
			['customer.name', 'Customer'],
			['phone', 'Contact No'],
			['total', 'Total(৳)'],
			['dueAmount', 'Due(৳)'],
			['status', 'Status'],
		],
		boxes: [customer, { kind: 'search', label: 'Slip no or contact no' }, dateOn('orderDate')],
	},
	quotations: {
		title: 'Quotation List',
		add: 'New Quotation',
		noun: 'Quotations',
		columns: [
			['quotationDate', 'Date'],
			['customer.name', 'Customer'],
			['invoice', 'Quotation No'],
			['total', 'Total(৳)'],
		],
		boxes: [customer, { kind: 'search', label: 'Quotation no' }, dateOn('quotationDate')],
	},
	salereturns: {
		title: 'Sales Return List',
		add: 'New Return',
		noun: 'Returns',
		columns: returnCols('customer', 'sale.invoice'),
		boxes: [customer, { kind: 'search', label: 'Return slip #' }, dateOn('returnDate')],
	},
	productreturns: {
		title: 'Product Return List',
		add: 'New Product Return',
		noun: 'Returns',
		columns: returnCols('customer', 'sale.invoice'),
		boxes: [customer, { kind: 'search', label: 'Return slip #' }, dateOn('returnDate')],
	},
	saleexchanges: {
		title: 'Sales Exchange List',
		add: 'New Exchange',
		noun: 'Exchanges',
		columns: [
			['exchangeDate', 'Date'],
			['customer.name', 'Customer'],
			['sale.invoice', 'Slip No#'],
			['invoice', 'Exchange Slip No#'],
			['priceDifference', 'Total Amount(৳)'],
			['status', 'Status'],
		],
		boxes: [customer, dateOn('exchangeDate')],
	},
	customers: {
		title: 'Customer List',
		add: 'Add',
		noun: 'Customers',
		quick: activeQuick,
		columns: [
			['name', 'Name'],
			['phone', 'Contact No'],
			['email', 'Email'],
			['group', 'Group'],
			['openingBalance', 'Opening Balance(৳)'],
			['isActive', 'Status'],
		],
		boxes: [{ kind: 'search', label: 'Customer name, email or phone' }],
	},
	suppliers: {
		title: 'Supplier List',
		add: 'Add',
		noun: 'Suppliers',
		quick: [...activeQuick, { label: 'Show with Balance', filters: { isActive: '', balance_ne: '0' } }],
		columns: [
			['name', 'Name'],
			['contactPerson', 'Contact Person'],
			['phone', 'Contact No'],
			['code', 'Code'],
			['balance', 'Balance(৳)'],
			['isActive', 'Status'],
		],
		boxes: [{ kind: 'search', label: 'Supplier name, code, contact person or no' }],
	},
	purchases: {
		title: 'Purchase List',
		add: 'Make Purchase',
		noun: 'Purchases',
		quick: paid,
		columns: [
			['orderDate', 'Date'],
			['supplier.name', 'Supplier'],
			['invoice', 'Slip No#'],
			['supplierInvoiceNo', 'Supplier Invoice No#'],
			['total', 'Total(৳)'],
			['dueAmount', 'Due(৳)'],
			['status', 'Status'],
		],
		boxes: [dateOn('orderDate'), supplier, { kind: 'search', label: 'Slip no' }],
	},
	purchaseorders: {
		title: 'Purchase Order List',
		add: 'Make Purchase Order',
		noun: 'Orders',
		columns: [
			['orderDate', 'Date'],
			['supplier.name', 'Supplier'],
			['invoice', 'Slip No#'],
			['total', 'Total(৳)'],
			['status', 'Status'],
		],
		boxes: [dateOn('orderDate'), supplier, { kind: 'search', label: 'Slip no' }],
	},
	purchasereturns: {
		title: 'Purchase Return List',
		add: 'New Return',
		noun: 'Returns',
		columns: returnCols('supplier', 'purchase.invoice'),
		boxes: [supplier, { kind: 'search', label: 'Return slip #' }, dateOn('returnDate')],
	},
	supplierpayments: {
		title: 'Supplier Payment List',
		add: 'Pay Supplier',
		noun: 'Payments',
		columns: [
			['date', 'Date'],
			['supplier.name', 'Paid to (Supplier)'],
			['code', 'Payment Slip No'],
			['account.name', 'Account'],
			['paidAmount', 'Amount(৳)'],
			['note', 'Note'],
		],
		boxes: [dateOn('date'), { ...supplier, label: 'Suppliers' }, { kind: 'search', label: 'Payment slip no' }],
	},
	customerpayments: {
		title: 'Customer Payment List',
		add: 'Receive Payment',
		noun: 'Payments',
		columns: [
			['date', 'Date'],
			['customer.name', 'Received from (Customer)'],
			['code', 'Payment Slip No'],
			['account.name', 'Account'],
			['receivedAmount', 'Amount(৳)'],
			['note', 'Note'],
		],
		boxes: [dateOn('date'), { ...customer, label: 'Customers' }, { kind: 'search', label: 'Payment slip no' }],
	},
	warehouses: {
		title: 'Warehouse List',
		add: 'Add',
		noun: 'Warehouses',
		columns: [
			['name', 'Name'],
			['address', 'Address'],
			['phone', 'Phone'],
		],
	},
	stocks: {
		title: 'Stock List',
		noun: 'Items',
		columns: [
			['item.name', 'Product'],
			['variantName', 'Variant'],
			['variantBarcode', 'Barcode'],
			['warehouse.name', 'Warehouse'],
			['quantity', 'In Hand'],
			['variantBuyPrice', 'Buying Price'],
		],
		boxes: [{ kind: 'search', label: 'Product name or barcode' }, warehouse],
	},
	adjustments: {
		title: 'Stock Adjustments',
		add: 'Add',
		noun: 'Adjustments',
		columns: [
			['date', 'Date'],
			['code', 'Adjustment No'],
			['warehouse.name', 'Warehouse'],
			['reason', 'Reason'],
			['totalQuantity', 'Quantity'],
		],
		boxes: [dateOn('date'), warehouse],
	},
	'stock-transfers': {
		title: 'Stock Transfers',
		add: 'Add',
		noun: 'Transfers',
		columns: [
			['date', 'Date'],
			['code', 'Transfer No'],
			['warehouseFrom.name', 'From'],
			['warehouseTo.name', 'To'],
			['totalQuantity', 'Quantity'],
			['note', 'Note'],
		],
		boxes: [
			dateOn('date'),
			{ kind: 'ref', label: 'From', field: 'warehouseFrom', model: 'warehouses' },
			{ kind: 'ref', label: 'To', field: 'warehouseTo', model: 'warehouses' },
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
			['totalFinishedQuantity', 'Finished Qty'],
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
	transactions: {
		title: 'Withdraw/Deposit/Transfer/Cash Out List',
		add: 'New Transaction',
		noun: 'Transactions',
		columns: [
			['date', 'Date'],
			['code', 'Voucher No'],
			['type', 'Tran. Type'],
			['from.name', 'From Account'],
			['to.name', 'To Account'],
			['amount', 'Amount(৳)'],
			['note', 'Note'],
		],
		boxes: [
			{ kind: 'ref', label: 'From account', field: 'from', model: 'accounts' },
			{ kind: 'ref', label: 'To account', field: 'to', model: 'accounts' },
			{ kind: 'search', label: 'Voucher no' },
			dateOn('date'),
		],
	},
	expensetransactions: {
		title: 'Pay Expense',
		add: 'Pay Expense',
		noun: 'Expenses',
		columns: [
			['date', 'Date'],
			['code', 'Voucher No'],
			['name', 'Expense'],
			['from.name', 'Pay From'],
			['amount', 'Amount(৳)'],
			['note', 'Note'],
		],
		boxes: [{ kind: 'ref', label: 'Pay from', field: 'from', model: 'accounts' }, dateOn('date')],
	},
	incometransactions: {
		title: 'Add Income',
		add: 'Add Income',
		noun: 'Incomes',
		columns: [
			['date', 'Date'],
			['name', 'Income'],
			['account.name', 'Deposit To'],
			['amount', 'Amount(৳)'],
			['note', 'Note'],
		],
		boxes: [{ kind: 'ref', label: 'Deposit to', field: 'account', model: 'accounts' }, dateOn('date')],
	},
	organizations: { title: 'Organization', noun: 'Organizations', columns: [['name', 'Name']] },
};

/** The spec of the list at this address (/customers, /items?kind=service, /t/sales…), or null. */
export const listSpecOf = (pathname: string, route: string, kind?: string | null): ListSpec | null => {
	const segments = pathname.split('/').filter(Boolean);
	const path = segments[0] === 't' ? segments.slice(1).join('/') : segments.join('/');
	const key = kind ? `${route}?kind=${kind}` : '';
	return (key && LIST_SPECS[key]) || LIST_SPECS[path] || LIST_SPECS[route] || null;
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
