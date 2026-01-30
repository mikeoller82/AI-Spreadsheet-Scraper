import { ColumnType } from './types';

interface PresetColumn {
    title: string;
    type: ColumnType;
    width: number;
    system?: string;
    user?: string;
}

export const PRESETS = [
  {
    id: 'lead-enrichment',
    name: 'B2B Lead Enrichment',
    description: 'Enrich company domains with founder info, industry, and draft outreach.',
    columns: [
      { title: 'Company Domain', type: 'url', width: 200 },
      { title: 'Company Name', type: 'text', width: 200 },
      { 
          title: 'Industry & Focus', 
          type: 'ai', 
          width: 300,
          system: 'You are a business analyst. Classify the company industry and key focus area in under 10 words.',
          user: 'Analyze the company at {{Company Domain}} named {{Company Name}}.'
      },
      { 
          title: 'Key Decision Maker', 
          type: 'ai', 
          width: 250,
          system: 'Find the CEO or Founder name. Return ONLY the name.',
          user: 'Who is the CEO or Founder of {{Company Name}}?'
      },
      { 
          title: 'Icebreaker', 
          type: 'ai', 
          width: 400,
          system: 'Write a 1-sentence personalized observation to start an email.',
          user: 'Write an icebreaker for {{Key Decision Maker}} at {{Company Name}} about their industry.'
      }
    ] as PresetColumn[]
  },
  {
    id: 'seo-blog',
    name: 'SEO Blog Planner',
    description: 'Generate titles, keywords, and outlines from a topic.',
    columns: [
      { title: 'Topic Idea', type: 'text', width: 250 },
      { 
          title: 'Target Keyword', 
          type: 'ai', 
          width: 200, 
          system: 'You are an SEO expert. Provide the best high-volume, low-competition keyword for this topic. Return ONLY the keyword.',
          user: 'Find a target keyword for the blog topic: {{Topic Idea}}' 
      },
      { 
          title: 'Clickbait Title', 
          type: 'ai', 
          width: 300, 
          system: 'Write a viral, high-CTR blog title. Do not use quotes.',
          user: 'Write a blog title for {{Topic Idea}} targeting {{Target Keyword}}.' 
      },
      { 
          title: 'Meta Description', 
          type: 'ai', 
          width: 350, 
          system: 'Write a meta description under 160 characters.',
          user: 'Write a meta description for {{Clickbait Title}}.' 
      },
      { 
          title: 'Content Outline', 
          type: 'ai', 
          width: 400, 
          system: 'Create a 3-point bulleted outline.',
          user: 'Create a blog outline for {{Clickbait Title}}.' 
      }
    ] as PresetColumn[]
  },
  {
    id: 'cold-email',
    name: 'Cold Email Campaign',
    description: 'End-to-end personalization for sales outreach.',
    columns: [
      { title: 'Prospect Name', type: 'text', width: 150 },
      { title: 'Company', type: 'text', width: 150 },
      { title: 'Pain Point', type: 'text', width: 250 },
      { 
          title: 'Subject Line', 
          type: 'ai', 
          width: 300, 
          system: 'Write a cryptic, 3-word lower-case subject line that gets opens.',
          user: 'Write a subject line for {{Prospect Name}} at {{Company}}.' 
      },
      { 
          title: 'Email Body', 
          type: 'ai', 
          width: 500, 
          system: 'Write a short 50-word sales email. Be casual but professional.',
          user: 'Write an email to {{Prospect Name}} at {{Company}} solving {{Pain Point}}.' 
      }
    ] as PresetColumn[]
  },
  {
    id: 'social-media',
    name: 'Social Media Calendar',
    description: 'Turn raw ideas into multi-platform posts.',
    columns: [
        { title: 'Content Theme', type: 'text', width: 200 },
        { 
            title: 'LinkedIn Post', 
            type: 'ai', 
            width: 400,
            system: 'Write a professional LinkedIn post with emojis and line breaks.',
            user: 'Write a LinkedIn post about {{Content Theme}}.'
        },
        { 
            title: 'Twitter Thread', 
            type: 'ai', 
            width: 400,
            system: 'Write the first tweet of a thread. Hook the reader.',
            user: 'Write a Twitter hook for {{Content Theme}}.'
        },
        { 
            title: 'Hashtags', 
            type: 'ai', 
            width: 200,
            system: 'Return 5 relevant hashtags separated by spaces.',
            user: 'Generate hashtags for {{Content Theme}}.'
        }
    ] as PresetColumn[]
  }
];