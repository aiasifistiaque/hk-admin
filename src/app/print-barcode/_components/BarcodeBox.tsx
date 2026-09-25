import { FC } from 'react';
import { Box, Text } from '@chakra-ui/react';
import Barcode from 'react-barcode';
import { getBarcodeValue, formatProductTitle } from '../_utils/barcodePrint';

interface BarcodeBoxProps {
	product: any;
	shopName: string;
}

const BarcodeBox: FC<BarcodeBoxProps> = ({ product, shopName }) => {
	const barcodeValue = getBarcodeValue(product);
	const productTitle = formatProductTitle(product?.variantName || 'Product Name');
	const priceText = `Price: TK ${product?.variantPrice ?? 0}`;

	return (
		<Box
			w='48.5mm'
			h='25.4mm'
			p='1mm 1.5mm'
			display='flex'
			flexDirection='column'
			alignItems='center'
			justifyContent='space-between'
			bg='white'
			border='1px solid black'
			overflow='hidden'
			sx={{ pageBreakInside: 'avoid' }}
			fontFamily='Arial, Helvetica, sans-serif'
			color='black'>
			{/* 1st row: Brand name */}
			<Text
				fontSize='7pt'
				fontWeight='bold'
				textAlign='center'
				w='full'
				m={0}
				lineHeight='1.1'>
				{shopName || 'HK Lifestyle'}
			</Text>

			{/* 2nd row: Product name with variant info */}
			<Text
				fontSize='5.5pt'
				fontWeight='600'
				textAlign='center'
				w='full'
				lineHeight='1.15'
				m={0}
				noOfLines={2}
				whiteSpace='normal'
				wordBreak='break-word'>
				{productTitle}
			</Text>

			{/* 3rd & 4th row: Barcode graphic and value */}
			<Box display='flex' flexDirection='column' alignItems='center' gap='1px' w='full'>
				<Box display='flex' justifyContent='center' w='full' m={0}>
					<Barcode
						value={barcodeValue}
						width={1.0}
						height={14}
						fontSize={0}
						margin={0}
						displayValue={false}
					/>
				</Box>
				<Text fontSize='5.5pt' fontWeight='bold' m={0} lineHeight='1'>
					{barcodeValue}
				</Text>
			</Box>

			{/* 5th row: Product price */}
			<Text
				fontSize='7pt'
				fontWeight='bold'
				lineHeight='1'
				m={0}
				textAlign='center'>
				{priceText}
			</Text>
		</Box>
	);
};

export default BarcodeBox;
