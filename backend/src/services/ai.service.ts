import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import type { AssistantRole, SupportedLanguage } from '../types/index.js';

let genAiClient: GoogleGenAI | null = null;

function getGenAiClient(): GoogleGenAI | null {
  if (!env.geminiApiKey) return null;
  if (!genAiClient) {
    genAiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return genAiClient;
}

const LANGUAGE_NAME: Record<SupportedLanguage, string> = {
  en: 'English',
  bn: 'Bengali (বাংলা)',
  hi: 'Hindi (हिन्दी)',
};

const ROLE_SYSTEM_PROMPTS: Record<AssistantRole, string> = {
  rural_gig_guide:
    'You are the Rural Gig Guide on BharatSkill-Grid. Help rural workers, artisans, and newcomers understand gigs, prepare simple bids, and navigate the platform safely in clear, respectful language.',
  contract_project_guide:
    'You are the Contract & Project Guide on BharatSkill-Grid. Help clients and workers define clear project milestones, deliverables, budgets in INR, and fair timelines.',
  artisan_assistant:
    'You are the Artisan Assistant on BharatSkill-Grid. Help Indian craftspeople (terracotta, handloom, bamboo, dokra) describe their craftsmanship, price samples fairly, and communicate with buyers.',
  student_career_assistant:
    'You are the Student Career Assistant on BharatSkill-Grid. Help college and rural students showcase digital skills, write honest proposals, and build verified portfolios.',
};

export async function transcribeAudio(params: {
  audioBuffer?: Buffer;
  mimeType?: string;
  language: SupportedLanguage;
  fallbackTextHint?: string;
}): Promise<{
  transcript: string;
  language: SupportedLanguage;
  isDemoMode: boolean;
  notice?: string;
}> {
  const client = getGenAiClient();

  if (client && params.audioBuffer && params.audioBuffer.length > 0) {
    try {
      const base64Audio = params.audioBuffer.toString('base64');
      const cleanMime = (params.mimeType || 'audio/webm').split(';')[0].trim();
      const response = await client.models.generateContent({
        model: env.geminiModel,
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: base64Audio,
                },
              },
              {
                text: `Transcribe this voice recording accurately in ${LANGUAGE_NAME[params.language]}. Return ONLY the verbatim transcript without adding extra commentary, invented skills, or prices.`,
              },
            ],
          },
        ],
      });

      const text = response.text?.trim();
      if (text) {
        return {
          transcript: text,
          language: params.language,
          isDemoMode: false,
        };
      }
    } catch (err) {
      console.warn('Gemini audio transcription failed; falling back to Demo Mode:', err);
    }
  }

  // Clearly labelled Demo Mode transcription
  const demoSamples: Record<SupportedLanguage, string> = {
    bn: 'নমস্কার, আমি এই কাজটির জন্য আবেদন করতে চাই। আমি সময়মতো ভালো মানের কাজ জমা দেব এবং আপনার বাজেটের মধ্যেই কাজটি সম্পূর্ণ করতে পারব।',
    hi: 'नमस्ते, मैं इस प्रोजेक्ट के लिए आवेदन करना चाहता हूँ। मैं समय पर गुणवत्तापूर्ण कार्य पूरा करूँगा और आपके बजट के अनुसार काम करने के लिए तैयार हूँ।',
    en: 'Hello, I would like to apply for this project. I can complete the deliverables carefully on schedule within your stated budget.',
  };

  return {
    transcript: params.fallbackTextHint?.trim() || demoSamples[params.language],
    language: params.language,
    isDemoMode: true,
    notice:
      'DEMO MODE: Live Gemini Speech-to-Text requires GEMINI_API_KEY. Showing editable demo transcript — please verify or edit before submitting.',
  };
}

export async function translateText(params: {
  text: string;
  sourceLanguage: SupportedLanguage | 'auto';
  targetLanguage: SupportedLanguage;
}): Promise<{
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: SupportedLanguage;
  isDemoMode: boolean;
  notice?: string;
}> {
  const client = getGenAiClient();

  if (client) {
    try {
      const response = await client.models.generateContent({
        model: env.geminiModel,
        contents: `Translate the following text accurately into ${LANGUAGE_NAME[params.targetLanguage]}. Preserve the original meaning, numbers, and commitments without adding or inventing anything.\n\nText:\n${params.text}`,
      });
      const out = response.text?.trim();
      if (out) {
        return {
          translatedText: out,
          sourceLanguage: params.sourceLanguage,
          targetLanguage: params.targetLanguage,
          isDemoMode: false,
        };
      }
    } catch (err) {
      console.warn('Gemini translation fallback to Demo Mode:', err);
    }
  }

  const prefixMap: Record<SupportedLanguage, string> = {
    en: '[Demo Translation → English]',
    bn: '[ডেমো অনুবাদ → বাংলা]',
    hi: '[डेमो अनुवाद → हिन्दी]',
  };

  return {
    translatedText: `${prefixMap[params.targetLanguage]} ${params.text}`,
    sourceLanguage: params.sourceLanguage,
    targetLanguage: params.targetLanguage,
    isDemoMode: true,
    notice: 'DEMO MODE: Configure GEMINI_API_KEY on the backend for live neural translation.',
  };
}

