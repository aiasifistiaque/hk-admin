import { rowTableOf } from './rowTables';

/**
 * HK accounting add / edit forms in DiziCashier's layout (HK-07; ported from Mint's AC-12): per model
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
	paymentmethods: {
		sections: [{ title: 'Payment type', rows: ['type', 'name', 'depositTo', 'charge', 'description'] }],
		labels: { type: 'Payment Type', name: 'Name', depositTo: 'Auto Deposit To', charge: 'Charge (%)' },
		hide: ['autoDeposit'],
	},
	accounts: {
		sections: [{ title: 'Account', rows: ['name', ['type', 'group'], ['openingBalance', 'openingDate'], 'category'] }],
		labels: {
			name: 'Account Name',
			type: 'Account Type',
			group: 'Group',
			openingBalance: 'Opening balance',
			openingDate: 'As of Date',
		},
		hide: ['systemKey', 'code', 'slug', 'priority', 'isEditable', 'isPaymentMethod', 'depositTo', '_id'],
	},
	units: {
		sections: [{ title: 'Measurement unit', rows: ['name', 'symbol'] }],
		labels: { name: 'Name', symbol: 'Symbol' },
		hide: ['code'],
	},
	taxes: {
		sections: [{ title: 'Tax', rows: ['name', 'percentage', 'isActive'] }],
		labels: { percentage: 'Percentage (%)', isActive: 'Is active?' },
		hide: ['code'],
	},
	categories: {
		sections: [{ title: 'Product category', rows: ['name', 'parentCategory', 'description'] }],
		labels: { name: 'Category Name', parentCategory: 'Sub category of' },
		hide: [
			'code', 'image', 'slug', 'displayInHomePage', 'homePageWithProduct', 'displayInMenu', 'tags', 'isActive',
			'isFeatured', 'priority', 'type', 'metaKeywords', 'metaImage', 'metaTitle', 'metaDescription',
		],
	},
	warehouses: {
		sections: [{ title: 'Warehouse', rows: ['name', ['phone', 'address'], 'isDefault'] }],
		labels: { name: 'Warehouse Name', isDefault: 'Default warehouse' },
		hide: ['code'],
	},
	customers: {
		sections: [
			{ title: 'Details', rows: [['name', 'code'], ['contactPerson', 'phone'], ['email', 'bin'], 'address', 'shippingAddress', 'group', 'note', 'isActive'] },
			{ title: 'Opening balance', rows: [['openingBalance', 'isDueOrAdvance'], 'openingBalanceDate'] },
		],
		labels: {
			name: 'Name',
			code: 'Code',
			contactPerson: 'Contact Person',
			bin: 'BIN',
			address: 'Address',
			shippingAddress: 'Shipping Address',
			phone: 'Contact No',
			email: 'Email',
			group: 'Customer Group',
			openingBalance: 'Opening Balance',
			isDueOrAdvance: 'Advance / Due',
			openingBalanceDate: 'As of Date',
			isActive: 'Is active?',
		},
		hide: ['password', 'tags', 'isSubscribedToEmail', 'isSubscribedToTextMessages', 'isRegisteredOnline', 'addresses'],
	},
	suppliers: {
		sections: [
			{ title: 'Details', rows: [['name', 'code'], ['contactPerson', 'phone'], ['email', 'bin'], 'address', 'shippingAddress', 'description', 'note', 'isActive'] },
			{ title: 'Opening balance', rows: [['openingBalance', 'isDueOrAdvance'], 'openingBalanceDate'] },
		],
		labels: { name: 'Name', code: 'Code', contactPerson: 'Contact Person', phone: 'Contact No', email: 'Email', bin: 'BIN', shippingAddress: 'Shipping Address', openingBalance: 'Opening Balance', isDueOrAdvance: 'Advance / Due', openingBalanceDate: 'As of Date', isActive: 'Is active?' },
		hide: ['balance', 'addedBy'],
	},
	customerpayments: {
		sections: [{ title: 'Payment', rows: [['date', 'customer'], ['method', 'account'], 'receivedAmount', 'note'] }],
		labels: { date: 'Date', customer: 'Customer', method: 'Payment Method', account: 'Account', receivedAmount: 'Amount' },
		hide: ['code', 'name', 'invoice', 'traderType', 'outlet', 'type', 'bankName', 'branchName', 'checkNo', 'encashDate', 'paidAmount', 'supplier', 'payable', 'receivable', 'balance', 'isCustomerReceivable', 'isSupplierPayable', 'attachment'],
	},
	supplierpayments: {
		sections: [{ title: 'Payment', rows: [['date', 'supplier'], ['method', 'account'], 'paidAmount', 'note'] }],
		labels: { date: 'Date', supplier: 'Supplier', method: 'Payment Method', account: 'Account', paidAmount: 'Amount' },
		hide: ['code', 'name', 'invoice', 'traderType', 'outlet', 'type', 'bankName', 'branchName', 'checkNo', 'encashDate', 'receivedAmount', 'customer', 'payable', 'receivable', 'balance', 'isCustomerReceivable', 'isSupplierPayable', 'attachment'],
	},
	expensetransactions: {
		sections: [{ title: 'Pay expense', rows: [['date', 'from'], ['to', 'amount'], 'name', 'note', 'attachment'] }],
		labels: { date: 'Date', from: 'Pay from', to: 'Expense account', amount: 'Amount', name: 'Title', note: 'Note', attachment: 'Attachment' },
		hide: ['code', 'outlet'],
	},
	incometransactions: {
		sections: [{ title: 'Income', rows: [['date', 'account'], 'name', 'amount', 'note'] }],
		labels: { date: 'Date', account: 'Deposit To', name: 'Income', amount: 'Amount', note: 'Note' },
	},
	transactions: {
		sections: [{ title: 'Transaction', rows: [['date', 'type'], ['from', 'to'], ['amount', 'charge'], 'name', 'note'] }],
		labels: { date: 'Date', type: 'Tran. Type', from: 'From', to: 'To', amount: 'Amount', charge: 'Charge', note: 'Note' },
		hide: ['code', 'outlet', 'attachment'],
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
