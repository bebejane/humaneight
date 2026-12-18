'use client';

import { useEffect, useRef } from 'react';
import useQueryString from '@/lib/hooks/useQueryString';
import { resolveSelectedVariant } from '@/shopify/utils';
import {
	ANALYTICS_CONSENT_EVENT,
	hasAnalyticsConsent,
	trackViewItem,
} from '@/lib/analytics';

export type Props = {
	product: NonNullable<ProductByIdQuery['product']>;
	shopifyProduct: NonNullable<ShopifyProductQuery['product']>;
};

export default function ProductViewTracker({ product, shopifyProduct }: Props) {
	const { searchParams } = useQueryString();
	const variant = resolveSelectedVariant(shopifyProduct, searchParams.get('variant'));
	const trackedRef = useRef(false);

	useEffect(() => {
		if (!variant) return;

		const fire = () => {
			if (trackedRef.current || !hasAnalyticsConsent()) return;
			trackedRef.current = true;
			trackViewItem(product, variant);
		};

		fire();
		window.addEventListener(ANALYTICS_CONSENT_EVENT, fire);
		return () => window.removeEventListener(ANALYTICS_CONSENT_EVENT, fire);
	}, [product, shopifyProduct, variant]);

	return null;
}
