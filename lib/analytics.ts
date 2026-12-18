'use client';

import { parseGid, getVariantOption } from '@/shopify/utils';

export const ANALYTICS_CONSENT_EVENT = 'cookie-consent';

export type GA4Item = {
	item_id: string;
	item_name: string;
	item_variant?: string;
	item_color?: string;
	item_size?: string;
	item_category?: string;
	price: number;
	quantity: number;
};

type CartMerchandise = {
	id: string;
	title?: string | null;
	price?: { amount: string; currencyCode: string } | null;
	selectedOptions?: Array<{ name: string; value: string }> | null;
	product?: { title?: string | null; handle?: string | null } | null;
};

const getDataLayer = (): unknown[] | null => {
	if (typeof window === 'undefined') return null;
	const w = window as typeof window & { dataLayer?: unknown[] };
	w.dataLayer = w.dataLayer || [];
	return w.dataLayer;
};

// Matches the gtag() stub used by @next/third-parties: commands are queued on
// window.dataLayer and processed once gtag.js has loaded.
function gtag(..._args: unknown[]): void {
	const dataLayer = getDataLayer();
	if (!dataLayer) return;
	// eslint-disable-next-line prefer-rest-params
	dataLayer.push(arguments);
}

const MAX_FLUSH_ATTEMPTS = 300;
let pending: Array<{ event: string; params: Record<string, unknown> }> = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushAttempts = 0;

const hasGtagConfig = (dataLayer: unknown[]): boolean =>
	dataLayer.some(
		(entry) =>
			!!entry &&
			typeof entry === 'object' &&
			(entry as Record<number, unknown>)[0] === 'config'
	);

const flushPending = () => {
	flushTimer = null;
	const dataLayer = getDataLayer();
	if (!dataLayer || !hasAnalyticsConsent()) {
		pending = [];
		return;
	}

	// Wait until GoogleAnalytics has queued its `config` command, otherwise
	// events queued before it may be dropped by gtag.js as untargeted.
	if (!hasGtagConfig(dataLayer)) {
		if (pending.length && flushAttempts < MAX_FLUSH_ATTEMPTS) {
			flushAttempts++;
			flushTimer = setTimeout(flushPending, 100);
		} else {
			pending = [];
		}
		return;
	}

	const queue = pending;
	pending = [];
	flushAttempts = 0;
	for (const { event, params } of queue) {
		gtag('event', event, params);
	}
};

export const hasAnalyticsConsent = (): boolean => {
	if (typeof window === 'undefined') return false;
	try {
		const consent = window.localStorage.getItem('cookie_consent') ?? '';
		return consent.split(',').includes('performance');
	} catch {
		return false;
	}
};

export const trackEvent = (event: string, params: Record<string, unknown> = {}): void => {
	if (typeof window === 'undefined') return;
	if (!hasAnalyticsConsent()) return;
	pending.push({ event, params });
	if (flushTimer === null) flushPending();
};

const variantLabel = (color?: string, size?: string): string | undefined =>
	[color, size].filter(Boolean).join(' / ') || undefined;

export const toGAItem = (
	product: ProductByIdQuery['product'] | null | undefined,
	variant: ProductVariant | null | undefined,
	quantity = 1
): GA4Item | null => {
	if (!product || !variant) return null;

	const color = getVariantOption(variant, 'Color');
	const size = getVariantOption(variant, 'Size');
	const label = variantLabel(color, size);

	return {
		item_id: parseGid(variant.id),
		item_name: product.title,
		...(label ? { item_variant: label } : {}),
		...(color ? { item_color: color } : {}),
		...(size ? { item_size: size } : {}),
		...(product.collection?.titlePlural ? { item_category: product.collection.titlePlural } : {}),
		price: Number(variant.price.amount),
		quantity,
	};
};

export const toGAItemFromCart = (merchandise: CartMerchandise, quantity: number): GA4Item | null => {
	if (!merchandise?.id || !merchandise.price) return null;

	const options = merchandise.selectedOptions ?? [];
	const color = options.find((opt) => opt.name === 'Color')?.value;
	const size = options.find((opt) => opt.name === 'Size')?.value;
	const label = variantLabel(color, size);

	return {
		item_id: parseGid(merchandise.id),
		item_name: merchandise.product?.title ?? merchandise.title ?? '',
		...(label ? { item_variant: label } : {}),
		...(color ? { item_color: color } : {}),
		...(size ? { item_size: size } : {}),
		price: Number(merchandise.price.amount),
		quantity,
	};
};

export const trackViewItem = (
	product: ProductByIdQuery['product'] | null | undefined,
	variant: ProductVariant | null | undefined
): void => {
	const item = toGAItem(product, variant);
	if (!item || !variant) return;

	trackEvent('view_item', {
		currency: variant.price.currencyCode,
		value: item.price * item.quantity,
		items: [item],
	});
};

export const trackSelectVariant = (
	event: 'select_color' | 'select_size',
	product: ProductByIdQuery['product'] | null | undefined,
	variant: ProductVariant | null | undefined
): void => {
	const item = toGAItem(product, variant);
	if (!item || !product || !variant) return;

	const color = getVariantOption(variant, 'Color');
	const size = getVariantOption(variant, 'Size');

	trackEvent(event, {
		product_handle: product.shopifyProduct?.handle,
		product_title: product.title,
		item_id: item.item_id,
		...(color ? { color } : {}),
		...(size ? { size } : {}),
		price: item.price,
		currency: variant.price.currencyCode,
	});
};

export const trackAddToCart = (item: GA4Item | null | undefined, currency: string): void => {
	if (!item) return;

	trackEvent('add_to_cart', {
		currency,
		value: item.price * item.quantity,
		items: [item],
	});
};

export const trackBeginCheckout = (
	items: GA4Item[],
	currency: string,
	value: number
): void => {
	if (!items.length) return;

	trackEvent('begin_checkout', {
		currency,
		value,
		items,
	});
};

export type { CartMerchandise };
