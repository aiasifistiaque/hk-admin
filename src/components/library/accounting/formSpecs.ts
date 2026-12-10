import { rowTableOf } from './rowTables';

/**
 * Mint Accounting add / edit forms in DiziCashier's layout (AC-12, backend docs/accounting): per model
 * its sections, the fields in DiziCashier's order and words, and which fields sit side by side.
 * The fields themselves still come from the route's form config: this only orders, relabels and
 * groups them (a plain object: it's kept in the store). A field the spec doesn't name goes to a last "More" section, so nothing added in
 * the page builder is lost; a field in `hide` is kept (its value still saves) but not drawn — `hideInForm`, which FormMain reads.
 *
 * A field filled from the address (`?fill_kind=customer`, the chart's "Add" with type and group)
 * is drawn only when `showFilled` names it: the page it came from has already chosen it.
 */

/** A row: one field across the form, or two side by side. */
type Row = string | [string, string];

export type FormSection = { title: string; rows: Row[] };

export type FormSpec = {
	sections: FormSection[];
	/** DiziCashier's words for a field, by its key. */
	labels?: Record<string, string>;
	/** Kept for their values, never drawn: the engine's own fields and DiziCashier-less ones. */
	hide?: string[];
	/** Extra fields to hide given the values filled from the address (a service has no stock). */
	hideWhen?: (filled: Record<string, string>) => string[];
	/** Record pickers that get a + beside them to add a new record without leaving the form. */
	addItem?: string[];
	/** Fields with a generate button beside them (products' Barcode: "Generate Barcode", accounting/BarcodeField.tsx). */
	generate?: Record<string, 'barcode'>;
	/** Fields still drawn when the address fills them. */
	showFilled?: string[];
	/** Other words for these filled values (a service's form says "Service"): labels by key, section titles by title. */
	wordsWhen?: (filled: Record<string, string>) => { labels?: Record<string, string>; titles?: Record<string, string> };
};

