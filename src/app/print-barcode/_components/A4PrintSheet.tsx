import { FC, RefObject } from 'react';
import { Box, Grid, Flex } from '@chakra-ui/react';
import BarcodeBox from './BarcodeBox';
import { COLUMNS_PER_PAGE } from '../_utils/barcodePrint';

interface A4PrintSheetProps {
	printRef: RefObject<HTMLDivElement | null>;
	printPages: any[][][];
	shopName: string;
}

const A4PrintSheet: FC<A4PrintSheetProps> = ({ printRef, printPages, shopName }) => {
	return (
		<Box ref={printRef} w='210mm'>
			{printPages.map((pageColumns, pageIndex) => (
				<Box
					key={pageIndex}
					style={{
						width: '210mm',
						height: '297mm',
						padding: '8.8mm 8mm',
						backgroundColor: 'white',
						pageBreakAfter: 'always',
						position: 'relative',
						boxSizing: 'border-box',
					}}
					boxShadow='xl'
					mb={pageIndex < printPages.length - 1 ? '20px' : '0'}>
					<Grid templateColumns={`repeat(${COLUMNS_PER_PAGE}, 1fr)`} gap={0} h='full'>
						{pageColumns.map((colBarcodes, colIndex) => (
							<Flex key={colIndex} flexDirection='column' gap={0} w='48.5mm'>
								{colBarcodes.map((product, index) => (
									<Box key={index} w='100%'>
										<BarcodeBox product={product} shopName={shopName} />
									</Box>
								))}
							</Flex>
						))}
					</Grid>
				</Box>
			))}
		</Box>
	);
};

export default A4PrintSheet;
