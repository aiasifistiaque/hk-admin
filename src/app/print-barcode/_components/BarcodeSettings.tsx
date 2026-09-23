import { FC, useState } from 'react';
import { Card, CardHeader, CardBody, Heading, VStack, Box, Text, Divider, Button } from '@chakra-ui/react';
import { VDataMenu } from '@/components/library';
import { SelectedProduct } from '../_utils/barcodePrint';
import SelectedProductCard from './SelectedProductCard';

interface BarcodeSettingsProps {
	selectedProducts: SelectedProduct[];
	getProductDetails: (id: string) => any;
	onAddProduct: (productId: string) => void;
	onAddPurchase: (purchaseId: string) => void;
	isFetchingPurchase?: boolean;
	onQuantityChange: (productId: string, quantity: number) => void;
	onRemoveProduct: (productId: string) => void;
	onGeneratePreview: () => void;
}

const BarcodeSettings: FC<BarcodeSettingsProps> = ({
	selectedProducts,
	getProductDetails,
	onAddProduct,
	onAddPurchase,
	isFetchingPurchase,
	onQuantityChange,
	onRemoveProduct,
	onGeneratePreview,
}) => {
	const [menuValue, setMenuValue] = useState('');
	const [purchaseValue, setPurchaseValue] = useState('');

	return (
		<Card w='full' h='750px' overflow='hidden'>
			<CardHeader pb={2}>
				<Heading size='md'>Barcode Settings</Heading>
			</CardHeader>
			<CardBody
				overflowY='auto'
				sx={{
					'&::-webkit-scrollbar': { width: '4px' },
					'&::-webkit-scrollbar-track': { bg: 'transparent' },
					'&::-webkit-scrollbar-thumb': { bg: 'gray.200', borderRadius: 'full' },
				}}>
				<VStack spacing={6} align='stretch'>
					<Box>
						<Text fontWeight='semibold' mb={2}>Select Product</Text>
						<VDataMenu
							value={menuValue}
							onChange={(e: any) => {
								onAddProduct(e.target.value);
								setMenuValue('');
							}}
							label='Choose a product'
							model='stocks'
							menuKey='variantName'
							uniqueBy='variantName'
						/>
					</Box>

					<Box>
						<Text fontWeight='semibold' mb={2}>
							Select by Purchase Invoice {isFetchingPurchase && '(Loading...)'}
						</Text>
						<VDataMenu
							value={purchaseValue}
							onChange={(e: any) => {
								onAddPurchase(e.target.value);
								setPurchaseValue('');
							}}
							label='Choose a purchase invoice'
							model='purchases'
							menuKey='invoice'
						/>
					</Box>

					<VStack align='stretch' spacing={3}>
						{selectedProducts.map(sp => {
							const product = getProductDetails(sp._id);
							if (!product) return null;
							return (
								<SelectedProductCard
									key={sp._id}
									product={product}
									quantity={sp.quantity}
									onQuantityChange={qty => onQuantityChange(sp._id, qty)}
									onRemove={() => onRemoveProduct(sp._id)}
								/>
							);
						})}
					</VStack>

					{selectedProducts.length > 0 && <Divider />}

					<Button
						onClick={onGeneratePreview}
						isDisabled={selectedProducts.length === 0}
						colorScheme='purple'
						size='lg'
						w='full'>
						Generate Preview
					</Button>
				</VStack>
			</CardBody>
		</Card>
	);
};

export default BarcodeSettings;
