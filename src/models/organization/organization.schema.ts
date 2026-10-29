import { Schema } from '@/components/library';

const organizationSchema: Schema = {
	name: {
		type: 'text',
		isRequired: true,
		label: 'Name',
		displayInTable: true,
		default: true,
		sort: true,
	},
	contactPerson: {
		type: 'text',
		label: 'Contact Person',
		displayInTable: true,
		default: true,
		sort: true,
	},
	contactNo: {
		type: 'text',
		label: 'Contact No',
		displayInTable: true,
		default: true,
		sort: true,
	},
	email: {
		type: 'text',
		label: 'Email',
		displayInTable: true,
		default: true,
		sort: true,
	},
	address: {
		type: 'textarea',
		label: 'Address',
	},
	logo: {
		type: 'image',
		label: 'Logo',
	},
	status: {
		type: 'tag',
		label: 'Status',
		displayInTable: true,
		sort: true,
		colorScheme: (data: any) => (data?.status === 'active' ? 'green' : 'gray'),
	},
	createdAt: {
		type: 'date',
		label: 'Created At',
		displayInTable: true,
		sort: true,
	},
};

export default organizationSchema;

