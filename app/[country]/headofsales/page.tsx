import page from '@/app/headofsales/page';
import { CountryParams } from '@/app/[country]/layout';
export { generateMetadata } from '@/app/headofsales/page';

export type CountryContactParams = CountryParams & { params: Promise<{ about: string }> };

export default async (params: CountryContactParams) => page(params);
