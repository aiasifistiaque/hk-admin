import { Suspense } from 'react';
import CreatePurchaseReturn from './_components/CreatePurchaseReturn';

export default function Page() {
	return (
		<Suspense fallback={null}>
			<CreatePurchaseReturn />
		</Suspense>
	);
}
