'use client';

import { FC } from 'react';
import { Button, Flex, Menu, Text } from '@chakra-ui/react';
import { ArrowDownLeft, ArrowUpRight, Plus, ShoppingCart, Truck, UserPlus, Wallet, Receipt } from 'lucide-react';
import CustomMenuItem, { MenuItemStyle } from './CustomMenuItem';
import MenuContainer from './MenuContainer';
import { useWorkspace } from '../tenant/useWorkspace';

/**
 * Mint Accounting's header (backend docs/accounting inventory § Shell): the company it works in as DiziCashier shows
 * it — `(ID: 015779) Mint` — and DiziCashier's **+ Add New** menu. The ID is the project's own short code (the last six
 * of its id), the same on every visit. Receive / Give Payment open the payment form until their popups (AC-10).
 */
const ADD_NEW: { label: string; href: string; icon: any }[] = [
	{ label: 'Make Sale', href: '/sales/new', icon: Receipt },
	{ label: 'Create Customer', href: '/customers/new', icon: UserPlus },
	{ label: 'Make Purchase', href: '/purchases/new', icon: ShoppingCart },
	{ label: 'Create Supplier', href: '/suppliers/new', icon: Truck },
	{ label: 'Receive Payment', href: '/trader-payments/new', icon: ArrowDownLeft },
	{ label: 'Give Payment', href: '/trader-payments/new', icon: ArrowUpRight },
	{ label: 'Pay Expense', href: '/expenses/new', icon: Wallet },
];

export const companyId = (id?: string) => (id ? String(id).slice(-6).toUpperCase() : '');

export const CompanyName: FC = () => {
	const { project } = useWorkspace();
	if (!project) return null;
	return (
		<Text
			fontSize='13px'
			color='fg.muted'
			whiteSpace='nowrap'
			display={{ base: 'none', lg: 'block' }}
			title='Your company'>
			(ID: {companyId((project as any)._id)}) <Text as='span' color='fg' fontWeight='600'>{project.name}</Text>
		</Text>
	);
};

export const AddNewMenu: FC = () => (
	<Menu.Root positioning={{ placement: 'bottom-end', gutter: 8 }}>
		<Menu.Trigger asChild>
			<Button
				size='xs'
				px={2.5}
				gap={1}
				aria-label='Add new'>
				<Plus size={14} />
				<Flex display={{ base: 'none', md: 'flex' }}>Add New</Flex>
			</Button>
		</Menu.Trigger>
		<MenuContainer p='6px'>
			<MenuItemStyle compact>
				{ADD_NEW.map(({ label, href, icon: I }) => (
					<CustomMenuItem
						key={label}
						value={label}
						href={href}
						icon={<I size={15} strokeWidth={1.75} />}>
						{label}
					</CustomMenuItem>
				))}
			</MenuItemStyle>
		</MenuContainer>
	</Menu.Root>
);
