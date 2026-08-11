import Link from "next/link";

// Sin esto, una URL mal escrita mostraba el 404 crudo de Next, sin marca ni
// forma de volver.
export default function NoEncontrado() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm font-semibold tracking-wide text-emerald-600 uppercase">
        PPT HR
      </p>
      <h1 className="mt-3 text-2xl font-semibold text-ink sm:text-3xl">
        Esta página no existe
      </h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-copy">
        El enlace puede estar incompleto o haber caducado. Si venía de un correo
        nuestro, revisa que se haya copiado entero.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
      >
        Ir al inicio
      </Link>
    </main>
  );
}
