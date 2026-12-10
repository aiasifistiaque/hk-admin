'use client';

import { useEffect } from 'react';
import { Center, Spinner } from '@chakra-ui/react';
import { useAuth } from '@/components/library';
import Dashboard from '../dashboard/page';

/** / : the signed-in admin's dashboard, or the sign-in page. */
const CommerceHome = () => {
	const { isLoading, isLoggedIn } = useAuth();

	useEffect(() => {
		if (isLoading) return;
		if (!isLoggedIn) window.location.replace('/auth/login');
	}, [isLoading, isLoggedIn]);

	if (isLoggedIn) return <Dashboard />;
	return (
		<Center h='100dvh'>
			<Spinner
				size='sm'
				color='fg.muted'
			/>
		</Center>
	);
};

export default CommerceHome;
