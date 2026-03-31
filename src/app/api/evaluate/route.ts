import { NextResponse } from 'next/server';
import { generateChatResponse, Message } from '@/lib/ai';

export async function POST(req: Request) {
  try {
    const { topic, messages } = await req.json();

    if (!topic || !messages) {
      return NextResponse.json({ error: 'Missing topic or messages' }, { status: 400 });
    }

    const conversationTranscript = messages
      .filter((m: Message) => m.role !== 'system')
      .map((m: Message) => `${m.role.toUpperCase()}: ${m.content}`)
      .join('\n\n');

    // Prepare system prompt for the Evaluation logic
    const evaluationPrompt: Message = {
      role: 'system',
      content: `Analyze the following mock interview conversation on the topic "${topic}" and generate a detailed evaluation including overall score (out of 10), strengths, weaknesses, communication feedback, and improvement suggestions. 
You MUST return ONLY a valid JSON object matching this structure EXACTLY. Do not add markdown blocks like \`\`\`json. Just raw text starting with {
{
  "score": 8,
  "strengths": ["...", "..."],
  "weaknesses": ["...", "..."],
  "feedback": "...",
  "suggestions": ["...", "..."]
}`
    };

    const evaluationMessage: Message = {
      role: 'user',
      content: `Here is the conversation:\n\n${conversationTranscript}`
    };

    const aiResponse = await generateChatResponse([evaluationPrompt, evaluationMessage]);
    
    // Attempt to parse JSON response. The LLM might still throw code blocks. Let's clean it up.
    let jsonString = aiResponse.trim();
    if (jsonString.startsWith('```json')) {
      jsonString = jsonString.slice(7);
    }
    if (jsonString.startsWith('```')) {
      jsonString = jsonString.slice(3);
    }
    if (jsonString.endsWith('```')) {
      jsonString = jsonString.slice(0, -3);
    }
    
    const evaluationData = JSON.parse(jsonString.trim());

    return NextResponse.json(evaluationData);
  } catch (error: unknown) {
    console.error('Evaluate API Error:', error);
    return NextResponse.json({ error: (error as Error).message || 'Failed to generate evaluation' }, { status: 500 });
  }
}
