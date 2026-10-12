'use client';
import { FC, useState } from 'react';
import { MenuItem } from '../../../..';
import { useSelector } from 'react-redux';
import { BiPrinter } from 'react-icons/bi';

const URL = process.env.NEXT_PUBLIC_BACKEND || 'http://localhost:5000';

type PrintInvoiceMenuItemProps = {
	id: string;
	path: string;
	title: string;
	index: number;
};

const PrintInvoiceMenuItem: FC<PrintInvoiceMenuItemProps> = ({
	id,
	path,
	title,
	index,
}) => {
	const [loading, setLoading] = useState(false);
	const token = useSelector((state: any) => state.auth?.token);

	const handlePrint = async () => {
		setLoading(true);
		try {
			const isCustomOrder = path === 'custom-order';
			const isQuotation = path === 'quotations';
			const isStockTransfer = path === 'stock-transfers';
			const exportPath = isCustomOrder
				? 'custom-order'
				: isQuotation
				? 'quotations'
				: isStockTransfer
				? 'stock-transfers'
				: 'sales';
			const res = await fetch(`${URL}/${exportPath}/export/invoice/dl`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					authorization: token || '',
				},
				body: JSON.stringify({ id }),
			});

			if (!res.ok) throw new Error('Failed to fetch invoice');

			const blob = await res.blob();
			const blobUrl = window.URL.createObjectURL(blob);
			if (isCustomOrder || isQuotation) {
				const link = document.createElement('a');
				link.href = blobUrl;
				link.download = `${isQuotation ? 'Quotation' : 'Invoice'}_${id}.pdf`;
				document.body.appendChild(link);
				link.click();
				link.remove();
				window.URL.revokeObjectURL(blobUrl);
			} else {
				window.open(blobUrl, '_blank');
			}
		} catch (err) {
			console.error('Print invoice error:', err);
		} finally {
			setLoading(false);
		}
	};

	return (
		<MenuItem key={index} onClick={handlePrint}>
			<BiPrinter />
			{loading ? 'Loading...' : title}
		</MenuItem>
	);
};

export default PrintInvoiceMenuItem;
