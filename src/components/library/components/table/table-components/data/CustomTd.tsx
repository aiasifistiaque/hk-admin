import { FC, Fragment } from 'react';
import { Td, Image, Text, Heading, Center, Link } from '@chakra-ui/react';
import { ExternalLinkIcon } from '@chakra-ui/icons';

import { useIsMobile, Column, PLACEHOLDER_IMAGE, TableDataProps } from '../../../..';
import { tdCss, imageBoxCss, imageCss } from './CustomTd.styles';

const CustomTd: FC<TableDataProps> = ({ children, src, type, heading, editable, ...props }) => {
	const isMobile = useIsMobile();
	const text = children;
	const Container = isMobile ? Column : Td;

	const TextContainer = isMobile
		? editable
			? Fragment
			: type === 'tag'
			? Fragment
			: Text
		: Fragment;

	if (type === 'selectMenu') return <Container {...tdCss(type, heading)}>{children}</Container>;

	const External = ({ children: linkChildren }: any) => {
		if (text && (type === 'external-link' || type === 'file')) {
			return (
				<Link
					isExternal
					href={text}>
					{type === 'file' ? <b>Go to file</b> : linkChildren} <ExternalLinkIcon mx='4px' />
				</Link>
			);
		}
		return <>{linkChildren}</>;
	};

	return (
		<Container
			{...tdCss(type, heading)}
			{...props}>
			{type === 'image-text' && (
				<Center {...imageBoxCss}>
					<Image
						src={src || PLACEHOLDER_IMAGE}
						{...imageCss}
					/>
				</Center>
			)}

			{isMobile && heading && <Heading size='xs'>{heading}</Heading>}
			<External>
				<TextContainer>{text || <i>--</i>}</TextContainer>
			</External>
		</Container>
	);
};

export default CustomTd;
