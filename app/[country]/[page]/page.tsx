import s from './page.module.scss';

import { AllPagesDocument, PageDocument } from '@/graphql';
import { apiQuery } from 'next-dato-utils/api';
import { DraftMode } from 'next-dato-utils/components';
import { notFound } from 'next/navigation';
import Content from '@/components/content/Content';
import { Image } from 'react-datocms';
import { Metadata } from 'next';

type CountryPageParams = {
	params: any;
	searchParams: Promise<any>;
};

export default async function Page(params: CountryPageParams) {
	const { page: slug } = await params.params;
	const { page, draftUrl } = await apiQuery(PageDocument, {
		variables: { slug },
	});

	if (!page) return notFound();

	return (
		<>
			<article className='about'>
				<div className={s.twoCols}>
					<div className={s.left}>
						<Content content={page.content} />
					</div>
					<div className={s.right}>
						<figure>{page.image && <Image data={page.image.responsiveImage} />}</figure>
					</div>
				</div>
			</article>
			<DraftMode url={draftUrl} tag={page.id} path={`/${page.slug}`} />
		</>
	);
}

export async function generateMetadata({ params }): Promise<Metadata> {
	const { page: slug } = await params;
	const { page } = await apiQuery(PageDocument, {
		variables: { slug },
	});
	if (!page) return notFound();
	return {
		title: page.title,
	};
}

export async function generateStaticParams() {
	const { allPages } = await apiQuery(AllPagesDocument, { all: true });

	return allPages.map((page) => ({
		page: page.slug,
	}));
}
