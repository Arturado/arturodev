import type { Metadata } from "next";
import Hero from "@/components/sections/Hero";
import HeroSlider from '@/components/sections/HeroSlider';
import { getHeroSlides } from '@/data/heroSlides';
import AboutSection from "@/components/sections/AboutSection";
import Work from "@/components/sections/Work";
import Services from "@/components/sections/Services";
import Collaboration from "@/components/sections/Collaboration";
import Blog from "@/components/sections/Blog";
import ConversationDemo from "@/components/contact-r4/ConversationDemo";
import { getProjects } from "@/data/projects";
import { getPosts } from "@/data/posts";
import { getConfig } from "@/data/config";
import { getAbout } from "@/data/about";
import { readServices, readCollaboration } from '@/data/editorialContent';
import { homeMetadata } from '@/lib/publicPageMetadata';

export const metadata: Metadata = homeMetadata('es');

export default async function HomePage() {
  const [projects, posts, config, about, slides] = await Promise.all([
    getProjects(),
    getPosts(),
    getConfig(),
    getAbout(),
    getHeroSlides(),
  ]);

  return (
    <div className="editorial-home">
      {slides.length ? <HeroSlider slides={slides} /> : <Hero />}
      <Work projects={projects} config={config} />
      <Services document={readServices(config)} />
      <Collaboration document={readCollaboration(config)} />
      <AboutSection about={about} />
      {config.show_blog !== 'false' && <Blog posts={posts} config={config} />}
      <ConversationDemo />
    </div>
  );
}
