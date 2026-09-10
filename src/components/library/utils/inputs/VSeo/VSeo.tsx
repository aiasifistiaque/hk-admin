'use client';

import { FC, useCallback } from 'react';
import {
	Box,
	Button,
	Flex,
	FormControl,
	Grid,
	Image,
	Input,
	NumberInput,
	NumberInputField,
	Select,
	SimpleGrid,
	Switch,
	Tab,
	TabList,
	TabPanel,
	TabPanels,
	Tabs,
	Text,
	Textarea,
} from '@chakra-ui/react';

import { HelperText, Label, UploadModal } from '../../..';
import {
	CARD_BORDER,
	DANGER,
	SUCCESS,
	TEXT_BODY,
	TEXT_MUTED,
	TEXT_STRONG,
	WARNING,
	tone,
} from './constants';
import VTags from '../VTags';
import SerpPreview from './SerpPreview';
import CharCount from './CharCount';
import {
	CHANGE_FREQUENCY_OPTIONS,
	DESCRIPTION_HARD_MAX,
	DESCRIPTION_MAX,
	DESCRIPTION_MIN,
	IMAGE_PREVIEW_OPTIONS,
	OG_TYPE_OPTIONS,
	SCHEMA_TYPE_OPTIONS,
	TITLE_HARD_MAX,
	TITLE_MAX,
	TITLE_MIN,
	TWITTER_CARD_OPTIONS,
} from './constants';

type Props = {
	value: any;
	onChange: any;
	name: string;
	label?: string;
	helper?: string;
	isRequired?: boolean;
	formData?: any;
};

/**
 * The whole SEO sub-document, edited as one field.
 *
 * The generic form passes `value` (the `seo` object) and `onChange`, and every
 * edit here emits the *entire* object back through the standard synthetic
 * event, so nothing about the surrounding form machinery had to change:
 *
 *   onChange({ target: { name: 'seo', value: nextSeoObject } })
 *
 * That is the reason this drops into any model that embeds `seoSchema` — see
 * docs-for-agents/seo-system.md.
 */
