import { CreateLayoutProps, createFormFields } from '@/components/library';
import schema from './schema';

const createLayout: CreateLayoutProps = [
	{
		sectionTitle: 'Transaction Info',
		fields: ['slipNo', 'customerName', 'outlet', 'amount', 'date', 'type'],
	},
];

const createFields = createFormFields({ schema, layout: createLayout });

const form = {
	type: 'add',
	title: 'Add New Transaction',
	path: 'todaystransactions',
	fields: createFields,
};

export { form, form as createForm, createFields as formFields };
export default schema;

