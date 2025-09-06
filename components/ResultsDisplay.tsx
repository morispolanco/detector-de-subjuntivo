import React from 'react';
import * as XLSX from 'xlsx';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  HeadingLevel,
  WidthType,
  AlignmentType,
  ShadingType
} from 'docx';
import saveAs from 'file-saver';
import type { SubjunctiveInstance, AnalysisResult } from '../types';
import QuantitativeAnalysis from './QuantitativeAnalysis';

interface ResultsDisplayProps {
  isLoading: boolean;
  results: AnalysisResult[] | null;
  onAnalyzeNew: () => void;
}

const renderHighlightedText = (text: string, results: SubjunctiveInstance[]): React.ReactNode => {
    if (!results || results.length === 0) {
        return <p className="whitespace-pre-wrap">{text}</p>;
    }
    
    const phrases = results.map(r => r.frase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length);
    if (phrases.length === 0) return <p className="whitespace-pre-wrap">{text}</p>;

    const regex = new RegExp(`(${phrases.join('|')})`, 'g');
    const parts = text.split(regex);
  
    return (
      <p className="whitespace-pre-wrap leading-relaxed">
        {parts.map((part, index) => 
          phrases.includes(part) ? (
            <mark key={index} className="bg-cyan-400/30 text-cyan-300 rounded px-1 py-0.5">
              {part}
            </mark>
          ) : (
            <span key={index}>{part}</span>
          )
        )}
      </p>
    );
};

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ isLoading, results, onAnalyzeNew }) => {
  if (isLoading) {
    return null;
  }

  if (!results) {
    return null;
  }

  const successfulAnalyses = results.filter(r => r.status === 'fulfilled' && r.data);
  const failedAnalyses = results.filter(r => r.status === 'rejected');
  const totalSubjunctives = successfulAnalyses.reduce((sum, r) => sum + (r.data?.length || 0), 0);
  
  const handleExportAllExcel = () => {
    const workbook = XLSX.utils.book_new();

    successfulAnalyses.forEach(analysis => {
        if (analysis.data && analysis.data.length > 0) {
            const dataToExport = analysis.data.map(instance => ({
                Frase: instance.frase,
                Verbo: instance.verbo,
                Explicacion: instance.explicacion,
                Categoria: instance.categoria
            }));
            
            const worksheet = XLSX.utils.json_to_sheet(dataToExport);
            const sheetName = analysis.fileName.replace(/[\\/*?[\]]/g, "").substring(0, 31);
            XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
        }
    });

    if (workbook.SheetNames.length > 0) {
        XLSX.writeFile(workbook, "analisis_subjuntivo.xlsx");
    }
  };
  
  const handleExportWord = async () => {
    const createHighlightedParagraphs = (text: string, results: SubjunctiveInstance[]): Paragraph[] => {
      if (!results || results.length === 0) {
        return text.split('\n').map(line => new Paragraph(line));
      }
    
      const phrases = results.map(r => r.frase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length);
      if (phrases.length === 0) return text.split('\n').map(line => new Paragraph(line));
      const regex = new RegExp(`(${phrases.join('|')})`, 'g');
      
      const paragraphs: Paragraph[] = [];
      const lines = text.split('\n');

      lines.forEach(line => {
        if (line.trim() === '') {
            paragraphs.push(new Paragraph(''));
            return;
        }

        const parts = line.split(regex);
        const textRuns = parts.filter(part => part).map(part => {
            if (phrases.includes(part)) {
                return new TextRun({
                    text: part,
                    shading: {
                        type: ShadingType.CLEAR,
                        fill: "ADD8E6", // Light Blue
                    },
                });
            } else {
                return new TextRun(part);
            }
        });

        paragraphs.push(new Paragraph({ children: textRuns }));
      });
      
      return paragraphs;
    };


    const sections = [];

    // Title and Date
    sections.push(new Paragraph({
      text: "Informe de Análisis de Subjuntivo",
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    }));
    sections.push(new Paragraph({
      children: [new TextRun({
        text: `Generado el: ${new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}`,
        italics: true,
      })],
      alignment: AlignmentType.CENTER,
    }));
    sections.push(new Paragraph({ text: "" })); // Spacer

    // Overall Summary
    sections.push(new Paragraph({ text: "Resumen General", heading: HeadingLevel.HEADING_1 }));
    sections.push(new Paragraph({
      children: [
        new TextRun({ text: "Archivos Procesados: ", bold: true }),
        new TextRun(String(results.length)),
      ]
    }));
    sections.push(new Paragraph({
      children: [
        new TextRun({ text: "Análisis con Éxito: ", bold: true }),
        new TextRun(String(successfulAnalyses.length)),
      ]
    }));
    sections.push(new Paragraph({
      children: [
        new TextRun({ text: "Análisis Fallidos: ", bold: true }),
        new TextRun(String(failedAnalyses.length)),
      ]
    }));
    sections.push(new Paragraph({
      children: [
        new TextRun({ text: "Total de Instancias Encontradas: ", bold: true }),
        new TextRun(String(totalSubjunctives)),
      ]
    }));
    sections.push(new Paragraph({ text: "" })); // Spacer

    // Detailed successful analyses
    successfulAnalyses.forEach(analysis => {
      if (!analysis.data) return;

      sections.push(new Paragraph({ text: `Detalles de: ${analysis.fileName}`, heading: HeadingLevel.HEADING_1 }));

      // Quantitative Analysis
      const categoryCounts = analysis.data.reduce((acc, instance) => {
        const category = instance.categoria || 'Sin categoría';
        acc[category] = (acc[category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      sections.push(new Paragraph({ text: "Análisis Cuantitativo", heading: HeadingLevel.HEADING_2 }));
      Object.entries(categoryCounts).forEach(([category, count]) => {
          sections.push(new Paragraph({
              children: [
                  new TextRun({ text: `${category}: `, bold: true }),
                  new TextRun(String(count)),
              ],
              bullet: { level: 0 }
          }));
      });
      sections.push(new Paragraph({ text: "" })); // Spacer

      // Highlighted Text
      if (analysis.data.length > 0) {
        sections.push(new Paragraph({ text: "Texto con Subjuntivos Resaltados", heading: HeadingLevel.HEADING_2 }));
        const highlightedParagraphs = createHighlightedParagraphs(analysis.originalText, analysis.data);
        sections.push(...highlightedParagraphs);
        sections.push(new Paragraph({ text: "" })); // Spacer
      }
    });

    // Failed analyses
    if (failedAnalyses.length > 0) {
        sections.push(new Paragraph({ text: "Archivos con Errores", heading: HeadingLevel.HEADING_1 }));
        failedAnalyses.forEach(analysis => {
            sections.push(new Paragraph({
                children: [
                    new TextRun({ text: `${analysis.fileName}: `, bold: true }),
                    new TextRun({ text: analysis.error || "Error desconocido", italics: true }),
                ]
            }));
        });
    }

    const doc = new Document({ sections: [{ children: sections }] });

    Packer.toBlob(doc).then(blob => {
      saveAs(blob, "resumen_analisis_subjuntivo.docx");
    });
  };


  return (
    <div className="max-w-4xl mx-auto mt-6 space-y-6">
      <div className="bg-slate-800 rounded-lg shadow-xl p-6">
        <h3 className="text-2xl font-semibold mb-4 text-cyan-400 text-center">Resumen del Lote</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="bg-slate-900/50 p-3 rounded-lg"><p className="text-2xl font-bold text-cyan-300">{results.length}</p><p className="text-xs text-slate-400">Archivos Procesados</p></div>
          <div className="bg-slate-900/50 p-3 rounded-lg"><p className="text-2xl font-bold text-green-400">{successfulAnalyses.length}</p><p className="text-xs text-slate-400">Con Éxito</p></div>
          <div className="bg-slate-900/50 p-3 rounded-lg"><p className="text-2xl font-bold text-red-400">{failedAnalyses.length}</p><p className="text-xs text-slate-400">Fallidos</p></div>
          <div className="bg-slate-900/50 p-3 rounded-lg"><p className="text-2xl font-bold text-cyan-300">{totalSubjunctives}</p><p className="text-xs text-slate-400">Instancias Totales</p></div>
        </div>
        <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={handleExportAllExcel}
            disabled={successfulAnalyses.length === 0}
            className="px-6 py-2 bg-transparent border border-cyan-600 text-cyan-400 font-bold rounded-lg hover:bg-cyan-600 hover:text-white disabled:border-slate-600 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors duration-300"
          >
            Exportar a Excel (.xlsx)
          </button>
          <button
            onClick={handleExportWord}
            disabled={results.length === 0}
            className="px-6 py-2 bg-transparent border border-cyan-600 text-cyan-400 font-bold rounded-lg hover:bg-cyan-600 hover:text-white disabled:border-slate-600 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors duration-300"
          >
            Exportar Resumen a Word (.docx)
          </button>
          <button
            onClick={onAnalyzeNew}
            className="px-6 py-2 bg-cyan-600 text-white font-bold rounded-lg hover:bg-cyan-500 transition-colors duration-300"
          >
            Analizar Nuevos Archivos
          </button>
        </div>
      </div>

      {results.map((result, index) => (
        <details key={index} className="bg-slate-800 rounded-lg shadow-xl open:ring-1 open:ring-cyan-600 transition-shadow">
          <summary className={`flex justify-between items-center text-lg font-semibold p-4 cursor-pointer rounded-t-lg ${result.status === 'rejected' ? 'text-red-400' : 'text-cyan-400'}`}>
            <span>{result.fileName}</span>
            <span className={`text-sm px-2 py-0.5 rounded-full ${result.status === 'rejected' ? 'bg-red-900/50' : 'bg-cyan-900/50'}`}>
              {result.status === 'fulfilled' ? `${result.data?.length || 0} instancias` : 'Fallido'}
            </span>
          </summary>
          <div className="p-4 border-t border-slate-700 bg-black/10 rounded-b-lg">
            {result.status === 'rejected' ? (
                <div className="text-red-300">
                    <p><span className="font-bold">Error:</span> {result.error}</p>
                </div>
            ) : result.data && result.data.length > 0 ? (
              <div className="space-y-6">
                <QuantitativeAnalysis results={result.data} />
                <div>
                    <h4 className="text-xl font-semibold mb-4 text-cyan-400">Texto con Subjuntivos Resaltados</h4>
                    <div className="bg-slate-900 p-4 rounded-md border border-slate-700 max-h-96 overflow-y-auto">
                        {renderHighlightedText(result.originalText, result.data)}
                    </div>
                </div>
                 <div>
                    <h4 className="text-xl font-semibold mb-4 text-cyan-400">Instancias Encontradas</h4>
                    <ul className="space-y-4">
                        {result.data.map((instance, i) => (
                            <li key={i} className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
                                <p className="font-mono text-lg text-cyan-300"><span className="font-bold">Verbo:</span> {instance.verbo}</p>
                                <blockquote className="mt-2 pl-4 border-l-2 border-slate-600 text-slate-300 italic">"{instance.frase}"</blockquote>
                                <p className="mt-3 text-slate-400"><span className="font-semibold text-slate-200">Razón:</span> {instance.explicacion}</p>
                                <div className="mt-3"><span className="text-xs font-medium mr-2 px-2.5 py-0.5 rounded-full bg-slate-700 text-slate-300">{instance.categoria}</span></div>
                            </li>
                        ))}
                    </ul>
                </div>
              </div>
            ) : (
                <p className="text-slate-300 text-center py-4">No se encontraron instancias del modo subjuntivo en este archivo.</p>
            )}
          </div>
        </details>
      ))}
    </div>
  );
};

export default ResultsDisplay;