const VSeo: FC<Props> = ({ value, onChange, name, label, helper, formData }) => {
	const seo = value && typeof value === 'object' ? value : {};

	const emit = useCallback(
		(next: any) => {
			onChange({ target: { name, value: next } });
		},
		[onChange, name]
	);

	// Set one top-level key of the sub-document.
	const set = useCallback(
		(key: string, fieldValue: any) => emit({ ...seo, [key]: fieldValue }),
		[emit, seo]
	);

	// Set one key inside `robots` / `sitemap` without losing its siblings.
	const setNested = useCallback(
		(group: string, key: string, fieldValue: any) =>
			emit({ ...seo, [group]: { ...(seo[group] || {}), [key]: fieldValue } }),
		[emit, seo]
	);

	// What the frontend will fall back to when a field is left blank. Showing
	// it as placeholder text is the difference between "empty means broken" and
	// "empty means inherit".
	const fallbackTitle = formData?.name || formData?.title || formData?.page || '';
	const fallbackDescription = formData?.shortDescription || formData?.description || '';

	const previewPath = formData?.path || (formData?.slug ? `/${formData.slug}` : '/');

	return (
		<Box w='full'>
			{/* The surrounding accordion already titles this section 'SEO', so the
			    field label would only repeat it. */}
			<Box>
				<SerpPreview
					title={seo.metaTitle || fallbackTitle}
					description={seo.metaDescription || stripHtml(fallbackDescription)}
					path={previewPath}
				/>
			</Box>

			<Tabs
				mt={4}
				size='sm'
				colorScheme='brand'
				variant='soft-rounded'
				isLazy>
				<TabList
					flexWrap='wrap'
					gap={1}>
					{/* The theme's brand scheme resolves to a near-black pill, which
					    leaves the selected label unreadable — hence explicit
					    _selected colours rather than the variant's defaults. */}
					{['Basics', 'Social', 'Indexing', 'Structured data', 'Sitemap'].map(tab => (
						<Tab
							key={tab}
							{...tone(TEXT_MUTED)}
							// Literal colours, not the `brand` scale: only brand.500 is
							// defined for dark mode, so `brand.400` renders as
							// transparent/black — an invisible pill on a black page.
							_selected={{
								bg: '#171717',
								color: 'white',
								_dark: { bg: '#F5F5F5', color: '#111' },
							}}>
							{tab}
						</Tab>
					))}
				</TabList>

				<TabPanels>
					{/* ---------------------------------------------------- Basics */}
					<TabPanel px={0}>
						<Flex
							direction='column'
							gap={5}>
							<Field
								label='Meta title'
								helper='The clickable headline in search results. Put the primary keyword near the front and keep the brand at the end.'>
								<Input
									size='sm'
									px={3}
									maxLength={TITLE_HARD_MAX}
									placeholder={fallbackTitle || 'e.g. Premium Sneakers | HK Lifestyle'}
									value={seo.metaTitle || ''}
									onChange={e => set('metaTitle', e.target.value)}
								/>
								<CharCount
									value={seo.metaTitle}
									min={TITLE_MIN}
									max={TITLE_MAX}
									hardMax={TITLE_HARD_MAX}
								/>
							</Field>

							<Field
								label='Meta description'
								helper='Not a ranking factor, but it decides whether someone clicks. Describe the page and end with a reason to visit.'>
								<Textarea
									size='sm'
									px={3}
									minH='90px'
									maxLength={DESCRIPTION_HARD_MAX}
									placeholder={stripHtml(fallbackDescription) || 'One or two sentences about this page.'}
									value={seo.metaDescription || ''}
									onChange={e => set('metaDescription', e.target.value)}
								/>
								<CharCount
									value={seo.metaDescription}
									min={DESCRIPTION_MIN}
									max={DESCRIPTION_MAX}
									hardMax={DESCRIPTION_HARD_MAX}
								/>
							</Field>

							<SimpleGrid
								columns={{ base: 1, md: 2 }}
								gap={4}>
								<Field
									label='Focus keyword'
									helper='The one phrase this page should rank for. Used for the checks below; never published as a tag.'>
									<Input
										size='sm'
										px={3}
										placeholder='e.g. mens leather sneakers dhaka'
										value={seo.focusKeyword || ''}
										onChange={e => set('focusKeyword', e.target.value)}
									/>
								</Field>

								<Field
									label='Canonical URL'
									helper='Leave empty unless this page duplicates another one. Then paste the full URL of the version Google should keep.'>
									<Input
										size='sm'
										px={3}
										placeholder='https://…'
										value={seo.canonicalUrl || ''}
										onChange={e => set('canonicalUrl', e.target.value)}
									/>
								</Field>
							</SimpleGrid>

							<Box>
								<VTags
									label='Keywords'
									name='keywords'
									value={seo.keywords || []}
									helper='Supporting phrases. Google ignores the keywords meta tag, so these are used for internal search and related-content matching only.'
									lowercase={false}
									onChange={(e: any) => set('keywords', e.target.value)}
								/>
							</Box>

							<SeoChecklist
								seo={seo}
								fallbackTitle={fallbackTitle}
								fallbackDescription={stripHtml(fallbackDescription)}
							/>
						</Flex>
					</TabPanel>

					{/* ---------------------------------------------------- Social */}
					<TabPanel px={0}>
						<Flex
							direction='column'
							gap={5}>
							<Note>
								Leave these empty to reuse the meta title, meta description and the page&apos;s
								main image. Fill them in when the social copy should differ.
							</Note>

							<SimpleGrid
								columns={{ base: 1, md: 2 }}
								gap={4}>
								<Field label='Open Graph title'>
									<Input
										size='sm'
										px={3}
										placeholder={seo.metaTitle || fallbackTitle}
										value={seo.ogTitle || ''}
										onChange={e => set('ogTitle', e.target.value)}
									/>
								</Field>
								<Field label='Open Graph type'>
									<Select
										size='sm'
										value={seo.ogType || ''}
										onChange={e => set('ogType', e.target.value)}>
										{OG_TYPE_OPTIONS.map(option => (
											<option
												key={option.value}
												value={option.value}>
												{option.label}
											</option>
										))}
									</Select>
								</Field>
							</SimpleGrid>

							<Field label='Open Graph description'>
								<Textarea
									size='sm'
									px={3}
									minH='80px'
									placeholder={seo.metaDescription || ''}
									value={seo.ogDescription || ''}
									onChange={e => set('ogDescription', e.target.value)}
								/>
							</Field>

							<ImageField
								label='Social share image'
								helper='1200 × 630 works everywhere. Anything much smaller gets cropped or dropped by Facebook and LinkedIn.'
								value={seo.ogImage}
								onSelect={(url: string) => set('ogImage', url)}
								onClear={() => set('ogImage', '')}
							/>

							<Field
								label='Image alt text'
								helper='Describes the share image for screen readers.'>
								<Input
									size='sm'
									px={3}
									value={seo.ogImageAlt || ''}
									onChange={e => set('ogImageAlt', e.target.value)}
								/>
							</Field>

							<SimpleGrid
								columns={{ base: 1, md: 2 }}
								gap={4}>
								<Field label='Twitter / X card'>
									<Select
										size='sm'
										value={seo.twitterCard || ''}
										onChange={e => set('twitterCard', e.target.value)}>
										{TWITTER_CARD_OPTIONS.map(option => (
											<option
												key={option.value}
												value={option.value}>
												{option.label}
											</option>
										))}
									</Select>
								</Field>
								<Field label='Twitter title'>
									<Input
										size='sm'
										px={3}
										placeholder={seo.ogTitle || seo.metaTitle || fallbackTitle}
										value={seo.twitterTitle || ''}
										onChange={e => set('twitterTitle', e.target.value)}
									/>
								</Field>
							</SimpleGrid>

							<Field label='Twitter description'>
								<Textarea
									size='sm'
									px={3}
									minH='70px'
									placeholder={seo.ogDescription || seo.metaDescription || ''}
									value={seo.twitterDescription || ''}
									onChange={e => set('twitterDescription', e.target.value)}
								/>
							</Field>

							<ImageField
								label='Twitter image'
								helper='Optional. Falls back to the social share image.'
								value={seo.twitterImage}
								onSelect={(url: string) => set('twitterImage', url)}
								onClear={() => set('twitterImage', '')}
							/>
						</Flex>
					</TabPanel>

					{/* --------------------------------------------------- Indexing */}
					<TabPanel px={0}>
						<Flex
							direction='column'
							gap={5}>
							<Note>
								These become the robots meta tag. The defaults are what you want for a page
								you are trying to rank — only change them deliberately.
							</Note>

							<SwitchField
								label='Allow indexing'
								helper='Off adds noindex: the page stays reachable but disappears from search results.'
								isChecked={seo.robots?.index !== false}
								onChange={(checked: boolean) => setNested('robots', 'index', checked)}
							/>
							<SwitchField
								label='Follow links'
								helper='Off adds nofollow: crawlers will not pass authority through links on this page.'
								isChecked={seo.robots?.follow !== false}
								onChange={(checked: boolean) => setNested('robots', 'follow', checked)}
							/>
							<SwitchField
								label='Prevent archiving'
								helper='Adds noarchive. Stops Google offering a cached copy.'
								isChecked={seo.robots?.noArchive === true}
								onChange={(checked: boolean) => setNested('robots', 'noArchive', checked)}
							/>
							<SwitchField
								label='Prevent image indexing'
								helper='Adds noimageindex. Keeps this page&apos;s images out of Google Images.'
								isChecked={seo.robots?.noImageIndex === true}
								onChange={(checked: boolean) => setNested('robots', 'noImageIndex', checked)}
							/>

							<SimpleGrid
								columns={{ base: 1, md: 2 }}
								gap={4}>
								<Field
									label='Max snippet length'
									helper='-1 lets Google choose. 0 suppresses the snippet entirely.'>
									<NumberInput
										size='sm'
										value={seo.robots?.maxSnippet ?? -1}
										min={-1}
										onChange={(_, valueAsNumber) =>
											setNested('robots', 'maxSnippet', isNaN(valueAsNumber) ? -1 : valueAsNumber)
										}>
										<NumberInputField px={3} />
									</NumberInput>
								</Field>
								<Field label='Max image preview'>
									<Select
										size='sm'
										value={seo.robots?.maxImagePreview || 'large'}
										onChange={e => setNested('robots', 'maxImagePreview', e.target.value)}>
										{IMAGE_PREVIEW_OPTIONS.map(option => (
											<option
												key={option.value}
												value={option.value}>
												{option.label}
											</option>
										))}
									</Select>
								</Field>
							</SimpleGrid>
						</Flex>
					</TabPanel>

					{/* -------------------------------------------- Structured data */}
					<TabPanel px={0}>
						<Flex
							direction='column'
							gap={5}>
							<Note>
								Structured data is what earns rich results — star ratings, prices, FAQ
								accordions, breadcrumbs. The frontend builds it from this page&apos;s own
								content; you only need to touch this to override the choice.
							</Note>

							<Field label='Schema type'>
								<Select
									size='sm'
									value={seo.schemaType || 'auto'}
									onChange={e => set('schemaType', e.target.value)}>
									{SCHEMA_TYPE_OPTIONS.map(option => (
										<option
											key={option.value}
											value={option.value}>
											{option.label}
										</option>
									))}
								</Select>
							</Field>

							<Field
								label='Custom JSON-LD'
								helper='Merged over the generated schema, so anything you set here wins. Must be a valid JSON object. Invalid JSON is ignored by the frontend rather than breaking the page.'>
								<Textarea
									size='sm'
									px={3}
									minH='180px'
									fontFamily='mono'
									fontSize='12px'
									placeholder={'{\n  "@type": "Product",\n  "brand": "HK Lifestyle"\n}'}
									value={seo.schemaJson || ''}
									onChange={e => set('schemaJson', e.target.value)}
								/>
								<JsonStatus value={seo.schemaJson} />
							</Field>

							<Field
								label='Breadcrumb label'
								helper='Overrides how this page is named in the breadcrumb trail. Useful when the page title is long.'>
								<Input
									size='sm'
									px={3}
									placeholder={fallbackTitle}
									value={seo.breadcrumbTitle || ''}
									onChange={e => set('breadcrumbTitle', e.target.value)}
								/>
							</Field>
						</Flex>
					</TabPanel>

					{/* ---------------------------------------------------- Sitemap */}
					<TabPanel px={0}>
						<Flex
							direction='column'
							gap={5}>
							<SwitchField
								label='Include in sitemap.xml'
								helper='Turning this off only removes the URL from the sitemap. To keep it out of search results, switch off indexing instead.'
								isChecked={seo.sitemap?.include !== false}
								onChange={(checked: boolean) => setNested('sitemap', 'include', checked)}
							/>

							<SimpleGrid
								columns={{ base: 1, md: 2 }}
								gap={4}>
								<Field
									label='Priority'
									helper='0 to 1, relative to your own pages. A hint only — crawlers weight it lightly.'>
									<NumberInput
										size='sm'
										min={0}
										max={1}
										step={0.1}
										value={seo.sitemap?.priority ?? 0.7}
										onChange={(_, valueAsNumber) =>
											setNested('sitemap', 'priority', isNaN(valueAsNumber) ? 0.7 : valueAsNumber)
										}>
										<NumberInputField px={3} />
									</NumberInput>
								</Field>

								<Field
									label='Change frequency'
									helper='How often the content actually changes. Claiming "always" for a static page is ignored.'>
									<Select
										size='sm'
										value={seo.sitemap?.changeFrequency || 'weekly'}
										onChange={e => setNested('sitemap', 'changeFrequency', e.target.value)}>
										{CHANGE_FREQUENCY_OPTIONS.map(option => (
											<option
												key={option.value}
												value={option.value}>
												{option.label}
											</option>
										))}
									</Select>
								</Field>
							</SimpleGrid>
						</Flex>
					</TabPanel>
				</TabPanels>
			</Tabs>

			{helper && <Note>{helper}</Note>}
		</Box>
	);
};

