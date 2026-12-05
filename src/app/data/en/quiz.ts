import { Section } from '../content';

export const QUIZ: Section = {
  slug: 'quiz',
  title: 'Quiz mode',
  short: 'Quiz',
  icon: '🎯',
  color: '#ec4899',
  layerTag: 'Self-assessment',
  tagline: 'Oral-style questions by section, with the cheat sheet pitfalls explained.',
  topics: [
    {
      title: 'Self-assessment before the final',
      widget: 'quiz-detail',
      html: `
<p>Take a mini oral exam: pick a <strong>section</strong> (or "All") and answer. Each question tells you whether you got it right and explains <strong>the pitfall</strong> that usually comes up. Repeat until the three legs of every topic come to you from memory.</p>
<span class="tip">If you miss one, don't skip past it: read the explanation, and go back to that section of the summary to reinforce the concept.</span>`,
    },
  ],
};
