'use client';

import { FC, ReactNode, useEffect, useState } from 'react';
import { Box, Button, Flex, Grid, Text } from '@chakra-ui/react';
import { Pencil, Search } from 'lucide-react';
import { Dialog, DialogBody, DialogCloseButton, DialogFooter, DialogHeader, DiscardButton } from '@/components/library';
import { styles } from '@/components/library/config';
import { useUpdateByIdMutation } from '@/components/library/store';
import { VSeo } from '@/components/library/utils/inputs';
import SerpPreview from '@/components/library/utils/inputs/VSeo/SerpPreview';
import SocialPreview from '@/components/library/utils/inputs/VSeo/SocialPreview';
import { toaster } from '@/components/ui/toaster';

const plain = (html: any) =>
	String(html || '')
		.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

const cleanSeo = (seo: any) => {
	const { _id: _ignored, ...rest } = seo && typeof seo === 'object' ? seo : ({} as any);
	return rest as Record<string, any>;
};

const Fact: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
	<Box minW={0}>
		<Text
			fontSize='xs'
			color='fg.muted'
			mb={0.5}>
			{label}
		</Text>
		<Text
			fontSize='sm'
			wordBreak='break-word'>
			{children || '--'}
		</Text>
	</Box>
);

type Props = {
	/** The product document (route `items`). */
	doc: any;
	/** Called after the SEO was saved, so the page reloads the product. */
	onSaved?: () => void;
};

/** The SEO tab of a product: how it looks on Google and when shared, with Edit SEO opening only the SEO fields in a drawer. */
const ProductSeo: FC<Props> = ({ doc, onSaved }) => {
	const [update, { isLoading }] = useUpdateByIdMutation();
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState<Record<string, any>>({});
	const [host, setHost] = useState('');
	useEffect(() => setHost(window.location.host), []);

	const seo = cleanSeo(doc?.seo);
	const fallbackTitle = String(doc?.name || '').trim();
	const fallbackDescription = plain(doc?.shortDescription) || plain(doc?.description).slice(0, 160);
	const title = seo.metaTitle || fallbackTitle;
	const description = seo.metaDescription || fallbackDescription;
	const path = doc?.slug ? `/products/${doc.slug}` : '';
	const image = seo.ogImage || (Array.isArray(doc?.images) ? doc.images.flat?.(2)?.find((x: any) => typeof x === 'string') : undefined);

	const openEditor = () => {
		setDraft(seo);
		setOpen(true);
	};

	const save = async () => {
		const res: any = await update({ path: 'items', id: doc._id, body: { seo: draft } });
		if (res?.error) return toaster.create({ title: 'Not saved', description: res.error?.data?.message || 'Try again.', type: 'error' });
		toaster.create({ title: 'SEO saved', type: 'success' });
		setOpen(false);
		onSaved?.();
	};

	return (
		<Flex
			direction='column'
			gap={6}
			pt={4}>
			<Flex
				align='center'
				justify='space-between'
				gap={3}
				wrap='wrap'>
				<Text
					fontSize='sm'
					color='fg.muted'>
					Search and sharing details for this product. Empty fields fall back to the product name and description.
				</Text>
				<Button
					size='sm'
					variant='outline'
					onClick={openEditor}>
					<Pencil size={15} /> Edit SEO
				</Button>
			</Flex>

			<Grid
				templateColumns={{ base: '1fr', lg: 'repeat(2, 1fr)' }}
				gap={5}
				alignItems='start'>
				<SerpPreview
					title={title}
					description={description}
					path={path}
				/>
				<SocialPreview
					host={host}
					title={seo.ogTitle || title}
					description={seo.ogDescription || description}
					image={image}
				/>
			</Grid>

			<Grid
				templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }}
				gap={5}>
				<Fact label='Meta title'>{seo.metaTitle}</Fact>
				<Fact label='Focus keyword'>{seo.focusKeyword}</Fact>
				<Fact label='Canonical URL'>{seo.canonicalUrl}</Fact>
				<Fact label='Open Graph type'>{seo.ogType}</Fact>
				<Fact label='Twitter card'>{seo.twitterCard}</Fact>
				<Fact label='Schema type'>{seo.schemaType}</Fact>
			</Grid>

			<Dialog
				isOpen={open}
				onClose={() => setOpen(false)}>
				<DialogHeader
					divider
					icon={
						<Search
							size={17}
							strokeWidth={1.75}
						/>
					}
					description={doc?.name}>
					Edit SEO
				</DialogHeader>
				<DialogCloseButton top={{ base: 4, md: 5 }} />
				<DialogBody pt={4}>
					<VSeo
						name='seo'
						value={draft}
						onChange={(e: any) => setDraft(e?.target?.value || {})}
						formData={{ name: doc?.name, shortDescription: doc?.shortDescription, description: doc?.description, slug: doc?.slug }}
					/>
				</DialogBody>
				<DialogFooter>
					<DiscardButton
						onClick={() => setOpen(false)}
						disabled={isLoading}>
						Discard
					</DiscardButton>
					<Button
						{...(styles.MODAL_BUTTON as any)}
						loading={isLoading}
						onClick={save}>
						Save SEO
					</Button>
				</DialogFooter>
			</Dialog>
		</Flex>
	);
};

export default ProductSeo;
