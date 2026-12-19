export interface Approach {
  title: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  content: string;
  code?: string;
}

export interface Problem {
  filename: string;
  title: string;
  date: string;
  time: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | string;
  tags: string[];
  statement?: string;
  approaches: Approach[];
  code: string;
  platform?: string;
  favorite?: boolean;
  raw: string;
}

const APPROACH_CODE_HEADER = 'Approach Code:';

// Escape body lines that would otherwise be parsed as section labels or approach metadata.
function isReservedLine(line: string, inApproach: boolean): boolean {
  return /^(?:Statement:|Learning:|Mistakes:|Code:)/.test(line)
    || /^Approach/i.test(line)
    || (inApproach && /^(?:Time|Space) Complexity:/i.test(line));
}

function escapeSection(content = '', inApproach = false): string {
  return content.split('\n').map(line => (
    isReservedLine(line.replace(/^\\+/, ''), inApproach) ? '\\' + line : line
  )).join('\n');
}

export function parseProblem(filename: string, content: string): Problem {
  const lines = content.split(/\r?\n/);
  const problem: Partial<Problem> = {
    filename,
    title: '',
    date: '',
    time: '',
    difficulty: 'Easy',
    tags: [],
    statement: '',
    approaches: [],
    code: '',
    favorite: false,
    raw: content,
  };

  let currentSection = 'meta';
  let sectionContent: string[] = [];
  let currentApproach: Approach | null = null;

  const storeSection = (section: string, lines: string[]) => {
    if (section === 'code') {
      problem.code = lines.join('\n').trim();
      return;
    }

    // Drop the separator after approach code while retaining its indentation and blank lines.
    const body = section === 'approach-code' && lines.at(-1) === '' ? lines.slice(0, -1) : lines;
    const text = body.map(line => (
      line.startsWith('\\') && isReservedLine(line.replace(/^\\+/, ''), section === 'approach')
        ? line.slice(1)
        : line
    )).join('\n');
    if (section === 'approach-code' && currentApproach) {
      currentApproach.code = text;
      return;
    }

    const trimmed = text.replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, '');
    if (section === 'statement') problem.statement = trimmed;
    else if (section === 'approach' && currentApproach) currentApproach.content = trimmed;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    if (line.startsWith('Statement:')) {
      storeSection(currentSection, sectionContent);
      currentSection = 'statement';
      sectionContent = [];
      continue;
    } else if (currentSection === 'approach' && line === APPROACH_CODE_HEADER) {
      storeSection(currentSection, sectionContent);
      currentSection = 'approach-code';
      sectionContent = [];
      continue;
    } else if (line.match(/^Approach/i)) {
      storeSection(currentSection, sectionContent);
      currentSection = 'approach';
      const title = line.replace(/^Approach:?\s*/i, '').trim() || `Approach ${(problem.approaches?.length || 0) + 1}`;
      currentApproach = { title, timeComplexity: '', spaceComplexity: '', content: '' };
      problem.approaches!.push(currentApproach);
      sectionContent = [];
      continue;
    } else if (/^(?:Learning|Mistakes):/.test(line)) {
      // Recognize removed sections so older files still parse correctly.
      storeSection(currentSection, sectionContent);
      currentSection = 'ignored';
      sectionContent = [];
      continue;
    } else if (line.startsWith('Code:')) {
      storeSection(currentSection, sectionContent);
      currentSection = 'code';
      sectionContent = [];
      continue;
    }

    if (currentSection === 'meta') {
      const match = line.match(/^([a-zA-Z\s]+):\s*(.*)$/);
      if (match) {
        const key = match[1].trim().toLowerCase();
        const value = match[2].trim();
        
        switch (key) {
          case 'title': problem.title = value; break;
          case 'date': problem.date = value; break;
          case 'time': problem.time = value; break;
          case 'difficulty': problem.difficulty = value; break;
          case 'tags': problem.tags = value.split(',').map(t => t.trim()).filter(Boolean); break;
          case 'platform': problem.platform = value; break;
          case 'favorite': problem.favorite = value.toLowerCase() === 'true'; break;
        }
      }
    } else if (currentSection === 'approach' && currentApproach) {
      const tcMatch = line.match(/^Time Complexity:\s*(.*)$/i);
      const scMatch = line.match(/^Space Complexity:\s*(.*)$/i);
      if (tcMatch) {
         currentApproach.timeComplexity = tcMatch[1].trim();
      } else if (scMatch) {
         currentApproach.spaceComplexity = scMatch[1].trim();
      } else {
         sectionContent.push(line);
      }
    } else if (currentSection !== 'ignored') {
      sectionContent.push(line);
    }
  }
  
  storeSection(currentSection, sectionContent);

  return problem as Problem;
}

export function generateProblemText(problem: Partial<Problem>): string {
  let text = '';
  if (problem.title) text += `Title: ${problem.title}\n`;
  if (problem.date) text += `Date: ${problem.date}\n`;
  if (problem.time) text += `Time: ${problem.time}\n`;
  if (problem.difficulty) text += `Difficulty: ${problem.difficulty}\n`;
  if (problem.tags && problem.tags.length > 0) text += `Tags: ${problem.tags.join(', ')}\n`;
  if (problem.platform) text += `Platform: ${problem.platform}\n`;
  if (problem.favorite !== undefined) text += `Favorite: ${String(problem.favorite)}\n`;
  
  text += '\nStatement:\n';
  text += escapeSection(problem.statement) + '\n';

  if (problem.approaches && problem.approaches.length > 0) {
    problem.approaches.forEach(app => {
      text += `\nApproach: ${app.title}\n`;
      if (app.timeComplexity) text += `Time Complexity: ${app.timeComplexity}\n`;
      if (app.spaceComplexity) text += `Space Complexity: ${app.spaceComplexity}\n`;
      text += escapeSection(app.content, true) + '\n';
      if (app.code) {
        text += '\n' + APPROACH_CODE_HEADER + '\n' + escapeSection(app.code) + '\n';
      }
    });
  }
  
  text += '\nCode:\n';
  text += (problem.code || '') + '\n';
  
  return text;
}
