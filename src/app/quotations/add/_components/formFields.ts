const formFields = {
	customer: {
		name: 'customer',
		label: 'Customer',
		model: 'customers',
	},
	outlet: {
		name: 'outlet',
		label: 'Outlet',
		model: 'outlets',
	},
	date: {
		name: 'date',
		label: 'Quotation Date',
		type: 'date',
		isRequired: true,
	},
	discount: {
		name: 'discount',
		label: 'Discount',
		type: 'number',
	},
	vat: {
		name: 'vat',
		label: 'Tax Amount',
		type: 'number',
		isReadOnly: true,
	},
	subTotal: {
		name: 'subTotal',
		label: 'Grand Total',
		type: 'number',
		isReadOnly: true,
	},
	total: {
		name: 'total',
		label: 'Net Receivable',
		type: 'number',
		isReadOnly: true,
	},
};

export default formFields;
