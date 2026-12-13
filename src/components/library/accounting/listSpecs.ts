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

/** A status tab. `tone` colours it (the Chakra palette: green Paid, red Unpaid, orange Partial…). */
export type ListQuick = { label: string; filters: Record<string, string>; tone?: 'gray' | 'green' | 'red' | 'orange' | 'blue' | 'purple' | 'teal' };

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
	/**
	 * The row's Action menu in the panel's own words (the backend's `menu` entries' shapes, plus `print-pdf`
	 * `{ kind, size }`); the route's own menu when absent. `{field}` in a custom-redirect address is the row's value.
	 */
	menu?: any[];
};

const customer = { kind: 'ref', label: 'Customer', field: 'customer', model: 'customers' } as const;
const supplier = { kind: 'ref', label: 'Supplier', field: 'supplier', model: 'suppliers' } as const;
const dateOn = (field: string): ListBox => ({ kind: 'date', label: 'Date range', field });
/** DiziCashier's All / Paid / Unpaid / Partial Paid tabs on a sale or purchase (due and paid are the document's own). */
const paid: ListQuick[] = [
	{ label: 'All', tone: 'gray', filters: { isPaid: '', dueAmount_gt: '', dueAmount_lte: '', paidAmount_gt: '', paidAmount_lte: '' } },
	{ label: 'Paid', tone: 'green', filters: { isPaid: '', dueAmount_gt: '', dueAmount_lte: '0', paidAmount_gt: '', paidAmount_lte: '' } },
	{ label: 'Unpaid', tone: 'red', filters: { isPaid: '', dueAmount_gt: '0', dueAmount_lte: '', paidAmount_gt: '', paidAmount_lte: '0' } },
	{ label: 'Partial Paid', tone: 'orange', filters: { isPaid: '', dueAmount_gt: '0', dueAmount_lte: '', paidAmount_gt: '0', paidAmount_lte: '' } },
];
const activeQuick: ListQuick[] = [
	{ label: 'All', tone: 'gray', filters: { isActive: '', balance_ne: '' } },
	{ label: 'Active', tone: 'green', filters: { isActive: 'true', balance_ne: '' } },
	{ label: 'Inactive', tone: 'red', filters: { isActive: 'false', balance_ne: '' } },
];
/** The row menus the sales / purchases pages share (DiziCashier's Action column: view, edit, print, delete, return, exchange). */
const printItems = (kind: string, noun: string) => [
	{ type: 'print-pdf', title: `Print ${noun}`, kind, size: 'a4' },
	{ type: 'print-pdf', title: `Print ${noun} (80 mm)`, kind, size: '80' },
];
const view = (title: string) => ({ type: 'view', title });
const edit = { type: 'edit-server-modal', title: 'Edit' };
const remove = { type: 'delete', title: 'Delete' };
const go = (title: string, href: string, showIf?: any[]) => ({ type: 'custom-redirect', title, href, ...(showIf ? { showIf } : {}) });
const due = [{ field: 'dueAmount', op: 'gt', value: 0 }];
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
			['salePrice', 'Discounted Price'],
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
	categories: {
		title: 'Product Category List',
		add: 'Add',
		noun: 'Categories',
		columns: [
			['name', 'Name'],
			// The best live discount reaching it (backend lib/discounts/engine.ts).
			['discount.name', 'Applied Discount'],
			['discountPercent', 'Discount %'],
		],
	},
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
		menu: [view('View Sale'), edit, ...printItems('sale', 'Invoice'), go('Receive Payment', '/customerpayments/new?customer={customer._id}&sale={_id}', due), go('Return', '/salereturns/new?sale={invoice}'), go('Exchange', '/saleexchanges/new?sale={invoice}'), remove],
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
		menu: [view('View Quotation'), edit, ...printItems('quotation', 'Quotation'), { type: 'update-api', title: 'Convert to Sale', path: 'quotations/convert-to-sale', hideWhenTruthy: 'convertedSale', invalidate: ['quotations', 'sales', 'stocks'], prompt: { title: 'Convert Quotation to Sale', body: 'This will create a sale from this quotation and apply the sale stock/accounting effects. Continue?', btnText: 'Convert', successMsg: 'Quotation converted to sale successfully' } }, remove],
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
		menu: [view('View Return'), edit, ...printItems('sale-return', 'Return'), remove],
		columns: returnCols('customer', 'sale.invoice'),
		boxes: [customer, { kind: 'search', label: 'Return slip #' }, dateOn('returnDate')],
	},
	productreturns: {
		title: 'Product Return List',
		add: 'New Product Return',
		noun: 'Returns',
		menu: [view('View Return'), edit, ...printItems('sale-return', 'Return'), remove],
		columns: returnCols('customer', 'sale.invoice'),
		boxes: [customer, { kind: 'search', label: 'Return slip #' }, dateOn('returnDate')],
	},
	saleexchanges: {
		title: 'Sales Exchange List',
		add: 'New Exchange',
		noun: 'Exchanges',
		menu: [view('View Exchange'), edit, ...printItems('exchange', 'Exchange'), remove],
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
		quick: [...activeQuick, { label: 'Show with Balance', filters: { isActive: '', balance_ne: '0' } }],
		menu: [view('View'), edit, go('Receive Payment', '/customerpayments/new?customer={_id}'), go('Statement', '/reports/customer-statement?customer={_id}'), remove],
		columns: [
			['name', 'Name'],
			['contactPerson', 'Contact Person'],
			['phone', 'Contact No'],
			['code', 'Code'],
			['lastTradingDate', 'Last Trading Date'],
			['balance', 'Balance(৳)'],
			['isActive', 'Status'],
		],
		boxes: [{ kind: 'search', label: 'Name, code, contact person or contact no' }],
	},
	suppliers: {
		title: 'Supplier List',
		add: 'Add',
		noun: 'Suppliers',
		quick: [...activeQuick, { label: 'Show with Balance', filters: { isActive: '', balance_ne: '0' } }],
		menu: [view('View'), edit, go('Give Payment', '/supplierpayments/new?supplier={_id}'), go('Statement', '/reports/supplier-statement?supplier={_id}'), remove],
		columns: [
			['name', 'Name'],
			['contactPerson', 'Contact Person'],
			['phone', 'Contact No'],
			['code', 'Code'],
			['lastTradingDate', 'Last Trading Date'],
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
		menu: [view('View Purchase'), edit, ...printItems('purchase', 'Slip'), go('Give Payment', '/supplierpayments/new?supplier={supplier._id}&purchase={_id}', due), go('Return', '/purchasereturns/new?purchase={invoice}'), remove],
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
		menu: [view('View Purchase Order'), edit, ...printItems('po', 'Order'), remove],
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
		menu: [view('View Return'), edit, ...printItems('purchase-return', 'Return'), remove],
		columns: returnCols('supplier', 'purchase.invoice'),
		boxes: [supplier, { kind: 'search', label: 'Return slip #' }, dateOn('returnDate')],
	},
	supplierpayments: {
		title: 'Supplier Payment List',
		add: 'Pay Supplier',
		noun: 'Payments',
		menu: [{ type: 'print-pdf', title: 'Download Receipt', kind: 'receipt', size: 'a4', mode: 'download' }, { type: 'print-pdf', title: 'Print Receipt', kind: 'receipt', size: 'a4', mode: 'print' }, edit, remove],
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
		menu: [{ type: 'print-pdf', title: 'Download Receipt', kind: 'receipt', size: 'a4', mode: 'download' }, { type: 'print-pdf', title: 'Print Receipt', kind: 'receipt', size: 'a4', mode: 'print' }, { type: 'print-pdf', title: 'Print Receipt (80 mm)', kind: 'receipt', size: '80', mode: 'print' }, edit, remove],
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
