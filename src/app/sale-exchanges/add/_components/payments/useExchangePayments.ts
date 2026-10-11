import { useState, useMemo } from 'react';
import { PaymentEntry, CodDetails, PaymentMethodType } from './types';

const INITIAL_PAYMENTS: PaymentEntry[] = [
	{ id: 'payment-cash', method: 'cash', account: '', amount: 0 },
	{ id: 'payment-bank', method: 'bank', account: '', amount: 0 },
	{ id: 'payment-mfs', method: 'mfs', account: '', amount: 0 },
];

const INITIAL_COD: CodDetails = {
	courier: '',
	codAmount: 0,
	courierFee: 0,
};

export const useExchangePayments = () => {
	const [payments, setPayments] = useState<PaymentEntry[]>(INITIAL_PAYMENTS);
	const [cod, setCod] = useState<CodDetails>(INITIAL_COD);

	const updatePayment = (id: string, key: keyof PaymentEntry, value: any) => {
		setPayments(prev =>
			prev.map(item => (item.id === id ? { ...item, [key]: value } : item)),
		);
	};

	const addPayment = (method: PaymentMethodType = 'cash') => {
		const newEntry: PaymentEntry = {
			id: `payment-${Date.now()}`,
			method,
			account: '',
			amount: 0,
			isCustom: true,
		};
		setPayments(prev => [...prev, newEntry]);
	};

	const removePayment = (id: string) => {
		setPayments(prev => prev.filter(item => item.id !== id));
	};

	const updateCod = (key: keyof CodDetails, value: any) => {
		setCod(prev => ({ ...prev, [key]: value }));
	};

	const totalPaymentAmount = useMemo(() => {
		return payments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
	}, [payments]);

	const validPayments = useMemo(() => {
		return payments
			.filter(item => Number(item.amount) > 0 && Boolean(item.account))
			.map(item => ({
				method: item.method,
				account: item.account,
				amount: Number(item.amount),
			}));
	}, [payments]);

	return {
		payments,
		cod,
		totalPaymentAmount,
		validPayments,
		updatePayment,
		addPayment,
		removePayment,
		updateCod,
	};
};
