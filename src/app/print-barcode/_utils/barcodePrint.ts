import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface SelectedProduct {
	_id: string;
	quantity: number;
}

export const ITEMS_PER_COLUMN = 11;
export const COLUMNS_PER_PAGE = 4;
export const ITEMS_PER_PAGE = ITEMS_PER_COLUMN * COLUMNS_PER_PAGE;

export const getBarcodeValue = (product: any): string => {
	if (product?.item?.barcode?.trim()) {
		return product.item.barcode.trim();
	}
	if (product?.barcode?.trim()) {
		return product.barcode.trim();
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
		.replace(/\s*,\s*Size\s*=\s*/gi, ' Size= ')
		.replace(/\s*,\s*/g, ' ')
		.trim();
};

export const buildPrintPages = (barcodes: any[]): any[][][] => {
	const pages: any[][][] = [];
	for (let i = 0; i < barcodes.length; i += ITEMS_PER_PAGE) {
		const pageBarcodes = barcodes.slice(i, i + ITEMS_PER_PAGE);
		const columns: any[][] = [];
		for (let j = 0; j < pageBarcodes.length; j += ITEMS_PER_COLUMN) {
			columns.push(pageBarcodes.slice(j, j + ITEMS_PER_COLUMN));
		}
		pages.push(columns);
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
			scale: 2,
			backgroundColor: '#ffffff',
			logging: false,
		});
		const imgData = canvas.toDataURL('image/png');

		if (i > 0) pdf.addPage();
		pdf.addImage(imgData, 'PNG', 0, 0, 210, 297);
	}

	return pdf;
};
