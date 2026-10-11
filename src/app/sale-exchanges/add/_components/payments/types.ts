export type PaymentMethodType = 'cash' | 'bank' | 'mfs';

export type PaymentEntry = {
	id: string;
	method: PaymentMethodType;
	account: string;
	amount: number;
	isCustom?: boolean;
};

export type CodDetails = {
	courier: string;
	codAmount: number;
	courierFee: number;
};