/* ------------------------------------------------------------------ helpers */

const stripHtml = (value?: string): string =>
	typeof value === 'string' ? value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';

/**
 * Chakra's FormLabel and FormHelperText read styles from a FormControl
 * context and throw without one, so every labelled block here is wrapped.
 */
const Field: FC<{ label: string; helper?: string; children: React.ReactNode }> = ({
	label,
	helper,
	children,
}) => (
	<FormControl>
		<Label>{label}</Label>
		<Box mt={2}>{children}</Box>
		{helper && <HelperText>{helper}</HelperText>}
	</FormControl>
);

/** Explanatory copy that belongs to a whole tab, not to one input. */
const Note: FC<{ children: React.ReactNode }> = ({ children }) => (
	<Text
		fontSize='13px'
		fontStyle='italic'
		{...tone(TEXT_MUTED)}>
		{children}
	</Text>
);

const SwitchField: FC<{
	label: string;
	helper?: string;
	isChecked: boolean;
	onChange: any;
}> = ({ label, helper, isChecked, onChange }) => (
	<FormControl>
		<Flex
			align='center'
			gap={3}>
			<Switch
				colorScheme='brand'
				isChecked={isChecked}
				onChange={e => onChange(e.target.checked)}
			/>
			<Label>{label}</Label>
		</Flex>
		{helper && <HelperText>{helper}</HelperText>}
	</FormControl>
);

