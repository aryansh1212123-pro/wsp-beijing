import {
  analyzeLocationWithLocalAi,
  LOCAL_CITIES,
  LOCAL_COUNTRY_POLYGONS_AND_PLACES,
  LOCAL_STATES,
  searchLocalPlaces,
} from '../data/localAtlasData.ts';
import { getLandAndAgricultureProfile } from '../data/landAgricultureData.ts';
import { EARTH_HOTSPOTS, LEARNING_LOOPS } from '../data/ecoData.ts';
import type {
  AirQualityPayload,
  AppLanguage,
  EcoModeId,
  FitnessAiProfile,
  ModeProfiles,
  PlaceSearchResult,
  StudentAiProfile,
} from '../types/eco.ts';

export interface OfflineAiResult {
  reply: string;
  modelLabel: string;
  extractedStudentPatch?: Partial<StudentAiProfile>;
  extractedFitnessPatch?: Partial<FitnessAiProfile>;
  matchedPlace?: PlaceSearchResult;
}

function getLangPrefix(lang: AppLanguage): string {
  if (lang === 'hi') return '(हिन्दी · ऑफ़लाइन सहायक)\n';
  if (lang === 'pa') return '(ਪੰਜਾਬੀ · ਔਫਲਾਈਨ ਸਹਾਇਕ)\n';
  return '';
}

function getTierSummary(aqi: number): string {
  if (aqi <= 50) return 'Green · Clean / Low Risk';
  if (aqi <= 100) return 'Yellow · Moderate';
  return 'Red · High Pollution';
}

// =========================================================================
// PROFILE EXTRACTION HELPERS (Conversational Memory)
// =========================================================================

export function extractStudentProfileFromText(text: string): Partial<StudentAiProfile> {
  const patch: Partial<StudentAiProfile> = {};
  const classMatch = text.match(/\b(?:class|grade|std)\s*(1[0-2]|[1-9])\b/i);
  if (classMatch) patch.classLevel = `Class ${classMatch[1]}`;

  if (/\bcbse\b/i.test(text)) patch.board = 'CBSE / NCERT';
  else if (/\bicse\b/i.test(text)) patch.board = 'ICSE';
  else if (/\bncert\b/i.test(text)) patch.board = 'NCERT';
  else if (/\bstate board|pseb|up board|maharashtra\b/i.test(text)) patch.board = 'State Board';

  if (/\bbeginner|weak|starting|struggling\b/i.test(text)) patch.prepLevel = 'Beginner';
  else if (/\bintermediate|average|moderate\b/i.test(text)) patch.prepLevel = 'Intermediate';
  else if (/\badvanced|strong|confident|topper\b/i.test(text)) patch.prepLevel = 'Advanced';

  const foundSubjects: string[] = [];
  for (const subj of [
    'Mathematics',
    'Math',
    'Science',
    'Physics',
    'Chemistry',
    'Biology',
    'English',
    'Social Science',
    'History',
    'Geography',
    'Computer Science',
  ]) {
    if (new RegExp(`\\b${subj}\\b`, 'i').test(text)) {
      foundSubjects.push(subj === 'Math' ? 'Mathematics' : subj);
    }
  }
  if (foundSubjects.length > 0) {
    patch.subjects = Array.from(new Set(foundSubjects)).join(', ');
  }

  const hoursMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours)\b/i);
  if (hoursMatch) patch.dailyHours = `${hoursMatch[1]} hrs/day`;

  return patch;
}

