'use client';

import React, { FC } from 'react';
import { Flex, IconButton, Tooltip, useColorModeValue } from '@chakra-ui/react';
import { FiEdit } from 'react-icons/fi';
import { RiDeleteBinLine } from 'react-icons/ri';
import { DeleteItemModal } from '@/components/library';
import DynamicEditModal from './modals/DynamicEditModal';

type ChartTableActionsProps = {
	path: string;
	account: any;
	readonlyFields?: string[];
};

const ChartTableActions: FC<ChartTableActionsProps> = ({
	path,
	account,
	readonlyFields = ['category'],
}) => {
	const editColor = useColorModeValue('teal.600', 'teal.300');
	const editHoverBg = useColorModeValue('teal.50', 'whiteAlpha.200');
	const deleteColor = useColorModeValue('red.500', 'red.300');
	const deleteHoverBg = useColorModeValue('red.50', 'whiteAlpha.200');

	return (
		<Flex justify='flex-end' align='center' gap={1}>
			<DynamicEditModal
				path={path}
				id={account._id}
				doc={account}
				readonlyFields={readonlyFields}
				title={`Edit ${account.name}`}>
				<Tooltip label='Edit' hasArrow placement='top' openDelay={300}>
					<IconButton
						aria-label='Edit Account'
						icon={<FiEdit size={16} />}
						size='xs'
						variant='ghost'
						color={editColor}
						borderRadius='md'
						_hover={{ bg: editHoverBg, transform: 'scale(1.08)' }}
						_active={{ transform: 'scale(0.95)' }}
						transition='all 0.15s ease'
					/>
				</Tooltip>
			</DynamicEditModal>

			<DeleteItemModal
				path={path}
				id={account._id}
				title={account.name}
				item={{
					prompt: {
						title: 'Delete Account',
						body: `Are you sure you want to delete "${account.name}"? This action cannot be undone.`,
					},
				}}>
				<Tooltip label='Delete' hasArrow placement='top' openDelay={300}>
					<IconButton
						aria-label='Delete Account'
						icon={<RiDeleteBinLine size={16} />}
						size='xs'
						variant='ghost'
						color={deleteColor}
						borderRadius='md'
						_hover={{ bg: deleteHoverBg, transform: 'scale(1.08)' }}
						_active={{ transform: 'scale(0.95)' }}
						transition='all 0.15s ease'
					/>
				</Tooltip>
			</DeleteItemModal>
		</Flex>
	);
};

export default ChartTableActions;
