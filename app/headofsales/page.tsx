import s from './page.module.scss';
import { CountryContactParams } from '../[country]/contact/page';
import { HeadOfSaleDocument } from '@/graphql';
import { apiQuery } from 'next-dato-utils/api';
import { DraftMode } from 'next-dato-utils/components';
import { notFound } from 'next/navigation';
import Content from '@/components/content/Content';
import ContactForm from '@/components/forms/ContactForm';
import { Image } from 'react-datocms';
import { Metadata } from 'next';

export default async function HeadOfSales(params: CountryContactParams) {
	const { headOfSale, draftUrl } = await apiQuery(HeadOfSaleDocument, {
		tags: ['headofsale'],
	});

	if (!headOfSale) return notFound();

	return (
		<>
			<article className='about'>
				<div className={s.twoCols}>
					<div className={s.left}>
						<Content content={headOfSale.content} />
					</div>
					<div className={s.right}>
						<figure>{headOfSale.image && <Image data={headOfSale.image.responsiveImage} />}</figure>
					</div>
				</div>
			</article>
			<DraftMode url={draftUrl} tag={headOfSale.id} path={`/headofsales`} />
		</>
	);
}

export async function generateMetadata(): Promise<Metadata> {
	return {
		title: 'Head of Sales',
	};
}
