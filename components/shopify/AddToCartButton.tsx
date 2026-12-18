'use client';

import s from './AddToCartButton.module.scss';
import React, { useEffect } from 'react';
import useCart, { useShallow } from '@/shopify/hooks/useCart';
import cn from 'classnames';
import useCountry from '../../shopify/hooks/useCountry';
import { trackAddToCart, type GA4Item } from '@/lib/analytics';

export type AddToCartButtonProps = {
	merchandiseId?: string;
	quantity: number;
	disabled?: boolean;
	className?: string;
	label: string;
	item?: GA4Item | null;
	currency?: string;
};

export default function AddToCartButton({
	className,
	label,
	merchandiseId,
	quantity = 1,
	disabled = false,
	item,
	currency,
}: AddToCartButtonProps) {
	const country = useCountry();
	const [cart, addToCart, updating, error] = useCart(
		useShallow((state) => [state.cart, state.addToCart, state.updating, state.error])
	);

	const handleAddToCart = async () => {
		if (disabled || !merchandiseId) return;
		const added = await addToCart({ merchandiseId, quantity }, country);
		if (added && item && currency) {
			trackAddToCart({ ...item, quantity }, currency);
		}
	};

	const handleMouseOver = (e: React.MouseEvent) => {
		const accessability = document.getElementById('accessiblyAppWidgetButton');
		accessability?.setAttribute('aria-hidden', e.type === 'mouseenter' ? 'true' : 'false');
		accessability?.style.setProperty('display', e.type === 'mouseenter' ? 'none' : 'block');
	};

	return (
		<button
			className={cn(s.button, className, 'full')}
			onClick={handleAddToCart}
			onMouseEnter={handleMouseOver}
			onMouseLeave={handleMouseOver}
			disabled={disabled ?? undefined}
			type='button'
		>
			{label}
		</button>
	);
}
