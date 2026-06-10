const toNumber = (value: any) => Number(value || 0);

const getQuotationTotals = (quotation: any) => {
	const items = Array.isArray(quotation?.items) ? quotation.items : [];

	const grandTotal = items.reduce((total: number, item: any) => {
		const qty = toNumber(item?.qty || 1);
		const unitPrice = toNumber(item?.unitPrice || item?.price);
		return total + (unitPrice ? unitPrice * qty : toNumber(item?.totalPrice));
	}, 0);

	const itemTaxAmount = items.reduce((total: number, item: any) => {
		const qty = toNumber(item?.qty || 1);
		if (item?.unitVat !== undefined && item?.unitVat !== null) {
			return total + toNumber(item.unitVat) * qty;
		}
		return total + toNumber(item?.vat);
	}, 0);

	const taxAmount = itemTaxAmount || toNumber(quotation?.taxAmount);
	const discount = toNumber(quotation?.discount);
	const netReceivable = grandTotal + taxAmount - discount;

	return {
		grandTotal,
		taxAmount,
		discount,
		netReceivable,
	};
};

export default getQuotationTotals;
