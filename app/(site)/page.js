import HomeSections from '@/components/home/Sections';
import { getSite } from '@/lib/server/content';

export default async function Home() {
  const site = await getSite();
  return <HomeSections site={site} />;
}
