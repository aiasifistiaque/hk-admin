'use client';

import { Suspense } from 'react';
import ProductList from '@/components/library/accounting/ProductList';

const ProductListPage = () => (
	<Suspense>
		<ProductList />
	</Suspense>
);

export default ProductListPage;
