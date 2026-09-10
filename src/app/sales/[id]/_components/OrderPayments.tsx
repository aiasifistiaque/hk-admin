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
import { Button, Heading, Text } from '@chakra-ui/react';

/**
 * Customer payments recorded against one order.
 *
 * Two things were wrong here. The columns were built from field names the
 * backend Payment model does not have (`amount`, `trnxId`, `paymentMethod`), so
 * every row rendered "--"; and the only filter was the invoice number, which
 * also matched the internal ledger entries the Sale model writes on save --
 * a customer-receivable row, a sale row, and a Cost-of-Goods-Sold row, all
 * tagged with the same invoice, none of them money actually received -- shown
 * under a heading that says Payments.
 *
 * The schema below names the fields the API actually returns, and the filter
 * narrows to customer-facing entries.
 */
const paymentTableSchema = {
	date: {
		label: 'Date',
		type: 'date',
		sort: true,
		default: true,
		displayInTable: true,
	},
	name: {
		label: 'Description',
		type: 'text',
		sort: true,
		default: true,
		displayInTable: true,
	},
	method: {
		label: 'Method',
		type: 'text',
		sort: true,
		default: true,
		displayInTable: true,
	},
	reference: {
		label: 'Reference',
		type: 'text',
		default: true,
		displayInTable: true,
	},
	receivedAmount: {
		// 'number' is what the table renders as a formatted amount; 'price' is not
		// a type it knows, so the column printed a bare 124 instead of à§³124.00.
		label: 'Received',
		type: 'number',
		sort: true,
		default: true,
		displayInTable: true,
	},
};

const fields = ['date', 'name', 'method', 'reference', 'receivedAmount'];

const viewFields = convertToTableFields({ schema: paymentTableSchema as any, fields });

/** Fields for recording a payment, named to match the backend Payment model. */
const buildFormFields = (invoice: string, customer?: string) =>
	createFormFields({
		schema: {
			invoice: {
				label: 'Invoice',
				type: 'read-only',
				isDisabled: true,
				value: invoice,
			},
			name: {
				label: 'Description',
				type: 'text',
				value: `Customer payment for invoice ${invoice}`,
			},
			receivedAmount: {
				label: 'Amount received',
				type: 'number',
				isRequired: true,
			},
			method: {
				label: 'Method',
				type: 'select',
				options: [
					{ label: 'Cash', value: 'cash' },
					{ label: 'Card', value: 'card' },
					{ label: 'Bank', value: 'bank' },
					{ label: 'MFS', value: 'mfs' },
					{ label: 'Check', value: 'check' },
				],
			},
			// Required by the Payment model. The old form sent the literal string
			// 'credit' here, which is not an account, so every submission was
			// rejected with "Account is a required field".
			account: {
				label: 'Deposit into',
				type: 'data-menu',
				model: 'accounts',
				isRequired: true,
			},
			date: {
				label: 'Date',
				type: 'date',
			},
			reference: {
				label: 'Reference',
				type: 'text',
				helperText: 'Bank transfer reference, MFS transaction number, or receipt number',
			},
			// Marks the row as money in from a customer, which is what keeps it out
			// of the internal ledger rows and inside this table.
			type: {
				type: 'read-only',
				value: 'credit',
				renderCondition: () => false,
			},
			traderType: {
				type: 'read-only',
				value: 'customer',
				renderCondition: () => false,
			},
			...(customer
				? {
						customer: {
							type: 'read-only',
							value: customer,
							renderCondition: () => false,
						},
					}
				: {}),
			note: {
				label: 'Note',
				type: 'textarea',
			},
		} as any,
		layout: [
			{
				sectionTitle: 'Payment details',
				fields: ['invoice', 'name', ['receivedAmount', 'method'], ['account', 'date'], 'reference'],
			},
			{
				sectionTitle: 'Additional information',
				fields: ['note'],
			},
		] as FormLayout,
	});

const OrderPayments = ({ invoice, customer }: { invoice: string; customer?: string }) => {
	const viewAll: TableObjectProps = {
		title: 'Payments',
		path: 'payments',
		export: false,
		search: false,
		hidePreferences: true,
		filters: false,
		pagination: false,
		preferences: fields,
		data: viewFields,
		showMenu: false,
		topPagination: true,
		preFilters: {
			invoice,
			// Keeps the customer-receivable / sale / COGS ledger rows out of a
			// customer-facing table.
			traderType: 'customer',
		},
	};

	return (
		<Column gap={2}>
			<SpaceBetween align='center'>
				<Column gap={0}>
					<Heading size='md'>Payments received</Heading>
					<Text fontSize='.8rem' color='gray.500'>
						Money taken against invoice #{invoice}. Internal ledger entries are not shown.
					</Text>
				</Column>

				<CreateModal
					title={`Record a payment for invoice #${invoice}`}
					path='payments'
					invalidate={['payments', 'sales']}
					data={buildFormFields(invoice, customer)}>
					<Button colorScheme='brand' size='sm'>
						Record payment
					</Button>
				</CreateModal>
			</SpaceBetween>

			<TableCustom table={viewAll} />
		</Column>
	);
};

export default OrderPayments;
