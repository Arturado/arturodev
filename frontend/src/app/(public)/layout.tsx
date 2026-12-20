import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import RecaptchaProvider from "@/components/providers/RecaptchaProvider";
import { getConfig } from "@/data/config";
import ReducedMotionProvider from "@/components/providers/ReducedMotionProvider";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const config = await getConfig();

  return (
    <ReducedMotionProvider>
      <RecaptchaProvider>
        <div className="public-site">
          <Navbar />
          <main>{children}</main>
          <Footer config={config} />
        </div>
      </RecaptchaProvider>
    </ReducedMotionProvider>
  );
}
