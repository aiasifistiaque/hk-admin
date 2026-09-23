import { useState, useRef } from 'react';
import { useGetAllQuery, useLazyGetByIdQuery } from '@/components/library';
import { SelectedProduct, buildPrintPages, generatePDFDocument } from '../_utils/barcodePrint';

export const useBarcodePrintState = () => {
	const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
	const [showPreview, setShowPreview] = useState(false);
	const [isDownloading, setIsDownloading] = useState(false);
	const [isPrinting, setIsPrinting] = useState(false);
	const printRef = useRef<HTMLDivElement>(null);

	const { data: stocksData } = useGetAllQuery({ path: 'stocks', limit: 9999 });
	const { data: shopData } = useGetAllQuery({ path: 'shops' });
	const shopName = shopData?.doc?.[0]?.name || 'HK Lifestyle';

	const getProductDetails = (id: string) => {
		return stocksData?.doc?.find((stock: any) => stock._id === id);
	};

	const [triggerGetPurchase, { isFetching: isFetchingPurchase }] = useLazyGetByIdQuery();

	const handleAddPurchase = (purchaseId: string) => {
		if (!purchaseId) return;
		triggerGetPurchase({ path: 'purchases', id: purchaseId })
			.unwrap()
			.then((res: any) => {
				const purchase = res?.doc || res;
				if (purchase && purchase.items) {
					setSelectedProducts(prev => {
						const newProducts = [...prev];
						purchase.items.forEach((item: any) => {
							const qty = Number(item.qty) || 1;
							const existsIndex = newProducts.findIndex(p => p._id === item._id);
							if (existsIndex === -1) {
								newProducts.push({ _id: item._id, quantity: qty });
							}
						});
						return newProducts;
					});
					setShowPreview(false);
				}
			})
			.catch(err => {
				console.error('Failed to fetch purchase', err);
			});
	};

	const handleAddProduct = (productId: string) => {
		if (!productId) return;
		const product = getProductDetails(productId);
		if (!product) return;

		const alreadyAdded = selectedProducts.some(p => {
			const existing = getProductDetails(p._id);
			return p._id === productId || (existing?.variantName && existing.variantName === product.variantName);
		});

		if (!alreadyAdded) {
			setSelectedProducts(prev => [...prev, { _id: productId, quantity: 1 }]);
		}
		setShowPreview(false);
	};

	const handleQuantityChange = (productId: string, quantity: number) => {
		const validQty = isNaN(quantity) || quantity < 1 ? 1 : quantity;
		setSelectedProducts(prev => prev.map(p => (p._id === productId ? { ...p, quantity: validQty } : p)));
		setShowPreview(false);
	};

	const handleRemoveProduct = (productId: string) => {
		setSelectedProducts(prev => prev.filter(p => p._id !== productId));
		setShowPreview(false);
	};

	const handleDownloadPDF = async () => {
		setIsDownloading(true);
		try {
			const pdf = await generatePDFDocument(printRef.current);
			if (pdf) pdf.save('barcodes.pdf');
		} finally {
			setIsDownloading(false);
		}
	};

	const handlePrint = async () => {
		setIsPrinting(true);
		try {
			const pdf = await generatePDFDocument(printRef.current);
			if (pdf) {
				pdf.autoPrint();
				window.open(pdf.output('bloburl'), '_blank');
			}
		} finally {
			setIsPrinting(false);
		}
	};

	const barcodes: any[] = [];
	selectedProducts.forEach(sp => {
		const product = getProductDetails(sp._id);
		if (product) {
			for (let i = 0; i < sp.quantity; i++) barcodes.push(product);
		}
	});

	const printPages = buildPrintPages(barcodes);

	return {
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
		handlePreview: () => selectedProducts.length > 0 && setShowPreview(true),
		handleDownloadPDF,
		handlePrint,
	};
};
