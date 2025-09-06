import React from 'react';

const examples = [
  {
    label: "Deseos y Dudas",
    text: "Ojalá que llueva café en el campo. Dudo que él sepa la respuesta. Es importante que estudies para el examen.",
  },
  {
    label: "Cláusulas Adjetivas",
    text: "Busco un libro que tenga muchas ilustraciones. No hay nadie que pueda ayudarme.",
  },
  {
    label: "Cláusulas Finales",
    text: "Te lo explico para que entiendas mejor. Me iré antes de que llegue mi jefe.",
  },
  {
    label: "Expresiones Impersonales",
    text: "Es necesario que hagamos algo al respecto. Es una lástima que no puedas venir a la fiesta.",
  }
];

interface ExampleTextsProps {
  onExampleSelect: (text: string) => void;
}

const ExampleTexts: React.FC<ExampleTextsProps> = ({ onExampleSelect }) => {
  return (
    <div className="mt-4">
      <p className="text-sm text-slate-400 mb-2 text-center">O prueba con un ejemplo:</p>
      <div className="flex flex-wrap gap-2 justify-center">
        {examples.map((example) => (
          <button
            key={example.label}
            onClick={() => onExampleSelect(example.text)}
            className="px-3 py-1 bg-slate-700 text-slate-300 text-sm rounded-full hover:bg-slate-600 hover:text-white transition-colors duration-200"
          >
            {example.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ExampleTexts;