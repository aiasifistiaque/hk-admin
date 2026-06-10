const toNumber = (value: any) => Number(value || 0);

const getQuotationTotals = (quotation: any) => {
	const items = Array.isArray(quotation?.items) ? quotation.items : [];

	const grandTotal = items.reduce((total: number, item: any) => {
		const qty = toNumber(item?.qty || 1);
		const unitPrice = toNumber(item?.unitPrice || item?.price);
		return total + (unitPrice ? unitPrice * qty : toNumber(item?.totalPrice));
	}, 0);

	const discount = toNumber(quotation?.discount);
	const netReceivable = grandTotal - discount;

	return {
		grandTotal,
		discount,
		netReceivable,
	};
};

export default getQuotationTotals;
