import { Suspense, useEffect, useRef, useState } from "react";
import { SkeletonPortal } from "../ui/Loading.jsx";
import { Outlet, useLocation } from "react-router-dom";
import Header from "./Header/Header";
import Footer from "./Footer/Footer";
import SessionWarning from "./SessionWarning.jsx";
import AvisoConexion from "../estados/AvisoConexion.jsx";
import PageErrorBoundary from "./PageErrorBoundary.jsx";
import { useUser } from "../../context/UserContext";
import { pageTitle } from "../../navigation.js";
import RecorridoCapa from "../../recorrido/Guia.jsx";

const SIDEBAR_STORAGE_KEY = "fpdual.sidebarCollapsed";

const PageLayout = ({ children }) => {
  const { user } = useUser();
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const firstRender = useRef(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed));
    } catch {}
  }, [sidebarCollapsed]);

  // Each page has its own title; after client-side navigation focus moves to
  // the content so keyboard and screen-reader users start at the new page.
  useEffect(() => {
    document.title = `${pageTitle(pathname, user)} · FP Dual Salesianos`;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // From now on pages fade in when opened (see index.jsx).
    delete document.documentElement.dataset.primeraCarga;
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname, user]);

  // The footer always sits at the bottom of the window, however short the
  // page: on desktop the grid's second row fills the height; on a phone the
  // layout is a full-height column whose content area (flex-1) takes the rest.
  return (
    <div
      data-menu={sidebarCollapsed ? "corto" : "largo"}
      className={`marco-app flex min-h-screen flex-col bg-surface-50 text-foreground md:grid md:grid-rows-[4rem_minmax(0,1fr)] md:transition-[grid-template-columns] md:duration-200 md:ease-in-out motion-reduce:transition-none ${
        sidebarCollapsed ? "md:grid-cols-[4.5rem_minmax(0,1fr)]" : "md:grid-cols-[16rem_minmax(0,1fr)]"
      }`}
    >
      <a
        href="#contenido"
        className="sr-only z-[60] rounded-lg bg-white px-4 py-2 text-sm font-semibold text-charcoal-950 shadow-card focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:outline-none focus:ring-2 focus:ring-charcoal-900/25"
      >
        Saltar al contenido
      </a>
      <Header sidebarCollapsed={sidebarCollapsed} onSidebarToggle={() => setSidebarCollapsed((value) => !value)} />

      <div className="columna-pagina flex min-h-0 min-w-0 flex-1 flex-col md:col-start-2 md:row-start-2">
        <main id="contenido" ref={mainRef} tabIndex={-1} className="flex min-h-0 flex-1 flex-col outline-none">
          <RecorridoCapa />
          <AvisoConexion />
          <SessionWarning />
          {/* A soft fade-and-rise when moving to another section of the app
              (tabs inside a section keep their own, lighter transition). */}
          <div key={pathname.split("/")[1] || "inicio"} className="flex min-h-0 flex-1 flex-col animate-page-in">
            <PageErrorBoundary resetKey={pathname}>
              {/* A page's code is fetched the first time it opens: a quiet skeleton
                  shows only if that takes longer than 150 ms. */}
              <Suspense fallback={<SkeletonPortal />}>{children ?? <Outlet />}</Suspense>
            </PageErrorBoundary>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
};

export default PageLayout;
