'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
} from 'react';

type OpenBookingOptions = {
  unitSlug?: string;
};

type AlohaBookingContextValue = {
  isReady: boolean;
  openBooking: (options?: OpenBookingOptions) => void;
};

const AlohaBookingContext =
  createContext<AlohaBookingContextValue | null>(null);

/*
 * WIDGET DE RESERVAS DEL NUEVO ALOHA (Aloha for Hospitality, 30-11-2026)
 *
 * Reemplaza al widget anterior (booking-widget.aloha.co). Se administra en el
 * panel de Aloha: Sitio web → Widgets → «Valle del Sol Quillonn». Guía:
 * https://docs.hospitality.aloha.co/docs/guia-de-widget-de-reservas
 *
 * - La llave NO es secreta: identifica al widget y viaja en la página. Lo que
 *   impide usarla en otro sitio son los dominios autorizados en el panel. Hoy
 *   está autorizado solo https://www.valledelsolquillon.cl: en la vista previa
 *   de Vercel y en localhost el widget NO carga hasta agregarlos ahí.
 * - El widget trae su propia ventana encima de la página, con su X, Escape y
 *   clic en el fondo para cerrar. Por eso ya no existen la ventana propia, la
 *   página /reservas/aloha.html ni el botón «Cerrar reservas».
 * - El pago se abre en otra pestaña (lo decide Aloha). La reserva confirmada
 *   llega como evento a esta página; no hay regreso con booking_id.
 * - Colores, tamaño y forma de abrir se cambian en el panel, sin tocar código.
 */
const LLAVE_DEL_WIDGET = 'wk_live_R4RxBpZqmzFYVuHAAcyDWkPe';
const ORIGEN_DE_ALOHA = 'https://book.hospitality.aloha.co';
const SCRIPT_DEL_WIDGET = `${ORIGEN_DE_ALOHA}/widget.js`;

type DatosDelWidget = Record<string, unknown>;

type AlohaWidgetApi = {
  open: (options?: { unit?: string }) => void;
  close: () => void;
  on: (name: string, callback: (data: DatosDelWidget) => void) => void;
};

declare global {
  interface Window {
    AlohaWidget?: AlohaWidgetApi;
  }
}

/*
 * Reservas ya contadas en esta pestaña. Segundo candado junto al
 * sessionStorage, por si el navegador bloquea el almacenamiento.
 */
const reservasContadas = new Set<string>();

/*
 * Aviso para Tag Manager. Si Tag Manager no está cargado (vista previa,
 * local), el aviso queda en una lista que nadie lee: no rompe nada.
 */
function avisarATagManager(datos: Record<string, unknown>) {
  const pagina = window as unknown as {
    dataLayer?: Record<string, unknown>[];
  };
  pagina.dataLayer = pagina.dataLayer || [];
  pagina.dataLayer.push(datos);
}

/*
 * Conversión «Cabañas · Reserva pagada». Se conserva el mismo aviso que usaba
 * el widget anterior (evento reserva_pagada, con booking_id y estado_pago),
 * para no tocar Tag Manager. Aloha manda booking_confirmed una sola vez por
 * reserva; igual se cuenta una sola vez por pestaña.
 */
function contarReservaConfirmada(datos: DatosDelWidget) {
  const codigo =
    typeof datos.booking_code === 'string' ? datos.booking_code : '';

  if (!codigo || reservasContadas.has(codigo)) {
    return;
  }
  reservasContadas.add(codigo);

  const clave = `vds_reserva_pagada_${codigo}`;

  try {
    if (window.sessionStorage.getItem(clave)) {
      return;
    }
    window.sessionStorage.setItem(clave, '1');
  } catch {
    // Modo privado o almacenamiento bloqueado: se cuenta igual.
  }

  avisarATagManager({
    event: 'reserva_pagada',
    booking_id: codigo,
    estado_pago: 'success',
    // Aloha manda el total como texto ("48000.00") para no perder centavos.
    valor: typeof datos.total === 'string' ? Number(datos.total) : undefined,
    moneda: typeof datos.currency === 'string' ? datos.currency : undefined,
    unidad: typeof datos.unit_slug === 'string' ? datos.unit_slug : undefined,
  });
}

/*
 * CARGA DEL WIDGET
 *
 * Una sola vez por visita. Se pide cuando la página terminó de cargar, para no
 * competir con el contenido, o antes si el visitante aprieta «Reservar».
 * data-launcher="none": sin botón flotante de Aloha; el sitio ya tiene sus
 * botones de reservar.
 */
