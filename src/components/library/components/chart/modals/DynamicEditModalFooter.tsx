'use client';

import React, { FC } from 'react';
import { Button, Flex, ModalFooter } from '@chakra-ui/react';
import { DiscardButton, useIsMobile } from '@/components/library';

type DynamicEditModalFooterProps = {
	isLoading: boolean;
	onClose: () => void;
};

const DynamicEditModalFooter: FC<DynamicEditModalFooterProps> = ({ isLoading, onClose }) => {
	const isMobile = useIsMobile();

	return (
		<ModalFooter px={0} pt={4}>
			<Flex justify='flex-end' w='full' gap={2}>
				{!isMobile && (
					<DiscardButton isDisabled={isLoading} onClick={onClose}>
						Discard
					</DiscardButton>
				)}
				<Button
					{...(isMobile && { w: 'full' })}
					type='submit'
					isLoading={isLoading}
					loadingText='Updating...'
					size='sm'>
					Confirm
				</Button>
			</Flex>
		</ModalFooter>
	);
};

export default DynamicEditModalFooter;
