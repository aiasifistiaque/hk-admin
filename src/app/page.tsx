import type { Metadata } from 'next';
import { APP_NAME } from '@/components/library/config/lib/constants/panel';
import CommerceHome from './_commerce/CommerceHome';

/**
 * The commerce panel's / goes into the store this browser signed in to, or to
 * the sign-in page (backend docs/commerce-panel D5). No landing page: the
 * store's people get the address from the store's owner.
 */
export const metadata: Metadata = {
	title: { absolute: APP_NAME },
	description: 'Your store — orders, products, POS, couriers and email.',
};

export default function Root() {
	return <CommerceHome />;
}
