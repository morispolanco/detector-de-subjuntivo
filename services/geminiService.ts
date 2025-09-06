import { GoogleGenAI, Type } from "@google/genai";
import type { SubjunctiveInstance } from '../types';

if (!process.env.API_KEY) {
    throw new Error("La variable de entorno API_KEY no está configurada.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      frase: {
        type: Type.STRING,
        description: "La cláusula exacta que contiene el verbo en subjuntivo."
      },
      verbo: {
        type: Type.STRING,
        description: "El verbo conjugado en modo subjuntivo."
      },
      explicacion: {
        type: Type.STRING,
        description: "Una breve explicación de por qué se usa el subjuntivo en este caso (e.g., expresión de deseo, duda, cláusula de finalidad, etc.)."
      },
      categoria: {
        type: Type.STRING,
        description: "La categoría gramatical del uso del subjuntivo. Debe ser una de las siguientes: 'Deseo/Voluntad', 'Duda/Negación', 'Emoción/Sentimiento', 'Expresión Impersonal', 'Cláusula Adjetiva', 'Cláusula Adverbial', 'Otro'."
      },
    },
    required: ["frase", "verbo", "explicacion", "categoria"],
  },
};

export const findSubjunctives = async (text: string): Promise<SubjunctiveInstance[]> => {
  const prompt = `
    Analiza el siguiente texto en español. Tu tarea es identificar todas las cláusulas que utilizan el modo subjuntivo, con una exclusión importante.

    Regla de Exclusión Principal: NO debes identificar el subjuntivo imperfecto (ej. 'fuera', 'tuviera', 'quisiera') cuando se usa en la cláusula 'si' de una oración condicional hipotética. Por ejemplo, en "Si yo fuera rico...", la palabra 'fuera' debe ser ignorada. Tu enfoque debe estar en los usos del subjuntivo para expresar deseos, dudas, emociones, etc., no en situaciones hipotéticas o potenciales. Además, nunca confundas el modo condicional (ej. 'sería', 'tendría') con el subjuntivo.

    Regla Crítica de Máxima Prioridad: Debes analizar el contexto de cada frase con extremo cuidado para no confundir el modo subjuntivo con el imperativo. Muchas formas verbales son idénticas (por ejemplo, para 'usted': hable, coma, viva). La única forma de diferenciarlos es por el contexto.
    - Subjuntivo: Generalmente introducido por conjunciones como 'que' en expresiones de deseo, duda, emoción, etc. (ej., 'Espero que hable con claridad', 'Dudo que coma eso').
    - Imperativo: Expresa una orden o mandato directo (ej., 'Hable con claridad, por favor', 'Coma la verdura').
    Si después de analizar el contexto, una forma verbal todavía puede ser interpretada como imperativo O subjuntivo, es ambiguo. En casos de ambigüedad, debes IGNORARLO por completo. No lo incluyas en el análisis. Tu objetivo principal es la precisión absoluta, incluso si eso significa omitir casos dudosos.

    Devuelve el resultado como un arreglo de objetos JSON. Cada objeto debe representar una única instancia de subjuntivo encontrada y debe contener las siguientes propiedades:
    - "frase": La cláusula exacta que contiene el verbo en subjuntivo.
    - "verbo": El verbo específico que está conjugado en modo subjuntivo.
    - "explicacion": Una explicación concisa y clara de la razón gramatical por la que se usa el subjuntivo en ese contexto.
    - "categoria": Clasifica el uso del subjuntivo en una de las siguientes categorías: 'Deseo/Voluntad', 'Duda/Negación', 'Emoción/Sentimiento', 'Expresión Impersonal', 'Cláusula Adjetiva', 'Cláusula Adverbial', 'Otro'.

    Si el texto no contiene ninguna instancia del modo subjuntivo, devuelve un arreglo vacío [].

    Texto para analizar:
    ---
    ${text}
    ---
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0,
      },
    });

    const jsonString = response.text.trim();
    if (!jsonString) {
        console.warn("La respuesta de la API estaba vacía.");
        return [];
    }

    const parsedResponse = JSON.parse(jsonString);
    return parsedResponse as SubjunctiveInstance[];
  } catch (error) {
    console.error("Error al llamar a la API de Gemini:", error);
    throw new Error("No se pudo obtener una respuesta válida de la API de Gemini.");
  }
};