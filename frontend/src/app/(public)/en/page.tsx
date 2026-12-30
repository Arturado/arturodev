import HomePage from '../page';
import { homeMetadata } from '@/lib/publicPageMetadata';

export async function generateMetadata() { return homeMetadata('en'); }
export default HomePage;
