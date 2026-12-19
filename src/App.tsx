import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AppearanceAttributes, SmoothScroll, ThemeProvider } from "@/components/Runtime";
import SiteLayout from "@/components/layout/SiteLayout";
import AiCompanion from "@/components/layout/AiCompanion";
import { useConfigStore } from "@/config/store";
import Home from "@/pages/Home";
import Producers from "@/pages/Producers";
import ProducerDetail from "@/pages/ProducerDetail";
import PartnerBusinessDetail from "@/pages/PartnerBusinessDetail";
import { CategoriesIndex, CategoryDetail } from "@/pages/Categories";
import SearchPage from "@/pages/Search";
import Experiences from "@/pages/Experiences";
import MapPage from "@/pages/Map";
import Pass from "@/pages/Pass";
import CheckIns from "@/pages/CheckIns";
import SideQuests from "@/pages/SideQuests";
import Profile from "@/pages/Profile";
import About from "@/pages/About";
import NotFound from "@/pages/NotFound";
import { SavedDiscoveriesProvider } from "@/lib/savedDiscoveries";

const Admin = lazy(() => import("@/pages/admin/AdminApp"));
const Scan = lazy(() => import("@/pages/Scan"));
const Business = lazy(() => import("@/business/BusinessApp"));
const LiwaAI = lazy(() => import("@/pages/LiwaAI"));

function Splash() {
  return <div className="min-h-screen" style={{ background: "var(--background)" }} aria-busy="true" />;
}

export default function App() {
  const { ready } = useConfigStore();
  if (!ready) return <Splash />;
  return (
    <ThemeProvider>
      <AppearanceAttributes />
      <SmoothScroll>
        <Routes>
          <Route path="/admin/*" element={<Suspense fallback={<Splash />}><Admin /></Suspense>} />
          <Route path="/business/*" element={<Suspense fallback={<Splash />}><Business /></Suspense>} />
          <Route path="/liwa-ai" element={<Suspense fallback={<Splash />}><LiwaAI /></Suspense>} />
          <Route element={<SavedDiscoveriesProvider><SiteLayout /></SavedDiscoveriesProvider>}>
            <Route index element={<Home />} />
            <Route path="producers" element={<Producers />} />
            <Route path="producers/:slug" element={<ProducerDetail />} />
            <Route path="businesses/:id" element={<PartnerBusinessDetail />} />
            <Route path="categories" element={<CategoriesIndex />} />
            <Route path="categories/:slug" element={<CategoryDetail />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="experiences" element={<Experiences />} />
            <Route path="map" element={<MapPage />} />
            <Route path="scan" element={<Suspense fallback={<Splash />}><Scan /></Suspense>} />
            <Route path="pass" element={<Pass />} />
            <Route path="check-ins" element={<CheckIns />} />
            <Route path="side-quests" element={<SideQuests />} />
            <Route path="profile" element={<Profile />} />
            <Route path="about" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        <AiCompanion />
      </SmoothScroll>
    </ThemeProvider>
  );
}
