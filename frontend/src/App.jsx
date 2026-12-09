import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { User } from "./context/UserContext";
import PageLayout from "./components/layout/PageLayout.jsx";
import { ToastProvider } from "./components/feedback/ToastProvider.jsx";

import Home from "./pages/Home/Home.jsx";
import Login from "./pages/Login";
import AddDualStudent from "./pages/AddDualStudent";
import AddCompanyRequest from "./pages/AddCompanyRequest";
import LinkStudents from "./pages/LinkStudents";
import CompanyView from "./pages/CompanyView/";
import AdminCompanyView from "./pages/AdminCompanyView/AdminCompanyView.jsx";
import Convocatorias from "./pages/Convocatorias/Convocatorias.jsx";
import Personal from "./pages/Personal/Personal.jsx";
import Correos from "./pages/Correos/Correos.jsx";
import Envios from "./pages/Envios/Envios.jsx";
import TiposDocumento from "./pages/TiposDocumento/TiposDocumento.jsx";
import Configuracion from "./pages/Configuracion/Configuracion.jsx";
import StudentMain from "./pages/StudentMain";
import AdminDocumentsView from "./pages/AdminDocumentsView";
import Panel from "./pages/Panel/Panel.jsx";
import Reservas from "./pages/Reservas/Reservas.jsx";
import RequireRole from "./components/auth/RequireRole.jsx";
import CambiarPassword from "./pages/CambiarPassword.jsx";
import { RecuperarPassword, RestablecerPassword } from "./pages/RecuperarPassword.jsx";
import Ayuda from "./pages/Ayuda/Ayuda.jsx";
import MiFirma from "./pages/MiFirma.jsx";
import FirmaMovil from "./pages/FirmaMovil.jsx";
import FirmaCentro from "./pages/Configuracion/FirmaCentro.jsx";
import Ciclos from "./pages/Ciclos/Ciclos.jsx";
import { FirmarDocumentosProvider } from "./components/firma/FirmarDocumentos.jsx";
import { STAFF } from "./navigation.js";

import "./styles/main.css";

// Old paths keep working (bookmarks, links in emails); the query string is kept.
const Legacy = ({ to }) => {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
};

const guard = (roles, element) => <RequireRole roles={roles}>{element}</RequireRole>;

function App() {
  return (
    <User>
      <ToastProvider>
        <div className="app">
          <BrowserRouter>
            <FirmarDocumentosProvider>
            <Routes>
              {/* The page a phone opens from the signature QR: no menu, only the pad. */}
              <Route path="/firma-movil" element={<FirmaMovil />} />
              <Route element={<PageLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/recuperar-contrasena" element={<RecuperarPassword />} />
                <Route path="/restablecer-contrasena" element={<RestablecerPassword />} />
                <Route path="/addDualStudent" element={<AddDualStudent />} />
                <Route path="/addCompanyRequest" element={<AddCompanyRequest />} />
                <Route path="/ayuda" element={<Ayuda />} />

                <Route path="/panel" element={guard(STAFF, <Panel />)} />
                <Route path="/alumnos" element={guard([...STAFF, "EMPRESA"], <LinkStudents />)} />
                <Route path="/empresas" element={guard(STAFF, <AdminCompanyView />)} />
                <Route path="/reservas" element={guard(STAFF, <Reservas />)} />
                <Route path="/documentos" element={guard(STAFF, <AdminDocumentsView />)} />
                <Route path="/configuracion" element={guard(["ADMINISTRADOR"], <Configuracion />)}>
                  <Route path="convocatorias" element={<Convocatorias />} />
                  <Route path="ciclos" element={<Ciclos />} />
                  <Route path="personal" element={<Personal />} />
                  <Route path="correos" element={<Correos />} />
                  <Route path="envios" element={<Envios />} />
                  <Route path="documentos" element={<TiposDocumento />} />
                  <Route path="firma" element={<FirmaCentro />} />
                  <Route path="*" element={null} />
                </Route>

                <Route path="/companyMain" element={guard(["EMPRESA"], <CompanyView />)} />
                <Route path="/studentMain" element={guard(["ALUMNO"], <StudentMain />)} />
                <Route path="/cambiarPassword" element={guard(undefined, <CambiarPassword />)} />
                <Route path="/mi-firma" element={guard(["ALUMNO", "EMPRESA"], <MiFirma />)} />

                <Route path="/linkStudents" element={<Legacy to="/alumnos" />} />
                <Route path="/companiesView" element={<Legacy to="/empresas" />} />
                <Route path="/documentsView" element={<Legacy to="/documentos" />} />
                <Route path="/convocatorias" element={<Legacy to="/configuracion/convocatorias" />} />
                <Route path="/personal" element={<Legacy to="/configuracion/personal" />} />
                <Route path="/correos" element={<Legacy to="/configuracion/correos" />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
            </FirmarDocumentosProvider>
          </BrowserRouter>
        </div>
      </ToastProvider>
    </User>
  );
}

export default App;
