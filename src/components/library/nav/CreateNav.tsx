'use client';
import { FC, ReactNode, useState, useEffect } from 'react';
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
	const [isDiscarding, setIsDiscarding] = useState(false);

	const handleBackClick = () => {
		setIsDiscarding(true);
		router.replace(`/${path}`);
	};

	const anyLoading = isLoading || isDiscarding;

	const headings = (
		<>
			<CloseButton
				colorScheme='brand'
				color='white'
				isDisabled={anyLoading}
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
				isLoading={isDiscarding}
				isDisabled={anyLoading && !isDiscarding}
				colorScheme='gray'>
				Discard
			</Button>
			{extraButtons}
			<Button
				type='submit'
				size='sm'
				isLoading={isLoading}
				isDisabled={anyLoading && !isLoading}>
				Save
			</Button>
		</>
	);

	return (
		<Navbar
			bg={THEME == 'basic' ? 'navbar.400' : 'navbar.light'}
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
