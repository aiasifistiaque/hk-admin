import { FC } from 'react';
import { HStack, Button, useColorModeValue } from '@chakra-ui/react';
import { useAppDispatch, useAppSelector, applyFilters } from '../..';

const StockStatusFilter: FC = () => {
	const dispatch = useAppDispatch();
	const { filters } = useAppSelector((state: any) => state.table);
	const inStockActive = filters?.inStock === 'true';

	const handleShowInStock = () => {
		dispatch(applyFilters({ key: 'inStock', value: 'true' }));
	};

	const handleIncludeZero = () => {
		dispatch(applyFilters({ key: 'inStock', value: '' }));
	};

	const activeBg = useColorModeValue('#0e5f6e', '#148296');
	const inactiveBg = useColorModeValue('white', 'gray.800');
	const inactiveBorder = useColorModeValue('gray.300', 'gray.600');
	const inactiveColor = useColorModeValue('gray.700', 'gray.300');

	return (
		<HStack spacing={1} mb={0.5} align='center'>
			<Button
				size='xs'
				h='26px'
				px={3}
				fontSize='12px'
				fontWeight='600'
				borderRadius='md'
				bg={inStockActive ? activeBg : inactiveBg}
				color={inStockActive ? 'white' : inactiveColor}
				border='1px solid'
				borderColor={inStockActive ? activeBg : inactiveBorder}
				_hover={{
					bg: inStockActive ? activeBg : useColorModeValue('gray.50', 'gray.700'),
				}}
				onClick={handleShowInStock}
			>
				Show only items in Stock
			</Button>

			<Button
				size='xs'
				h='26px'
				px={3}
				fontSize='12px'
				fontWeight='600'
				borderRadius='md'
				bg={!inStockActive ? activeBg : inactiveBg}
				color={!inStockActive ? 'white' : inactiveColor}
				border='1px solid'
				borderColor={!inStockActive ? activeBg : inactiveBorder}
				_hover={{
					bg: !inStockActive ? activeBg : useColorModeValue('gray.50', 'gray.700'),
				}}
				onClick={handleIncludeZero}
			>
				Include items with zero Stock
			</Button>
		</HStack>
	);
};

export default StockStatusFilter;
