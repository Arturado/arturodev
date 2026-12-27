import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import RecaptchaProvider from "@/components/providers/RecaptchaProvider";
import { getConfig } from "@/data/config";
import ReducedMotionProvider from "@/components/providers/ReducedMotionProvider";
import { getAbout } from "@/data/about";
import { getPosts } from "@/data/posts";
import { getProjects } from "@/data/projects";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [config, about, posts, projects] = await Promise.all([getConfig(), getAbout(), getPosts(), getProjects()]);
  const available = { about: Boolean(about?.bio?.trim()), blog: posts.some(post => post.published), work: projects.some(project => project.published) };

  return (
    <ReducedMotionProvider>
      <RecaptchaProvider>
        <div className="public-site">
          <Navbar config={config} available={available} />
          <main>{children}</main>
          <Footer config={config} available={available} />
        </div>
      </RecaptchaProvider>
    </ReducedMotionProvider>
  );
}
