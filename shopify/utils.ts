import { LocalizationDocument } from '@/shopify/graphql';
import shopifyQuery from '@/shopify/shopify-query';

export const getShopifyId = (id: string): number => {
	const shopifyId = Buffer.from(id).toString('base64') as string;
	return shopifyId.includes('/') ? parseInt(shopifyId.split('/').pop()?.split('?')[0] as string) : parseInt(shopifyId);
};

export const parseGid = (id: string): string => {
	return parseInt(id.split('/').pop()?.split('?')[0] as string).toString();
};

export const getVariantOption = (
	variant: Pick<ProductVariant, 'selectedOptions'> | null | undefined,
	name: 'Color' | 'Size'
): string | undefined => variant?.selectedOptions.find((opt) => opt.name === name)?.value ?? undefined;

export const resolveSelectedVariant = (
	product: ShopifyProductQuery['product'] | null | undefined,
	variantIdParam?: string | null
): ProductVariant | undefined => {
	if (!product) return undefined;
	const variants = product.variants.edges.map(({ node }) => node) as ProductVariant[];
	if (variantIdParam) {
		const match = variants.find(({ id }) => parseGid(id) === variantIdParam);
		if (match) return match;
	}
	return (variants.find(({ availableForSale, quantityAvailable }) => availableForSale && quantityAvailable) ??
		variants[0]) as ProductVariant | undefined;
};

export const shopifyGraphqlError = (errors: CustomerUserError[]): string | undefined => {
	if (!errors || !errors.length) return undefined;
	return errors.map((e) => e.message).join('\n');
};

export const cartCookieOptions = {
	path: '/',
	secure: false,
	maxAge: 60 * 60 * 24,
	sameSite: true,
	domain: process.env.NODE_ENV === 'development' ? 'localhost' : 'humaneight.com',
};

export const getLocalization = async (country?: string): Promise<LocalizationQuery['localization']> => {
	const { localization } = await shopifyQuery(LocalizationDocument, {
		variables: { language: 'EN' as LanguageCode },
		revalidate: 3600,
		country: 'US',
	});

	return localization;
};

export const isValidCountry = async (country?: string): Promise<boolean> => {
	if (country === undefined) return true;
	const localization = await getLocalization(country);
	return (
		localization.availableCountries.find(({ isoCode }) => isoCode.toLowerCase() === country?.toLowerCase()) !==
		undefined
	);
};