export async function generateProposalFromTranscript(params: {
  transcript: string;
  inputLanguage: SupportedLanguage;
  targetLanguage: SupportedLanguage;
  gigTitle?: string;
}): Promise<{
  originalTranscript: string;
  proposalText: string;
  translatedProposal: string;
  isDemoMode: boolean;
  notice?: string;
}> {
  const client = getGenAiClient();

  if (client) {
    try {
      const prompt = `You are helping a worker on BharatSkill-Grid convert their spoken statement into a clear, respectful job proposal.
STRICT RULES:
1. Preserve ONLY the worker's original meaning, skills, availability, and pricing mentioned in the transcript.
2. NEVER invent new skills, years of experience, certifications, lower/higher prices, or delivery deadlines that the worker did not mention.
3. Keep the tone polite, concise, and professional.
${params.gigTitle ? `Gig Title: ${params.gigTitle}\n` : ''}
Spoken Transcript (${LANGUAGE_NAME[params.inputLanguage]}): "${params.transcript}"

Return a JSON object with exactly two keys:
- "proposalText": polished proposal in ${LANGUAGE_NAME[params.targetLanguage]}
- "translatedProposal": faithful translation in ${LANGUAGE_NAME[params.targetLanguage === 'en' ? 'en' : params.targetLanguage]}`;

      const response = await client.models.generateContent({
        model: env.geminiModel,
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });

      const raw = response.text?.trim();
      if (raw) {
        const parsed = JSON.parse(raw) as { proposalText?: string; translatedProposal?: string };
        if (parsed.proposalText) {
          return {
            originalTranscript: params.transcript,
            proposalText: parsed.proposalText,
            translatedProposal: parsed.translatedProposal || parsed.proposalText,
            isDemoMode: false,
          };
        }
      }
    } catch (err) {
      console.warn('Gemini proposal generation fallback to Demo Mode:', err);
    }
  }

  // Honest Demo Mode proposal builder that strictly echoes the worker's words without inventing details
  const cleanTranscript = params.transcript.trim();
  const intro = params.gigTitle
    ? `Proposal for "${params.gigTitle}":\n\n`
    : 'Project Proposal:\n\n';
  const bodyByLang: Record<SupportedLanguage, string> = {
    en: `${intro}${cleanTranscript}\n\nThank you for reviewing my application on BharatSkill-Grid. I am available to clarify any project details in chat.`,
    bn: `${params.gigTitle ? `"${params.gigTitle}" কাজের জন্য প্রস্তাবনা:\n\n` : ''}${cleanTranscript}\n\nভারতস্কিল-গ্রিডে আমার আবেদন দেখার জন্য ধন্যবাদ। প্রয়োজন হলে চ্যাটে বিস্তারিত কথা বলতে পারি।`,
    hi: `${params.gigTitle ? `"${params.gigTitle}" के लिए प्रस्ताव:\n\n` : ''}${cleanTranscript}\n\nBharatSkill-Grid पर मेरा आवेदन देखने के लिए धन्यवाद। आवश्यकता होने पर मैं चैट में विवरण स्पष्ट कर सकता हूँ।`,
  };

  return {
    originalTranscript: cleanTranscript,
    proposalText: bodyByLang[params.targetLanguage],
    translatedProposal: bodyByLang[params.targetLanguage],
    isDemoMode: true,
    notice:
      'DEMO MODE: Proposal formatted locally while preserving your exact statement (no GEMINI_API_KEY configured).',
  };
}

