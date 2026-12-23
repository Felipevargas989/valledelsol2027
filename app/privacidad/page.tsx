import type { Metadata } from 'next';
import Header from '../components/Header';
import Footer from '../components/Footer';

// PRIVACIDAD DE LOS MENSAJES (23-12-2026). Texto aprobado por Felipe. Meta
// pide esta dirección para la app «Eventia Conversaciones»: no moverla.
export const metadata: Metadata = {
  title: 'Privacidad de tus mensajes | Valle del Sol Quillón',
  description:
    'Qué datos guarda Valle del Sol Quillón cuando nos escribes por WhatsApp, Messenger o Instagram, para qué los usa y cómo pedir que los borremos.',
};

const CORREO = 'contacto@valledelsolquillon.cl';

const Correo = () => (
  <a
    href={`mailto:${CORREO}`}
    className="font-medium text-[#23443a] underline underline-offset-2 break-words"
  >
    {CORREO}
  </a>
);

const SECCIONES: { titulo: string; texto: React.ReactNode }[] = [
  {
    titulo: 'Quiénes somos',
    texto: (
      <>
        Valle del Sol Quillón SpA,{' '}
        <span className="whitespace-nowrap">RUT 77.701.305-K</span>, Km 1,5
        Camino a Cerro Negro, Parcela 51, Quillón. Contacto: <Correo />.
      </>
    ),
  },
  {
    titulo: 'Qué guardamos',
    texto:
      'Cuando nos escribes por WhatsApp, Messenger o Instagram: tu nombre, tu teléfono o usuario, tus mensajes y los archivos que envíes.',
  },
  {
    titulo: 'Para qué',
    texto:
      'Para responderte, cotizar, reservar y atender tu visita. No vendemos tus datos.',
  },
  {
    titulo: 'Inteligencia artificial',
    texto:
      'Usamos un asistente que ayuda a preparar o dar respuestas. Puedes pedir que te atienda una persona en cualquier momento.',
  },
  {
    titulo: 'Quiénes nos ayudan',
    texto:
      'Compartimos solo lo necesario con Meta (los mensajes), Eventia (nuestro sistema de atención), Aloha (reservas y pagos de cabañas) y Anthropic (el asistente). También con los proveedores que alojan estos sistemas. Algunos están fuera de Chile, como en Estados Unidos.',
  },
  {
    titulo: 'Cuánto tiempo',
    texto:
      'Mientras los necesitemos para atenderte y cumplir obligaciones legales. Puedes pedir antes que los borremos.',
  },
  {
    titulo: 'Tus derechos',
    texto: (
      <>
        Puedes pedir ver, corregir, borrar o recibir una copia de tus datos, u
        oponerte a su uso, escribiendo a <Correo />.
      </>
    ),
  },
];

export default function PrivacidadPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <main className="grow">
        <div className="bg-[#23443a] text-white pt-40 pb-14 px-6">
          <h1 className="max-w-3xl mx-auto md:px-6 text-3xl md:text-4xl font-semibold">
            Privacidad de tus mensajes
          </h1>
        </div>
        <div className="max-w-3xl mx-auto px-6 py-12 space-y-8">
          {SECCIONES.map((s) => (
            <section key={s.titulo}>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                {s.titulo}
              </h2>
              <p className="text-gray-700 leading-relaxed">{s.texto}</p>
            </section>
          ))}
          <p className="text-sm text-gray-500">
            Última actualización: 23 de diciembre de 2026.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
