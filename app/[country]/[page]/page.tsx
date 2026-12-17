import s from './page.module.scss';

import { AllPagesDocument, PageDocument } from '@/graphql';
import { apiQuery } from 'next-dato-utils/api';
import { notFound } from 'next/navigation';
import { Image } from 'react-datocms';
import { Metadata } from 'next';
import { Block, DraftMode } from 'next-dato-utils/components';

import { TwoColumnBlock, FullscreenBlock } from '@/components/content/blocks';
import AboutTwoColumnBlock from '@/app/about/[about]/components/AboutTwoColumnBlock';
import AboutThreeColumnBlock from '@/app/about/[about]/components/AboutThreeColumnBlock';
import AboutTextBlock from '@/app/about/[about]/components/AboutTextBlock';
import Content from '@/components/content/Content';
import RevealText from '@/app/about/[about]/components/RevealText';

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
			<RevealText key={page.id} />
			<article className='about'>
				{page.sections.map((section, i) => (
					<Block
						key={i}
						data={section}
						components={{
							AboutTwoColumnBlock,
							AboutThreeColumnBlock,
							AboutTextBlock,

							FullscreenBlock,
						}}
					/>
				))}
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
		title: page.metaTitle || page.title,
		description: page.metaDescription || undefined,
	};
}

export async function generateStaticParams() {
	const { allPages } = await apiQuery(AllPagesDocument, { all: true });

	return allPages.map((page) => ({
		page: page.slug,
	}));
}
