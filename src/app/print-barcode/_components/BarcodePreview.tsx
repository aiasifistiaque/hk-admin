import { FC, RefObject } from 'react';
import {
	Card,
	CardHeader,
	CardBody,
	HStack,
	Heading,
	Badge,
	Center,
	VStack,
	Text,
	Box,
	SimpleGrid,
	Button,
} from '@chakra-ui/react';
import A4PrintSheet from './A4PrintSheet';

interface BarcodePreviewProps {
	showPreview: boolean;
	isDownloading: boolean;
	isPrinting: boolean;
	printRef: RefObject<HTMLDivElement | null>;
	printPages: any[][];
	shopName: string;
	onDownloadPDF: () => void;
	onPrint: () => void;
}

const BarcodePreview: FC<BarcodePreviewProps> = ({
	showPreview,
	isDownloading,
	isPrinting,
	printRef,
	printPages,
	shopName,
	onDownloadPDF,
	onPrint,
}) => {
	return (
		<Card w='full' h='750px' overflow='hidden'>
			<CardHeader pb={2}>
				<HStack justify='space-between'>
					<Heading size='md'>Preview</Heading>
					{showPreview && <Badge colorScheme='purple'>A4 Paper (38x24mm - 60 Labels/Sheet)</Badge>}
				</HStack>
			</CardHeader>
			<CardBody
				overflowY='auto'
				bg='gray.100'
				_dark={{ bg: 'gray.800' }}
				sx={{
					'&::-webkit-scrollbar': { width: '4px' },
					'&::-webkit-scrollbar-track': { bg: 'transparent' },
					'&::-webkit-scrollbar-thumb': { bg: 'gray.400', borderRadius: 'full' },
				}}>
				{!showPreview ? (
					<Center
						h='full'
						bg='white'
						_dark={{ bg: 'gray.700', borderColor: 'border.dark' }}
						borderRadius='md'
						border='2px dashed'
						borderColor='gray.200'>
						<VStack color='gray.400'>
							<Text fontSize='4xl'>📦</Text>
							<Text>Select products and click Generate Preview</Text>
						</VStack>
					</Center>
				) : (
					<VStack spacing={6} align='center' w='full'>
						<Box w='full' maxW='210mm' pt={2}>
							<SimpleGrid columns={2} spacing={4} w='full' mb={4}>
								<Button
									onClick={onDownloadPDF}
									isLoading={isDownloading}
									loadingText='Downloading...'
									colorScheme='purple'
									size='md'
									leftIcon={<Text>📥</Text>}>
									Download PDF
								</Button>
								<Button
									onClick={onPrint}
									isLoading={isPrinting}
									loadingText='Preparing Print...'
									colorScheme='green'
									size='md'
									leftIcon={<Text>🖨️</Text>}>
									Print Now
								</Button>
							</SimpleGrid>
						</Box>

						<A4PrintSheet printRef={printRef} printPages={printPages} shopName={shopName} />
					</VStack>
				)}
			</CardBody>
		</Card>
	);
};

export default BarcodePreview;