export function extractFitnessProfileFromText(text: string): Partial<FitnessAiProfile> {
  const patch: Partial<FitnessAiProfile> = {};
  const ageMatch = text.match(/\b(?:age|i am|i'm)\s*(\d{2})\b/i);
  if (ageMatch) patch.ageRange = `${ageMatch[1]} years`;

  if (/\bbeginner|new to\b/i.test(text)) patch.fitnessLevel = 'Beginner';
  else if (/\bintermediate\b/i.test(text)) patch.fitnessLevel = 'Intermediate';
  else if (/\badvanced\b/i.test(text)) patch.fitnessLevel = 'Advanced';

  const timeMatch = text.match(/(\d{2,3})\s*(?:min|mins|minutes)\b/i);
  if (timeMatch) patch.availableTime = `${timeMatch[1]} mins/day`;

  if (/\bno equipment|bodyweight|nothing\b/i.test(text)) patch.equipment = 'No equipment (bodyweight)';
  else if (/\bdumbbell|resistance band|home\b/i.test(text)) patch.equipment = 'Home gear (dumbbells / mat)';
  else if (/\bgym\b/i.test(text)) patch.equipment = 'Full gym';

  if (/\blose weight|fat loss|weight loss\b/i.test(text)) patch.goals = 'Fat loss & energy';
  else if (/\bstamina|endurance|cardio|running\b/i.test(text)) patch.goals = 'Stamina & cardiovascular fitness';
  else if (/\bmuscle|strength|stronger\b/i.test(text)) patch.goals = 'Strength & lean muscle';
  else if (/\bflexibility|posture|mobility\b/i.test(text)) patch.goals = 'Mobility & posture';

  const limitMatch = text.match(/\b(knee pain|back pain|ankle|shoulder|asthma|hypertension)\b/i);
  if (limitMatch) patch.limitations = limitMatch[1];

  return patch;
}

// =========================================================================
// MODE 1 · STUDENT OFFLINE ENGINE (Quiz, Math Solver, 7-Day Revision, Notes)
// =========================================================================

function trySolveMathOffline(query: string): string | null {
  const q = query.trim();

  // 1. Quadratic equation: ax^2 + bx + c = 0 (simple integer/decimal coefficients)
  const quadMatch = q.match(
    /([+-]?\s*\d*\.?\d*)\s*x\s*(?:\^2|²)\s*([+-]\s*\d*\.?\d*)\s*x\s*([+-]\s*\d+\.?\d*)\s*=\s*0/i,
  );
  if (quadMatch) {
    const parseCoeff = (raw: string, allowImplicitOne: boolean): number => {
      const s = raw.replace(/\s+/g, '');
      if (allowImplicitOne && (s === '' || s === '+')) return 1;
      if (allowImplicitOne && s === '-') return -1;
      return Number(s);
    };
    const a = parseCoeff(quadMatch[1], true);
    const b = parseCoeff(quadMatch[2], true);
    const c = parseCoeff(quadMatch[3], false);
    if (Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && a !== 0) {
      const d = b * b - 4 * a * c;
      const steps = [
        `Quadratic Equation: ${a}x² ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)} = 0`,
        `Step 1 · Identify coefficients: a = ${a}, b = ${b}, c = ${c}`,
        `Step 2 · Compute Discriminant D = b² - 4ac = (${b})² - 4(${a})(${c}) = ${d}`,
      ];
      if (d > 0) {
        const r1 = ((-b + Math.sqrt(d)) / (2 * a)).toFixed(4).replace(/\.?0+$/, '');
        const r2 = ((-b - Math.sqrt(d)) / (2 * a)).toFixed(4).replace(/\.?0+$/, '');
        steps.push(
          `Step 3 · Since D > 0, there are 2 distinct real roots using x = (-b ± √D) / 2a:`,
          `• x₁ = (${-b} + √${d}) / ${2 * a} = ${r1}`,
          `• x₂ = (${-b} - √${d}) / ${2 * a} = ${r2}`,
        );
      } else if (d === 0) {
        const r = (-b / (2 * a)).toFixed(4).replace(/\.?0+$/, '');
        steps.push(`Step 3 · Since D = 0, there is one repeated real root: x = -b / 2a = ${r}`);
      } else {
        steps.push(`Step 3 · Since D < 0, there are no real roots (complex roots: (${-b} ± √${Math.abs(d)}i) / ${2 * a}).`);
      }
      return steps.join('\n');
    }
  }

  // 2. Linear equation: ax + b = c
  const linMatch = q.match(/([+-]?\s*\d*\.?\d*)\s*x\s*([+-]\s*\d+\.?\d*)\s*=\s*([+-]?\s*\d+\.?\d*)/i);
  if (linMatch && !/x\s*(?:\^2|²)/i.test(q)) {
    const rawA = linMatch[1].replace(/\s+/g, '');
    const a = rawA === '' || rawA === '+' ? 1 : rawA === '-' ? -1 : Number(rawA);
    const b = Number(linMatch[2].replace(/\s+/g, ''));
    const c = Number(linMatch[3].replace(/\s+/g, ''));
    if (Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && a !== 0) {
      const rhs = c - b;
      const x = (rhs / a).toFixed(4).replace(/\.?0+$/, '');
      return [
        `Linear Equation: ${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}`,
        `Step 1 · Isolate the variable term by moving ${b} to the other side:`,
        `   ${a}x = ${c} ${b >= 0 ? '-' : '+'} ${Math.abs(b)} = ${rhs}`,
        `Step 2 · Divide both sides by ${a}:`,
        `   x = ${rhs} / ${a} = ${x}`,
        `Check: ${a}(${x}) ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}`,
      ].join('\n');
    }
  }

  // 3. Percentage: "X% of Y"
  const pctMatch = q.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const p = Number(pctMatch[1]);
    const base = Number(pctMatch[2]);
    const ans = ((p / 100) * base).toFixed(4).replace(/\.?0+$/, '');
    return [
      `Percentage Calculation: ${p}% of ${base}`,
      `Step 1 · Convert ${p}% into a fraction: ${p} / 100 = ${(p / 100).toString()}`,
      `Step 2 · Multiply by ${base}: (${p} / 100) × ${base} = ${ans}`,
    ].join('\n');
  }

  // 4. Safe arithmetic expression evaluator (no eval/Function—recursive descent for + - * / ^ and parentheses)
  const exprCandidate = q
    .replace(/^(?:solve|calculate|what is|find|evaluate)\s+/i, '')
    .replace(/[=?]/g, '')
    .trim();
  if (/^[0-9+\-*/().\s^]+$/.test(exprCandidate) && /[0-9]/.test(exprCandidate) && /[+\-*/^]/.test(exprCandidate)) {
    const val = safeEvalArithmetic(exprCandidate);
    if (val !== null && Number.isFinite(val)) {
      const formatted = Number.isInteger(val) ? String(val) : val.toFixed(4).replace(/\.?0+$/, '');
      return [
        `Step-by-Step Arithmetic Check: ${exprCandidate}`,
        `• Follow BODMAS / PEMDAS (Brackets -> Powers -> Multiply/Divide -> Add/Subtract).`,
        `• Result = ${formatted}`,
      ].join('\n');
    }
  }

  return null;
}

function safeEvalArithmetic(expr: string): number | null {
  const tokens = expr.replace(/\s+/g, '').match(/(\d+(?:\.\d+)?|[+\-*/^()])/g);
  if (!tokens) return null;
  let idx = 0;

  const parseExpr = (): number => {
    let left = parseTerm();
    while (idx < tokens.length && (tokens[idx] === '+' || tokens[idx] === '-')) {
      const op = tokens[idx++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (idx < tokens.length && (tokens[idx] === '*' || tokens[idx] === '/')) {
      const op = tokens[idx++];
      const right = parsePower();
      if (op === '/' && right === 0) throw new Error('div0');
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseFactor();
    if (idx < tokens.length && tokens[idx] === '^') {
      idx++;
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseFactor = (): number => {
    const tok = tokens[idx];
    if (tok === '-') {
      idx++;
      return -parseFactor();
    }
    if (tok === '+') {
      idx++;
      return parseFactor();
    }
    if (tok === '(') {
      idx++;
      const inner = parseExpr();
      if (tokens[idx] === ')') idx++;
      return inner;
    }
    idx++;
    const num = Number(tok);
    if (!Number.isFinite(num)) throw new Error('nan');
    return num;
  };

  try {
    const result = parseExpr();
    if (idx !== tokens.length) return null;
    return result;
  } catch {
    return null;
  }
}

function buildStudentOfflineReply(
  query: string,
  profile: StudentAiProfile,
  lang: AppLanguage,
): OfflineAiResult {
  const prefix = getLangPrefix(lang);
  const lower = query.toLowerCase();
  const extracted = extractStudentProfileFromText(query);
  const merged = { ...profile, ...extracted };
  const classTag = merged.classLevel || 'Class 8–10';
  const boardTag = merged.board || 'NCERT / CBSE';
  const subjectsTag = merged.subjects || 'Science & Mathematics';

  // Daily Science Quiz (NCERT-aligned concepts, clearly labeled as practice)
  if (lower.includes('quiz') || lower.includes('test my knowledge') || lower.includes('daily question')) {
    const isSenior = /11|12/.test(classTag);
    const isPrimary = /[1-6]/.test(classTag) && !/1[0-2]/.test(classTag);
    const questions = isSenior
      ? [
          '1. Physics: What is the SI unit of electric flux?\n   A) Weber  B) N·m²/C  C) Tesla  D) Volt/m',
          '2. Chemistry: Which hybridization occurs in the carbon atoms of ethene (C₂H₄)?\n   A) sp  B) sp²  C) sp³  D) dsp²',
          '3. Biology: Which enzyme seals Okazaki fragments during DNA replication?\n   A) Helicase  B) DNA Ligase  C) Primase  D) Amylase',
        ]
      : isPrimary
        ? [
            '1. Plants: Which pigment inside leaves traps sunlight for photosynthesis?\n   A) Hemoglobin  B) Chlorophyll  C) Keratin  D) Melanin',
            '2. Light: An image that can be captured on a screen is called a:\n   A) Virtual image  B) Real image  C) Shadow  D) Mirage',
            '3. Water: The process of water vapour cooling into liquid droplets is:\n   A) Evaporation  B) Condensation  C) Sublimation  D) Filtration',
          ]
        : [
            '1. Chemistry: A solution turns red litmus blue. Its pH is most likely:\n   A) 2  B) 5  C) 7  D) 10',
            '2. Physics: The SI unit of electrical resistance is:\n   A) Ampere  B) Volt  C) Ohm (Ω)  D) Watt',
            '3. Biology: Where does aerobic cellular breakdown of pyruvate release maximum energy?\n   A) Ribosome  B) Mitochondria  C) Golgi body  D) Vacuole',
          ];

    const answers = isSenior
      ? 'Answers: 1-B (N·m²/C), 2-B (sp²), 3-B (DNA Ligase)'
      : isPrimary
        ? 'Answers: 1-B (Chlorophyll), 2-B (Real image), 3-B (Condensation)'
        : 'Answers: 1-D (pH 10, basic), 2-C (Ohm), 3-B (Mitochondria)';

    return {
      modelLabel: 'OFFLINE STUDENT AI · NCERT Concept Quiz',
      extractedStudentPatch: extracted,
      reply: [
        `${prefix}Daily NCERT-Aligned Practice Quiz (${classTag} · ${boardTag})`,
        ``,
        ...questions,
        ``,
        `Reply with your answers (like "1-D, 2-C, 3-B") and I will explain every step!`,
        `Quick Self-Check Key -> ${answers}`,
        `Note: These are AI-generated concept practice questions, not official board examination questions.`,
      ].join('\n'),
    };
  }

  // Math solver check
  const mathSolved = trySolveMathOffline(query);
  if (mathSolved) {
    return {
      modelLabel: 'OFFLINE STUDENT AI · Math Step Solver',
      extractedStudentPatch: extracted,
      reply: `${prefix}${mathSolved}`,
    };
  }

  if (lower.includes('mathematics problem') || lower.includes('math problem') || lower.includes('solve math')) {
    return {
      modelLabel: 'OFFLINE STUDENT AI · Math Helper',
      extractedStudentPatch: extracted,
      reply: [
        `${prefix}Mathematics Step-by-Step Tutor Ready (${classTag}):`,
        ``,
        `Type any equation or calculation directly in the chat box and press Send—for example:`,
        `• Linear equation: "3x + 7 = 22"`,
        `• Quadratic equation: "x^2 - 5x + 6 = 0"`,
        `• Percentages: "18% of 450"`,
        `• Arithmetic: "(48 + 36) / 12 + 5^2"`,
        ``,
        `You can also ask about Pythagoras theorem, Mensuration formulas, or Trigonometry identities!`,
      ].join('\n'),
    };
  }

  // Seven-day revision planner
  if (lower.includes('seven-day') || lower.includes('7-day') || lower.includes('revision plan') || lower.includes('timetable')) {
    const hoursNote = merged.dailyHours || '3 hours/day (adjust based on your school timing)';
    const prepNote = merged.prepLevel || 'Steady Intermediate';
    const examNote = merged.examDate || 'Upcoming Unit/Term Test';
    const missingDetails = !merged.classLevel || !merged.subjects;

    return {
      modelLabel: 'OFFLINE STUDENT AI · 7-Day Revision Planner',
      extractedStudentPatch: extracted,
      reply: [
        `${prefix}Seven-Day Realistic Revision Timetable`,
        `Profile: ${classTag} (${boardTag}) · Subjects: ${subjectsTag} · Level: ${prepNote} · Study Time: ${hoursNote} · Target: ${examNote}`,
        ``,
        `• Day 1 (Foundation & Core Concepts): Read NCERT summary of Priority Chapter 1 -> solve 12 NCERT concept questions -> 15 min break + 45 min evening sport/walk.`,
        `• Day 2 (Numericals & Weak Topics): Revise formulas & step methods -> practice 15 graded problems on weak areas -> quick 15 min night recap.`,
        `• Day 3 (Second Subject Deep Dive): Mind-map Chapter 2 key definitions & diagrams -> 10 short-answer practice questions -> 10 min recall without book.`,
        `• Day 4 (Mixed Practice & Error Log): Solve mixed questions across Subjects 1 & 2 -> list mistakes in a "Fix-It Notebook" -> stretch & early sleep.`,
        `• Day 5 (Third Subject + Active Recall): Write summary notes in your own words -> teach 2 tough concepts aloud (Feynman technique) -> practice 15 MCQs.`,
        `• Day 6 (Timed Mock Test + Review): Take 1 timed self-test (60–90 mins) -> check every answer gently -> revise weak sub-topics only.`,
        `• Day 7 (Light Recap & Rest): Review formula sheet + flashcards in morning -> zero late-night cramming -> 8 hours sleep & calm confidence.`,
        ``,
        missingDetails
          ? `Want this customized further? Reply with your exact Class, Subjects, Preparation Level, Daily Study Hours, and Exam Date!`
          : `Reply if you'd like me to swap any subject slot or balance this around sports practice!`,
      ].join('\n'),
    };
  }

  // Chapter notes / study summaries
  if (lower.includes('notes') || lower.includes('summary') || lower.includes('chapter') || lower.includes('explain')) {
    if (lower.includes('photosynthesis')) {
      return {
        modelLabel: 'OFFLINE STUDENT AI · NCERT Biology Notes',
        extractedStudentPatch: extracted,
        reply: [
          `${prefix}Quick Revision Notes: Photosynthesis`,
          `• Definition: Process by which green plants prepare glucose from CO₂ and water using sunlight trapped by chlorophyll.`,
          `• Word Equation: Carbon Dioxide + Water —(Sunlight / Chlorophyll)→ Glucose + Oxygen`,
          `• Key Steps: (1) Absorption of light energy by chlorophyll, (2) Splitting of water & conversion to chemical energy, (3) Reduction of CO₂ into carbohydrates.`,
          `• Guard Cells & Stomata: Control CO₂ entry and transpiration water loss.`,
          `• Practice Question: Why do desert plants often open stomata at night instead of midday?`,
        ].join('\n'),
      };
    }

    if (lower.includes('acid') || lower.includes('base') || lower.includes('ph')) {
      return {
        modelLabel: 'OFFLINE STUDENT AI · NCERT Chemistry Notes',
        extractedStudentPatch: extracted,
        reply: [
          `${prefix}Quick Revision Notes: Acids, Bases & Salts`,
          `• Acids: Sour taste, release H⁺ ions in aqueous solution, turn blue litmus red (pH < 7).`,
          `• Bases: Bitter/soapy feel, release OH⁻ ions in water, turn red litmus blue (pH > 7).`,
          `• Neutralization: Acid + Base -> Salt + Water (example: HCl + NaOH -> NaCl + H₂O).`,
          `• Everyday Biology Connection: Tooth enamel corrodes below pH 5.5; stomach acidity is gently neutralized by mild bases (antacids).`,
        ].join('\n'),
      };
    }

    if (lower.includes('electricity') || lower.includes('ohm') || lower.includes('circuit')) {
      return {
        modelLabel: 'OFFLINE STUDENT AI · NCERT Physics Notes',
        extractedStudentPatch: extracted,
        reply: [
          `${prefix}Quick Revision Notes: Electricity & Circuits`,
          `• Current (I): Rate of flow of charge -> I = Q / t (Unit: Ampere).`,
          `• Potential Difference (V): Work done per unit charge -> V = W / Q (Unit: Volt).`,
          `• Ohm's Law: At constant temperature, V = I × R (Resistance R in Ohms Ω).`,
          `• Series vs Parallel: Series R_total = R₁ + R₂; Parallel 1/R_total = 1/R₁ + 1/R₂ (homes use parallel so each appliance gets full voltage and independent switching).`,
        ].join('\n'),
      };
    }

    return {
      modelLabel: 'OFFLINE STUDENT AI · Study Notes & Memory',
      extractedStudentPatch: extracted,
      reply: [
        `${prefix}Chapter Notes & Study Strategy (${classTag}):`,
        ``,
        `How to turn any chapter into crisp 1-page revision notes:`,
        `1. Core Definitions: Write 5 key terms in 1–2 simple lines each.`,
        `2. Formulas / Diagrams: Box every formula with SI units and draw clean labeled diagrams.`,
        `3. Active Recall Questions: Close the book and answer 3 "Why / How" questions.`,
        `4. Memory Tip (45-10 Rule): Study focused for 45 mins, then take a 10-min movement/water break.`,
        ``,
        `Ask me about a specific topic offline (e.g., "notes on photosynthesis", "acids and bases", "electricity Ohm's law", or switch to Online Mode for any NCERT textbook chapter!).`,
      ].join('\n'),
    };
  }

  // If user answered onboarding questions directly
  if (Object.keys(extracted).length > 0) {
    return {
      modelLabel: 'OFFLINE STUDENT AI · Profile Saved',
      extractedStudentPatch: extracted,
      reply: [
        `${prefix}Got it! I saved your Student Profile:`,
        `• Class: ${merged.classLevel || 'Not specified yet'}`,
        `• Board: ${merged.board || 'NCERT / CBSE'}`,
        `• Subjects: ${merged.subjects || 'General Science & Math'}`,
        `• Prep Level: ${merged.prepLevel || 'Steady'}`,
        ``,
        `Ask me right away to:`,
        `• "Give me today's science quiz."`,
        `• "Make my seven-day revision plan."`,
        `• "Solve 2x + 5 = 19"`,
      ].join('\n'),
    };
  }

  return {
    modelLabel: 'OFFLINE STUDENT AI · Study Assistant',
    reply: [
      `${prefix}Student AI (Offline Study Mode) is ready for ${classTag}!`,
      ``,
      `What we can do together right now:`,
      `• Daily NCERT-aligned Science Quiz ("Give me today's science quiz.")`,
      `• Step-by-Step Math Solver (type any equation like "x^2 - 5x + 6 = 0" or "25% of 400")`,
      `• 7-Day Revision Timetable ("Make my seven-day revision plan.")`,
      `• Chapter Notes (Photosynthesis, Acids & Bases, Electricity, Ecosystems, Memory Tips)`,
      ``,
      `If you haven't shared them yet, tell me your Class, Board, Subjects, and Academic Goal so I can personalize everything!`,
    ].join('\n'),
  };
}

// =========================================================================
// MODE 2 · FAMILY OFFLINE ENGINE
// =========================================================================

function buildFamilyOfflineReply(query: string, lang: AppLanguage): OfflineAiResult {
  const prefix = getLangPrefix(lang);
  const lower = query.toLowerCase();

  if (lower.includes('weekend') || lower.includes('happy') || lower.includes('activity') || lower.includes('bonding') || lower.includes('quality time')) {
    return {
      modelLabel: 'OFFLINE FAMILY AI · Bonding & Activities',
      reply: [
        `${prefix}Happy Weekend & Family Quality-Time Ideas (Screen-Free & Low Cost):`,
        ``,
        `1. Shared Kitchen Hour: Pick one simple family dish where kids measure/wash ingredients, adults cook, and everyone tastes together.`,
        `2. Evening Park Walk + Story Swap: Walk 30 minutes outdoors; ask elders to share one childhood memory and kids to share one favorite thing from school.`,
        `3. Board Game / Riddle Night: 45 minutes of carrom, ludo, or twenty-questions with phones placed in another room.`,
        `4. Sunday Balcony Garden or Toy Sort: Donate 3 unused items together and water home plants as a shared family habit.`,
      ].join('\n'),
    };
  }

  if (lower.includes('expense') || lower.includes('budget') || lower.includes('saving') || lower.includes('money')) {
    return {
      modelLabel: 'OFFLINE FAMILY AI · Household Budget Guide',
      reply: [
        `${prefix}Practical Household Budget & Expense-Saving Guide:`,
        ``,
        `1. Monthly 50 / 30 / 20 Baseline:`,
        `   • ~50% Essentials (housing, groceries, school fees, utilities, transport)`,
        `   • ~30% Flexible wants (dining out, outings, hobbies)`,
        `   • ~20% Emergency buffer & long-term family goals`,
        `2. Five Gentle Cost-Cutters:`,
        `   • Plan a 7-day grocery list before shopping to cut impulse food waste.`,
        `   • Set AC to 24°C with ceiling fans and turn off standby chargers at night.`,
        `   • Audit recurring subscriptions every 90 days.`,
        `   • Cook 1 extra home-packed lunch/snack to replace expensive takeout.`,
        ``,
        `Financial note: This is general educational guidance—actual budget ratios and savings choices depend on your household's income, dependents, and personal circumstances.`,
      ].join('\n'),
    };
  }

  if (lower.includes('insurance') || lower.includes('health')) {
    return {
      modelLabel: 'OFFLINE FAMILY AI · Health Insurance Education',
      reply: [
        `${prefix}Why Health Insurance Matters for Families (Educational Overview):`,
        ``,
        `1. Protects Household Savings: Unexpected hospital bills can wipe out years of hard-earned family savings; insurance spreads that financial shock.`,
        `2. Cashless Hospitalization: Network hospitals allow treatment with reduced upfront financial stress during emergencies.`,
        `3. Key Terms to Understand When Comparing Plans:`,
        `   • Sum Insured & Family Floater vs Individual cover`,
        `   • Waiting periods for pre-existing conditions`,
        `   • Room-rent caps, co-payment clauses, and network hospital list near your home`,
        ``,
        `Important note: This is general education only. Insurance decisions depend on your family's age profile, medical history, budget, and verified policy terms or a licensed advisor.`,
      ].join('\n'),
    };
  }

  if (lower.includes('relationship') || lower.includes('parent') || lower.includes('child') || lower.includes('respect') || lower.includes('communication')) {
    return {
      modelLabel: 'OFFLINE FAMILY AI · Relationships & Harmony',
      reply: [
        `${prefix}Building Warm, Respectful Family Relationships:`,
        ``,
        `1. Listen Before Advising: Give children and elders 2 uninterrupted minutes to finish their thought before offering fixes.`,
        `2. "I Feel / We Need" Language: Replace blame ("You never...") with calm clarity ("I feel tired when chores pile up—let's split them after dinner").`,
        `3. Shared Dignity Across Ages: Recognize silent daily work (cooking, caregiving, earning, studying) with specific appreciation each week.`,
        `4. Predictable 15-Min Daily Check-In: A phone-free tea or dinner conversation builds deeper trust than occasional big lectures.`,
      ].join('\n'),
    };
  }

  return {
    modelLabel: 'OFFLINE FAMILY AI · Family-Life Guide',
    reply: [
      `${prefix}Family AI (Offline Mode) is here to support a happier, calmer home.`,
      ``,
      `Ask me about:`,
      `• Weekend family bonding & screen-free activities`,
      `• Parent-child communication & peaceful problem-solving`,
      `• Household budget planning & cutting unnecessary expenses`,
      `• Health insurance basics & family protection awareness`,
      `• Healthy daily routines & children's study/play habits`,
    ].join('\n'),
  };
}

// =========================================================================
// MODE 3 · WORKER / EMPLOYED OFFLINE ENGINE
// =========================================================================

function buildWorkerOfflineReply(query: string, lang: AppLanguage): OfflineAiResult {
  const prefix = getLangPrefix(lang);
  const lower = query.toLowerCase();

  if (lower.includes('timetable') || lower.includes('schedule') || lower.includes('balance') || lower.includes('routine')) {
    return {
      modelLabel: 'OFFLINE WORKER AI · Daily Timetable',
      reply: [
        `${prefix}Healthy Daily Work & Balance Timetable:`,
        ``,
        `• 08:30–09:00 · Calm Start: Hydrate, light breakfast, pick Top 3 "Must-Do" outcomes before opening chat pings.`,
        `• 09:00–11:30 · Deep Focus Block 1: Tackle your hardest cognitive task while energy peaks (phone on Do Not Disturb).`,
        `• 11:30–11:40 · Reset Break: Stand up, stretch shoulders, 20-20-20 eye rest (look 20 ft away for 20 sec).`,
        `• 11:40–13:15 · Collaboration & Emails: Clear meetings, replies, and status updates in one batch.`,
        `• 13:15–14:00 · Screen-Free Lunch + 10-min Walk: Improves afternoon focus and lowers stress.`,
        `• 14:00–16:30 · Execution Block 2: Medium-effort deliverables, documentation, and peer follow-ups.`,
        `• 16:30–17:30 · Wrap & Tomorrow's 3-Line Plan: Close open loops so work stress doesn't follow you home.`,
        `• Evening · Hard Shutoff: Family time, movement, and consistent sleep.`,
      ].join('\n'),
    };
  }

  if (lower.includes('stress') || lower.includes('burnout') || lower.includes('relax') || lower.includes('overwhelm')) {
    return {
      modelLabel: 'OFFLINE WORKER AI · Stress Relief',
      reply: [
        `${prefix}Practical Workplace Stress Management & Recovery:`,
        ``,
        `1. Immediate 90-Second Reset (Box Breathing): Inhale 4s -> Hold 4s -> Exhale 4s -> Hold 4s (repeat 4 cycles before tense calls).`,
        `2. Brain-Dump Triage: When overwhelmed, list every task on paper and tag only 2 as "Today Critical" and the rest as "Queued / Delegate".`,
        `3. Polite Boundary Script: "I'm currently focused on [Priority A] to meet our deadline. Would you like me to shift [Priority B] to tomorrow morning?"`,
        `4. Micro-Breaks Protect Accuracy: A 5-minute walk every 90 minutes reduces fatigue errors significantly.`,
      ].join('\n'),
    };
  }

  if (lower.includes('email') || lower.includes('report') || lower.includes('presentation') || lower.includes('project')) {
    return {
      modelLabel: 'OFFLINE WORKER AI · Office Drafting & Project Aid',
      reply: [
        `${prefix}Project Planning & Professional Communication Framework:`,
        ``,
        `1. Crisp Status Email / Report Template:`,
        `   • Subject: [Project Name] Weekly Update — On Track / Action Needed`,
        `   • Progress Done: 2 concise bullet points with outcomes.`,
        `   • Next Milestones (With Dates): 2–3 clear deliverables & owners.`,
        `   • Decisions / Blockers Needed: Specific ask with proposed option.`,
        `2. Project Breakdown Method: Define Final Deliverable -> Split into 3–5 weekly milestones -> Assign buffer (15%) before final deadline.`,
        `3. Presentation Rule (10-20-30): Key headline at top of every slide, 3 visual bullets max, clear takeaway question at the end.`,
        ``,
        `Tip: Switch to Online Mode anytime to generate fully customized email, report, or slide copy for your exact project details!`,
      ].join('\n'),
    };
  }

  if (lower.includes('career') || lower.includes('promotion') || lower.includes('interview') || lower.includes('skill')) {
    return {
      modelLabel: 'OFFLINE WORKER AI · Career & Interview Guide',
      reply: [
        `${prefix}Sustainable Career Growth & Interview Preparation:`,
        ``,
        `1. Keep a Weekly "Impact Log": Write down measurable wins, problems solved, and team help each Friday—vital for appraisals and resumes.`,
        `2. Skill Compounding (30 mins × 3 days/week): Pick one high-leverage skill adjacent to your role and build one tiny practical example each month.`,
        `3. STAR Method for Interviews: Structure answers cleanly -> Situation (context), Task (your goal), Action (what YOU did), Result (measurable outcome).`,
        `4. Honest note: Growth depends on market conditions, team needs, and execution—never rely on shortcuts or guaranteed promotion claims.`,
      ].join('\n'),
    };
  }

  return {
    modelLabel: 'OFFLINE WORKER AI · Work & Growth Coach',
    reply: [
      `${prefix}Worker / Employed AI (Offline Mode) is ready to help you work calmly and clearly.`,
      ``,
      `Ask me to help with:`,
      `• Creating a healthy daily work timetable with breaks`,
      `• Project milestone breakdown & task prioritization`,
      `• Email, report, and presentation frameworks`,
      `• Workplace stress relief & work-life boundaries`,
      `• Interview prep (STAR method) & skill-building plans`,
    ].join('\n'),
  };
}

// =========================================================================
// MODE 4 · GARDENER OFFLINE ENGINE (Plant Doctor + Natural Fertilizers + Soil)
// =========================================================================

function buildGardenerOfflineReply(
  query: string,
  lang: AppLanguage,
  visualSummary?: string,
): OfflineAiResult {
  const prefix = getLangPrefix(lang);
  const lower = query.toLowerCase();

  if (visualSummary) {
    return {
      modelLabel: 'OFFLINE PLANT DOCTOR · Photo Inspection',
      reply: [
        `${prefix}Plant Doctor Visual Inspection Summary:`,
        `${visualSummary}`,
        ``,
        `To narrow this down further, please tell me:`,
        `1. What is the plant or crop name?`,
        `2. Where is it growing (balcony pot, raised bed, open field, city/region)?`,
        `3. How often is it watered and how many hours of sun does it receive?`,
        ``,
        `Honesty Notice: A photograph alone cannot guarantee a definitive diagnosis—offline color checks only surface visual cues. If symptoms spread quickly on field crops, consult a local Krishi Vigyan Kendra (KVK) or horticulturist before applying treatments.`,
      ].join('\n'),
    };
  }

  if (lower.includes('fertilizer') || lower.includes('compost') || lower.includes('vermicompost') || lower.includes('manure') || lower.includes('nutrient')) {
    return {
      modelLabel: 'OFFLINE GARDENER AI · Natural Fertilizers',
      reply: [
        `${prefix}Natural Fertilizers & Soil Amendments (Benefits, Limits & Use):`,
        ``,
        `1. Garden Compost (Decomposed Kitchen & Leaf Scraps):`,
        `   • Benefits: Improves soil structure, microbes, and moisture holding gently.`,
        `   • Limits: Slow nutrient release; incomplete composting attracts pests or locks nitrogen.`,
        `   • Use: Mix 20–25% into potting soil or top-dress monthly.`,
        `2. Vermicompost (Earthworm Castings):`,
        `   • Benefits: Fine texture, rich beneficial enzymes/humus, mild NPK without root burn.`,
        `   • Limits: Higher cost per kg; keep moist/shaded so microbes thrive.`,
        `   • Use: 1–2 handfuls around each vegetable/herb pot every 3–4 weeks.`,
        `3. Well-Decomposed Farmyard Manure (FYM / Cow Dung):`,
        `   • Benefits: Excellent organic carbon and slow-release nutrition for garden beds & crops.`,
        `   • Limits: Fresh/uncomposted manure burns roots and introduces weed seeds—must be aged/rotted dark brown first.`,
        `4. Green Manure (Sunhemp / Dhaincha / Legumes):`,
        `   • Benefits: Fixes atmospheric nitrogen naturally and adds bulk biomass to soil beds.`,
        `   • Limits: Needs 40–50 days growing space before turning into soil.`,
        `5. Neem Cake Powder: Adds mild nitrogen + discourages soil nematodes cleanly.`,
      ].join('\n'),
    };
  }

  if (lower.includes('soil') || lower.includes('fertility')) {
    return {
      modelLabel: 'OFFLINE GARDENER AI · Soil Fertility Guide',
      reply: [
        `${prefix}How to Test & Improve Soil Fertility Naturally:`,
        ``,
        `1. Quick Physical Checks: Healthy topsoil feels crumbly like moist tea leaves, drains within seconds without staying boggy, and hosts earthworms.`,
        `2. Feed the Soil (Not Just the Plant): Top-dress with matured compost or vermicompost before sowing and at flowering.`,
        `3. Mulch Bare Soil: Cover soil with dry leaves, straw, or shredded bark to cut moisture evaporation by ~40% and feed beneficial microbes.`,
        `4. Rotate Plant Families: Avoid planting heavy feeders (tomatoes, brinjal) in the exact same bed repeatedly; alternate with nitrogen-fixing beans or peas.`,
      ].join('\n'),
    };
  }

  if (lower.includes('water') || lower.includes('schedule') || lower.includes('drying') || lower.includes('wilt')) {
    return {
      modelLabel: 'OFFLINE GARDENER AI · Watering Schedule',
      reply: [
        `${prefix}Smart Plant Watering Schedule & Wilting Check:`,
        ``,
        `1. The 4-cm Finger Rule: Always press a finger 3–4 cm deep before watering. Only water when dry at that depth.`,
        `2. Best Time: Early morning (6:00–8:30 AM) at the soil base—avoids fungal leaf spots and midday evaporation.`,
        `3. General Cadence (Adjust for Pot Size & Heat):`,
        `   • Herbs (Mint, Coriander, Tulsi): Every 1–2 days in summer, 3 days in winter.`,
        `   • Fruiting Veg (Tomato, Chilli, Okra): Deep soak every 2 days in warm weather.`,
        `   • Succulents / Indoor Foliage (Snake Plant, ZZ): Every 7–12 days once pot dries fully.`,
        `4. Drain Holes Matter: Ensure pots never sit in stagnant saucer water (causes root rot, which looks just like wilting!).`,
      ].join('\n'),
    };
  }

  if (lower.includes('problem') || lower.includes('identify') || lower.includes('disease') || lower.includes('pest') || lower.includes('yellow') || lower.includes('spot')) {
    return {
      modelLabel: 'OFFLINE PLANT DOCTOR · Symptom Triage',
      reply: [
        `${prefix}Plant Doctor — Let's Inspect Your Plant:`,
        ``,
        `You can click the Camera button below to upload a clear, well-lit leaf/stem photograph!`,
        `Also tell me:`,
        `• Plant or crop name + your city/climate`,
        `• Where symptoms appear (lower old leaves yellowing -> possible nitrogen/overwatering; white powdery film -> powdery mildew; sticky residue/curled tips -> aphids/mealybugs; crisp brown edges -> heat/underwatering)`,
        ``,
        `Safe First Steps Meanwhile: Remove badly spotted dead leaves, water at root zone in the morning only, check leaf undersides for insects, and dilute mild neem oil + 2 drops liquid soap if soft-bodied pests are visible.`,
      ].join('\n'),
    };
  }

  return {
    modelLabel: 'OFFLINE GARDENER AI · Soil & Plant Companion',
    reply: [
      `${prefix}Gardener AI (Offline Mode) is ready for your plants and soil!`,
      ``,
      `Ask me about or upload a photo for:`,
      `• Plant Doctor photo & symptom inspection`,
      `• Soil fertility & organic composting steps`,
      `• Natural fertilizers (Compost, Vermicompost, FYM, Green Manure)`,
      `• Watering schedules & seasonal vegetable/herb care`,
    ].join('\n'),
  };
}

// =========================================================================
// MODE 5 · FITNESS OFFLINE ENGINE
// =========================================================================

function buildFitnessOfflineReply(
  query: string,
  profile: FitnessAiProfile,
  lang: AppLanguage,
): OfflineAiResult {
  const prefix = getLangPrefix(lang);
  const lower = query.toLowerCase();
  const extracted = extractFitnessProfileFromText(query);
  const merged = { ...profile, ...extracted };
  const levelTag = merged.fitnessLevel || 'Beginner';
  const timeTag = merged.availableTime || '25–30 mins';
  const equipTag = merged.equipment || 'No equipment (Bodyweight)';

  if (lower.includes('stamina') || lower.includes('cardio') || lower.includes('running') || lower.includes('walking')) {
    return {
      modelLabel: 'OFFLINE FITNESS AI · Stamina & Cardio Plan',
      extractedFitnessPatch: extracted,
      reply: [
        `${prefix}Progressive Stamina & Cardio Plan (${levelTag} · ${timeTag}):`,
        ``,
        `1. Warm-Up (5 mins): Brisk marching in place, arm circles, gentle ankle/hip rotations.`,
        `2. Main Cardio Interval Block (18–20 mins):`,
        `   • Weeks 1–2: Brisk walk 3 mins + Easy jog or fast step-ups 1 min (repeat 4–5 rounds).`,
        `   • Weeks 3–4: Walk 2 mins + Moderate jog / shadow-boxing 2 mins (repeat 5 rounds).`,
        `3. Cool-Down (5 mins): Slow walk until heart rate settles + calf, hamstring & quad stretches (20s each side).`,
        `4. Breathing & Consistency Tip: Breathe rhythmically and keep an "able to speak short sentences" pace rather than sprinting into exhaustion.`,
        ``,
        `Safety Notice: Adjust intensity to your stated comfort (${merged.limitations ? `noting ${merged.limitations}` : 'low impact if joints feel tender'}). Stop immediately if you feel dizziness, chest pain, or sharp joint pain.`,
      ].join('\n'),
    };
  }

  if (lower.includes('routine') || lower.includes('timetable') || lower.includes('daily')) {
    return {
      modelLabel: 'OFFLINE FITNESS AI · Daily Fitness Timetable',
      extractedFitnessPatch: extracted,
      reply: [
        `${prefix}Balanced Weekly & Daily Fitness Timetable (${levelTag}):`,
        ``,
        `Daily Rhythm:`,
        `• Morning (20–30 mins): Warm-up + Today's Focus Session`,
        `• Midday Work Break (5 mins): Neck, chest-opener & hip-flexor stretches`,
        `• Evening (15 mins): Easy post-dinner walk for digestion & blood-sugar steadiness`,
        `• Recovery: 2–3L hydration across day, protein + fiber in every meal, 7–8h sleep`,
        ``,
        `Weekly Split (Zero Burnout):`,
        `• Mon & Thu: Full-Body Strength (squats/wall-sit, incline/floor push-ups, glute bridges, plank)`,
        `• Tue & Fri: Brisk Walk / Cardio Intervals`,
        `• Wed: Core, Posture Mobility & Flexibility Flow`,
        `• Sat: Fun outdoor sport, cycling, or long walk`,
        `• Sun: Active Rest & gentle stretching`,
      ].join('\n'),
    };
  }

  if (lower.includes('workout') || lower.includes('beginner') || lower.includes('exercise') || lower.includes('goal') || lower.includes('strength')) {
    const isAdv = levelTag.toLowerCase() === 'advanced';
    const isInt = levelTag.toLowerCase() === 'intermediate';
    const repsLabel = isAdv ? '3–4 rounds · 12–15 reps' : isInt ? '3 rounds · 10–12 reps' : '2–3 rounds · 8–10 reps (60s rest)';

    return {
      modelLabel: `OFFLINE FITNESS AI · ${levelTag} Workout`,
      extractedFitnessPatch: extracted,
      reply: [
        `${prefix}${levelTag} Home Workout Routine (${timeTag} · ${equipTag}):`,
        ``,
        `Warm-Up (4 mins): Neck/shoulder rolls, torso twists, high-knee march, 10 half-squats.`,
        `Main Circuit (${repsLabel}):`,
        `1. Bodyweight Squats (or Chair Sit-to-Stands if knee-sensitive)`,
        `2. Incline Wall/Counter Push-ups (or Standard Push-ups)`,
        `3. Glute Bridges (great for posture & lower back support)`,
        `4. Bird-Dog Core Hold (6–8 slow reps each side)`,
        `5. Standing Calf Raises & 20–30s Forearm/Incline Plank`,
        `Cool-Down (4 mins): Child's pose, hamstring stretch, deep nasal belly breathing.`,
        ``,
        `Safety Reminder: This is general fitness education—not medical advice. Never train through sharp joint pain; share your age range, equipment, or any physical limitations so I can adapt every move!`,
      ].join('\n'),
    };
  }

  if (Object.keys(extracted).length > 0) {
    return {
      modelLabel: 'OFFLINE FITNESS AI · Profile Updated',
      extractedFitnessPatch: extracted,
      reply: [
        `${prefix}Saved to your Fitness Profile:`,
        `• Level: ${merged.fitnessLevel || 'To be confirmed'} · Goal: ${merged.goals || 'General wellness'}`,
        `• Time: ${merged.availableTime || 'Flexible'} · Equipment: ${merged.equipment || 'Bodyweight / Home'}`,
        merged.limitations ? `• Precautions noted: ${merged.limitations}` : '',
        ``,
        `Try asking: "Create a beginner workout." or "Make my daily fitness routine."`,
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }

  return {
    modelLabel: 'OFFLINE FITNESS AI · Personal Coach',
    reply: [
      `${prefix}Fitness AI (Offline Mode) is ready to help you move safely and consistently.`,
      ``,
      `If you haven't shared them yet, tell me your Age range, Fitness goal, Current level, Experience, Daily time, Equipment, Preferences, and any Physical limitations.`,
      `Or click any suggested prompt below to get a custom workout, stamina plan, or daily routine!`,
    ].join('\n'),
  };
}

// =========================================================================
// MODE 6 · KNOWLEDGE OFFLINE ENGINE (AQI, Pollutants, Soil & Climate Science)
// =========================================================================

export function extractPlaceFromQuery(query: string): PlaceSearchResult | null {
  const cleaned = query
    .toLowerCase()
    .replace(
      /\b(what|is|are|the|current|aqi|air|quality|pollution|percentage|percent|level|levels|temp|temperature|weather|humidity|soil|fertile|fertility|farming|farm|crop|crops|grown|grow|mostly|known|land|agriculture|positive|details|of|in|for|at|about|check|tell|me|find|show|how|clean|cleaner|dirty|polluted|compare|and|explain|pm2\.5|pm10|ozone|o3|no2)\b/gi,
      ' ',
    )
    .replace(/[?.,!%]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length >= 2) {
    const direct = searchLocalPlaces(cleaned);
    if (direct.length > 0) return direct[0];
  }

  const lower = query.toLowerCase();
  for (const city of LOCAL_CITIES) {
    if (lower.includes(city.name.toLowerCase())) {
      return {
        id: `city-${city.id}`,
        name: city.name,
        region: city.region,
        country: city.country,
        lat: city.lat,
        lng: city.lng,
      };
    }
  }
  for (const st of LOCAL_STATES) {
    if (st.n.length >= 4 && lower.includes(st.n.toLowerCase())) {
      return {
        id: `state-${st.c}-${st.n}`,
        name: st.n,
        region: st.c,
        country: st.c,
        lat: st.lat,
        lng: st.lng,
      };
    }
  }
  for (const country of LOCAL_COUNTRY_POLYGONS_AND_PLACES.places) {
    if (country.name.length >= 4 && lower.includes(country.name.toLowerCase())) {
      return country;
    }
  }
  return null;
}

const ALL_LESSONS = LEARNING_LOOPS.flat();

function buildKnowledgeOfflineReply(
  query: string,
  lang: AppLanguage,
  telemetry: AirQualityPayload,
): OfflineAiResult {
  const prefix = getLangPrefix(lang);
  const lower = query.toLowerCase();

  // 1. Current selected city AQI query
  if (lower.includes('my city') || lower.includes('current aqi') || lower.includes('selected location')) {
    const land = getLandAndAgricultureProfile(telemetry.lat, telemetry.lng, telemetry.locationName);
    return {
      modelLabel: 'OFFLINE KNOWLEDGE AI · Telemetry & Atlas',
      reply: [
        `${prefix}Current Environmental Snapshot — ${telemetry.locationName}`,
        `• Data Source: ${telemetry.sourceLabel} (Note: Offline baseline values do not represent live real-time sensors unless synced in Online Mode)`,
        `• US AQI: ${telemetry.aqi} (${telemetry.category}) · Pollution Index: ${telemetry.pollutionPct}%`,
        `• Pollutants: PM2.5 ${telemetry.pm25} µg/m³ · PM10 ${telemetry.pm10} µg/m³ · O₃ ${telemetry.o3} µg/m³ · NO₂ ${telemetry.no2} µg/m³`,
        `• Weather: ${telemetry.temperatureC !== null ? `${telemetry.temperatureC}°C` : 'N/A'} · Humidity ${telemetry.humidityPct ?? '—'}%`,
        `• Soil & Land: ${land.farmingRating} (${land.fertilityScore}% · ${land.soilType}) · Primary Crops: ${land.primaryCrops.join(', ')}`,
      ].join('\n'),
    };
  }

  // 2. PM2.5 / PM10 / Ozone / NO2 explainers
  if (lower.includes('pm2.5') || lower.includes('pm10') || lower.includes('ozone') || lower.includes('no2') || lower.includes('nitrogen dioxide')) {
    return {
      modelLabel: 'OFFLINE KNOWLEDGE AI · Pollutant Science',
      reply: [
        `${prefix}Key Atmospheric Pollutants Explained:`,
        ``,
        `• PM2.5 (Fine Particles ≤ 2.5 µm): Microscopic soot/smoke from vehicles, biomass burning, and industry—deeply penetrates lungs and bloodstream.`,
        `• PM10 (Coarse Particles ≤ 10 µm): Road dust, construction grit, and pollen—irritates airways and eyes.`,
        `• O₃ (Ground-Level Ozone): Formed when sunlight reacts with vehicle exhaust gases (NOₓ + VOCs) on hot afternoons; irritates lungs.`,
        `• NO₂ (Nitrogen Dioxide): Emitted mainly by diesel/petrol engines and power plants near busy corridors.`,
        ``,
        `Reference Station (${telemetry.locationName}): PM2.5 = ${telemetry.pm25} µg/m³ | PM10 = ${telemetry.pm10} µg/m³ | O₃ = ${telemetry.o3} µg/m³ | NO₂ = ${telemetry.no2} µg/m³.`,
      ].join('\n'),
    };
  }

  // 3. Soil fertility explainer
  if (lower.includes('soil fertility') || lower.includes('explain soil')) {
    const land = getLandAndAgricultureProfile(telemetry.lat, telemetry.lng, telemetry.locationName);
    return {
      modelLabel: 'OFFLINE KNOWLEDGE AI · Soil Intelligence',
      reply: [
        `${prefix}Soil Fertility & Regional Land Intelligence:`,
        ``,
        `• What Soil Fertility Means: A soil's ability to supply essential macro/micronutrients, hold balanced moisture, drain excess water, and host beneficial microbes (humus & earthworms).`,
        `• Key Drivers: Organic carbon %, soil pH (ideally 6.0–7.5 for most crops), texture (alluvial loam, black cotton regur, sandy loam), and crop rotation.`,
        `• Current Selected Region (${telemetry.locationName}): ${land.farmingRating} (${land.fertilityScore}% · ${land.fertilityLabel}) · Soil Type: ${land.soilType} · Mostly Grown Crops: ${land.primaryCrops.join(', ')}.`,
      ].join('\n'),
    };
  }

  // 4. Cleanest places / 3D Globe colors
  if (lower.includes('cleaner air') || lower.includes('cleanest') || lower.includes('lowest pollution') || lower.includes('best air')) {
    const cleanest = [...LOCAL_CITIES]
      .sort((a, b) => a.baseAqi - b.baseAqi)
      .slice(0, 6);
    const lines = cleanest.map((c, idx) => {
      const report = analyzeLocationWithLocalAi(c.lat, c.lng, `${c.name}, ${c.country}`);
      return `${idx + 1}. ${c.name}, ${c.country} — Baseline AQI ${report.aqi} (${getTierSummary(report.aqi)})`;
    });
    return {
      modelLabel: 'OFFLINE KNOWLEDGE AI · Global Air Rankings',
      reply: [
        `${prefix}Places with Cleaner Air (Offline Reference Rankings):`,
        ``,
        ...lines,
        ``,
        `Air quality tiers: Good / Clean (AQI ≤ 50), Moderate (51–100), and Elevated / High (> 100). Switch to Online Mode for live readings and city-level comparisons.`,
      ].join('\n'),
    };
  }

  // 5. Reduce pollution / climate change
  if (lower.includes('reduce pollution') || lower.includes('climate change') || lower.includes('global warming')) {
    return {
      modelLabel: 'OFFLINE KNOWLEDGE AI · Climate & Solutions',
      reply: [
        `${prefix}Practical Actions to Reduce Pollution & Protect Climate Health:`,
        ``,
        `1. Cut Combustion Exhaust: Walk, cycle, carpool, or use electric/public transit for short city trips.`,
        `2. Zero Open Waste or Stubble Burning: Compost kitchen organics and mulch crop residue—open burning drives dangerous PM2.5 spikes.`,
        `3. Clean Energy & Efficiency: Switch to LEDs, keep cooling at 24°C, and support rooftop solar.`,
        `4. Expand Urban Tree Canopy & Protect Wetlands: Shade lowers urban heat islands and filters airborne dust.`,
      ].join('\n'),
    };
  }

  // 6. Specific city / state / country lookup
  const place = extractPlaceFromQuery(query);
  if (place) {
    const displayName =
      place.region && place.region !== 'Country' ? `${place.name}, ${place.region}` : place.name;
    const report = analyzeLocationWithLocalAi(place.lat, place.lng, displayName);
    const land = getLandAndAgricultureProfile(place.lat, place.lng, displayName);
    const tier = getTierSummary(report.aqi);

    return {
      modelLabel: 'OFFLINE KNOWLEDGE AI · Environmental & Soil Engine',
      matchedPlace: place,
      reply: [
        `${prefix}Environmental Knowledge Report — ${displayName} (Offline Baseline):`,
        `• AQI Level: ${report.aqi} (${tier}) · Pollution: ${report.pollutionPct}%`,
        `• Pollutants: PM2.5 ${report.pm25} · PM10 ${report.pm10} · O₃ ${report.o3} · NO₂ ${report.no2} µg/m³`,
        `• Climate Baseline: ${report.temperatureC !== null ? `${report.temperatureC}°C` : 'N/A'}`,
        ``,
        `Known For: ${land.knownForHeadline} — ${land.knownForDetails}`,
        `• Farming & Soil Fertility: ${land.farmingRating} (${land.fertilityScore}% · ${land.fertilityLabel}) — ${land.soilType}`,
        `• Mostly Grown Crops: ${land.primaryCrops.join(', ')}`,
        ``,
        `Use "Pin on Knowledge Map" below to inspect ${displayName} on the Knowledge Mode AQI Map & 3D Country Pollution Earth.`,
      ].join('\n'),
    };
  }

  // 7. Match eco lessons / earth hotspots
  const words = lower.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  let bestLesson = ALL_LESSONS[0];
  let bestLessonScore = 0;
  for (const t of ALL_LESSONS) {
    const hay = `${t.title} ${t.subtitle} ${t.explanation}`.toLowerCase();
    const score = words.reduce((acc, w) => (hay.includes(w) ? acc + 1 : acc), 0);
    if (score > bestLessonScore) {
      bestLessonScore = score;
      bestLesson = t;
    }
  }
  if (bestLessonScore > 0) {
    return {
      modelLabel: 'OFFLINE KNOWLEDGE AI · Planet Library',
      reply: [
        `${prefix}${bestLesson.title}`,
        `${bestLesson.explanation}`,
        ``,
        `Key Fact: ${bestLesson.keyFact}`,
        ...bestLesson.actionSteps.map((s) => `• ${s}`),
      ].join('\n'),
    };
  }

  const hotspot = EARTH_HOTSPOTS.find((h) =>
    words.some((w) => `${h.title} ${h.region} ${h.category}`.toLowerCase().includes(w)),
  );
  if (hotspot) {
    return {
      modelLabel: 'OFFLINE KNOWLEDGE AI · Planet Topic',
      reply: [
        `${prefix}${hotspot.title} (${hotspot.category})`,
        `${hotspot.issueSummary}`,
        ``,
        `Why it matters: ${hotspot.whyItMatters}`,
        `Solutions:`,
        ...hotspot.solutions.map((s) => `• ${s}`),
      ].join('\n'),
    };
  }

  return {
    modelLabel: 'OFFLINE KNOWLEDGE AI · Environmental Guide',
    reply: [
      `${prefix}Knowledge AI (Offline Mode) is ready to answer environmental and climate questions.`,
      ``,
      `Ask me about:`,
      `• Any city, state, or country's baseline AQI, soil fertility & crops (e.g., "New Delhi", "Punjab", "Tokyo")`,
      `• Atmospheric pollutants (PM2.5, PM10, O₃, NO₂) and what safe levels mean`,
      `• Places around the world with cleaner air`,
      `• Climate change & practical ways to reduce pollution`,
    ].join('\n'),
  };
}

// =========================================================================
// UNIFIED MODE-ISOLATED ROUTER
// =========================================================================

export function askModeOfflineAi(
  mode: EcoModeId,
  query: string,
  options: {
    language: AppLanguage;
    profiles: ModeProfiles;
    telemetry: AirQualityPayload;
    visualSummary?: string;
  },
): OfflineAiResult {
  const { language, profiles, telemetry, visualSummary } = options;

  switch (mode) {
    case 'student':
      return buildStudentOfflineReply(query, profiles.student, language);
    case 'family':
      return buildFamilyOfflineReply(query, language);
    case 'worker':
      return buildWorkerOfflineReply(query, language);
    case 'gardener':
      return buildGardenerOfflineReply(query, language, visualSummary);
    case 'fitness':
      return buildFitnessOfflineReply(query, profiles.fitness, language);
    case 'knowledge':
      return buildKnowledgeOfflineReply(query, language, telemetry);
    default:
      return buildKnowledgeOfflineReply(query, language, telemetry);
  }
}
