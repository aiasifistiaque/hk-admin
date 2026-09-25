import React from 'react';
import { CreateModal, createFormFields, FormLayout, MenuItem } from '../../../../index';

const buildFormFields = (doc: any) =>
	createFormFields({
		schema: {
			invoice: {
				label: 'Sale Slip No',
				type: 'read-only',
				isDisabled: true,
				value: doc?.invoice || '',
			},
			customerName: {
				label: 'Customer Name',
				type: 'read-only',
				isDisabled: true,
				isExcluded: true,
				value: doc?.customer?.name || doc?.customerName || '',
			},
			name: {
				label: 'Description',
				type: 'text',
				value: `Customer payment for invoice ${doc?.invoice || ''}`,
			},
			receivedAmount: {
				label: 'Amount received',
				type: 'number',
				isRequired: true,
				value: doc?.dueAmount || 0,
			},
			method: {
				label: 'Method',
				type: 'select',
				options: [
					{ label: 'Cash', value: 'cash' },
					{ label: 'Card', value: 'card' },
					{ label: 'Bank', value: 'bank' },
					{ label: 'Mobile Banking', value: 'mfs' },
					{ label: 'Cheque', value: 'check' },
					{ label: 'Courier', value: 'courier' },
				],
			},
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
			...(doc?.customer
				? {
						customer: {
							type: 'read-only',
							value: typeof doc.customer === 'object' ? doc.customer._id : doc.customer,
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
				fields: [
					['customerName', 'invoice'],
					['receivedAmount', 'method'],
					['account', 'date'],
					'reference',
				],
			},
			{
				sectionTitle: 'Additional information',
				fields: ['name', 'note', 'type', 'traderType', 'customer'],
			},
		] as FormLayout,
	});

const RecordPaymentMenuItem = ({ doc, title, icon }: { doc: any; title?: string; icon?: string }) => {
	return (
		<CreateModal
			title={title || `Record Payment`}
			path='payments'
			invalidate={['payments', 'sales']}
			data={buildFormFields(doc)}
		>
			<MenuItem icon={icon || 'add'}>{title || 'Record Payment'}</MenuItem>
		</CreateModal>
	);
};

export default RecordPaymentMenuItem;
