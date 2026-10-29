'use client';

import React from 'react';
import { Flex, Heading, Text, VStack } from '@chakra-ui/react';

type Props = {
	date: string;
};

export const ReportDocumentHeader: React.FC<Props> = ({ date }) => {
	const formattedDate = React.useMemo(() => {
		if (!date) return new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
		const parts = date.split('-');
		if (parts.length === 3 && parts[0].length === 4) {
			return `${parts[2]}-${parts[1]}-${parts[0]}`;
		}
		return date;
	}, [date]);

	return (
		<VStack spacing={2} align='center' w='full' mb={6}>
			<Flex align='center' justify='flex-start' w='full'>
				<Text
					fontSize='xl'
					fontWeight='900'
					letterSpacing='tight'
					color='red.600'
					fontFamily='sans-serif'
				>
					H<span style={{ color: 'black' }}>K</span> LIFESTYLE
				</Text>
			</Flex>
			<VStack spacing={1}>
				<Heading as='h2' size='md' fontWeight='700'>
					HK Lifestyle
				</Heading>
				<Text fontSize='sm' fontWeight='bold'>
					Todays Transaction
				</Text>
				<Text fontSize='xs' fontWeight='600'>
					Date: {formattedDate}
				</Text>
			</VStack>
		</VStack>
	);
};

export default ReportDocumentHeader;

