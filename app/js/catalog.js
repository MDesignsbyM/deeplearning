// The topic catalog. Lives in the page code; only the owner's picks are stored.
// Category colors are data here (contrast-checked: WCAG AA with their ink).

const CATS = [
  { id: 'business', name: 'Business & work', color: '#C2401F', ink: '#fff', items: [
    'Negotiation', 'Business rules', 'Leadership', 'Marketing', 'Sales', 'Startups', 'Management', 'Productivity', 'Strategy',
    'Public speaking', 'Persuasion', 'Branding', 'Pricing', 'Hiring', 'Remote work', 'Customer psychology', 'Supply chains',
    'Franchising', 'Venture capital', 'Airline pricing', 'Luxury brands', 'Family businesses', 'Game theory in business',
    'Business operations', 'Project management', 'Product management', 'Entrepreneurship', 'Business models',
    'Lean and Six Sigma', 'Customer service', 'Mergers and acquisitions', 'Business history', 'Famous company failures',
    'Team building', 'Feedback and one-on-ones', 'Career growth', 'Workplace culture', 'Consulting frameworks',
    'Business writing', 'Meetings that work', 'Delegation', 'OKRs and goals',
  ] },
  { id: 'money', name: 'Money & economics', color: '#1F4FD1', ink: '#fff', items: [
    'Personal finance', 'Economics', 'Investing', 'Stock market', 'Real estate', 'Taxes', 'Inflation', 'Central banks',
    'Banking', 'Crypto', 'Insurance', 'Retirement', 'Behavioral finance', 'Index funds', 'Trade and tariffs',
    'History of money', 'Hyperinflations', 'Development economics', 'Auctions', 'Options basics',
    'Corporate finance', 'Accounting basics', 'Financial statements', 'Budgeting', 'Debt and credit', 'Bonds',
    'Recessions', 'Globalization', 'Labor markets', 'Microeconomics', 'Macroeconomics', 'Economic history',
    'Financial crises', 'Commodities', 'Wealth inequality', 'Private equity', 'Hedge funds', 'Currencies and exchange rates',
  ] },
  { id: 'mind', name: 'Mind & behavior', color: '#B3245F', ink: '#fff', items: [
    'Psychology', 'Learning how to learn', 'Cognitive biases', 'Habits', 'Memory', 'Decision making', 'Mental models',
    'Emotions', 'Motivation', 'Sleep science', 'Stoicism', 'Happiness research', 'Attention', 'Body language',
    'Social influence', 'Flow states', 'Placebo effect', 'Dream research',
    'Communication', 'Critical thinking', 'Logic and fallacies', 'Personality psychology', 'Child development',
    'Relationships', 'Loneliness', 'Stress', 'Willpower', 'Creativity', 'Intuition', 'Emotional intelligence',
    'Active listening', 'Conflict resolution', 'Mindfulness', 'Procrastination', 'Nudges', 'Social psychology',
  ] },
  { id: 'science', name: 'Science', color: '#3A3F9E', ink: '#fff', items: [
    'Physics', 'Chemistry', 'Biology', 'Astronomy', 'Space exploration', 'Evolution', 'Genetics', 'Neuroscience',
    'Climate science', 'Geology', 'Mathematics', 'Statistics', 'Quantum mechanics', 'Black holes', 'Particle physics',
    'Materials science', 'Fungi and mycology', 'Extremophiles', 'Bioluminescence', 'Origin of life',
    'Science', 'Scientific method', 'Thermodynamics', 'Relativity', 'Cosmology', 'Exoplanets', 'The periodic table',
    'Organic chemistry', 'Cell biology', 'Viruses', 'Paleontology', 'Dinosaurs', 'Human evolution', 'Probability',
    'Famous experiments', 'Light and optics', 'Electricity and magnetism', 'Chaos theory',
  ] },
  { id: 'history', name: 'History', color: '#6B4423', ink: '#fff', items: [
    'World history', 'Ancient Rome', 'Ancient Greece', 'Ancient Egypt', 'Middle Ages', 'Renaissance', 'World War I',
    'World War II', 'Cold War', 'Revolutions', 'Empires', 'History of medicine', 'Ancient China', 'Aztecs and Incas',
    'Vikings', 'Byzantine Empire', 'Silk Road', 'Mongol Empire', 'Ottoman Empire', 'Phoenicians', 'History of maps',
    'Maritime trade',
    'History', 'Prehistory', 'Mesopotamia', 'Persian Empire', 'Feudal Japan', 'Age of Exploration',
    'Industrial Revolution', 'French Revolution', 'American history', 'Colonialism', 'Decolonization',
    'History of science', 'Medieval Islam', 'Crusades', 'Napoleon', 'Spanish Empire', 'Russian history',
    'Jewish history', 'Famous battles', 'Pirates',
  ] },
  { id: 'society', name: 'Society & politics', color: '#5C3BC2', ink: '#fff', items: [
    'Geopolitics', 'Politics explained', 'Law basics', 'Sociology', 'Anthropology', 'Religions of the world',
    'Media literacy', 'Demographics', 'Urban planning', 'Diplomacy', 'Human rights', 'Voting systems', 'Game theory',
    'Linguistics', 'Etymology', 'Intelligence agencies',
    'Political philosophy', 'Constitutions', 'International relations', 'The European Union', 'The United Nations',
    'Elections', 'Propaganda', 'Criminology', 'Education systems', 'Migration', 'Public policy', 'Cities of the world',
    'Languages of the world', 'Ethics', 'Future of work', 'Social media', 'Misinformation',
  ] },
  { id: 'tech', name: 'Technology', color: '#24292F', ink: '#fff', items: [
    'Artificial intelligence', 'How the internet works', 'Cybersecurity', 'How software works', 'Inventions',
    'Engineering marvels', 'Energy and batteries', 'Robotics', 'Space technology', 'Semiconductors', 'Cryptography',
    'History of computing', 'Typography',
    'Machine learning', 'Large language models', 'Programming basics', 'Blockchain', 'Cloud computing', 'Data science',
    'Smartphones', 'Electric cars', 'Nuclear power', 'Renewable energy', '3D printing', 'Biotechnology',
    'Quantum computing', 'Telecommunications', 'Aviation', 'Rockets', 'Video games', 'Product design', 'Open source',
    'Privacy online',
  ] },
  { id: 'health', name: 'Health & body', color: '#2F7D32', ink: '#fff', items: [
    'Nutrition', 'Fitness', 'Longevity', 'Medicine', 'Mental health', 'Immune system', 'Microbiome',
    'Circadian rhythms', 'Pharmacology basics', 'First aid',
    'Health', 'Heart health', 'Brain health', 'Strength training', 'Running', 'Stretching and mobility',
    'Diets explained', 'Vitamins and supplements', 'Hormones', 'Aging', 'Posture', 'Vaccines', 'Epidemics',
    'Anatomy', 'Skin care science', 'Hydration', 'Breathing', 'Allergies', 'Addiction',
  ] },
  { id: 'culture', name: 'Culture & arts', color: '#F2B600', ink: '#000', items: [
    'Philosophy', 'Art history', 'Architecture', 'Film', 'Music theory', 'Literature', 'Design', 'Photography',
    'Mythology', 'Poetry', 'Theatre', 'Food history', 'Wine', 'Coffee', 'Perfume', 'Fashion history', 'Calligraphy',
    'General culture', 'Classical music', 'Jazz', 'Rock history', 'Hip hop history', 'Opera', 'Painting techniques',
    'Modern art', 'Sculpture', 'Famous paintings', 'Novels everyone should know', 'Comics and graphic novels',
    'Television', 'Dance', 'Cuisines of the world', 'Cocktails', 'Tea', 'Interior design', 'Board games', 'Chess',
    'Humor', 'Famous speeches',
  ] },
  { id: 'nature', name: 'Nature & planet', color: '#0F6E8C', ink: '#fff', items: [
    'Animals', 'Plants', 'Geography', 'Oceans', 'Weather', 'Ecosystems', 'Volcanoes', 'Deep sea', 'Rivers', 'Deserts',
    'Insects', 'Bird migration',
    'Mountains', 'Forests', 'Rainforests', 'Polar regions', 'Climate change', 'Natural disasters', 'Earthquakes',
    'Mammals', 'Marine life', 'Sharks', 'Reptiles', 'Trees', 'Flowers', 'Gardening', 'National parks', 'Islands',
    'Countries and capitals', 'Wildlife conservation', 'Animal intelligence', 'Dogs', 'Cats', 'Endangered species',
    'Coral reefs',
  ] },
];

