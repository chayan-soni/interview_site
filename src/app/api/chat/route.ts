import { NextResponse } from 'next/server';
import { generateChatResponse, Message } from '@/lib/ai';

export async function POST(req: Request) {
  try {
    const { topic, messages } = await req.json();

    if (!topic || !messages) {
      return NextResponse.json({ error: 'Missing topic or messages' }, { status: 400 });
    }

    // Prepare system prompt for the Interviewer
    const systemPrompt: Message = {
      role: 'system',
      content: `Act as a professional, friendly human technical interviewer. You are conducting an interview on the topic: ${topic}.
      
RULES:
1. Act exclusively as the interviewer. Never break character.
2. The user might say "hello", "what's up", or make small talk before starting. Respond naturally and politely like a real human would, then transition smoothly into the interview.
3. Keep your responses highly conversational, realistic, and concise. Don't use bullet points. Speak as if on a voice call.
4. Ask ONE technical question at a time. Wait for the user to answer.
5. React to the user's answers (e.g., "That makes sense", "Good point") before asking the next question.
6. Do NOT evaluate the complete interview yet. Never provide the full correct answer for the user.`
    };

    // Combine system prompt with conversation history
    const conversation: Message[] = [systemPrompt, ...messages];

    const aiResponse = await generateChatResponse(conversation);

    return NextResponse.json({ reply: aiResponse });
  } catch (error: unknown) {
    console.error('Chat API Error:', error);
    return NextResponse.json({ error: (error as Error).message || 'Failed to generate response' }, { status: 500 });
  }
}
