// /ai — chat with an AI assistant.
// Usage: /ai <your question>
//
// ⚠️ STUB — this command does NOT call any AI yet. It replies with a
// message explaining that, so it never pretends to be an AI answer.
// To make it real, pick one provider and wire it in:
//   - OpenAI: npm install openai, set OPENAI_API_KEY, call
//     client.chat.completions.create({ model: 'gpt-4o-mini', ... })
//   - Google Gemini: npm install @google/generative-ai, set GEMINI_API_KEY
//   - Free, no-key option: Pollinations (https://pollinations.ai) —
//     fetch its text endpoint with your question in the URL.
// Keep the question short, never send other people's private messages
// to an AI provider, and never commit an API key to git.
module.exports = {
  name: 'ai',
  aliases: ['ask', 'gpt'],
  category: 'AI',
  description: 'Ask the AI a question (STUB — needs an API key to work)',
  async run({ text, reply }) {
    if (!text) return reply('Ask me something, e.g. `/ai what is the capital of Pakistan?`');
    return reply(
      '🤖 The AI command is a stub in this starter.\n\n' +
      'To switch it on, add an API key (OpenAI or Gemini) and replace the ' +
      'code in commands/ai.js with a real API call — see the comment at the ' +
      'top of that file. Your question was:\n' +
      `"${text}"`
    );
  },
};