let cargaDelWidget: Promise<AlohaWidgetApi> | null = null;

function cargarWidget(): Promise<AlohaWidgetApi> {
  if (cargaDelWidget) {
    return cargaDelWidget;
  }

  const carga = new Promise<AlohaWidgetApi>((resolve, reject) => {
    const listo = () => {
      if (!window.AlohaWidget) {
        reject(new Error('El widget de Aloha cargó sin dejar su interfaz.'));
        return;
      }
      window.AlohaWidget.on('booking_confirmed', contarReservaConfirmada);
      resolve(window.AlohaWidget);
    };

    if (window.AlohaWidget) {
      listo();
      return;
    }

    const script = document.createElement('script');
    script.src = SCRIPT_DEL_WIDGET;
    script.async = true;
    script.setAttribute('data-key', LLAVE_DEL_WIDGET);
    script.setAttribute('data-launcher', 'none');
    /*
     * PASOS DE LA RESERVA PARA TAG MANAGER (30-11-2026)
     * Con data-datalayer el widget avisa cada paso al dataLayer como
     * aloha_widget_<paso>: unit_viewed (abrió una cabaña), quote_ready (vio
     * el precio), checkout_started (dejó sus datos), payment_started (abrió
     * el pago) y booking_confirmed. Ninguno lleva datos del huésped. Sirve
     * para saber en qué paso se va la gente; la reserva pagada se sigue
     * contando una sola vez, con reserva_pagada, más abajo.
     */
    script.setAttribute('data-datalayer', '');
    script.onload = listo;
    script.onerror = () => {
      script.remove();
      reject(new Error('No fue posible cargar el widget de Aloha.'));
    };
    document.body.appendChild(script);
  });

  cargaDelWidget = carga;

  // Si falló (sin internet, bloqueado), el próximo intento vuelve a pedirlo.
  carga.catch(() => {
    if (cargaDelWidget === carga) {
      cargaDelWidget = null;
    }
  });

  return carga;
}

/*
 * Dirección del mismo widget como página completa, en Aloha. Es la salida de
 * emergencia: si el script no carga, el visitante reserva ahí en vez de
 * quedarse con un botón que no hace nada.
 */
function direccionDirecta(unidad?: string) {
  const base = `${ORIGEN_DE_ALOHA}/w/${LLAVE_DEL_WIDGET}`;
  return unidad ? `${base}?unit=${encodeURIComponent(unidad)}` : base;
}

export function AlohaBookingProvider({
  children,
}: {
  children: ReactNode;
}) {
  /*
   * Deja el widget listo en cuanto la página terminó de cargar, para que el
   * primer clic en «Reservar» abra al instante.
   */
  useEffect(() => {
    const precargar = () => {
      cargarWidget().catch(() => {
        // Se reintenta cuando el visitante apriete «Reservar».
      });
    };

    if (document.readyState === 'complete') {
      precargar();
      return;
    }

    window.addEventListener('load', precargar, { once: true });

    return () => {
      window.removeEventListener('load', precargar);
    };
  }, []);

  /*
   * ABRIR ALOHA
   *
   * Sin unidad abre la lista de cabañas; con unidad abre esa cabaña con su
   * calendario. El identificador es el de la cabaña en Aloha; si no existe,
   * Aloha abre la lista.
   */
  const openBooking = useCallback((options?: OpenBookingOptions) => {
    const unidad = options?.unitSlug;

    /*
     * Aviso para Tag Manager: conversión «Cabañas · Reservar» (11-09-2026).
     * Reservar es un botón y no un enlace, así que Tag Manager no lo ve solo.
     */
    avisarATagManager({
      event: 'abrir_reservas',
      unidad: unidad ?? 'general',
    });

    cargarWidget()
      .then((widget) => {
        widget.open(unidad ? { unit: unidad } : undefined);
      })
      .catch((error) => {
        console.error(error);
        window.location.assign(direccionDirecta(unidad));
      });
  }, []);

  return (
    <AlohaBookingContext.Provider
      value={{
        isReady: true,
        openBooking,
      }}
    >
      {children}
    </AlohaBookingContext.Provider>
  );
}

export function useAlohaBooking() {
  const context = useContext(
    AlohaBookingContext
  );

  if (!context) {
    throw new Error(
      'useAlohaBooking debe utilizarse dentro de AlohaBookingProvider.'
    );
  }

  return context;
}
