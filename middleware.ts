import { NextRequest, NextResponse } from 'next/server';
import { geolocation } from '@vercel/functions';
import { defaultCountry } from './lib/constants';
import { getLocalization } from '@/shopify/utils';

const isCountryPrefix = (pathname: string) => {
	const firstSegment = pathname.split('/')[1] ?? '';
	return firstSegment.length === 2;
};

export async function middleware(request: NextRequest) {
	const { pathname } = request.nextUrl;

	if (pathname === '/') {
		const localization = await getLocalization();
		const geo = geolocation(request);
		const country = geo?.country?.toLowerCase();
		const available =
			localization.availableCountries.find((c) => c.isoCode.toLowerCase() === country) !==
			undefined;

		if (available && country !== defaultCountry.toLowerCase()) {
			request.nextUrl.pathname = `/${country}`;
			return NextResponse.redirect(request.nextUrl);
		} else return NextResponse.next();
	}

	if (!isCountryPrefix(pathname)) {
		request.nextUrl.pathname = `/${defaultCountry.toLowerCase()}${pathname}`;
		return NextResponse.rewrite(request.nextUrl);
	}

	return NextResponse.next();
}

export const config = {
	matcher: ['/((?!api|_next|monitoring|withdraw-from-purchase|.*\\..*).*)'],
};