export const FORM_SPECS: Record<string, FormSpec> = {
	'payment-methods': {
		sections: [{ title: 'Payment type', rows: ['paymentType', 'name', 'depositTo', 'charge', 'description', 'isActive'] }],
		labels: { paymentType: 'Payment Type', name: 'Name', depositTo: 'Auto Deposit To', charge: 'Charge (%)', isActive: 'Is active?' },
	},
	accounts: {
		sections: [
			{ title: 'Account', rows: ['name', ['type', 'group'], 'accountNumber', ['openingBalance', 'openingDate'], 'description', 'isActive'] },
		],
		labels: {
			name: 'Account Name',
			type: 'Account Type',
			group: 'Group',
			accountNumber: 'Account Number',
			openingBalance: 'Opening balance',
			openingDate: 'As of Date',
			isActive: 'Is active?',
		},
		hide: ['systemKey', 'balance', 'cashOutBalance'],
	},
	units: {
		sections: [{ title: 'Measurement unit', rows: ['name', 'symbol'] }],
		labels: { name: 'Name', symbol: 'Symbol' },
	},
	'tax-categories': {
		sections: [{ title: 'Tax', rows: ['name', 'percentage'] }],
		labels: { percentage: 'Percentage (%)' },
	},
	'product-categories': {
		sections: [{ title: 'Product category', rows: ['name', 'parent', 'description'] }],
		labels: { name: 'Category Name', parent: 'Sub category of' },
	},
	warehouses: {
		sections: [{ title: 'Warehouse', rows: ['name', 'address', 'isDefault'] }],
		labels: { name: 'Warehouse Name', isDefault: 'Default warehouse' },
	},
	traders: {
		sections: [
			{
				title: 'Details',
				rows: [
					'kind',
					'name',
					'traderCode',
					'contactPerson',
					'contactNo',
					'designation',
					'email',
					'bin',
					'address',
					'shippingAddress',
					['customerGroup', 'salesRepresentative'],
				],
			},
			{ title: 'Opening balance', rows: [['openingBalance', 'openingType'], 'openingDate'] },
			{ title: 'Picture', rows: ['documents', 'isActive'] },
		],
		labels: {
			name: 'Name',
			traderCode: 'Code',
			contactPerson: 'Contact Person',
			contactNo: 'Contact No',
			designation: "Contact Person's Designation",
			email: 'Email',
			bin: 'BIN',
			address: 'Address',
			shippingAddress: 'Shipping Address',
			customerGroup: 'Customer Group',
			salesRepresentative: 'Sales Representative',
			openingBalance: 'Opening Balance',
			openingType: 'Advance / Due',
			openingDate: 'As of Date',
			documents: 'Picture',
			isActive: 'Is active?',
		},
		hide: ['balance', 'lastTradingDate'],
		// A supplier has no customer group or sales representative.
		hideWhen: f => (f.kind === 'supplier' ? ['customerGroup', 'salesRepresentative'] : []),
	},
	products: {
		sections: [
			{
				title: 'Product',
				rows: [
					'kind',
					'name',
					['category', 'unit'],
					['buyingTax', 'sellingTax'],
					'taxInclusive',
					['purchasable', 'sellable'],
					['buyingPrice', 'sellingPrice'],
					['barcode', 'sku'],
					'description',
					'images',
					'isActive',
				],
			},
			{ title: 'Stock Details', rows: [['openingCost', 'openingQty'], ['openingDate', 'openingWarehouse']] },
			{ title: 'More', rows: [['wholesalePrice', 'minStock'], ['brand', 'color'], ['country', 'warranty']] },
		],
		labels: {
			name: 'Product Name',
			category: 'Categories',
			unit: 'Measurement Unit',
			buyingTax: 'Buying Tax',
			sellingTax: 'Selling Tax',
			taxInclusive: 'Is Tax Inclusive?',
			purchasable: 'Do you purchase this product?',
			sellable: 'Do you sale this product?',
			buyingPrice: 'Buying Price',
			sellingPrice: 'Selling Price',
			barcode: 'Barcode',
			description: 'Description',
			images: 'Picture',
			isActive: 'Is active product?',
			openingCost: 'Cost Per Unit',
			openingQty: 'Initial Quantity',
			openingDate: 'As Of Date',
			openingWarehouse: 'Warehouse',
		},
		hide: ['inStock', 'avgCost'],
		addItem: ['category', 'unit'],
		generate: { barcode: 'barcode' },
		// DiziCashier's service form: name, tax, prices and description, no stock.
		hideWhen: f =>
			f.kind === 'service'
				? ['category', 'unit', 'barcode', 'sku', 'images', 'openingCost', 'openingQty', 'openingDate', 'openingWarehouse', 'minStock', 'brand', 'color', 'country', 'warranty']
				: [],
		wordsWhen: f =>
			f.kind === 'service'
				? {
						labels: {
							name: 'Service Name',
							purchasable: 'Do you purchase this service?',
							sellable: 'Do you sale this service?',
							isActive: 'Is active service?',
						},
						titles: { Product: 'Service' },
					}
				: {},
	},
	'trader-payments': {
		sections: [
			{
				title: 'Payment',
				rows: [['date', 'trader'], ['paymentMethod', 'account'], 'amount', 'against', 'sale', 'purchase', ['chequeNo', 'chequeDate'], 'note'],
			},
		],
		labels: { date: 'Date', trader: 'Customer / Supplier', paymentMethod: 'Payment Method', account: 'Account', amount: 'Amount' },
	},
	expenses: {
		sections: [{ title: 'Pay expense', rows: [['date', 'payFrom'], 'items', 'costCentre', 'note', 'attachments'] }],
		// The total sits under the rows (RowTable), as DiziCashier's does; the books still work it out on save.
		hide: ['total'],
		labels: { date: 'Date', payFrom: 'Pay from', items: 'Expense', total: 'Total', costCentre: 'Cost Centre', note: 'Note', attachments: 'Attachment' },
	},
	incomes: {
		sections: [{ title: 'Income', rows: [['date', 'depositTo'], 'items', 'note'] }],
		hide: ['total'],
		labels: { date: 'Date', depositTo: 'Deposit To', items: 'Incomes', total: 'Total', note: 'Note' },
	},
	transfers: {
		sections: [{ title: 'Transaction', rows: [['date', 'type'], ['fromAccount', 'toAccount'], ['amount', 'charge'], 'note'] }],
		labels: { date: 'Date', fromAccount: 'From', toAccount: 'To', amount: 'Amount', charge: 'Charge', note: 'Note' },
	},
	vouchers: {
		sections: [{ title: 'Voucher', rows: [['date', 'voucherType'], 'lines', 'note'] }],
		hide: ['totalDebit', 'totalCredit'],
		labels: { date: 'Date', voucherType: 'Voucher Type', lines: 'Accounts', totalDebit: 'Dr. Amount', totalCredit: 'Cr. Amount', note: 'Note' },
	},
	cheques: {
		sections: [
			{
				title: 'Cheque',
				rows: [['trader', 'direction'], ['chequeNo', 'bankName'], ['issueDate', 'encashDate'], ['amount', 'status'], 'bankAccount', 'note'],
			},
		],
		labels: { chequeNo: 'Cheque No', bankName: 'Bank Name', issueDate: 'Cheque Issue Date', encashDate: 'Encash Date', bankAccount: 'Clear to account' },
		hide: ['payment'],
	},
};

