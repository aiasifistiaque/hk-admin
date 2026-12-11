import { FC, useState } from 'react';
import { Flex, Text } from '@chakra-ui/react';
import { MintMark } from '../../../ui/AuthFrame';
import { CAPS } from '@/theme/tones';
import { useGetSelfQuery } from '../../../store/services/authApi';
import { useGetSiteConfigQuery } from '../../../store/services/tenantApi';
import { useGetAllQuery } from '../../../store/services/commonApi';
import { IS_ACCOUNTING_PANEL, IS_COMMERCE_PANEL, commerceProject } from '../../../config/lib/constants/panel';

const isUrl = (v?: string) => typeof v === 'string' && /^(https?:)?\/\//.test(v);

/**
 * The commerce panel's / panel app's brand: the signed-in login's project — its
 * name, and its logo (Site settings logo, else the favicon, else the project's
 * icon). A store login works in one project, so it shows that brand, not Mint's
 * or the organization's. Site settings only exist on website and store projects.
 */
const useProjectBrand = () => {
	const { data: self } = useGetSelfQuery({}, { skip: !IS_COMMERCE_PANEL });
	const projects: any[] = self?.projects || [];
	const project = projects.find(p => p?.publicSlug === commerceProject()) || projects[0] || null;
	const hasSite = project?.type === 'ecommerce' || project?.type === 'website';
	const { data: site } = useGetSiteConfigQuery(undefined, { skip: !IS_COMMERCE_PANEL || !hasSite });
	const identity: any = (site as any)?.identity || (site as any)?.doc?.identity || {};
	const logo = [identity.logo, identity.favicon, project?.icon].find(isUrl) || '';
	const name = project?.name || identity.siteName || '';
	return { name, logo, color: project?.color || '' };
};

/** The brand's logo, or its first letter on a small tile when it has none (or the image fails). */
const BrandMark: FC<{ name: string; logo: string; color: string; size: number }> = ({ name, logo, color, size }) => {
	const [broken, setBroken] = useState('');
	if (logo && broken !== logo)
		return (
			<img
				src={logo}
				alt=''
				width={size}
				height={size}
				onError={() => setBroken(logo)}
				style={{ width: size, height: size, objectFit: 'contain', borderRadius: 5, flexShrink: 0 }}
			/>
		);
	return (
		<Flex
			w={`${size}px`}
			h={`${size}px`}
			flexShrink={0}
			align='center'
			justify='center'
			borderRadius='5px'
			bg={color || 'fg'}
			color='bg'
			fontSize={`${Math.round(size * 0.55)}px`}
			fontWeight='600'
			lineHeight={1}>
			{(name.trim()[0] || '·').toUpperCase()}
		</Flex>
	);
};

/**
 * The top of the sidebar and the phone drawer, like the website's header: the
 * MINT mark and the organization's name in small spaced capitals — or, in the
 * commerce panel and the panel app, the signed-in project's own logo and name.
 */
const DEFAULT_COMPANY = 'HK Lifestyle';

/** HK accounting panel: the company name and logo from Settings → Company (name only when no logo). */
const AccountingBrand: FC = () => {
	const { data } = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const company: any = (data?.doc as any[])?.[0]?.company || {};
	const name = String(company.name || '').trim() || DEFAULT_COMPANY;
	const logo = String(company.logo || '').trim();
	const [broken, setBroken] = useState('');
	const showLogo = !!logo && broken !== logo;
	return (
		<Flex
			align='center'
			gap={2.5}
			minW={0}>
			{showLogo ? (
				<img
					src={logo}
					alt={name}
					onError={() => setBroken(logo)}
					style={{ height: 28, maxWidth: 160, objectFit: 'contain', flexShrink: 0 }}
				/>
			) : (
				<Text
					as='span'
					{...CAPS}
					fontSize='12.5px !important'
					color='sidebar.headerText.light !important'
					_dark={{ color: 'sidebar.headerText.dark !important' }}
					truncate>
					{name}
				</Text>
			)}
		</Flex>
	);
};

const SidebarBrand: FC<{ title?: string }> = ({ title }) => {
	if (IS_ACCOUNTING_PANEL) return <AccountingBrand />;
	return <DefaultBrand title={title} />;
};

const DefaultBrand: FC<{ title?: string }> = ({ title }) => {
	const brand = useProjectBrand();
	const own = IS_COMMERCE_PANEL && !!brand.name;
	return (
		<Flex
			align='center'
			gap={2.5}
			minW={0}>
			{own ? (
				<BrandMark
					name={brand.name}
					logo={brand.logo}
					color={brand.color}
					size={22}
				/>
			) : IS_COMMERCE_PANEL ? null : (
				<MintMark size={22} />
			)}
			<Text
				as='span'
				{...CAPS}
				fontSize='12.5px !important'
				color='sidebar.headerText.light !important'
				_dark={{ color: 'sidebar.headerText.dark !important' }}
				truncate>
				{own ? brand.name : IS_COMMERCE_PANEL ? '' : title}
			</Text>
		</Flex>
	);
};

export default SidebarBrand;
