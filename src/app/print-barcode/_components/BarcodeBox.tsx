import { FC } from 'react';
import { Box, Text } from '@chakra-ui/react';
import Barcode from 'react-barcode';
import { getBarcodeValue } from '../_utils/barcodePrint';

interface BarcodeBoxProps {
	product: any;
	shopName: string;
}

const BarcodeBox: FC<BarcodeBoxProps> = ({ product, shopName }) => {
	const barcodeValue = getBarcodeValue(product);

	return (
		<Box
			w='45mm'
			h='40mm'
			p='1.5mm'
			display='flex'
			flexDirection='column'
			alignItems='center'
			justifyContent='space-between'
			bg='white'
			border='1px solid black'
			overflow='hidden'
			sx={{ pageBreakInside: 'avoid' }}
			fontFamily='Arial, sans-serif'
			color='black'>
			{/* 1st row: Brand/shop name */}
			<Text
				fontSize='11pt'
				fontWeight='normal'
				textAlign='center'
				w='full'
				m={0}
				lineHeight='1'>
				{shopName}
			</Text>

			{/* 2nd row: Full product name */}
			<Text
				fontSize='8pt'
				textAlign='center'
				w='full'
				lineHeight='1.1'
				m={0}
				whiteSpace='normal'
				wordBreak='break-word'>
				{product?.variantName || 'Product Name'}
			</Text>

			{/* Barcode and Number grouped to control exact gap */}
			<Box display='flex' flexDirection='column' alignItems='center' gap='4px' w='full'>
				<Box display='flex' justifyContent='center' w='full' m={0}>
					<Barcode
						value={barcodeValue}
						width={1.2}
						height={24}
						fontSize={0}
						margin={0}
						displayValue={false}
					/>
				</Box>

				<Text fontSize='8pt' m={0} lineHeight='1'>
					{barcodeValue}
				</Text>
			</Box>

			{/* 5th row: Product price */}
			<Text
				fontSize='12pt'
				fontWeight='bold'
				lineHeight='1'
				marginBottom='8px'>
				Price: TK {product?.variantPrice?.toLocaleString() || '0'}
			</Text>
		</Box>
	);
};

export default BarcodeBox;
