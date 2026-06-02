import React from 'react';
import {
	convertToTableFields,
	TableObjectProps,
	Column,
	SpaceBetween,
	FormLayout,
	createFormFields,
	CreateModal,
} from '@/components/library';
import TableCustom from '@/components/library/sections/table/TableCustom';
import { Button, Heading } from '@chakra-ui/react';

const paymentSchema = {
	invoice: {
		label: 'Invoice',
		type: 'read-only',
		tableType: 'text',
		default: true,
		displayInTable: true,
	},
	due: {
		label: 'Due',
		type: 'read-only',
		isExcluded: true,
	},
	receivedAmount: {
		label: 'Received Amount',
		type: 'number',
		sort: true,
		default: true,
		displayInTable: true,
		isRequired: true,
	},
	date: {
		label: 'Date',
		type: 'date',
		sort: true,
		default: true,
		displayInTable: true,
		isRequired: true,
	},
	method: {
		label: 'Method',
		type: 'select',
		options: [
			{ label: 'Cash', value: 'cash' },
			{ label: 'Card', value: 'card' },
			{ label: 'Bank', value: 'bank' },
			{ label: 'Mfs', value: 'mfs' },
			{ label: 'Check', value: 'check' },
		],
		default: true,
		displayInTable: true,
		isRequired: true,
	},
	account: {
		label: 'Receiving Account',
		type: 'data-menu',
		model: 'assets',
		tableType: 'text',
		tableKey: 'account.name',
		default: true,
		displayInTable: true,
		isRequired: true,
	},
	note: {
		label: 'Note',
		type: 'textarea',
	},
	attachment: {
		label: 'Attachment',
		type: 'file',
	},
};

const fields = ['invoice', 'receivedAmount', 'date', 'method', 'account'];
const viewFileds = convertToTableFields({
	schema: paymentSchema,
	fields,
});

const formLayout: FormLayout = [
	{
		sectionTitle: 'Payment details',
		fields: ['invoice', 'due', 'account', ['receivedAmount', 'method'], 'date'],
	},

	{
		sectionTitle: 'Additional Information',
		fields: ['note', 'attachment'],
	},
];

const getAccountId = (account: any) => {
	if (!account) return '';
	if (typeof account === 'string') return account;
	return account?._id || account?.id || '';
};

const OrderPayments = ({
	order,
	invoice,
	dueAmount,
	account,
}: {
	order: any;
	invoice: string;
	dueAmount: number;
	account?: any;
}) => {
	const viewAll: TableObjectProps = {
		title: 'Order Payments',
		path: 'payments',
		export: false,
		search: false,
		hidePreferences: true,
		filters: false,
		pagination: false,
		preferences: fields,
		data: viewFileds,
		showMenu: false,
		topPagination: true,
		preFilters: {
			invoice,
		},
	};

	const extendSchema = {
		...paymentSchema,
		invoice: {
			label: 'Invoice',
			type: 'read-only',
			isDisabled: true,
			value: invoice,
		},
		due: {
			label: 'Due',
			type: 'read-only',
			isDisabled: true,
			value: dueAmount || 0,
			isExcluded: true,
		},
		account: {
			...paymentSchema.account,
			value: getAccountId(account),
		},
	};

	const formDataModel = createFormFields({ schema: extendSchema, layout: formLayout });

	return (
		<Column gap={2}>
			<SpaceBetween align='center'>
				<Heading size='md'>Payments for Invoice #{invoice}</Heading>
				<CreateModal
					title={`Add Payment for Invoice #${invoice}`}
					path={`custom-order/${order}/payments`}
					invalidate={['payments', 'custom-order']}
					data={formDataModel}>
					<Button
						colorScheme='brand'
						size='sm'>
						Add Payment
					</Button>
				</CreateModal>
			</SpaceBetween>
			<TableCustom table={viewAll} />
		</Column>
	);
};

export default OrderPayments;
