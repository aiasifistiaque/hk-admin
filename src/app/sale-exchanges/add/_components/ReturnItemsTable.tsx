'use client';

import React, { useState } from 'react';
import {
	Box,
	Table,
	Thead,
	Tbody,
	Tr,
	Th,
	Td,
	Select,
	NumberInput,
	NumberInputField,
	NumberInputStepper,
	NumberIncrementStepper,
	NumberDecrementStepper,
	Text,
	Flex,
	IconButton,
	Button,
	Alert,
	AlertIcon,
} from '@chakra-ui/react';
import { DeleteIcon } from '@chakra-ui/icons';

interface ReturnItemsTableProps {
	saleItems: any[];
	returnItems: any[];
	onItemChange: (items: any[]) => void;
	isMobile?: boolean;
}

const ReturnItemsTable = ({
	saleItems,
	returnItems,
	onItemChange,
	isMobile,
}: ReturnItemsTableProps) => {
	const [selectedItemId, setSelectedItemId] = useState('');

	const handleAddItem = () => {
		if (!selectedItemId) return;
		const originalItem = saleItems.find((item, idx) => `${item.product}-${idx}` === selectedItemId);
		if (!originalItem) return;

		// Check if already in return items
		const exists = returnItems.some((item) => item.originalItemId === selectedItemId);
		if (exists) return; // Or maybe show a toast

		const newItem = {
			...originalItem,
			originalItemId: selectedItemId,
			returnQty: 1, // Default to 1
		};
		onItemChange([...returnItems, newItem]);
		setSelectedItemId('');
	};

	const handleQtyChange = (originalItemId: string, value: number) => {
		const updated = returnItems.map((item) => {
			if (item.originalItemId === originalItemId) {
				const maxQty = item.qty || item.quantity || 1;
				const newQty = Math.min(Math.max(1, value), maxQty);
				return { ...item, returnQty: newQty };
			}
			return item;
		});
		onItemChange(updated);
	};

	const handleRemoveItem = (originalItemId: string) => {
		const updated = returnItems.filter((item) => item.originalItemId !== originalItemId);
		onItemChange(updated);
	};

	return (
		<Box mb={6}>
			<Text fontSize="lg" fontWeight="bold" mb={4}>
				Return Items
			</Text>

			<Flex gap={2} mb={4} maxW="500px">
				<Select
					placeholder="Select Item from Invoice"
					value={selectedItemId}
					onChange={(e) => setSelectedItemId(e.target.value)}
					bg="white"
					_dark={{ bg: 'gray.800' }}
				>
					{saleItems.map((item, idx) => (
						<option key={`${item.product}-${idx}`} value={`${item.product}-${idx}`}>
							{item.name || item.product?.name || 'N/A'} (Available: {item.qty || item.quantity || 0})
						</option>
					))}
				</Select>
				<Button colorScheme="blue" onClick={handleAddItem} isDisabled={!selectedItemId}>
					Add
				</Button>
			</Flex>

			{returnItems.length === 0 ? (
				<Alert status="info" borderRadius="md">
					<AlertIcon />
					No items selected for return. Please select an item above.
				</Alert>
			) : (
				<Box overflowX="auto" w="full" bg="white" _dark={{ bg: 'gray.800' }} borderRadius="md" borderWidth={1}>
					<Table variant="simple" size={isMobile ? 'sm' : 'md'}>
						<Thead bg="gray.50" _dark={{ bg: 'gray.700' }}>
							<Tr>
								<Th>Item</Th>
								<Th>Returned Quantity</Th>
								<Th>Available Quantity to Return</Th>
								<Th isNumeric>Price Per Unit</Th>
								<Th isNumeric>Sub Total</Th>
								<Th width="50px"></Th>
							</Tr>
						</Thead>
						<Tbody>
							{returnItems.map((item, index) => {
								const maxQty = item.qty || item.quantity || 0;
								return (
									<Tr key={item.originalItemId}>
										<Td>
											<Text fontWeight="bold">{item.name || item.product?.name || 'N/A'}</Text>
										</Td>
										<Td>
											<NumberInput
												size="sm"
												min={1}
												max={maxQty}
												value={item.returnQty || 1}
												onChange={(_, val) => handleQtyChange(item.originalItemId, val)}
												w="100px"
												bg="white"
												_dark={{ bg: 'gray.700' }}
											>
												<NumberInputField />
												<NumberInputStepper>
													<NumberIncrementStepper />
													<NumberDecrementStepper />
												</NumberInputStepper>
											</NumberInput>
										</Td>
										<Td>{maxQty}</Td>
										<Td isNumeric>৳{Number(item.unitPrice || item.price || 0).toLocaleString()}</Td>
										<Td isNumeric fontWeight="bold">
											৳{((item.returnQty || 0) * (item.unitPrice || item.price || 0)).toLocaleString()}
										</Td>
										<Td>
											<IconButton
												aria-label="Remove"
												icon={<DeleteIcon />}
												size="sm"
												colorScheme="red"
												variant="ghost"
												onClick={() => handleRemoveItem(item.originalItemId)}
											/>
										</Td>
									</Tr>
								);
							})}
						</Tbody>
					</Table>
				</Box>
			)}
		</Box>
	);
};

export default ReturnItemsTable;
