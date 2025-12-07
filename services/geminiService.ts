
import { GoogleGenAI, Type } from "@google/genai";
import { MeetingMinutes, ComplianceIssue, ExecutiveBrief, CrisisPlan } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to convert File to Base64
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });
};

export const generateMeetingMinutes = async (transcript: string): Promise<MeetingMinutes> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are an expert government meeting secretary. 
      Analyze the following meeting transcript/notes and produce structured minutes for instant clarity.
      
      Transcript:
      "${transcript}"
      
      Extract the following strictly:
      1. Executive Summary: A concise overview (max 3 sentences).
      2. Key Points: A list of the main topics discussed (bullet points).
      3. Decisions: Operational choices made during the meeting.
      4. Resolutions: Formal agreements or votes passed.
      5. Risks: Any potential risks or blockers mentioned.
      6. Action Items: Specific tasks with assignees and deadlines.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            keyPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            decisions: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            resolutions: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            risks: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            actionItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  description: { type: Type.STRING },
                  assigneeId: { type: Type.STRING, description: "Name of person or 'Unassigned'" },
                  deadline: { type: Type.STRING, description: "YYYY-MM-DD or 'TBD'" },
                  priority: { type: Type.STRING, enum: ["HIGH", "MEDIUM", "LOW"] }
                }
              }
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as MeetingMinutes;
    }
    throw new Error("No text returned from model");
  } catch (error) {
    console.error("Gemini Error:", error);
    throw error;
  }
};

export const generateMeetingAgenda = async (topic: string, currentAgenda: string[] = []): Promise<string[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are an expert meeting facilitator. 
      Create a professional, concise meeting agenda based on the following request: "${topic}".
      
      ${currentAgenda.length > 0 ? `The user already has these items, integrate or refine them if requested: ${JSON.stringify(currentAgenda)}` : ''}
      
      Return ONLY a JSON array of strings, where each string is a distinct agenda item. 
      Do not include time durations unless explicitly asked.
      Keep items actionable and clear.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as string[];
    }
    return [];
  } catch (error) {
    console.error("Gemini Agenda Error:", error);
    throw error;
  }
};

export const generateDailyPlan = async (input: string): Promise<{text: string, priority: 'HIGH'|'MEDIUM'|'LOW'}[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are a personal productivity assistant. 
      The user will give you a "brain dump" of tasks or a description of their day.
      
      User Input: "${input}"
      
      Your goal is to:
      1. Break this down into clear, actionable single-step tasks.
      2. Prioritize them logically (What should be done first? What is most urgent?).
      3. Return a JSON array where the first item is the most important to do first.
      
      Return Format: JSON Array of objects with 'text' and 'priority' (HIGH, MEDIUM, LOW).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              priority: { type: Type.STRING, enum: ["HIGH", "MEDIUM", "LOW"] }
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (error) {
    console.error("Gemini ToDo Error:", error);
    throw error;
  }
};

// REAL AI Transcription
export const transcribeAudio = async (file: File): Promise<string> => {
  try {
    const base64Data = await fileToBase64(file);
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: file.type || "audio/mp3",
              data: base64Data
            }
          },
          { text: "Transcribe this audio meeting recording verbatim. Identify speakers if possible (Speaker A, Speaker B, etc. or names if mentioned). Add timestamps every ~30 seconds or at speaker changes." }
        ]
      }
    });
    
    return response.text || "Transcription unavailable.";
  } catch (error) {
    console.error("Transcription Error:", error);
    throw new Error("Failed to transcribe audio.");
  }
};

// NEW: Knowledge Base Q&A
export const queryKnowledgeBase = async (query: string, context: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are an intelligent knowledge base assistant for a government agency.
      User Query: "${query}"
      
      Relevant Context (Meetings & Actions):
      ${context}
      
      Answer the user's query comprehensively based ONLY on the context provided. If the answer is not in the context, clearly state that information is missing.`
    });
    return response.text || "No answer generated.";
  } catch (error) {
    console.error("KB Query Error:", error);
    return "Error generating answer.";
  }
};

// NEW: AI Policy Compliance Guardrails
export const checkPolicyCompliance = async (decisions: string[]): Promise<ComplianceIssue[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are an AI Compliance Officer for the government.
      Your job is to analyze the following meeting decisions against standard government protocols and mock laws.
      
      Decisions to Analyze:
      ${JSON.stringify(decisions)}
      
      Mock Legal Framework (use these to find violations):
      1. "Fiscal Responsibility Act 2024": No department may overrun budget by >10% without written Parliament approval.
      2. "Hiring Freeze Order #402": No new permanent staff can be hired in Q3 or Q4.
      3. "Cyber Security Standard 9001": All data frameworks must be vetted by ICT Directorate for 4 weeks before adoption.
      
      If a decision violates a policy, flag it. If no violation, return empty array.
      
      Return JSON Array of ComplianceIssue objects.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              severity: { type: Type.STRING, enum: ["HIGH", "MEDIUM", "LOW"] },
              decisionText: { type: Type.STRING },
              policyReference: { type: Type.STRING },
              description: { type: Type.STRING }
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as ComplianceIssue[];
    }
    return [];
  } catch (error) {
    console.error("Compliance Check Error:", error);
    return [];
  }
};

// NEW: Executive Briefing Agent
export const generateExecutiveBrief = async (agenda: string[], prevMinutesSummary?: string): Promise<ExecutiveBrief> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are a high-level executive assistant to a government minister.
      Prepare a 1-page "Pre-Meeting Brief" based on the provided Agenda and (optional) Previous Meeting Summary.
      
      Agenda for upcoming meeting: ${JSON.stringify(agenda)}
      Previous Meeting Summary: ${prevMinutesSummary || "None available."}
      
      Output structured briefing data.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "Strategic context (Why are we meeting?)" },
            unresolvedIssues: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Issues carried over from last time" },
            decisionContext: { type: Type.STRING, description: "What key decisions need to be made today?" },
            generatedAt: { type: Type.STRING }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as ExecutiveBrief;
    }
    throw new Error("Brief generation failed");
  } catch (error) {
    console.error("Briefing Error", error);
    throw error;
  }
};

// NEW: FOIA Redaction Engine
export const generateRedactedContent = async (text: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are a FOIA (Freedom of Information Act) Officer. 
      Redact the following text for public release.
      
      Instructions:
      1. Identify PII (names, phone numbers, email addresses).
      2. Identify specific financial figures (dollar amounts).
      3. Identify sensitive security terms (passwords, codes).
      4. REPLACE these with [REDACTED].
      5. Return the full text with redactions applied. Do not summarize.
      
      Text to Redact:
      "${text}"`
    });

    if (response.text) {
      return response.text;
    }
    return text;
  } catch (error) {
    console.error("Redaction Error", error);
    return text;
  }
};

// NEW: Crisis Response Plan Generator
export const generateCrisisPlan = async (incident: string): Promise<CrisisPlan> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are a Crisis Management Expert for a government agency.
      Incident: "${incident}"
      
      Generate a structured response plan. Focus on immediate mitigation, communication, and key stakeholders.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            immediateActions: { type: Type.ARRAY, items: { type: Type.STRING } },
            communicationDraft: { type: Type.STRING },
            stakeholdersToNotify: { type: Type.ARRAY, items: { type: Type.STRING } },
            severityLevel: { type: Type.STRING, enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] }
          }
        }
      }
    });
    
    if (response.text) {
      return JSON.parse(response.text) as CrisisPlan;
    }
    throw new Error("No plan generated");
  } catch (error) {
    console.error("Crisis Plan Error:", error);
    throw error;
  }
};
