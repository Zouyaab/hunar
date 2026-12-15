import type { CategoryId, Level, Skill, SlotId } from './types'

export const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: 'tech', name: 'Programming' },
  { id: 'design', name: 'Design' },
  { id: 'media', name: 'Video & Photo' },
  { id: 'business', name: 'Marketing' },
  { id: 'language', name: 'Languages' },
  { id: 'music', name: 'Music & Arts' },
  { id: 'academic', name: 'Academics' },
  { id: 'life', name: 'Life skills' },
]

export const LEVELS: Record<Level, string> = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' }

export const SLOTS: { id: SlotId; name: string }[] = [
  { id: 'wd-am', name: 'Weekday mornings' },
  { id: 'wd-pm', name: 'Weekday afternoons' },
  { id: 'wd-eve', name: 'Weekday evenings' },
  { id: 'we-am', name: 'Weekend mornings' },
  { id: 'we-pm', name: 'Weekend afternoons' },
  { id: 'we-eve', name: 'Weekend evenings' },
]

export const DEPARTMENTS = [
  'Computer Science', 'Software Engineering', 'Cyber Security', 'Artificial Intelligence', 'Electrical Engineering',
  'Mechatronics', 'Business Administration', 'Media Studies', 'Psychology', 'English', 'Mathematics', 'Aerospace Engineering',
]

const skill = (id: string, name: string, category: CategoryId, ...topics: string[]): Skill => ({ id, name, category, topics })

export const BASE_SKILLS: Skill[] = [
  skill('python', 'Python Programming', 'tech', 'Variables, loops and functions', 'Lists, dictionaries and files', 'Using libraries such as pandas', 'A small script that solves a real task'),
  skill('web-dev', 'Web Development', 'tech', 'HTML structure and semantic tags', 'CSS layout with flexbox and grid', 'JavaScript events and the DOM', 'A one-page site, published online'),
  skill('react', 'React', 'tech', 'Components and props', 'State and events', 'Lists, forms and effects', 'A small app with two screens'),
  skill('cpp', 'C++', 'tech', 'Types, loops and functions', 'Pointers and references', 'Classes and objects', 'A console game or lab exercise'),
  skill('java', 'Java', 'tech', 'Syntax and control flow', 'Classes and inheritance', 'Collections and exceptions', 'A small object-oriented project'),
  skill('data-analysis', 'Data Analysis', 'tech', 'Cleaning a messy dataset', 'Summary statistics', 'Charts that answer a question', 'A one-page findings report'),
  skill('machine-learning', 'Machine Learning', 'tech', 'Training and test data', 'Regression and classification', 'Measuring a model honestly', 'A model trained on a public dataset'),
  skill('cyber-security', 'Cyber Security Basics', 'tech', 'Passwords, phishing and threats', 'How networks are secured', 'Common web vulnerabilities', 'A beginner capture-the-flag challenge'),
  skill('arduino', 'Arduino & Robotics', 'tech', 'Boards, pins and safe wiring', 'Reading sensors', 'Driving motors and servos', 'A working prototype'),
  skill('graphic-design', 'Graphic Designing', 'design', 'Layout, spacing and hierarchy', 'Colour and type pairing', 'Working with layers and masks', 'A finished event poster'),
  skill('ui-ux', 'UI/UX Design', 'design', 'User needs and simple flows', 'Wireframes', 'Components and auto layout', 'A clickable prototype, tested with one person'),
  skill('logo-design', 'Logo & Branding', 'design', 'What makes a mark memorable', 'Sketching many ideas quickly', 'Vector drawing', 'A logo with a one-page style guide'),
  skill('3d-modeling', '3D Modeling', 'design', 'Moving around a 3D scene', 'Modelling with simple shapes', 'Materials and lighting', 'A rendered object'),
  skill('cad', 'AutoCAD', 'design', 'Drawing tools and units', 'Layers and dimensions', 'Blocks and layouts', 'A dimensioned technical drawing'),
  skill('video-editing', 'Video Editing', 'media', 'Organising footage and rough cuts', 'Pacing, transitions and music', 'Colour and sound clean-up', 'A finished 60-second reel'),
  skill('photography', 'Photography', 'media', 'Aperture, shutter and ISO', 'Composition and light', 'Portraits and campus shots', 'A set of five edited photos'),
  skill('motion-graphics', 'Motion Graphics', 'media', 'Keyframes and easing', 'Animating text', 'Shape layers', 'A 10-second animated intro'),
  skill('podcasting', 'Podcasting', 'media', 'Choosing a format', 'Recording clean audio', 'Editing a conversation', 'A five-minute pilot episode'),
  skill('digital-marketing', 'Digital Marketing', 'business', 'Audience and goals', 'Content calendars', 'Reading campaign analytics', 'A two-week plan for a student society'),
  skill('seo', 'SEO', 'business', 'How search engines rank pages', 'Finding useful keywords', 'On-page improvements', 'An audit of a real page'),
  skill('content-writing', 'Content Writing', 'business', 'Finding the angle', 'Clear structure and headlines', 'Editing ruthlessly', 'A published article'),
  skill('public-speaking', 'Public Speaking', 'business', 'Breathing and posture', 'Structuring a short talk', 'Handling questions', 'A five-minute talk with feedback'),
  skill('excel', 'Excel', 'business', 'Formulas and references', 'Lookups and conditional logic', 'Pivot tables', 'A dashboard from real data'),
  skill('english', 'Spoken English', 'language', 'Everyday conversation', 'Pronunciation practice', 'Discussing opinions', 'A mock interview'),
  skill('arabic', 'Arabic', 'language', 'Letters and sounds', 'Greetings and introductions', 'Simple sentences', 'A short conversation'),
  skill('turkish', 'Turkish', 'language', 'Sounds and greetings', 'Vowel harmony and suffixes', 'Travel phrases', 'Introducing yourself in Turkish'),
  skill('chinese', 'Chinese (Mandarin)', 'language', 'Tones and pinyin', 'Greetings and numbers', 'First 30 characters', 'A short introduction'),
  skill('guitar', 'Guitar', 'music', 'Tuning and finger placement', 'Four open chords', 'Strumming and chord changes', 'One full song'),
  skill('calligraphy', 'Urdu Calligraphy', 'music', 'Holding the qalam', 'Basic letter strokes', 'Joining letters', 'A finished verse or name'),
  skill('sketching', 'Sketching', 'music', 'Lines and simple forms', 'Proportion', 'Shading', 'A finished still life'),
  skill('calculus', 'Calculus', 'academic', 'Limits and continuity', 'Derivatives', 'Integrals', 'A past paper solved together'),
  skill('physics', 'Physics', 'academic', 'Drawing free-body diagrams', 'Energy and momentum', 'Circuits', 'A past paper solved together'),
  skill('research-writing', 'Research Writing', 'academic', 'Finding and reading papers', 'Building an argument', 'Citations', 'A one-page literature review'),
  skill('cooking', 'Cooking', 'life', 'Knife skills and prep', 'Cooking daal and rice well', 'Balancing spices', 'A full meal on a student schedule'),
  skill('fitness', 'Fitness Coaching', 'life', 'Safe warm-ups', 'Form for basic lifts', 'Building a weekly routine', 'Two weeks of tracked workouts'),
]

/** Steps for skills that students add themselves. */
export const GENERIC_TOPICS = ['The basics and key words', 'Guided practice on a small task', 'A harder task with feedback', 'A finished piece of work to show']