const LAYOUT_KEYS = ['sectionTitle', 'endOfSection', 'startOfSection', 'description', 'span'];

/** `?fill_<field>=` values of the address the form was opened from. */
export const filledFromAddress = (): Record<string, string> => {
	if (typeof window === 'undefined') return {};
	const out: Record<string, string> = {};
	new URLSearchParams(window.location.search).forEach((v, k) => {
		if (k.startsWith('fill_')) out[k.slice(5)] = v;
	});
	return out;
};

/** Each list of line items drawn as DiziCashier's row table (rowTables.ts), when its rows pick a record. */
const withRowTables = (route: string, fields: any[] | undefined) =>
	Array.isArray(fields)
		? fields.map(f => {
				if (f?.type !== 'section-data-array' || f?.section?.rowTable) return f;
				const rowTable = rowTableOf(route, f);
				return rowTable ? { ...f, section: { ...f.section, rowTable } } : f;
		  })
		: fields;

/**
 * The route's form fields in DiziCashier's layout, or the fields as they are when the route has no
 * spec. `filled` is what the address fills (create page only).
 */
export const specForm = (route: string, given: any[] | undefined, filled: Record<string, string> = {}): any[] | undefined => {
	const fields = withRowTables(route, given);
	const spec = FORM_SPECS[route];
	if (!spec || !Array.isArray(fields) || !fields.length) return fields;

	const byName = new Map<string, any>();
	fields.forEach(f => f?.name && byName.set(f.name, f));
	const hidden = new Set([
		...(spec.hide || []),
		...(spec.hideWhen?.(filled) || []),
		...Object.keys(filled).filter(k => !spec.showFilled?.includes(k)),
	]);
	const used = new Set<string>();
	const words = spec.wordsWhen?.(filled) || {};

	const shape = (f: any, span: number) => {
		const out: any = { ...f };
		LAYOUT_KEYS.forEach(k => delete out[k]);
		out.span = span;
		const label = words.labels?.[f.name] || spec.labels?.[f.name];
		if (label) out.label = label;
		if (spec.addItem?.includes(f.name)) out.addItem = true;
		if (spec.generate?.[f.name]) out.generate = spec.generate[f.name];
		if (hidden.has(f.name)) out.hideInForm = true;
		else delete out.hideInForm;
		return out;
	};

	const sections: { title: string; items: any[] }[] = spec.sections.map(s => {
		const items: any[] = [];
		s.rows.forEach(row => {
			const keys = (Array.isArray(row) ? row : [row]).filter(k => byName.has(k) && !used.has(k));
			// A pair whose other half is missing or hidden takes the whole row.
			const shown = keys.filter(k => !hidden.has(k));
			keys.forEach(k => {
				used.add(k);
				items.push(shape(byName.get(k), shown.length === 2 && shown.includes(k) ? 1 : 2));
			});
		});
		return { title: words.titles?.[s.title] || s.title, items };
	});

	// Fields the spec doesn't name: drawn in a last section, or kept hidden.
	const rest = fields.filter(f => f?.name && !used.has(f.name)).map(f => shape(f, 2));
	const restShown = rest.filter(f => !hidden.has(f.name));
	if (restShown.length) sections.push({ title: 'More', items: rest });
	else if (rest.length) sections[sections.length - 1]?.items.push(...rest);

	const out: any[] = [];
	sections
		.filter(s => s.items.length)
		.forEach(s => {
			s.items[0].sectionTitle = s.title;
			s.items[s.items.length - 1].endOfSection = true;
			out.push(...s.items);
		});
	// Fields with no name (headings, notes) stay at the end, as they were.
	fields.filter(f => !f?.name).forEach(f => out.push(f));
	return out;
};
