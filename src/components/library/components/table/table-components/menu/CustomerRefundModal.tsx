'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import {
	Button,
	Flex,
	Text,
	useDisclosure,
} from '@chakra-ui/react';
import {
	Dialog,
	DialogBody,
	DialogCloseButton,
	DialogFooter,
	DialogHeader,
	DiscardButton,
	MenuItem,
	VDataMenu,
	VInput,
	VTextarea,
	useCustomToast,
	usePostMutation,
} from '../../../..';

type CustomerRefundModalProps = {
	title: string;
	doc: any;
	icon?: string;
	path?: string;
};

const today = () => new Date().toISOString().split('T')[0];

const CustomerRefundModal: FC<CustomerRefundModalProps> = ({ title, doc, icon = 'return' }) => {
	const { isOpen, onOpen, onClose } = useDisclosure();
	const [date, setDate] = useState(today());
	const [account, setAccount] = useState('');
	const [amount, setAmount] = useState('');
	const [note, setNote] = useState('');

	const availableBalance = useMemo(
		() => Math.max(0, Math.abs(Number(doc?.openingBalance || 0))),
		[doc?.openingBalance],
	);

	const [trigger, result] = usePostMutation();

	useCustomToast({
		...result,
		successText: 'Refund processed successfully',
	});

	useEffect(() => {
		if (!isOpen) return;
		setDate(today());
		setAccount('');
		setAmount(String(availableBalance || ''));
		setNote('');
	}, [isOpen, availableBalance]);

	useEffect(() => {
		if (!result?.isSuccess) return;
		onClose();
	}, [result?.isSuccess, onClose]);

	const handleSubmit = async () => {
		const parsedAmount = Number(amount || 0);
		if (!doc?._id || !account || !parsedAmount || parsedAmount <= 0) return;
		if (parsedAmount > availableBalance) return;

		await trigger({
			path: 'customerrefunds',
			body: {
				customer: doc._id,
				account,
				date,
				amount: parsedAmount,
				note,
			},
			invalidate: ['customers', 'reports', 'accounts', 'assets', 'customerrefunds'],
		});
	};

	return (
		<>
			<MenuItem
				onClick={onOpen}
				icon={icon}>
				{title}
			</MenuItem>

			<Dialog
				isOpen={isOpen}
				onClose={onClose}
			>
				<form
					onSubmit={e => {
						e.preventDefault();
						void handleSubmit();
					}}>
					<DialogHeader>Refund Advance</DialogHeader>
					<DialogCloseButton />

					<DialogBody>
						<Flex
							direction='column'
							gap={4}
							py={2}>
							<VInput
								type='date'
								label='Date'
								value={date}
								onChange={(e: any) => setDate(e.target.value)}
							/>

							<VInput
								label='Customer'
								value={`${doc?.name || ''}${doc?.phone ? ` (${doc.phone})` : ''}`}
								isReadOnly
								onChange={() => undefined}
							/>

							<VDataMenu
								label='Account'
								model='assets'
								value={account}
								onChange={(e: any) => setAccount(e.target.value)}
								isRequired
							/>

							<VInput
								type='number'
								label='Amount'
								value={amount}
								onChange={(e: any) => setAmount(e.target.value)}
							/>

							<Text fontSize='sm' color='gray.500'>
								Available advance: Tk {availableBalance.toLocaleString()}
							</Text>

							<VTextarea
								label='Note'
								value={note}
								onChange={(e: any) => setNote(e.target.value)}
							/>
						</Flex>
					</DialogBody>

					<DialogFooter>
						<Flex
							w='full'
							justify='flex-end'
							gap={3}>
							<DiscardButton
								onClick={onClose}
								isDisabled={result?.isLoading}>
								Cancel
							</DiscardButton>
							<Button
								size='sm'
								type='submit'
								isLoading={result?.isLoading}
								isDisabled={!account || Number(amount || 0) <= 0 || Number(amount || 0) > availableBalance}>
								Save
							</Button>
						</Flex>
					</DialogFooter>
				</form>
			</Dialog>
		</>
	);
};

export default CustomerRefundModal;
