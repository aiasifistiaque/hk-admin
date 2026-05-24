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
		label: 'Order Date',
		type: 'date',
		isRequired: true,
	},
	shippingCost: {
		name: 'shippingCost',
		label: 'Shipping Cost',
		type: 'number',
		// isRequired: true,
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
	status: {
		name: 'status',
		label: 'Status',
		type: 'select',
		options: [
			{ value: 'pending', label: 'Pending' },
			{ value: 'processing', label: 'Processing' },
			{ value: 'ready-to-ship', label: 'Ready to Ship' },
			{ value: 'shipped', label: 'Shipped' },
			{ value: 'delivered', label: 'Delivered' },
			{ value: 'cancel', label: 'Cancel' },
		],
	},
	courier: {
		name: 'courier',
		label: 'Courier',
		type: 'select',
		options: [
			{ value: '', label: 'Select Courier' },
			{ value: 'steadfast', label: 'Steadfast' },
			{ value: 'pathao', label: 'Pathao' },
			{ value: 'redx', label: 'RedX' },
			{ value: 'ecourier', label: 'ECourier' },
		],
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
		options: [
			{ value: '', label: 'Select Source' },
			{ value: 'advertisement', label: 'Advertisement' },
			{ value: 'facebook', label: 'Facebook' },
			{ value: 'website', label: 'Website' },
			{ value: 'whatsapp', label: 'WhatsApp' },
			{ value: 'phone-call', label: 'Phone Call' },
			{ value: 'offline', label: 'Offline' },
			{ value: 'tiktok', label: 'TikTok' },
		],
	},
	discount: {
		name: 'discount',
		label: 'Discount',
		type: 'number',
		// isRequired: true,
	},
	vat: {
		name: 'vat',
		label: 'VAT',
		type: 'number',
		// isReadOnly: true,
		// isRequired: true,
	},
	subTotal: {
		name: 'subTotal',
		label: 'Sub Total',
		type: 'number',
		isReadOnly: true,
		// isRequired: true,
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
