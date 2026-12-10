'use client';
import { NextPage } from 'next';
import { Suspense, use } from 'react';
import { ServerPage } from '@/components/library';

/**
 * A model's table: /<route> (src/proxy.ts serves it from here, /t/<route>). The same generic page for every
 * HK route; what a table shows comes from the backend's `get/config` and the accounting list specs.
 */
const TablePage: NextPage<any> = ({ params }) => {
	const { slug }: any = use(params);
	return (
		<Suspense>
			<ServerPage route={slug} />
		</Suspense>
	);
};

export default TablePage;
