'use client';

import { Box, Grid } from '@chakra-ui/react';
import { Layout } from '@/components/library';
import { useBarcodePrintState } from './_hooks/useBarcodePrintState';
import BarcodeSettings from './_components/BarcodeSettings';
import BarcodePreview from './_components/BarcodePreview';

const PrintBarcodePage = () => {
	const {
		selectedProducts,
		showPreview,
		isDownloading,
		isPrinting,
		printRef,
		shopName,
		printPages,
		getProductDetails,
		handleAddProduct,
		handleAddPurchase,
		isFetchingPurchase,
		handleQuantityChange,
		handleRemoveProduct,
		handlePreview,
		handleDownloadPDF,
		handlePrint,
	} = useBarcodePrintState();

	return (
		<Layout title='Print Barcode'>
			<Box py={6}>
				<Grid gridTemplateColumns={{ base: '1fr', md: '1fr 2fr' }} gap={6}>
					<BarcodeSettings
						selectedProducts={selectedProducts}
						getProductDetails={getProductDetails}
						onAddProduct={handleAddProduct}
						onAddPurchase={handleAddPurchase}
						isFetchingPurchase={isFetchingPurchase}
						onQuantityChange={handleQuantityChange}
						onRemoveProduct={handleRemoveProduct}
						onGeneratePreview={handlePreview}
					/>
					<BarcodePreview
						showPreview={showPreview}
						isDownloading={isDownloading}
						isPrinting={isPrinting}
						printRef={printRef}
						printPages={printPages}
						shopName={shopName}
						onDownloadPDF={handleDownloadPDF}
						onPrint={handlePrint}
					/>
				</Grid>
			</Box>
		</Layout>
	);
};

export default PrintBarcodePage;
