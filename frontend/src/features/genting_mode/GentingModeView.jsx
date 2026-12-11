export default function GentingModeView({ on_exit_genting }) {
  return (
    <section className="min-h-screen bg-black p-6 text-white">
      <h1 className="text-2xl font-extrabold text-amber-400">MODE GENTING (DARURAT)</h1>
      <p className="mt-2 text-base text-slate-200">Layar kontras ekstrem hemat baterai. Slot Kompas GPS, Suara Offline, Peluit SOS & SMS 2G.</p>
      <button onClick={on_exit_genting} className="mt-6 rounded border-2 border-white px-4 py-3 text-base font-bold">
        Kembali ke Mode Siaga
      </button>
    </section>
  );
}
