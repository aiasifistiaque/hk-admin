
'use client';

import { FormLayout } from '@/components/library';

export const fields = [
	'code',
	'image',
	'images',
	'pdf',
	'name',
	'address',
	'phone',
	'price',
	'seo',
	'createdAt',
	'updatedAt',
];

export const tableFields = [
	'code',
	'name',
	'categories',
	'collections',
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
			['sku', 'collections'],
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
		fields: ['description', 'details', 'brandContent', 'shipping', 'returnsContent'],
	},
	{
		sectionTitle: 'Item Image',
		fields: ['image', 'images'],
	},
	{
		sectionTitle: 'Size Guide',
		fields: ['pdf'],
	},
	{
		sectionTitle: 'SEO',
		fields: ['seo'],
	},
];
