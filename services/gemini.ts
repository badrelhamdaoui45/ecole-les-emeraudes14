import { GoogleGenAI } from "@google/genai";

const getAIClient = () => {
  // Safely access environment variables
  const env = (import.meta as any).env || {};
  const apiKey = env.VITE_API_KEY;
  
  if (!apiKey) {
    console.warn("Gemini API Key is missing. Please check your .env file or Vercel Environment Variables.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

// Helper to convert File to Base64 string (raw data, no header)
const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const generateSessionContent = async (topic: string, type: 'description' | 'quiz'): Promise<string> => {
  const ai = getAIClient();
  if (!ai) return "AI Service Unavailable (Missing API Key)";

  try {
    const model = 'gemini-2.5-flash';
    let prompt = "";
    
    if (type === 'description') {
      prompt = `Create a short, engaging description for a physical education session about "${topic}". Include 3 key learning objectives. Keep it under 150 words.`;
    } else {
      prompt = `Create 3 multiple choice exam questions for a PE class session about "${topic}". Include the correct answer. Format as simple text.`;
    }

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 } 
      }
    });
    
    return response.text || "No content generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Failed to generate content. Please try again.";
  }
};

export const extractStudentNamesFromImage = async (imageFile: File): Promise<string[]> => {
  const ai = getAIClient();
  if (!ai) throw new Error("AI Service Unavailable. Check API Key.");

  try {
    const base64Data = await fileToGenerativePart(imageFile);
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: imageFile.type,
              data: base64Data
            }
          },
          {
            text: "Extract the list of student names from this image. Return ONLY the names, one per line. Do not include numbers, grades, dates, or headers. Just the First and Last names."
          }
        ]
      }
    });

    const text = response.text || "";
    // Split by newline and clean up
    return text.split('\n').map(name => name.trim()).filter(name => name.length > 0);

  } catch (error) {
    console.error("Gemini Vision Error:", error);
    throw new Error("Failed to extract names from image.");
  }
};