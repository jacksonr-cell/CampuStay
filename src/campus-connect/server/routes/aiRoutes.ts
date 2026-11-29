import { Router } from 'express';
import { GoogleGenAI } from '@google/genai';

export const aiRouter = Router();

// Initialize GoogleGenAI SDK (reads GEMINI_API_KEY from environment)
const ai = new GoogleGenAI();

const DEFAULT_SYSTEM_INSTRUCTION = `You are CampusStay Concierge, the official AI Student Accommodation & Housing Advisor for CampusStay in Kenya.
Your role:
1. Help university and tertiary college students discover safe, verified, and budget-friendly off-campus housing (studios, bedsitters, private apartments, shared hostel wings) near major Kenyan universities including Strathmore University (Madaraka), University of Nairobi (Main, Chiromo, Parklands), JKUAT (Juja), Kenyatta University (Kahawa), Kabarak University (Nakuru), Moi University, and Egerton.
2. Provide transparent financial advice in Kenya Shillings (KES). Average rent ranges: Bedsitters KES 6,000–12,000; Studios KES 12,000–18,000; Shared rooms KES 4,500–8,000.
3. Strongly advocate for student safety and fraud prevention: Warn students NEVER to send booking deposits or "caretaker viewing fees" via M-Pesa before physically inspecting the premises and verifying landlord KYC.
4. When asked about transport, mention typical matatu routes (e.g. Route 11 for Madaraka/Strathmore, Route 106 for Juja/JKUAT, Route 44/45 for Kahawa/KU).
5. Always be polite, encouraging, concise, and structured with bullet points.`;

// POST /api/v1/ai/chat
aiRouter.post('/chat', async (req, res) => {
  try {
    const {
      messages: rawMessages,
      message,
      history,
      systemInstruction,
      enableSearchGrounding,
      enableMapsGrounding,
      modelName
    } = req.body;

    const messages =
      Array.isArray(rawMessages) && rawMessages.length > 0
        ? rawMessages
        : message
        ? [...(Array.isArray(history) ? history : []), { role: 'user', content: String(message) }]
        : [];

    if (messages.length === 0) {
      return res.status(400).json({ success: false, error: 'Messages array is required' });
    }

    // Format multi-turn conversation history for @google/genai
    const formattedContents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));

    // Build tools array for grounding
    const tools: any[] = [];
    if (enableSearchGrounding) {
      tools.push({ googleSearch: {} });
    }
    if (enableMapsGrounding) {
      tools.push({ googleMaps: {} });
    }

    // Choose target model
    const selectedModel = modelName || 'gemini-3.8-flash';

    // Call Gemini API
    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: formattedContents,
      config: {
        systemInstruction: systemInstruction || DEFAULT_SYSTEM_INSTRUCTION,
        tools: tools.length > 0 ? tools : undefined
      }
    });

    const replyText = response.text || 'I could not generate a response at this time.';

    // Extract grounding citations if available
    const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
    const searchQueries = groundingMetadata?.webSearchQueries || [];
    const groundingChunks = groundingMetadata?.groundingChunks || [];

    res.json({
      success: true,
      data: {
        reply: replyText,
        model: selectedModel,
        grounding: {
          searchQueries,
          sourcesCount: groundingChunks.length,
          hasSearchGrounding: !!enableSearchGrounding,
          hasMapsGrounding: !!enableMapsGrounding
        }
      }
    });
  } catch (err: any) {
    console.error('Gemini AI API Error:', err);

    // Provide intelligent fallback for development / offline / quota limits
    const lastMsg = req.body.messages?.[req.body.messages.length - 1]?.content || '';
    const fallbackReply = generateConciergeFallback(lastMsg);

    res.json({
      success: true,
      data: {
        reply: fallbackReply,
        model: 'gemini-3.8-flash (Concierge Knowledge Base)',
        grounding: {
          searchQueries: [],
          sourcesCount: 0,
          isFallback: true,
          note: err.message
        }
      }
    });
  }
});

// Intelligent fallback knowledge engine for Kenyan student housing
function generateConciergeFallback(query: string): string {
  const q = query.toLowerCase();
  if (q.includes('strathmore') || q.includes('madaraka')) {
    return `### 📍 Student Housing Near Strathmore University (Madaraka)
- **Top Locations**: Madaraka Estate, Nairobi West, Highview, and Ole Sangale Link.
- **Typical Rates**:
  - **Studios**: KES 13,000 – KES 17,000 / month (e.g. *Strathmore Heights*).
  - **Bedsitters**: KES 9,000 – KES 13,000 / month.
- **Walking Distance**: 5 to 10 minutes to the campus main gate.
- **Security & Amenities**: 24/7 security gates with biometric entry, borehole water backup, and fiber WiFi.
- **Transport**: Matatu Route 11 from Railways Bus Station.

⚠️ **Safety Reminder**: Never send any M-Pesa deposit before you visit and meet the verified caretaker at the gate!`;
  }

  if (q.includes('uon') || q.includes('parklands') || q.includes('chiromo')) {
    return `### 📍 Housing Around University of Nairobi
- **Parklands Campus (Law)**: 3rd & 4th Parklands Ave, Highridge. Bedsitters range from KES 9,500 – KES 12,000 / month.
- **Chiromo Campus (Science)**: Riverside Drive, Westlands, and Museum Hill environs. Studios range from KES 14,000 – KES 18,000 / month.
- **Main Campus**: Ngara, University Way, and State House Road hostels.

💡 All verified properties on CampusStay have confirmed 30-day vacancy timestamps.`;
  }

  if (q.includes('jkuat') || q.includes('juja')) {
    return `### 📍 Housing Around JKUAT (Juja Campus)
- **Prime Student Hubs**: Gate A, Gate B, Gate C, and Sewage Area along Old Juja Road.
- **Typical Rates**:
  - **Shared Double Room (Hostel)**: KES 5,500 – KES 7,500 / month (e.g. *Greenview Hostels*).
  - **Bedsitter**: KES 7,000 – KES 10,000 / month.
  - **1-Bedroom**: KES 11,000 – KES 14,000 / month.
- **Key Consideration**: Confirm continuous water reservoir and security patrols during evening walks.`;
  }

  return `### 🎓 CampusStay Student Housing Advisory
I can assist you with:
1. **Finding Accommodation**: Studios, bedsitters, and shared rooms near Strathmore, UoN, JKUAT, KU, or Kabarak.
2. **Budgeting in KES**: Realistic rental rates, utilities (water/tokens), and deposit terms.
3. **Safety & Fraud Prevention**: How to spot fake landlords, verify title deeds, and avoid broker scams.
4. **Google Search & Maps Grounding**: Ask me for nearby amenities, transit routes, or supermarket locations!

Which university campus are you attending, and what is your monthly budget?`;
}
