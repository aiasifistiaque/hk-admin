'use client';

import React, { FC } from 'react';
import { Flex, Skeleton, Td, Tr } from '@chakra-ui/react';

type ChartTableSkeletonProps = {
	showBalance?: boolean;
	showAction?: boolean;
	count?: number;
};

const ChartTableSkeleton: FC<ChartTableSkeletonProps> = ({
	showBalance = false,
	showAction = true,
	count = 3,
}) => {
	return (
		<>
			{Array.from({ length: count }).map((_, index) => (
				<Tr key={index}>
					<Td py={3}>
						<Skeleton height='16px' width='160px' borderRadius='sm' />
					</Td>
					{showBalance && (
						<Td textAlign='center' py={3}>
							<Skeleton height='16px' width='80px' mx='auto' borderRadius='sm' />
						</Td>
					)}
					{showAction && (
						<Td textAlign='right' pr={4} py={3}>
							<Flex justify='flex-end' gap={2}>
								<Skeleton height='24px' width='24px' borderRadius='md' />
								<Skeleton height='24px' width='24px' borderRadius='md' />
							</Flex>
						</Td>
					)}
				</Tr>
			))}
		</>
	);
};

export default ChartTableSkeleton;
