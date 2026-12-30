import BlogPage from '../../blog/page';
import { blogMetadata } from '@/lib/publicPageMetadata';

export async function generateMetadata() { return blogMetadata('en'); }
export default BlogPage;
