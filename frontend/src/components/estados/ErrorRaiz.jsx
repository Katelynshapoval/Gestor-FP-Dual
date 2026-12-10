import { Component } from "react";
import EstadoPagina, { referenciaError } from "./EstadoPagina.jsx";

// Last line of defence: something failed outside the page layout (the menu,
// a provider). Shown on its own, without the app around it.
export default class ErrorRaiz extends Component {
  constructor(props) {
    super(props);
    this.state = { referencia: null };
  }

  static getDerivedStateFromError() {
    return { referencia: referenciaError() };
  }

  componentDidCatch(error, info) {
    console.error(`[app] Error ${this.state.referencia}:`, error, info?.componentStack);
  }

  render() {
    if (!this.state.referencia) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col bg-surface-50">
        <div className="h-1 bg-brand-600" />
        <EstadoPagina
          role="alert"
          codigo="Error"
          titulo="La aplicación ha dejado de funcionar"
          referencia={this.state.referencia}
          acciones={
            <>
              <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
                Volver a cargar
              </button>
              <a href="/" className="btn btn-secondary">
                Ir al inicio
              </a>
            </>
          }
        >
          Ha ocurrido un error inesperado. Vuelve a cargar; lo que ya habías guardado no se pierde. Si se repite, avisa al
          centro con la referencia de abajo.
        </EstadoPagina>
      </div>
    );
  }
}
