'use client';

import { FC } from 'react';
import { Button, Flex, Menu, Text } from '@chakra-ui/react';
import { ArrowDownLeft, ArrowUpRight, Plus, ShoppingCart, Truck, UserPlus, Wallet, Receipt } from 'lucide-react';
import CustomMenuItem, { MenuItemStyle } from './CustomMenuItem';
import MenuContainer from './MenuContainer';
import { APP_NAME } from '../config/lib/constants/panel';

/**
 * The header of the HK books (docs/accounting-panel PLAN_V2 HK-18): the company's name and DiziCashier's **+ Add New**
 * menu; every entry opens its page (Receive / Give Payment are pages, HK-19).
 */
const ADD_NEW: { label: string; href: string; icon: any }[] = [
	{ label: 'Make Sale', href: '/sales/new', icon: Receipt },
	{ label: 'Create Customer', href: '/customers/new', icon: UserPlus },
	{ label: 'Make Purchase', href: '/purchases/new', icon: ShoppingCart },
	{ label: 'Create Supplier', href: '/suppliers/new', icon: Truck },
	{ label: 'Receive Payment', href: '/customerpayments/new', icon: ArrowDownLeft },
	{ label: 'Give Payment', href: '/supplierpayments/new', icon: ArrowUpRight },
	{ label: 'Pay Expense', href: '/expenses/new', icon: Wallet },
];

export const companyId = (id?: string) => (id ? String(id).slice(-6).toUpperCase() : '');

export const CompanyName: FC = () => {
	// HK is one company: its name, not a tenant's company id.
	const name = APP_NAME;
	return (
		<Text
			fontSize='13px'
			color='fg'
			fontWeight='600'
			whiteSpace='nowrap'
			display={{ base: 'none', lg: 'block' }}
			title='Your company'>
			{name}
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
