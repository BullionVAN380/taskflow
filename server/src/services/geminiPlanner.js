import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const PLANNER_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Concise 1-2 sentence execution strategy for the goal.',
    },
    suggestedTasks: {
      type: 'array',
      description: 'Ordered list of 3 to 6 concrete, actionable tasks.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short action-oriented task title.' },
          description: { type: 'string', description: 'Clear deliverable and acceptance criteria.' },
          priority: {
            type: 'string',
            enum: ['low', 'medium', 'high'],
          },
          category: {
            type: 'string',
            description: 'Short category label such as Design, Engineering, Research, QA, or Marketing.',
          },
          daysFromNow: {
            type: 'integer',
            description: 'Suggested deadline offset in days from today (1 to 30).',
          },
        },
        required: ['title', 'description', 'priority', 'category', 'daysFromNow'],
      },
    },
  },
  required: ['summary', 'suggestedTasks'],
};

export function isGeminiConfigured() {
  return Boolean(env.geminiApiKey && env.geminiApiKey.trim().length > 0);
}

export async function generateTaskPlan({ goal, projectContext = '', existingTasks = [] }) {
  if (!isGeminiConfigured()) {
    throw new AppError(
      'GEMINI_API_KEY is not configured on the server. Add your key in server/.env to enable AI Smart Planner.',
      503
    );
  }

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey.trim() });

  const existingSummary =
    existingTasks.length > 0
      ? `\nExisting tasks in this project (avoid duplicating):\n${existingTasks
          .slice(0, 15)
          .map((t) => `- ${t.title} [${t.status}, ${t.priority}]`)
          .join('\n')}`
      : '';

  const prompt = [
    'You are TaskFlow AI Smart Planner, an expert project manager and technical architect.',
    `Break down the user's goal into 3 to 6 well-scoped, actionable tasks with realistic priorities, categories, and deadline offsets.`,
    projectContext ? `Project context: ${projectContext}` : '',
    existingSummary,
    `Goal: ${goal}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: prompt,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: PLANNER_SCHEMA,
    },
  });

  const rawText = interaction.output_text;
  if (!rawText) {
    throw new AppError('Gemini returned an empty response. Please try again.', 502);
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new AppError('Failed to parse structured plan returned by Gemini.', 502);
  }

  const today = new Date();
  const tasks = (parsed.suggestedTasks || []).map((item) => {
    const offset = Math.max(1, Math.min(60, Number(item.daysFromNow) || 3));
    const dueDate = new Date(today);
    dueDate.setDate(today.getDate() + offset);
    return {
      title: String(item.title || 'Untitled Task').slice(0, 180),
      description: String(item.description || ''),
      priority: ['low', 'medium', 'high'].includes(item.priority) ? item.priority : 'medium',
      category: String(item.category || 'General').slice(0, 60),
      due_date: dueDate.toISOString().slice(0, 10),
    };
  });

  return {
    summary: String(parsed.summary || ''),
    suggestedTasks: tasks,
    model: 'gemini-4-hydrogen',
  };
}
