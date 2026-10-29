'use client';

import React from 'react';
import { Box, Skeleton, SkeletonText, VStack, HStack } from '@chakra-ui/react';

export const ReportLoadingSkeleton: React.FC = () => (
	<Box
		w='full'
		maxW='900px'
		minH='400px'
		p={8}
		bg='white'
		_dark={{ bg: 'gray.900' }}
		border='1px solid'
		borderColor='gray.200'
		borderRadius='md'
		boxShadow='sm'
	>
		<VStack spacing={4} align='center' mb={8}>
			<HStack justify='flex-start' w='full'>
				<Skeleton height='24px' width='160px' />
			</HStack>
			<Skeleton height='20px' width='140px' />
			<Skeleton height='16px' width='180px' />
			<Skeleton height='14px' width='120px' />
		</VStack>

		<Skeleton height='18px' width='60px' mb={3} />
		<Skeleton height='36px' width='full' mb={2} />
		<VStack spacing={2} align='stretch'>
			<Skeleton height='32px' width='full' />
			<Skeleton height='32px' width='full' />
			<Skeleton height='32px' width='full' />
		</VStack>
		<Skeleton height='32px' width='full' mt={2} />
	</Box>
);

export default ReportLoadingSkeleton;