const ImageField: FC<{
	label: string;
	helper?: string;
	value?: string;
	onSelect: any;
	onClear: any;
}> = ({ label, helper, value, onSelect, onClear }) => (
	<FormControl>
		<Label>{label}</Label>
		<Flex
			mt={2}
			gap={4}
			align='flex-start'>
			<Box
				position='relative'
				w='200px'
				h='110px'
				borderWidth='1px'
				borderColor='gray.200'
				_dark={{ borderColor: 'whiteAlpha.300' }}
				borderRadius='md'
				overflow='hidden'>
				<UploadModal
					type={value ? 'edit' : 'add'}
					handleImage={onSelect}
					multiple={true}
					fileType='image'
				/>
				{value && (
					<Image
						alt={label}
						h='100%'
						w='100%'
						objectFit='cover'
						src={value}
					/>
				)}
			</Box>
			{value && (
				<Button
					size='xs'
					variant='outline'
					onClick={onClear}>
					Remove
				</Button>
			)}
		</Flex>
		{helper && <HelperText>{helper}</HelperText>}
	</FormControl>
);

const JsonStatus: FC<{ value?: string }> = ({ value }) => {
	if (!value || !value.trim()) return null;
	let ok = true;
	try {
		const parsed = JSON.parse(value);
		ok = !!parsed && typeof parsed === 'object';
	} catch {
		ok = false;
	}
	return (
		<Text
			mt={1}
			fontSize='11px'
			{...tone(ok ? SUCCESS : DANGER)}>
			{ok ? 'Valid JSON' : 'Not valid JSON — this block will be ignored'}
		</Text>
	);
};

