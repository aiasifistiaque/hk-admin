'use client';
import { FC, ReactNode } from 'react';
import { useRouter } from 'next/navigation';

import { Button, Center, CloseButton, Divider, Flex, Heading } from '@chakra-ui/react';
import { Navbar, THEME } from '../index';

type CreateNavProps = {
	title: string;
	path: string;
	isLoading: boolean;
	extraButtons?: ReactNode;
};

const CreateNav: FC<CreateNavProps> = ({ title, path, isLoading, extraButtons }) => {
	const router = useRouter();
	const handleBackClick = () => {
		router.replace(`/${path}`);
	};

	const headings = (
		<>
			<CloseButton
				colorScheme='brand'
				color='white'
				onClick={handleBackClick}
			/>
			<Divider
				h={6}
				orientation='vertical'
			/>
			<Heading
				color='white'
				size='xs'>
				{title}
			</Heading>
		</>
	);

	const buttons = (
		<>
			<Button
				onClick={handleBackClick}
				size='sm'
				isLoading={isLoading}
				colorScheme='gray'>
				Discard
			</Button>
			{extraButtons}
			<Button
				type='submit'
				size='sm'
				isLoading={isLoading}>
				Save
			</Button>
		</>
	);

	return (
		<Navbar
			bg='#c72c41'
			backgroundImage={`url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.4'/%3E%3C/svg%3E")`}
			backgroundBlendMode='multiply'
			px={6}
			justify='space-between'>
			<Flex
				gap={3}
				align='center'
				flex={1}>
				{headings}
			</Flex>
			<Center
				flex={1}
				justifyContent='flex-end'
				gap={2}>
				{buttons}
			</Center>
		</Navbar>
	);
};

export default CreateNav;
