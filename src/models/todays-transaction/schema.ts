import { SchemaProps } from '@/components/library';

const schema: SchemaProps = {
	slipNo: {
		label: 'Slip No',
		type: 'text',
		sort: true,
		displayInTable: true,
		default: true,
	},
	customerName: {
		label: 'Customer Name',
		type: 'text',
		sort: true,
		displayInTable: true,
		default: true,
	},
	outlet: {
		label: 'Outlet',
		type: 'data-menu',
		model: 'outlets',
		displayInTable: true,
		default: true,
	},
	amount: {
		label: 'Amount(৳)',
		type: 'number',
		sort: true,
		displayInTable: true,
		default: true,
	},
	date: {
		title: 'Date',
		type: 'date',
		sort: true,
		displayInTable: true,
		default: true,
	},
	type: {
		label: 'Type',
		type: 'text',
		displayInTable: true,
		default: true,
	},
	createdAt: {
		title: 'Created At',
		type: 'date',
		sort: true,
		displayInTable: false,
	},
};

export default schema;

