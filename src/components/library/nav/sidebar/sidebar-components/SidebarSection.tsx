'use client';

import { FC, ReactNode } from 'react';
import { Box, Collapse, Flex, Skeleton, Text } from '@chakra-ui/react';
import { ChevronDown } from 'lucide-react';

type SidebarSectionProps = {
	title: string;
	isOpen: boolean;
	onToggle: () => void;
	isLoading?: boolean;
	/** Dims the chevron when the section is collapsed but holds the active page. */
	hasActive?: boolean;
	children: ReactNode;
};

/**
 * A collapsible group of sidebar links, ported from ags-admin (itself ported
 * from akashbari-admin). Sections are open by default — collapsing is
 * opt-in, so nothing a user relies on disappears on first load.
 *
 * Colours follow SidebarHeading: explicit light values with a `_dark`
 * override.
 */
const SidebarSection: FC<SidebarSectionProps> = ({
	title,
	isOpen,
	onToggle,
	isLoading = false,
	hasActive = false,
	children,
}) => (
	<Box>
		<Skeleton isLoaded={!isLoading} pr={2} mt={4} h='20px' borderRadius='90px'>
			<Flex
				as='button'
				type='button'
				onClick={onToggle}
				aria-expanded={isOpen}
				w='full'
				align='center'
				justify='space-between'
				gap={2}
				pr={2}
				py={2}
				cursor='pointer'
				borderRadius='md'
				role='group'>
				<Text
					color='sidebar.bodyText.headingLight'
					_dark={{ color: 'sidebar.bodyText.headingDark' }}
					fontSize={{ base: 'md', md: '2xs' }}
					fontWeight='700'
					textTransform='uppercase'
					noOfLines={1}
					textAlign='left'>
					{title}
				</Text>

				<Flex align='center' gap={1.5} flexShrink={0}>
					{!isOpen && hasActive ? (
						<Box w='5px' h='5px' borderRadius='full' bg='brand.500' />
					) : null}

					<Box
						as={ChevronDown}
						boxSize='13px'
						color='sidebar.bodyText.headingLight'
						_dark={{ color: 'sidebar.bodyText.headingDark' }}
						transform={isOpen ? 'rotate(0deg)' : 'rotate(-90deg)'}
						transition='transform .18s ease'
					/>
				</Flex>
			</Flex>
		</Skeleton>

		<Collapse in={isOpen} animateOpacity>
			<Box pt={2}>{children}</Box>
		</Collapse>
	</Box>
);

export default SidebarSection;
