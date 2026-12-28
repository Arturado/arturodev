import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import RecaptchaProvider from "@/components/providers/RecaptchaProvider";
import { getConfig } from "@/data/config";
import ReducedMotionProvider from "@/components/providers/ReducedMotionProvider";
import { getAbout } from "@/data/about";
import { getPosts } from "@/data/posts";
import { getProjects } from "@/data/projects";
import { orderedVisible, readServices, readCollaboration } from '@/data/editorialContent';
import { readPalette, readTypography } from '@/data/appearance';

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [config, about, posts, projects] = await Promise.all([getConfig(), getAbout(), getPosts(), getProjects()]);
  const services = readServices(config);
  const collaboration = readCollaboration(config);
  const available = { about: Boolean(about?.bio?.trim()), blog: posts.some(post => post.published), work: projects.some(project => project.published), services: orderedVisible(services.items).length > 0, collaboration: orderedVisible(collaboration.modes).length > 0 || orderedVisible(collaboration.method.steps).length > 0 };

  return (
    <ReducedMotionProvider>
      <RecaptchaProvider>
        <div className="public-site" data-palette={readPalette(config.appearance_palette)} data-typography={readTypography(config.appearance_typography)}>
          <Navbar config={config} available={available} />
          <main>{children}</main>
          <Footer config={config} available={available} />
        </div>
      </RecaptchaProvider>
    </ReducedMotionProvider>
  );
}
