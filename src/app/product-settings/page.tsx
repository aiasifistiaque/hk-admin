'use client';

import { Layout } from '@/components/library';
import ProductAttributesEditor from '@/components/library/accounting/ProductAttributesEditor';

/** Tools → Product Settings: the product attributes (Colour, Size, …) variants are built from. Its own page, so a reload keeps it. */
const Page = () => (
	<Layout
		title='Product Settings'
		path='product-settings'>
		<ProductAttributesEditor />
	</Layout>
);

export default Page;
