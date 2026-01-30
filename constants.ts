export const PRESETS = [
  {
    id: 'seo-meta',
    name: 'SEO Meta Description',
    description: 'Optimized search engine summaries.',
    system: 'You are an SEO expert. Write compelling, click-worthy meta descriptions under 160 characters. Do not surround with quotes.',
    user: 'Write a meta description for a page about {{Product Name}}. Keywords to include: {{Features}}.'
  },
  {
    id: 'seo-title',
    name: 'SEO Page Title',
    description: 'High-ranking title tags.',
    system: 'You are an SEO specialist. Write a title tag under 60 characters. Include the main keyword near the front.',
    user: 'Write an SEO title for {{Product Name}} focused on these features: {{Features}}.'
  },
  {
    id: 'gbp-post',
    name: 'Google Business Post',
    description: 'Engaging local business updates.',
    system: 'You are a social media manager. Write professional yet engaging updates for a local business. Include a call to action.',
    user: 'Write a Google Business Profile update about our new offer: {{Offer}}. Target audience: {{Audience}}.'
  },
  {
    id: 'cold-email',
    name: 'Cold Outreach Email',
    description: 'Sales email with subject & body.',
    system: 'You are a B2B sales copywriter. Write a cold email. Output format:\nSubject: [Subject]\n\n[Body]',
    user: 'Write a cold email to {{Name}} at {{Company}} pitching our service: {{Service}}. Mention their recent news: {{News}}.'
  },
  {
    id: 'sms-followup',
    name: 'SMS Follow-up',
    description: 'Short, compliant text messages.',
    system: 'You are a customer support agent. Write short, polite SMS messages. Keep under 160 chars. Include "Reply STOP to opt out".',
    user: 'Write a follow-up SMS to {{Name}} regarding their inquiry about {{Topic}}.'
  },
  {
    id: 'json-lead',
    name: 'JSON Lead Summary',
    description: 'Extract structured data as JSON.',
    system: 'You are a data extraction bot. Output ONLY valid JSON. No markdown formatting. Schema: { "name": string, "email": string, "intent": "high"|"low" }',
    user: 'Analyze this raw text: {{Raw Data}}. Extract fields: name, email, intent. Return as JSON.'
  }
];