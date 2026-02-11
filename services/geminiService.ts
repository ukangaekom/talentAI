import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const MODEL_TEXT = 'gemini-3-flash-preview';

export const generateJobRequirements = async (role: string, location: string, industry: string): Promise<string> => {
  if (!apiKey) return "API Key missing. Please provide requirements manually.";

  try {
    const prompt = `Write a concise but professional list of job requirements for a ${role} position in ${location} within the ${industry} industry. Format as a bulleted list. Limit to 150 words.`;
    
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: prompt,
    });

    return response.text || "Could not generate requirements.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error generating requirements. Please try again.";
  }
};

export const analyzeApplicantFit = async (job: any, applicant: any): Promise<{ score: number; analysis: string }> => {
  if (!apiKey) return { score: 0, analysis: "AI Analysis unavailable without API Key." };

  try {
    const parts: any[] = [];

    const promptText = `
      Act as a strict HR recruiter. Analyze the fit of this applicant for the job.
      
      JOB DETAILS:
      Role: ${job.title}
      Location: ${job.location}
      Requirements: ${job.requirements}
      Age Range: ${job.minAge} - ${job.maxAge}

      APPLICANT DETAILS:
      Name: ${applicant.name}
      Age: ${applicant.age}
      Gender: ${applicant.gender}
      Qualification: ${applicant.qualification}
      Desired Job: ${applicant.desiredJob}
      Skills: ${applicant.skills ? applicant.skills.join(', ') : 'Not listed'}
      
      Task:
      1. Determine a match score from 0 to 100 based on skills, age requirements, qualification, and desired job alignment.
      2. Provide a 1-sentence analysis of why they fit or don't fit.
    `;

    parts.push({ text: promptText });

    // If CV exists and is an image or PDF, we could attach it. 
    if (applicant.cvBase64 && applicant.cvMimeType) {
        // Simple base64 cleanup if needed
        const base64Data = applicant.cvBase64.split(',')[1]; 
        parts.push({
            inlineData: {
                mimeType: applicant.cvMimeType,
                data: base64Data
            }
        });
    }

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            analysis: { type: Type.STRING }
          }
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No response from AI");
    
    return JSON.parse(jsonText);

  } catch (error) {
    console.error("Gemini Match Error:", error);
    return { score: 0, analysis: "Could not analyze fit due to an error." };
  }
};