/**
 * The handful of checks that actually move the needle, shown inline so the
 * admin does not have to remember them.
 */
const SeoChecklist: FC<{ seo: any; fallbackTitle: string; fallbackDescription: string }> = ({
	seo,
	fallbackTitle,
	fallbackDescription,
}) => {
	const title = (seo.metaTitle || fallbackTitle || '').toLowerCase();
	const description = (seo.metaDescription || fallbackDescription || '').toLowerCase();
	const keyword = (seo.focusKeyword || '').trim().toLowerCase();

	const checks = [
		{
			label: 'Meta title is set',
			pass: !!(seo.metaTitle || fallbackTitle),
		},
		{
			label: `Meta title is ${TITLE_MIN}–${TITLE_MAX} characters`,
			pass: title.length >= TITLE_MIN && title.length <= TITLE_MAX,
		},
		{
			label: 'Meta description is set',
			pass: !!(seo.metaDescription || fallbackDescription),
		},
		{
			label: `Meta description is ${DESCRIPTION_MIN}–${DESCRIPTION_MAX} characters`,
			pass: description.length >= DESCRIPTION_MIN && description.length <= DESCRIPTION_MAX,
		},
		{
			label: 'Focus keyword is set',
			pass: !!keyword,
		},
		{
			label: 'Focus keyword appears in the title',
			pass: !!keyword && title.includes(keyword),
		},
		{
			label: 'Focus keyword appears in the description',
			pass: !!keyword && description.includes(keyword),
		},
		{
			label: 'Social share image is set',
			pass: !!seo.ogImage,
		},
	];

	const passed = checks.filter(check => check.pass).length;

	return (
		<Box
			borderWidth='1px'
			borderColor='gray.200'
			_dark={{ borderColor: 'whiteAlpha.300' }}
			borderRadius='lg'
			p={4}>
			<Flex
				justify='space-between'
				align='center'
				mb={3}>
				<Text
					fontSize='12px'
					fontWeight='600'
					{...tone(TEXT_STRONG)}>
					SEO checks
				</Text>
				<Text
					fontSize='12px'
					fontWeight='600'
					{...tone(passed === checks.length ? SUCCESS : WARNING)}>
					{passed} / {checks.length}
				</Text>
			</Flex>
			<Grid gap={1}>
				{checks.map(check => (
					<Flex
						key={check.label}
						align='center'
						gap={2}>
						<Box
							w='14px'
							h='14px'
							borderRadius='full'
							flexShrink={0}
							// Literal hex, not a token: this admin's theme resolves
							// grey scale tokens to near-black or worse in most modes.
							bg={check.pass ? SUCCESS.dark : '#D9DDE3'}
							_dark={{ bg: check.pass ? SUCCESS.dark : '#4A5568' }}
						/>
						<Text
							fontSize='12px'
							{...tone(check.pass ? TEXT_STRONG : TEXT_MUTED)}>
							{check.label}
						</Text>
					</Flex>
				))}
			</Grid>
		</Box>
	);
};

export default VSeo;
