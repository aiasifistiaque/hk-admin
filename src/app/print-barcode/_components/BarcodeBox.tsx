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
	const productTitle = formatProductTitle(product?.variantName || product?.name || 'Product Name');
	const price = product?.variantPrice ?? product?.price ?? 0;
	const priceText = `Price: ৳ ${price}`;

	return (
		<Box
			w='38mm'
			h='23.85mm'
			pt='1.3mm'
			pb='2.2mm'
			px='1.2mm'
			display='flex'
			flexDirection='column'
			alignItems='center'
			justifyContent='space-between'
			bg='white'
			border='1px solid black'
			boxSizing='border-box'
			marginRight='-1px'
			marginBottom='-1px'
			overflow='hidden'
			sx={{ pageBreakInside: 'avoid' }}
			fontFamily='Arial, Helvetica, sans-serif'
			color='black'>
			{/* 1st row: Brand name */}
			<Text
				fontSize='7.5pt'
				fontWeight='bold'
				textAlign='center'
				w='full'
				m={0}
				lineHeight='1.1'>
				{shopName || 'HK Lifestyle'}
			</Text>

			{/* 2nd row: Product name with variant info (full 2 lines without cropping) */}
			<Text
				fontSize='5.4pt'
				fontWeight='600'
				textAlign='center'
				w='full'
				lineHeight='1.25'
				m={0}
				whiteSpace='normal'
				wordBreak='break-word'>
				{productTitle}
			</Text>

			{/* 3rd row: Barcode graphic, code, and price grouped together */}
			<Box display='flex' flexDirection='column' alignItems='center' w='full' m={0}>
				<Box display='flex' justifyContent='center' w='full' m={0}>
					<Barcode
						value={barcodeValue}
						width={1.0}
						height={10}
						fontSize={0}
						margin={0}
						displayValue={false}
					/>
				</Box>
				<Text fontSize='5.5pt' fontWeight='bold' m={0} mt='0.3mm' lineHeight='1'>
					{barcodeValue}
				</Text>
				<Text
					fontSize='7.5pt'
					fontWeight='bold'
					lineHeight='1.1'
					m={0}
					mt='0.8mm'
					textAlign='center'>
					{priceText}
				</Text>
			</Box>
		</Box>
	);
};

export default BarcodeBox;
