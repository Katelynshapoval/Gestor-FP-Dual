import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Tabs from "../../components/ui/Tabs.jsx";

// Administrator settings in one menu entry: each tab is its own address
// (/configuracion/<tab>), so back, bookmarks and page titles keep working.
export const CONFIG_TABS = [
  { id: "convocatorias", label: "Convocatorias" },
  { id: "ciclos", label: "Ciclos" },
  { id: "personal", label: "Personal" },
  { id: "correos", label: "Correos" },
  { id: "documentos", label: "Documentos" },
  { id: "firma", label: "Firma del centro" },
];

export default function Configuracion() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const actual = pathname.split("/")[2];

  if (!CONFIG_TABS.some((t) => t.id === actual)) {
    return <Navigate to="/configuracion/convocatorias" replace />;
  }

  // Every tab keeps the same container, so the title and the tabs never move.
  // Correos (a list beside the editor and its preview) spreads its content
  // wider, centred on the same axis (.contenido-amplio).
  const amplio = actual === "correos" ? " contenido-amplio" : "";

  return (
    <div className="page-container">
      <PageHeader
        kicker="Administración"
        title="Configuración"
        subtitle="Periodos de solicitud, ciclos, cuentas del personal, correos automáticos, documentos y la firma del centro."
        espacio="corto"
      />
      <Tabs
        label="Secciones de configuración"
        tabs={CONFIG_TABS}
        value={actual}
        onChange={(id) => navigate(`/configuracion/${id}`)}
      >
        <div key={actual} className={`animate-fade-in${amplio}`}>
          <Outlet />
        </div>
      </Tabs>
    </div>
  );
}

// The short description each tab shows under the tab bar (it replaces the
// page header the three pages had when they were separate).
export function SeccionIntro({ children, meta }) {
  return (
    <div className="seccion-intro mb-6">
      <p className="page-subtitle mb-0">{children}</p>
      {meta && <div className="mt-3 flex flex-wrap gap-2">{meta}</div>}
    </div>
  );
}
