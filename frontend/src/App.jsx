import { Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { User } from "./context/UserContext";
import PageLayout from "./components/layout/PageLayout.jsx";
import { ToastProvider } from "./components/feedback/ToastProvider.jsx";

// Home and Login come with the first download (most visits start there);
// every other page is fetched when opened, or earlier by the menu (paginas.js).
import Home from "./pages/Home/Home.jsx";
import Login from "./pages/Login";
import RequireRole from "./components/auth/RequireRole.jsx";
import { FirmarDocumentosProvider } from "./components/firma/FirmarDocumentos.jsx";
import { pagina } from "./paginas.js";

const AddDualStudent = pagina("/addDualStudent");
const AddCompanyRequest = pagina("/addCompanyRequest");
const LinkStudents = pagina("/alumnos");
const CompanyView = pagina("/companyMain");
const AdminCompanyView = pagina("/empresas");
const Convocatorias = pagina("/configuracion/convocatorias");
const Personal = pagina("/configuracion/personal");
const Correos = pagina("/configuracion/correos");
const Envios = pagina("/configuracion/envios");
const TiposDocumento = pagina("/configuracion/documentos");
const Configuracion = pagina("/configuracion");
const StudentMain = pagina("/studentMain");
const AdminDocumentsView = pagina("/documentos");
const Panel = pagina("/panel");
const Reservas = pagina("/reservas");
const CambiarPassword = pagina("/cambiarPassword");
const RecuperarPassword = pagina("/recuperar-contrasena", "RecuperarPassword");
const RestablecerPassword = pagina("/recuperar-contrasena", "RestablecerPassword");
const Ayuda = pagina("/ayuda");
const MiFirma = pagina("/mi-firma");
const FirmaMovil = pagina("/firma-movil");
const FirmaCentro = pagina("/configuracion/firma");
const Ciclos = pagina("/configuracion/ciclos");
import { ACCESO } from "./navigation.js";
import EntrarRecorrido from "./recorrido/Entrar.jsx";
import NoEncontrada from "./components/estados/NoEncontrada.jsx";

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
              <Route
                path="/firma-movil"
                element={
                  <Suspense fallback={null}>
                    <FirmaMovil />
                  </Suspense>
                }
              />
              <Route element={<PageLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/recuperar-contrasena" element={<RecuperarPassword />} />
                <Route path="/restablecer-contrasena" element={<RestablecerPassword />} />
                <Route path="/addDualStudent" element={<AddDualStudent />} />
                <Route path="/addCompanyRequest" element={<AddCompanyRequest />} />
                <Route path="/ayuda" element={<Ayuda />} />
                <Route path="/recorrido/:id?" element={<EntrarRecorrido />} />

                <Route path="/panel" element={guard(ACCESO["/panel"], <Panel />)} />
                <Route path="/alumnos" element={guard(ACCESO["/alumnos"], <LinkStudents />)} />
                <Route path="/empresas" element={guard(ACCESO["/empresas"], <AdminCompanyView />)} />
                <Route path="/reservas" element={guard(ACCESO["/reservas"], <Reservas />)} />
                <Route path="/documentos" element={guard(ACCESO["/documentos"], <AdminDocumentsView />)} />
                <Route path="/configuracion" element={guard(ACCESO["/configuracion"], <Configuracion />)}>
                  <Route path="convocatorias" element={<Convocatorias />} />
                  <Route path="ciclos" element={<Ciclos />} />
                  <Route path="personal" element={<Personal />} />
                  <Route path="correos" element={<Correos />} />
                  <Route path="envios" element={<Envios />} />
                  <Route path="documentos" element={<TiposDocumento />} />
                  <Route path="firma" element={<FirmaCentro />} />
                  <Route path="*" element={null} />
                </Route>

                <Route path="/companyMain" element={guard(ACCESO["/companyMain"], <CompanyView />)} />
                <Route path="/studentMain" element={guard(ACCESO["/studentMain"], <StudentMain />)} />
                <Route path="/cambiarPassword" element={guard(undefined, <CambiarPassword />)} />
                <Route path="/mi-firma" element={guard(ACCESO["/mi-firma"], <MiFirma />)} />

                <Route path="/linkStudents" element={<Legacy to="/alumnos" />} />
                <Route path="/companiesView" element={<Legacy to="/empresas" />} />
                <Route path="/documentsView" element={<Legacy to="/documentos" />} />
                <Route path="/convocatorias" element={<Legacy to="/configuracion/convocatorias" />} />
                <Route path="/personal" element={<Legacy to="/configuracion/personal" />} />
                <Route path="/correos" element={<Legacy to="/configuracion/correos" />} />
                <Route path="*" element={<NoEncontrada />} />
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
