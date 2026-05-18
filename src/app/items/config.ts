
'use client';

import { FormLayout } from '@/components/library';

export const fields = [
	'code',
	'image',
	'name',
	'brand',
	'categories',
	'unit',
	'buyPrice',
	'price',
	'buyTax',
	'saleTax',
	'barcode',
	'sku',
	'status',
	'description',
	'createdAt',
	'updatedAt',
];

export const tableFields = [
	'code',
	'name',
	'brand',
	'unit',
	'buyPrice',
	'price',
	'barcode',
	'sku',
	'status',
	'stock',
	'createdAt',
];

export const formFields: FormLayout = [
	{
		sectionTitle: 'Item details',
		fields: [
			['name', 'categories'],
			['brand', 'status'],
			['unit', 'barcode'],
			['sku'],
		],
	},

	{
		sectionTitle: 'Item Pricing',
		fields: [
			['buyPrice', 'buyTax'],
			['price', 'saleTax'],
		],
	},
	{
		sectionTitle: 'Item Variation & Stock',
		fields: ['hasVariant', 'variant', 'stock'],
	},
	{
		sectionTitle: 'Item Description',
		fields: ['description'],
	},
	{
		sectionTitle: 'Item Image',
		fields: ['image'],
	},
];
