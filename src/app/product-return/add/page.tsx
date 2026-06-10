import { Suspense } from 'react';
import CreateSaleReturn from '../../sale-returns/add/_components/CreateSaleReturn';

export default function Page() {
	return (
		<Suspense fallback={null}>
			<CreateSaleReturn
				basePath='product-return'
				apiPath='productreturns'
				title='Create New Product Return'
			/>
		</Suspense>
	);
}
