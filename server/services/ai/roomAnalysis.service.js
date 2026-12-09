import { GoogleGenAI, Type } from '@google/genai';
import env from '../../config/env.js';
import ApiError from '../../utils/ApiError.js';

const VALID_CATEGORIES = [
  'Sofas',
  'Beds',
  'Wardrobes',
  'Dining Tables',
  'Chairs',
  'Coffee Tables',
  'TV Units',
  'Study Tables',
  'Storage Furniture',
  'Home Decor',
];

const ROOM_ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    roomType: { type: Type.STRING },
    interiorStyle: { type: Type.STRING },
    dominantColors: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          hex: { type: Type.STRING },
        },
        required: ['name', 'hex'],
      },
    },
    visibleFurniture: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    designObservations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    approximateSpaceNotes: { type: Type.STRING },
    suggestedCategories: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    summary: { type: Type.STRING },
  },
  required: [
    'roomType',
    'interiorStyle',
    'dominantColors',
    'visibleFurniture',
    'designObservations',
    'approximateSpaceNotes',
    'suggestedCategories',
    'summary',
  ],
};

function sanitizeHex(hex) {
  if (typeof hex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(hex.trim())) {
    return hex.trim().toUpperCase();
  }
  return '#C9B9A6';
}

export function validateRoomAnalysisOutput(raw, fallbackRoomType = 'Living Room') {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Empty or invalid analysis payload from Gemini.');
  }

  const normalizedRoomType = ['Living Room', 'Bedroom', 'Dining Room'].includes(raw.roomType)
    ? raw.roomType
    : fallbackRoomType;

  const dominantColors = Array.isArray(raw.dominantColors)
    ? raw.dominantColors
        .slice(0, 6)
        .map((c) => ({
          name: String(c?.name || 'Warm Neutral').trim().slice(0, 40),
          hex: sanitizeHex(c?.hex),
        }))
        .filter((c) => c.name)
    : [];

  const visibleFurniture = Array.isArray(raw.visibleFurniture)
    ? raw.visibleFurniture.map((v) => String(v).trim()).filter(Boolean).slice(0, 12)
    : [];

  const designObservations = Array.isArray(raw.designObservations)
    ? raw.designObservations.map((d) => String(d).trim()).filter(Boolean).slice(0, 8)
    : [];

  const suggestedCategories = Array.isArray(raw.suggestedCategories)
    ? raw.suggestedCategories
        .map((cat) => {
          const match = VALID_CATEGORIES.find(
            (valid) => valid.toLowerCase() === String(cat).trim().toLowerCase()
          );
          return match || null;
        })
        .filter(Boolean)
    : [];

  return {
    roomType: normalizedRoomType,
    interiorStyle: String(raw.interiorStyle || 'Contemporary').trim().slice(0, 60),
    dominantColors:
      dominantColors.length > 0
        ? dominantColors
        : [{ name: 'Warm Ivory', hex: '#F6F2EC' }],
    visibleFurniture,
    designObservations,
    approximateSpaceNotes: String(
      raw.approximateSpaceNotes ||
        'Visual layout cues only; exact room dimensions cannot be measured from a single photograph.'
    )
      .trim()
      .slice(0, 400),
    suggestedCategories:
      suggestedCategories.length > 0
        ? [...new Set(suggestedCategories)]
        : ['Sofas', 'Coffee Tables', 'Home Decor'],
    summary: String(raw.summary || 'Room analyzed for style, palette, and furniture harmony.')
      .trim()
      .slice(0, 600),
  };
}

/**
 * Analyzes an uploaded room photograph buffer using Google Gemini Vision.
 */
export async function analyzeRoomWithGemini({
  buffer,
  mimeType,
  roomType,
  preferredStyle = '',
  preferredColors = [],
}) {
  if (!env.geminiApiKey) {
    throw new ApiError(
      503,
      'Gemini Vision AI service is currently unavailable because GEMINI_API_KEY is not configured on the server.'
    );
  }

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  const base64Image = buffer.toString('base64');

  const prompt = [
    'You are an expert interior design analyst for SMF Furnitures.',
    `The user selected roomType="${roomType}", preferredStyle="${preferredStyle || 'Any'}", preferredColors="${preferredColors.join(', ') || 'Any'}".`,
    'Analyze the uploaded room photograph carefully and return strictly structured JSON.',
    'RULES:',
    '1. Identify roomType (choose from: "Living Room", "Bedroom", "Dining Room").',
    '2. Identify the current interiorStyle (e.g., Modern, Minimalist, Scandinavian, Mid-Century, Contemporary, Rustic, Luxury, Bohemian).',
    '3. Extract 3 to 5 dominantColors visible in the room with accurate hex codes and descriptive color names.',
    '4. List visibleFurniture currently seen in the photo (or empty array if empty room).',
    '5. Provide 3 to 5 concise designObservations about lighting, flooring, wall tones, texture, and layout balance.',
    '6. Provide approximateSpaceNotes as qualitative visual cues ONLY (e.g., "compact seating corner", "open floor area near window"). NEVER claim exact dimensions, measurements, feet, meters, or square footage from a photograph.',
    `7. Choose 2 to 5 suggestedCategories strictly from: ${VALID_CATEGORIES.join(', ')}.`,
    '8. Write a crisp 2-sentence editorial summary suitable as a furniture recommendation aid.',
  ].join('\n');

  const timeoutMs = 25000;
  let timer;
  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model: env.geminiModel,
        contents: [
          {
            inlineData: {
              mimeType,
              data: base64Image,
            },
          },
          prompt,
        ],
        config: {
          temperature: 0.3,
          responseMimeType: 'application/json',
          responseSchema: ROOM_ANALYSIS_SCHEMA,
        },
      }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Gemini Vision request timed out')), timeoutMs);
      }),
    ]);

    const rawText = response?.text || '';
    const parsed = JSON.parse(rawText);
    return validateRoomAnalysisOutput(parsed, roomType);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (env.nodeEnv !== 'test') {
      console.error('[Gemini Room Analysis Error]', err.message);
    }
    throw new ApiError(
      503,
      'AI Room Analysis service is temporarily unavailable or failed to process the image. Please try again shortly.'
    );
  } finally {
    if (timer) clearTimeout(timer);
  }
}