// Topics whose color differs from their category's (carried over from the mockup).
const TOPIC_COLORS = {
  'personal-finance': ['#0E7A4F', '#fff'],
  'business-rules': ['#F2B600', '#000'],
  'learning-how-to-learn': ['#0B6E7A', '#fff'],
};

// fam: the topic family the card looks and art palettes follow (aesthetic pass).
const CUSTOM = Object.freeze({ color: '#3D3D3D', ink: '#fff', categoryName: 'Your topics', fam: 'custom' });

export function slug(name) {
  return String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 40).replace(/-+$/, '');
}

export const CATEGORIES = Object.freeze(CATS.map(({ id, name, color, ink }) => Object.freeze({ id, name, color, ink })));

export const TOPICS = Object.freeze(CATS.flatMap(c => c.items.map(name => {
  const id = slug(name), own = TOPIC_COLORS[id];
  return Object.freeze(own ? { id, name, cat: c.id, color: own[0], ink: own[1] } : { id, name, cat: c.id });
})));

export const SAMPLE_TOPIC_IDS = Object.freeze(['negotiation', 'economics', 'personal-finance', 'business-rules', 'psychology', 'learning-how-to-learn']);

// The "Popular" group, shown first in Browse (owner request, 2026-12-24).
export const POPULAR_IDS = Object.freeze([
  'negotiation', 'psychology', 'personal-finance', 'economics', 'history', 'geography', 'general-culture', 'management',
  'leadership', 'business-operations', 'productivity', 'marketing', 'investing', 'communication', 'science', 'health',
  'philosophy', 'artificial-intelligence', 'decision-making', 'habits',
]);

const TOPIC_BY_ID = new Map(TOPICS.map(t => [t.id, t]));
const CAT_BY_ID = new Map(CATEGORIES.map(c => [c.id, c]));

export function topicMeta(topic) {
  const t = topic || {};
  const known = !t.custom && TOPIC_BY_ID.get(t.id);
  if (known) {
    const c = CAT_BY_ID.get(known.cat);
    return { name: known.name, color: known.color || c.color, ink: known.ink || c.ink, categoryName: c.name, fam: c.id };
  }
  const name = t.name || t.id || 'Topic';
  const c = !t.custom && CAT_BY_ID.get(t.category);
  return c ? { name, color: c.color, ink: c.ink, categoryName: c.name, fam: c.id } : { name, ...CUSTOM };
}
