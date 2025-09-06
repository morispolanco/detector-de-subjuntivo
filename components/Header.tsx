import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-slate-800 text-white p-4 text-center shadow-lg sticky top-0 z-10">
      <h1 className="text-3xl font-bold text-cyan-400">Detector de Subjuntivo</h1>
      <p className="text-slate-300 mt-1">
        Analiza archivos de texto en español con IA para encontrar el modo subjuntivo.
      </p>
    </header>
  );
};

export default Header;