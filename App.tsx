import React, { useState, useCallback, useRef } from 'react';
import type { SubjunctiveInstance, AnalysisResult } from './types';
import { findSubjunctives } from './services/geminiService';
import Header from './components/Header';
import ResultsDisplay from './components/ResultsDisplay';
import LoadingSpinner from './components/LoadingSpinner';

const App: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (selectedFiles: FileList | null) => {
    if (selectedFiles && selectedFiles.length > 0) {
      const newFiles = Array.from(selectedFiles).filter(file => file.type === 'text/plain');
      if (newFiles.length !== selectedFiles.length) {
          setError("Por favor, sube solo archivos de texto plano (.txt).");
      } else {
          setError(null);
      }
      setFiles(prevFiles => [...prevFiles, ...newFiles]);
      setAnalysisResults(null);
    }
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileChange(e.dataTransfer.files);
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
    if (files.length === 1) setError(null);
  };

  const handleAnalyzeClick = useCallback(async () => {
    if (files.length === 0) {
      setError('Por favor, selecciona uno o más archivos para analizar.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setAnalysisResults(null);

    const analysisPromises = files.map(file => {
      return new Promise<AnalysisResult>((resolve) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
          const content = e.target?.result as string;
          try {
            const data = await findSubjunctives(content);
            resolve({
              fileName: file.name,
              status: 'fulfilled',
              data,
              error: null,
              originalText: content,
            });
          } catch (err: any) {
            resolve({
              fileName: file.name,
              status: 'rejected',
              data: null,
              error: err.message || 'Error durante el análisis en la API.',
              originalText: content,
            });
          }
        };
        reader.onerror = () => {
          resolve({
            fileName: file.name,
            status: 'rejected',
            data: null,
            error: 'Error al leer el archivo.',
            originalText: '',
          });
        };
        reader.readAsText(file, 'UTF-8');
      });
    });

    try {
      const allResults = await Promise.all(analysisPromises);
      
      // Ordenar resultados: mayor frecuencia primero, luego por nombre de archivo.
      allResults.sort((a, b) => {
        const countA = a.data?.length ?? 0;
        const countB = b.data?.length ?? 0;
        
        if (countB !== countA) {
          return countB - countA; // Orden descendente por cantidad
        }
        
        // Si las cantidades son iguales, ordenar por nombre de archivo
        return a.fileName.localeCompare(b.fileName);
      });

      setAnalysisResults(allResults);
    } catch (err) {
      console.error(err);
      setError('Ocurrió un error inesperado durante el proceso de análisis.');
    } finally {
      setIsLoading(false);
    }
  }, [files]);

  const handleAnalyzeNew = useCallback(() => {
    setFiles([]);
    setAnalysisResults(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 font-sans">
      <Header />
      <main className="container mx-auto p-4 md:p-8">
        {!analysisResults && (
            <div className="bg-slate-800 rounded-lg shadow-xl p-6 max-w-4xl mx-auto">
              <h2 className="text-2xl font-semibold mb-4 text-cyan-400">Sube tus archivos de texto</h2>
              
              <div 
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={openFileDialog}
                className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-200 ${isDragging ? 'border-cyan-500 bg-slate-700/50' : 'border-slate-600 hover:border-cyan-600 hover:bg-slate-700/30'}`}
              >
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".txt"
                    onChange={(e) => handleFileChange(e.target.files)}
                    className="hidden"
                    aria-label="Selector de archivos"
                />
                <p className="text-slate-400">Arrastra y suelta tus archivos aquí, o haz clic para seleccionarlos.</p>
                <p className="text-xs text-slate-500 mt-1">(Solo archivos .txt)</p>
              </div>

              {files.length > 0 && (
                <div className="mt-4">
                  <h3 className="font-semibold text-slate-300 mb-2">Archivos seleccionados:</h3>
                  <ul className="space-y-2">
                    {files.map((file, index) => (
                      <li key={index} className="flex justify-between items-center bg-slate-900 p-2 rounded-md">
                        <span className="text-sm text-slate-300 truncate">{file.name}</span>
                        <button onClick={() => removeFile(index)} className="text-red-400 hover:text-red-300 ml-2 text-xs font-bold">QUITAR</button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 text-center">
                <button
                  onClick={handleAnalyzeClick}
                  disabled={isLoading || files.length === 0}
                  className="px-8 py-3 bg-cyan-600 text-white font-bold rounded-lg hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 flex items-center justify-center mx-auto"
                >
                  {isLoading && <LoadingSpinner />}
                  {isLoading ? 'Analizando...' : `Analizar ${files.length} ${files.length === 1 ? 'archivo' : 'archivos'}`}
                </button>
              </div>
            </div>
        )}
        
        {error && !analysisResults && (
            <div className="max-w-4xl mx-auto mt-6 bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg" role="alert">
                <p className="font-bold">Error</p>
                <p>{error}</p>
            </div>
        )}

        <ResultsDisplay
          isLoading={isLoading}
          results={analysisResults}
          onAnalyzeNew={handleAnalyzeNew}
        />
      </main>
    </div>
  );
};

export default App;