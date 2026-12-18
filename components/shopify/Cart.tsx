'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as Sentry from '@sentry/nextjs';
import s from './Cart.module.scss';
import cn from 'classnames';
import useCart from '@/shopify/hooks/useCart';
import { useShallow } from '@/shopify/hooks/useCart';
import { parseGid } from '@/shopify/utils';
import CountrySelector from './CountrySelector';
import Loader from '@/components/common/Loader';
import Link from '@/components//nav/Link';
import { usePathname } from 'next/navigation';
import { formatPrice } from '@/lib/utils';
import useCountry from '../../shopify/hooks/useCountry';
import { useClickAway } from 'react-use';
import { toGAItemFromCart, trackBeginCheckout, type CartMerchandise } from '@/lib/analytics';

export type CartProps = {
	localization: LocalizationQuery['localization'];
};

export default function Cart({ localization }: CartProps) {
	const [
		cart,
		createCart,
		removeFromCart,
		updateQuantity,
		updateBuyerIdentity,
		updating,
		updatingId,
		cartError,
		clearCartError,
	] = useCart(
		useShallow((state) => [
			state.cart,
			state.createCart,
			state.removeFromCart,
			state.updateQuantity,
			state.updateBuyerIdentity,
			state.updating,
			state.updatingId,
			state.error,
			state.clearCartError,
		]),
	);

	const ref = useRef<HTMLDivElement>(null);
	const country = useCountry();
	const pathname = usePathname();
	const [showCart, setShowCart] = useState(false);
	const [createCartError, setCreateCartError] = useState<string | null>(null);
	const isEmpty = cart && cart?.lines?.edges?.length > 0 ? false : true;
	const loading = !cart || updating;
	const totalItems = cart?.lines.edges.reduce(
		(total, { node: { quantity } }) => total + quantity,
		0,
	);
	const [terms, setTerms] = useState(false);
	const [error, setError] = useState<string | null>(null);
	useClickAway(ref, () => setShowCart(false));

	function clearErrors() {
		setError(null);
		clearCartError();
	}

	function handleCheckout() {
		if (!cart) return;
		const items = cart.lines.edges
			.map(({ node }) =>
				toGAItemFromCart(node.merchandise as unknown as CartMerchandise, node.quantity)
			)
			.filter((item): item is NonNullable<typeof item> => item !== null);
		if (!items.length) return;

		trackBeginCheckout(
			items,
			cart.cost.totalAmount.currencyCode,
			Number(cart.cost.totalAmount.amount)
		);
	}

	function initCart() {
		setCreateCartError(null);
		createCart(country).catch((e) => {
			setCreateCartError(e.message);
			Sentry.captureException(e);
		});
	}

	function getShippingAndTaxesText() {
		let t = 'Shipping and tax are added at checkout';
		if (['gb', 'no'].includes(country.toLowerCase()))
			t = (
				<span>
					Please note. Import duties and taxes are not included and will be charged by the courier
					upon delivery. All orders ship from Sweden. <Link href={'/faq#shipping'}>Read more</Link>
				</span>
			);

		return t;
	}

	useEffect(() => {
		if (!cart) initCart();
	}, [cart, createCart]);

	useEffect(() => {
		initCart();
	}, [pathname]);

	useEffect(() => {
		if (cart && country && cart?.buyerIdentity.countryCode !== country)
			updateBuyerIdentity({ countryCode: country } as CartBuyerIdentityInput);
	}, [country, cart]);

	useEffect(() => {
		setShowCart(false);
	}, [pathname]);

	useEffect(() => {
		// Toggle Accessibly App widget button
		document
			.getElementById('accessiblyAppWidgetButton')
			?.style.setProperty('display', showCart ? 'none' : 'block');
	}, [showCart]);

	useEffect(() => {
		if (!cartError) return;
		Sentry.captureException(cartError);
	}, [cartError]);

	if (!showCart) {
		return (
			<div className={s.miniCart}>
				<button
					aria-label='Open cart'
					className={cn(!isEmpty && s.inverted, loading && s.loading)}
					onClick={() => setShowCart(true)}
				>
					<div className={s.icon}>
						<img src={`/images/cart${!isEmpty ? '_inverted' : ''}.svg`} alt='Open cart' />
						{updating && <Loader loading={true} className={s.loader} invert={!isEmpty} />}
					</div>
					<div className={s.count} aria-label={`${totalItems} items in cart`}>
						{!isEmpty && totalItems}
					</div>
				</button>
			</div>
		);
	}
	console.log(country);
	return (
		<div id='cart' ref={ref} className={cn(s.cart, showCart && s.show, updating && s.updating)}>
			<header>
				<h3>Cart</h3>
				<div className={s.currency}>
					<CountrySelector localization={localization} label='Location' className={s.form} />
				</div>

				<button aria-label='Close cart' className={s.close} onClick={() => setShowCart(false)}>
					<img src='/images/close.svg' alt='Close' />
				</button>
			</header>

			{createCartError ? (
				<CartError error={'Error creating cart'} close={initCart} label={'Re-try'} />
			) : cartError || error ? (
				<CartError error={cartError ?? error} close={clearErrors} />
			) : null}

			{isEmpty ? (
				<div className={s.alert}>Your cart is empty</div>
			) : (
				<>
					<ul className={s.items} aria-label='Cart items'>
						{cart?.lines.edges.map(({ node: { id, quantity, cost, merchandise } }, idx) => (
							<li key={idx} className={cn(updatingId === id && s.updating)} aria-labelledby={id}>
								<figure className={s.thumb}>
									<Link
										href={`/products/${merchandise.product.handle}?variant=${parseGid(merchandise.id)}`}
									>
										<img
											role='icon'
											src={merchandise.image?.url}
											alt={merchandise.image?.altText ?? ''}
										/>
									</Link>
								</figure>

								<div className={s.details}>
									<div id={id}>{merchandise.product.title}</div>
									<div className='light'>
										{merchandise.selectedOptions.map(({ value }) => value).join(' ')}
									</div>
									<div aria-label='Quantity'>
										<button
											className={s.minus}
											onClick={() => updateQuantity(id, quantity - 1, country)}
											disabled={quantity === 1}
										>
											-
										</button>
										{quantity}
										<button
											className={s.plus}
											onClick={() => {
												if (merchandise.quantityAvailable <= 1)
													return setError('This item is sold out at the moment');
												updateQuantity(id, quantity + 1, country);
											}}
										>
											+
										</button>
									</div>
								</div>

								<div className={s.amount}>
									<div className={s.price} aria-label={'Total'}>
										{formatPrice(cost.subtotalAmount.amount)} {cost.subtotalAmount.currencyCode}
									</div>
									<div>
										<button className={cn(s.remove, 'light')} onClick={() => removeFromCart(id)}>
											Remove
										</button>
									</div>
								</div>
							</li>
						))}
					</ul>

					<div className={s.total}>
						<div>Total</div>
						<div className={s.price}>
							{formatPrice(cart?.cost.totalAmount.amount)} {cart?.cost.totalAmount.currencyCode}
						</div>
					</div>
					<div className={cn(s.extra, 'light')}>{getShippingAndTaxesText()}</div>

					<form
						action={cart?.checkoutUrl.split('?')[0]}
						method='GET'
						onSubmit={handleCheckout}
					>
						<input type='hidden' name='key' id='key' value={cart?.checkoutUrl.split('?key=')[1]} />
						<div className={cn(s.check, 'light')}>
							<input
								type='checkbox'
								name='terms'
								required
								onChange={(e) => setTerms(e.target.checked)}
							/>
							<span>
								I accept the <Link href='/legal/terms-conditions'>terms & conditions</Link> and I
								have read and understood the{' '}
								<Link href='/legal/privacy-policy'>privacy policy</Link>.
							</span>
						</div>
						<button disabled={!terms} className={cn(s.checkout, 'full')} type='submit'>
							Checkout & pay
						</button>
					</form>
				</>
			)}
		</div>
	);
}

const CartError = ({
	error,
	label,
	close,
}: {
	label?: string;
	error?: string | Error;
	close?: () => void;
}) => {
	if (!error) return null;
	return (
		<div className={s.alert} role='alert' aria-label='Error'>
			<div className={s.wrap}>
				{error && (
					<span className={s.error}>{typeof error === 'string' ? error : error.message}</span>
				)}
				{close && <button onClick={close}>{label ?? 'Close'}</button>}
			</div>
		</div>
	);
};
