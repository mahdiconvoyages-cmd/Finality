// Service AI avec OpenRouter
const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIResponse {
  success: boolean;
  message?: string;
  error?: string;
}

export async function sendAIMessage(
  messages: AIMessage[],
  model: string = 'anthropic/claude-3.5-sonnet'
): Promise<AIResponse> {
  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': window.location.origin,
        'X-Title': 'FleetCheck AI Assistant',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    const assistantMessage = data.choices[0]?.message?.content;

    if (!assistantMessage) {
      throw new Error('No response from AI');
    }

    return {
      success: true,
      message: assistantMessage,
    };
  } catch (error) {
    console.error('AI Service Error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Assistant conversationnel pour FleetCheck
export async function askFleetCheckAssistant(userQuestion: string, context?: any): Promise<string> {
  const systemPrompt = `Tu es l'assistant IA de FleetCheck, une plateforme de gestion de flotte de véhicules.

Tu aides les utilisateurs à:
- Gérer leurs missions de transport
- Créer et suivre des factures
- Optimiser leurs tournées
- Gérer leur flotte de véhicules
- Analyser leurs données

Contexte utilisateur: ${context ? JSON.stringify(context) : 'Aucun'}

Réponds de manière concise, pratique et en français. Si tu dois effectuer une action, propose des étapes claires.`;

  const messages: AIMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userQuestion },
  ];

  const response = await sendAIMessage(messages);

  if (response.success && response.message) {
    return response.message;
  }

  return 'Désolé, je n\'ai pas pu traiter votre demande. Veuillez réessayer.';
}

// Analyser une demande et extraire l'intention
export async function analyzeIntent(userInput: string): Promise<{
  intent: string;
  entities: Record<string, any>;
  confidence: number;
}> {
  const systemPrompt = `Analyse la demande suivante et retourne un JSON avec:
- intent: l'action à effectuer (create_mission, find_driver, generate_invoice, track_vehicle, analyze_data, question)
- entities: les entités extraites (client, date, location, amount, etc.)
- confidence: score de confiance (0-1)

Réponds UNIQUEMENT avec le JSON, sans texte additionnel.`;

  const messages: AIMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userInput },
  ];

  const response = await sendAIMessage(messages, 'anthropic/claude-3.5-sonnet');

  if (response.success && response.message) {
    try {
      const parsed = JSON.parse(response.message);
      return parsed;
    } catch (e) {
      console.error('Failed to parse AI response:', e);
    }
  }

  return {
    intent: 'question',
    entities: {},
    confidence: 0,
  };
}

// Suggérer des optimisations
export async function suggestOptimizations(data: {
  missions: any[];
  vehicles: any[];
  drivers: any[];
}): Promise<string[]> {
  const systemPrompt = `Analyse les données de la flotte et suggère des optimisations.
Retourne une liste de suggestions concrètes et actionnables en français.
Maximum 5 suggestions, format: liste à puces courtes.`;

  const messages: AIMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: JSON.stringify(data) },
  ];

  const response = await sendAIMessage(messages);

  if (response.success && response.message) {
    const suggestions = response.message
      .split('\n')
      .filter(line => line.trim().startsWith('-') || line.trim().startsWith('•'))
      .map(line => line.replace(/^[-•]\s*/, '').trim())
      .filter(s => s.length > 0);

    return suggestions.slice(0, 5);
  }

  return [];
}

// Prédire la durée d'une mission
export async function predictMissionDuration(mission: {
  origin: string;
  destination: string;
  distance: number;
  traffic?: string;
}): Promise<{
  estimated_minutes: number;
  confidence: number;
  factors: string[];
}> {
  const prompt = `Estime la durée d'une mission de transport:
- Origine: ${mission.origin}
- Destination: ${mission.destination}
- Distance: ${mission.distance} km
- Trafic: ${mission.traffic || 'normal'}

Retourne un JSON avec:
{
  "estimated_minutes": nombre,
  "confidence": 0-1,
  "factors": ["facteur1", "facteur2"]
}`;

  const messages: AIMessage[] = [
    { role: 'user', content: prompt },
  ];

  const response = await sendAIMessage(messages);

  if (response.success && response.message) {
    try {
      const parsed = JSON.parse(response.message);
      return parsed;
    } catch (e) {
      console.error('Failed to parse prediction:', e);
    }
  }

  // Fallback: estimation simple
  const baseMinutes = (mission.distance / 70) * 60; // 70 km/h moyenne
  return {
    estimated_minutes: Math.round(baseMinutes),
    confidence: 0.5,
    factors: ['Estimation basique'],
  };
}
