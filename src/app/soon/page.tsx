'use client';

import { usePathname } from 'next/navigation';
import NextLink from 'next/link';
import { Button, Center, Stack, Text } from '@chakra-ui/react';
import { Hourglass } from 'lucide-react';
import { Layout } from '@/components/library';

/**
 * Mint Accounting pages that come in a later work order (backend docs/accounting WORK_ORDERS): the statements,
 * reports, imports, price change, barcodes and Dashboard Settings. Their sidebar links already open here (panel.ts
 * accountingPagePath), with the page's own address kept.
 */
const titleOf = (path: string) => {
	const last = path.split('/').filter(Boolean).pop() || '';
	const words = last.replace(/-/g, ' ');
	return words ? words[0].toUpperCase() + words.slice(1) : 'This page';
};

const SoonPage = () => {
	const path = usePathname() || '';
	const title = titleOf(path);
	return (
		<Layout
			title={title}
			path={path}>
			<Center py={24}>
				<Stack
					align='center'
					gap={3}
					maxW='420px'
					textAlign='center'>
					<Hourglass
						size={28}
						strokeWidth={1.5}
					/>
					<Text
						fontSize='lg'
						fontWeight='600'>
						{title} is on its way
					</Text>
					<Text color='fg.muted'>This page comes in a later update. Everything you enter elsewhere shows here once it opens.</Text>
					<Button
						asChild
						size='sm'
						variant='outline'>
						<NextLink href='/'>Back to the dashboard</NextLink>
					</Button>
				</Stack>
			</Center>
		</Layout>
	);
};

export default SoonPage;
