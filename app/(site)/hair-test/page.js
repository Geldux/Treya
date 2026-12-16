import HairTest from '@/components/HairTest';
import { getSite } from '@/lib/server/content';
export const metadata = { title: 'Hair test', description: 'A free two minute hair test to understand what may be behind your hair fall.', alternates: { canonical: '/hair-test/' } };
export default async function Page() {
  const { hairTest } = await getSite();
  return <section className="quiz"><div className="container"><HairTest test={hairTest} /></div></section>;
}
