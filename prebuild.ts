import 'dotenv/config';
import { getLocalization } from '@/shopify/utils';
import fs from 'fs';

(async () => {
	const localization = await getLocalization();
	fs.writeFileSync('localization.json', JSON.stringify(localization, null, 2));
})();
