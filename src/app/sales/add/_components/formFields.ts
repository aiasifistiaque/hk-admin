const formFields = {
	customer: {
		name: 'customer',
		label: 'Customer',
		isRequired: true,
		model: 'customers',
	},
	warehouse: {
		name: 'warehouse',
		label: 'Warehouse',
		isRequired: true,
		model: 'warehouses',
	},
	date: {
		name: 'date',
		label: 'Invoice Date',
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
		model: 'assets',
		isRequired: true,
	},
	discount: {
		name: 'discount',
		label: 'Discount',
		type: 'number',
		// isRequired: true,
	},
	roundUpDiscount: {
		name: 'roundUpDiscount',
		label: 'Round-Up Discount(৳)',
		type: 'number',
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
	deliverLater: {
		name: 'deliverLater',
		label: 'Deliver Items Later?',
		type: 'checkbox',
	},
	deliveryDate: {
		name: 'deliveryDate',
		label: 'Delivery Date',
		type: 'date',
	},
	deliveryTime: {
		name: 'deliveryTime',
		label: 'Delivery Time',
		type: 'time',
	},
	delivered: {
		name: 'delivered',
		label: 'Delivered?',
		type: 'checkbox',
	},
	note: {
		name: 'note',
		label: 'Note',
		type: 'textarea',
	},
	attachment: {
		name: 'attachment',
		label: 'Attachment',
		type: 'file',
	},
};

export default formFields;
