import { FC, RefObject } from 'react';
import { Box } from '@chakra-ui/react';
import BarcodeBox from './BarcodeBox';

interface A4PrintSheetProps {
	printRef: RefObject<HTMLDivElement | null>;
	printPages: any[][];
	shopName: string;
}

const A4PrintSheet: FC<A4PrintSheetProps> = ({ printRef, printPages, shopName }) => {
	return (
		<Box ref={printRef} w='210mm'>
			{printPages.map((pageItems, pageIndex) => (
				<Box
					key={pageIndex}
					style={{
						width: '210mm',
						height: '297mm',
						padding: '5.4mm 10mm',
						backgroundColor: 'white',
						pageBreakAfter: 'always',
						position: 'relative',
						boxSizing: 'border-box',
					}}
					boxShadow='xl'
					mb={pageIndex < printPages.length - 1 ? '20px' : '0'}>
					<Box
						display='grid'
						gridTemplateColumns='repeat(5, 38mm)'
						gridAutoRows='23.85mm'
						w='190mm'
						h='286.2mm'>
						{pageItems.map((product, index) => (
							<BarcodeBox key={index} product={product} shopName={shopName} />
						))}
					</Box>
				</Box>
			))}
		</Box>
	);
};

export default A4PrintSheet;
