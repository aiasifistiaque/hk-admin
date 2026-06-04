import { useEffect, useState } from 'react';

type GetQuotationType = {
	items: any;
	discount: number;
};

const useGetQuotationTotal = ({ items = [], discount = 0 }: GetQuotationType) => {
	const [subTotal, setSubTotal] = useState(0);
	const [vat, setVat] = useState(0);
	const [cartItems, setCartItems] = useState<any[]>([]);
	const [totalItems, setTotalItems] = useState(0);
	const [total, setTotal] = useState(0);

	useEffect(() => {
		let sTotal = 0;
		let sVat = 0;
		let sTotalItems = 0;
		const sItems = [];

		for (const item of items) {
			sTotal += item.price * item.qty;
			sTotalItems += Number(item.qty || 0);

			const itemVat = (item.price * item.qty * (item.vat || 0)) / 100;
			sVat += itemVat;

			sItems.push({
				_id: item._id,
				name: item.name,
				image: item.image,
				variantId: item.variantId,
				variantName: item.variantName,
				totalPrice: item.price * item.qty,
				vat: itemVat,
				unitVat: itemVat / item.qty,
				qty: item.qty,
				unitPrice: item.price,
			});
		}

		setCartItems(sItems);
		setSubTotal(sTotal);
		setTotalItems(sTotalItems);
		setTotal(sTotal + sVat - Number(discount));
		setVat(sVat);
	}, [items, discount]);

	return {
		subTotal,
		total,
		vat,
		discount,
		totalItems,
		items: cartItems,
	};
};

export default useGetQuotationTotal;
