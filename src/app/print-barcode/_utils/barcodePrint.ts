import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface SelectedProduct {
	_id: string;
	quantity: number;
}

export const COLUMNS_PER_PAGE = 5;
export const ROWS_PER_PAGE = 12;
export const ITEMS_PER_PAGE = COLUMNS_PER_PAGE * ROWS_PER_PAGE; // 60 labels per A4 sheet

export const getBarcodeValue = (product: any): string => {
	if (product?.variantBarcode?.trim()) {
		return product.variantBarcode.trim();
	}
	if (product?.variant?.barcode?.trim()) {
		return product.variant.barcode.trim();
	}
	if (product?.barcode?.trim()) {
		return product.barcode.trim();
	}
	if (product?.item?.barcode?.trim()) {
		return product.item.barcode.trim();
	}
	const text = product?.variantName || product?.name || product?.item?.name || '';
	const match = text.match(/HK[A-Za-z0-9]+/i);
	if (match) {
		return match[0].toUpperCase();
	}
	if (product?.item?.code) {
		return product.item.code;
	}
	if (product?.code) {
		return product.code.replace(/^STK-/, '');
	}
	return '0000000000';
};

export const formatProductTitle = (title: string): string => {
	if (!title) return '';
	return title
		.replace(/Color\s*=\s*/gi, '')
		.replace(/\s*,\s*Size\s*=\s*/gi, ' Size= ')
		.replace(/\s*,\s*/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
};

export const buildPrintPages = (barcodes: any[]): any[][] => {
	const pages: any[][] = [];
	for (let i = 0; i < barcodes.length; i += ITEMS_PER_PAGE) {
		pages.push(barcodes.slice(i, i + ITEMS_PER_PAGE));
	}
	return pages;
};

export const generatePDFDocument = async (container: HTMLDivElement | null): Promise<jsPDF | null> => {
	if (!container) return null;

	const pdf = new jsPDF({
		orientation: 'portrait',
		unit: 'mm',
		format: 'a4',
	});

	const pages = container.children;
	for (let i = 0; i < pages.length; i++) {
		const pageElement = pages[i] as HTMLElement;
		const canvas = await html2canvas(pageElement, {
			scale: 3,
			backgroundColor: '#ffffff',
			logging: false,
			useCORS: true,
		});
		const imgData = canvas.toDataURL('image/png');

		if (i > 0) pdf.addPage();
		pdf.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
	}

	return pdf;
};
