const formFields = {
	customer: {
		name: 'customer',
		label: 'Customer',
		model: 'customers',
	},
	date: {
		name: 'date',
		label: 'Order Date',
		type: 'date',
		isRequired: true,
	},

	shippingCost: {
		name: 'shippingCost',
		label: 'Shipping Cost',
		type: 'number',
		isRequired: true,
	},
	paymentMethod: {
		name: 'paymentMethod',
		label: 'Payment Method',
	},
	account: {
		name: 'account',
		label: 'Account',
		model: 'assets',
	},
	outlet: {
		name: 'outlet',
		label: 'Outlet',
		model: 'outlets',
	},
	status: {
		name: 'status',
		label: 'Status',
		type: 'select',
	},
	courier: {
		name: 'courier',
		label: 'Courier',
		type: 'select',
	},
	courierFee: {
		name: 'courierFee',
		label: 'Courier Fee',
		type: 'number',
	},
	source: {
		name: 'source',
		label: 'Source',
		type: 'select',
	},
	discount: {
		name: 'discount',
		label: 'Discount',
		type: 'number',
		isRequired: true,
	},
	vat: {
		name: 'vat',
		label: 'VAT',
		type: 'number',
		isReadOnly: true,
		isRequired: true,
	},
	subTotal: {
		name: 'subTotal',
		label: 'Sub Total',
		type: 'number',
		isReadOnly: true,
		isRequired: true,
	},
	paidAmount: {
		name: 'paidAmount',
		label: 'Paid Amount',
		type: 'number',
		isRequired: true,
	},
	dueAmount: {
		name: 'dueAmount',
		label: 'Due Amount',
		type: 'number',
		isReadOnly: true,
	},
	total: {
		name: 'total',
		label: 'Total',
		type: 'number',
		isReadOnly: true,
	},
};

export default formFields;