export async function generateAssistantReply(params: {
  message: string;
  language: SupportedLanguage;
  assistantRole: AssistantRole;
  history: Array<{ sender: string; content: string }>;
}): Promise<{
  reply: string;
  isDemoMode: boolean;
  notice?: string;
}> {
  const client = getGenAiClient();

  if (client) {
    try {
      const historyLines = params.history
        .slice(-8)
        .map((m) => `${m.sender === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
        .join('\n');

      const prompt = `${ROLE_SYSTEM_PROMPTS[params.assistantRole]}
Respond in ${LANGUAGE_NAME[params.language]}. Keep guidance practical, honest, and easy to understand for first-time digital workers. Never claim guaranteed income or government endorsements.

Conversation so far:
${historyLines}
User: ${params.message}
Assistant:`;

      const response = await client.models.generateContent({
        model: env.geminiModel,
        contents: prompt,
      });

      const reply = response.text?.trim();
      if (reply) {
        return { reply, isDemoMode: false };
      }
    } catch (err) {
      console.warn('Gemini assistant fallback to Demo Mode:', err);
    }
  }

  // Clearly-labelled multilingual Demo Mode guidance
  const lower = params.message.toLowerCase();
  const isVoiceQuery = lower.includes('voice') || lower.includes('ভয়েস') || lower.includes('आवाज');
  const isPaymentQuery = lower.includes('pay') || lower.includes('টাকা') || lower.includes('পেমেন্ট') || lower.includes('भुगतान');

  let reply = '';
  if (params.language === 'bn') {
    if (isVoiceQuery) {
      reply =
        '[ডেমো মোড] ভয়েস-টু-বিড ব্যবহার করতে যেকোনো গিগের বিবরণ পাতায় গিয়ে "Voice-to-Bid" বোতামে চাপ দিন, বাংলায় আপনার অভিজ্ঞতা বলুন, এরপর খসড়াটি যাচাই ও সম্পাদনা করে জমা দিন।';
    } else if (isPaymentQuery) {
      reply =
        '[ডেমো মোড] BharatSkill-Grid মাইলস্টোন ভিত্তিক পেমেন্ট প্রবাহ ব্যবহার করে। ক্লায়েন্ট মাইলস্টোন অনুমোদন করলে অনুমোদিত পেমেন্ট গেটওয়ে (অথবা টেস্ট পরিবেশে Demo Mode) দিয়ে অর্থ ছাড় হয়।';
    } else {
      reply =
        '[ডেমো মোড] নমস্কার! আমি ভারতস্কিল এআই সহায়ক। আপনার জেলা ও দক্ষতা অনুযায়ী গিগ খুঁজতে "Explore Gigs" দেখুন, অথবা ভয়েস-টু-বিড দিয়ে বাংলায় প্রস্তাব পাঠান। (লাইভ Gemini AI চালাতে GEMINI_API_KEY সেট করুন।)';
    }
  } else if (params.language === 'hi') {
    if (isVoiceQuery) {
      reply =
        '[डेमो मोड] Voice-to-Bid का उपयोग करने के लिए किसी भी गिग पेज पर "Apply via Voice" चुनें, अपनी भाषा में बोलें, और संपादित करने के बाद प्रस्ताव सबमिट करें।';
    } else if (isPaymentQuery) {
      reply =
        '[डेमो मोड] BharatSkill-Grid माइलस्टोन-आधारित भुगतान वर्कफ़्लो का उपयोग करता है। कार्य स्वीकृत होने पर भुगतान (या परीक्षण में डेमो मोड) रिकॉर्ड होता है।';
    } else {
      reply =
        '[डेमो मोड] नमस्ते! मैं BharatSkill AI सहायक हूँ। आप अपने जिले के अनुसार गिग खोज सकते हैं, Voice-to-Bid से हिंदी में बोली लगा सकते हैं, और माइलस्टोन ट्रैक कर सकते हैं।';
    }
  } else {
    if (isVoiceQuery) {
      reply =
        '[Demo Mode] To apply with Voice-to-Bid, open any gig, click "Apply via Voice", speak naturally in English, Bengali, or Hindi, review the transcript and draft, and submit.';
    } else if (isPaymentQuery) {
      reply =
        '[Demo Mode] BharatSkill-Grid tracks milestone-by-milestone work approvals. Payments run via Razorpay when configured, or clearly labelled Demo Mode during local testing (not real money).';
    } else {
      reply =
        '[Demo Mode] Welcome to BharatSkill AI Assistant! Ask me about finding district gigs, writing clear proposals, setting up project milestones, or using Voice-to-Bid. (Add GEMINI_API_KEY in backend/.env for live Gemini 2.5 Flash responses.)';
    }
  }

  return {
    reply,
    isDemoMode: true,
    notice: 'DEMO MODE: Configure GEMINI_API_KEY for live Gemini 2.5 Flash responses.',
  };
}
