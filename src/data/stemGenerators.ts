import type { DifficultyTier, ExamPaper, ExamQuestion } from '../types';

/** Deterministic seeded PRNG (Mulberry32) */
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickUniqueOptions(correct: string, candidates: string[], rng: () => number): {
  options: string[];
  correctIndex: number;
} {
  const uniqueWrong: string[] = [];
  for (const c of candidates) {
    if (c !== correct && !uniqueWrong.includes(c)) {
      uniqueWrong.push(c);
    }
    if (uniqueWrong.length === 3) break;
  }
  // Safety fallback if numeric collisions occur
  let pad = 1;
  while (uniqueWrong.length < 3) {
    const fallback = `${correct} (${pad})`;
    if (!uniqueWrong.includes(fallback) && fallback !== correct) {
      uniqueWrong.push(fallback);
    }
    pad++;
  }
  const all = [correct, ...uniqueWrong];
  // Fisher-Yates shuffle
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return {
    options: all,
    correctIndex: all.indexOf(correct),
  };
}

function difficultyForPaper(n: number): DifficultyTier {
  if (n <= 10) return 'មូលដ្ឋាន';
  if (n <= 22) return 'ស្តង់ដារប្រឡង';
  return 'កម្រិតខ្ពស់';
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

// ==========================================
// 1. MATHEMATICS (30 PAPERS, 10 QUESTIONS, 100 PTS)
// ==========================================
const MATH_TOPICS = [
  'ឫសការេ និងកន្សោមពិជគណិត',
  'សមីការដឺក្រេទី១ និងវិសមីការ',
  'សមីការដឺក្រេទី២ និងឌីស្គ្រីមីណង់',
  'ប្រព័ន្ធសមីការដឺក្រេទី១ មាន២អញ្ញាត',
  'អនុគមន៍លីនេអ៊ែរ និងក្រាហ្វ',
  'ទ្រឹស្តីបទពីតាករ និងតាឡែស',
  'ត្រីកោណមាត្រ និងមុំក្នុងរង្វង់',
  'ស្ថិតិ និងប្រូបាប៊ីលីតេ',
];

export function generateMathPaper(paperNumber: number): ExamPaper {
  const rng = createRng(10000 + paperNumber * 7919);
  const questions: ExamQuestion[] = [];

  // Q1: Radicals simplification (10 pts)
  const radBases = [2, 3, 5, 6, 7];
  const kRad = radBases[(paperNumber + Math.floor(rng() * 5)) % radBases.length];
  const a1 = 2 + (paperNumber % 4);
  const b1 = 3 + ((paperNumber + 1) % 4);
  const c1 = 1 + (paperNumber % 3);
  const coefRes = a1 + b1 - c1;
  const q1Correct = `${coefRes}√${kRad}`;
  const q1Opts = pickUniqueOptions(
    q1Correct,
    [
      `${coefRes + 2}√${kRad}`,
      `${a1 + b1 + c1}√${kRad}`,
      `${Math.max(1, coefRes - 1)}√${kRad}`,
      `${coefRes}√${kRad * 2}`,
    ],
    rng
  );
  questions.push({
    id: `math-${paperNumber}-q1`,
    partLabel: 'ផ្នែកទី ១៖ ពិជគណិត',
    question: `ចូរសម្រួលកន្សោមរ៉ាឌីកាល់ A = √${a1 * a1 * kRad} + √${b1 * b1 * kRad} - √${c1 * c1 * kRad} ។`,
    formulaHint: '√(a² · b) = a√b (ចំពោះ a > 0, b ≥ 0)',
    ...q1Opts,
    points: 10,
    topic: 'ឫសការេ និងកន្សោមពិជគណិត',
    explanationSteps: [
      `បំបែកចំនួននៅក្រោមរ៉ាឌីកាល់ជាផលគុណនៃការេប្រាកដ៖`,
      `√${a1 * a1 * kRad} = √(${a1}² × ${kRad}) = ${a1}√${kRad}`,
      `√${b1 * b1 * kRad} = √(${b1}² × ${kRad}) = ${b1}√${kRad}`,
      `√${c1 * c1 * kRad} = √(${c1}² × ${kRad}) = ${c1}√${kRad}`,
      `បូកដកមេគុណរ៉ាឌីកាល់ដូចគ្នា៖ A = (${a1} + ${b1} - ${c1})√${kRad} = ${coefRes}√${kRad} ។`,
    ],
    keyRule: 'ដើម្បីបូក ឬដករ៉ាឌីកាល់ ត្រូវបញ្ចេញកត្តាពីក្នុងរ៉ាឌីកាល់ឱ្យមានផ្នែក √k ដូចគ្នាជាមុនសិន។',
  });

  // Q2: Linear equation (10 pts)
  const xSol = ((paperNumber * 3) % 9) + 2; // 2..10
  const m2 = 3 + (paperNumber % 5);
  const n2 = 2 + (paperNumber % 3);
  const p2 = 1 + (paperNumber % 4);
  // m2 * xSol - p2 = n2 * xSol + rhsConst => rhsConst = (m2 - n2)*xSol - p2
  const rhsConst = (m2 - n2) * xSol - p2;
  const rhsSign = rhsConst >= 0 ? `+ ${rhsConst}` : `- ${Math.abs(rhsConst)}`;
  const q2Correct = `x = ${xSol}`;
  const q2Opts = pickUniqueOptions(
    q2Correct,
    [`x = ${xSol + 1}`, `x = ${xSol - 1}`, `x = -${xSol}`, `x = ${xSol + 3}`],
    rng
  );
  questions.push({
    id: `math-${paperNumber}-q2`,
    partLabel: 'ផ្នែកទី ១៖ ពិជគណិត',
    question: `ដោះស្រាយសមីការដឺក្រេទី១៖ ${m2}x - ${p2} = ${n2}x ${rhsSign} ។`,
    formulaHint: 'ផ្តុំអញ្ញាត x ទៅអង្គទី១ និងចំនួនថេរទៅអង្គទី២',
    ...q2Opts,
    points: 10,
    topic: 'សមីការដឺក្រេទី១ និងវិសមីការ',
    explanationSteps: [
      `បញ្ជូន ${n2}x ពីអង្គទី២ មកអង្គទី១ និង -${p2} ទៅអង្គទី២៖`,
      `${m2}x - ${n2}x = ${rhsConst} + ${p2}`,
      `${m2 - n2}x = ${(m2 - n2) * xSol}`,
      `ទាញរក x = ${(m2 - n2) * xSol} / ${m2 - n2} = ${xSol} ។`,
    ],
    keyRule: 'ពេលប្តូរតួឆ្លងសញ្ញាស្មើ (=) ត្រូវប្តូរសញ្ញាបូក (+) ទៅដក (-) ឬដក (-) ទៅបូក (+)។',
  });

  // Q3: Quadratic Equation & Discriminant (10 pts)
  const r1 = 1 + (paperNumber % 5);
  const r2 = r1 + 2 + (paperNumber % 3);
  const sumR = r1 + r2;
  const prodR = r1 * r2;
  const delta = sumR * sumR - 4 * prodR;
  const q3Correct = `x₁ = ${r1} និង x₂ = ${r2}`;
  const q3Opts = pickUniqueOptions(
    q3Correct,
    [
      `x₁ = -${r1} និង x₂ = -${r2}`,
      `x₁ = ${r1} និង x₂ = -${r2}`,
      `x₁ = ${r1 + 1} និង x₂ = ${r2 - 1}`,
      `x₁ = ${r1 - 1} និង x₂ = ${r2 + 2}`,
    ],
    rng
  );
  questions.push({
    id: `math-${paperNumber}-q3`,
    partLabel: 'ផ្នែកទី ១៖ ពិជគណិត',
    question: `រកឫសនៃសមីការដឺក្រេទី២៖ x² - ${sumR}x + ${prodR} = 0 ។`,
    formulaHint: 'Δ = b² - 4ac និង x = (-b ± √Δ) / (2a)',
    ...q3Opts,
    points: 10,
    topic: 'សមីការដឺក្រេទី២ និងឌីស្គ្រីមីណង់',
    explanationSteps: [
      `សមីការមានទម្រង់ ax² + bx + c = 0 ដែល a = 1, b = -${sumR}, c = ${prodR} ។`,
      `គណនាឌីស្គ្រីមីណង់ Δ = b² - 4ac = (-${sumR})² - 4(1)(${prodR}) = ${sumR * sumR} - ${4 * prodR} = ${delta} > 0 ។`,
      `ដោយ √Δ = √${delta} = ${r2 - r1} សមីការមានឫសពីរផ្សេងគ្នា៖`,
      `x₁ = (${sumR} - ${r2 - r1}) / 2 = ${r1}`,
      `x₂ = (${sumR} + ${r2 - r1}) / 2 = ${r2}`,
      `ឬអាចដាក់ជាផលគុណកត្តា (x - ${r1})(x - ${r2}) = 0 ។`,
    ],
    keyRule: 'បើ Δ > 0 សមីការដឺក្រេទី២ មានឫសពីរផ្សេងគ្នា x₁,₂ = (-b ± √Δ) / 2a ។',
  });

  // Q4: System of 2 Linear Equations (10 pts)
  const sx = 2 + (paperNumber % 6);
  const sy = 1 + ((paperNumber + 2) % 5);
  const ca1 = 2;
  const cb1 = 1;
  const cc1 = ca1 * sx + cb1 * sy;
  const ca2 = 1;
  const cb2 = -1;
  const cc2 = ca2 * sx + cb2 * sy;
  const q4Correct = `(x, y) = (${sx}, ${sy})`;
  const q4Opts = pickUniqueOptions(
    q4Correct,
    [
      `(x, y) = (${sy}, ${sx})`,
      `(x, y) = (${sx + 1}, ${sy - 1})`,
      `(x, y) = (${sx - 1}, ${sy + 2})`,
      `(x, y) = (${sx + 2}, ${sy + 1})`,
    ],
    rng
  );
  questions.push({
    id: `math-${paperNumber}-q4`,
    partLabel: 'ផ្នែកទី ១៖ ពិជគណិត',
    question: `ដោះស្រាយប្រព័ន្ធសមីការ៖ { 2x + y = ${cc1}  និង  x - y = ${cc2} } ។`,
    formulaHint: 'ប្រើវិធីបូកបំបាត់អញ្ញាត y',
    ...q4Opts,
    points: 10,
    topic: 'ប្រព័ន្ធសមីការដឺក្រេទី១ មាន២អញ្ញាត',
    explanationSteps: [
      `តាង (1): 2x + y = ${cc1} និង (2): x - y = ${cc2} ។`,
      `បូកសមីការ (1) និង (2) អង្គនឹងអង្គដើម្បីបំបាត់ y៖`,
      `(2x + x) + (y - y) = ${cc1} + (${cc2}) ⇒ 3x = ${cc1 + cc2} ⇒ x = ${sx} ។`,
      `ជំនួស x = ${sx} ចូលក្នុង (2)៖ ${sx} - y = ${cc2} ⇒ y = ${sx} - (${cc2}) = ${sy} ។`,
      `ដូច្នេះ ចម្លើយប្រព័ន្ធសមីការគឺ (x, y) = (${sx}, ${sy}) ។`,
    ],
    keyRule: 'វិធីបូកបំបាត់អញ្ញាតជួយកាត់បន្ថយប្រព័ន្ធ ២អញ្ញាត មកជាសមីការ ១អញ្ញាតបានយ៉ាងរហ័ស។',
  });

  // Q5: Linear Function (10 pts)
  const slope = 2 + (paperNumber % 4);
  const intercept = (paperNumber % 2 === 0 ? 1 : -1) * (1 + (paperNumber % 5));
  const xEval = 3 + (paperNumber % 4);
  const yEval = slope * xEval + intercept;
  const intText = intercept >= 0 ? `+ ${intercept}` : `- ${Math.abs(intercept)}`;
  const q5Correct = `${yEval}`;
  const q5Opts = pickUniqueOptions(
    q5Correct,
    [`${yEval + slope}`, `${yEval - 2}`, `${slope * xEval - intercept}`, `${yEval + 4}`],
    rng
  );
  questions.push({
    id: `math-${paperNumber}-q5`,
    partLabel: 'ផ្នែកទី ១៖ ពិជគណិត',
    question: `គេឱ្យអនុគមន៍អាហ្វីន f(x) = ${slope}x ${intText} ។ ចូរគណនាតម្លៃ f(${xEval}) ។`,
    formulaHint: 'ជំនួសតម្លៃ x = ' + xEval + ' ទៅក្នុងកន្សោម f(x)',
    ...q5Opts,
    points: 10,
    topic: 'អនុគមន៍លីនេអ៊ែរ និងក្រាហ្វ',
    explanationSteps: [
      `គេមានអនុគមន៍ f(x) = ${slope}x ${intText} ។`,
      `ជំនួស x = ${xEval} ចូលក្នុងអនុគមន៍៖`,
      `f(${xEval}) = ${slope}(${xEval}) ${intText} = ${slope * xEval} ${intText} = ${yEval} ។`,
    ],
    keyRule: 'តម្លៃនៃអនុគមន៍ត្រង់ x = x₀ រកបានដោយជំនួស x₀ ទៅគ្រប់ទីតាំងអញ្ញាត x ក្នុងរូបមន្ត។',
  });

  // Q6: Pythagoras Theorem (10 pts)
  const triples: [number, number, number][] = [
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
    [7, 24, 25],
  ];
  const baseTriple = triples[paperNumber % triples.length];
  const scale = 1 + (paperNumber % 3);
  const sideA = baseTriple[0] * scale;
  const sideB = baseTriple[1] * scale;
  const sideC = baseTriple[2] * scale;
  const q6Correct = `${sideC} cm`;
  const q6Opts = pickUniqueOptions(
    q6Correct,
    [`${sideA + sideB} cm`, `${sideC + 2} cm`, `${sideC - 2} cm`, `${sideB + 1} cm`],
    rng
  );
  questions.push({
    id: `math-${paperNumber}-q6`,
    partLabel: 'ផ្នែកទី ២៖ ធរណីមាត្រ',
    question: `ត្រីកោណ ABC កែងត្រង់ A មាន AB = ${sideA} cm និង AC = ${sideB} cm ។ ចូរគណនាប្រវែងអ៊ីប៉ូតេនុស BC ។`,
    formulaHint: 'ទ្រឹស្តីបទពីតាករ៖ BC² = AB² + AC²',
    ...q6Opts,
    points: 10,
    topic: 'ទ្រឹស្តីបទពីតាករ និងតាឡែស',
    explanationSteps: [
      `ដោយត្រីកោណ ABC កែងត្រង់ A តាមទ្រឹស្តីបទពីតាករ គេបាន៖`,
      `BC² = AB² + AC²`,
      `BC² = ${sideA}² + ${sideB}² = ${sideA * sideA} + ${sideB * sideB} = ${sideC * sideC}`,
      `នាំឱ្យ BC = √${sideC * sideC} = ${sideC} cm ។`,
    ],
    keyRule: 'ក្នុងត្រីកោណកែង ការេនៃអ៊ីប៉ូតេនុស ស្មើនឹងផលបូកការេនៃជ្រុងកែងទាំងពីរ។',
  });

  // Q7: Thales Theorem (10 pts)
  const am = 2 + (paperNumber % 4);
  const mb = 4 + (paperNumber % 5);
  const an = 3 + (paperNumber % 3);
  // AM / MB = AN / NC => if we pick multiplier so NC is clean:
  const mult7 = 2;
  const amClean = am * mult7;
  const mbClean = am * (2 + (paperNumber % 3));
  const anClean = an * mult7;
  const ncClean = an * (2 + (paperNumber % 3));
  const q7Correct = `${ncClean} cm`;
  const q7Opts = pickUniqueOptions(
    q7Correct,
    [`${ncClean + 2} cm`, `${Math.max(1, ncClean - 2)} cm`, `${anClean + mbClean} cm`, `${ncClean * 2} cm`],
    rng
  );
  questions.push({
    id: `math-${paperNumber}-q7`,
    partLabel: 'ផ្នែកទី ២៖ ធរណីមាត្រ',
    question: `ក្នុងត្រីកោណ ABC បន្ទាត់ MN ស្របនឹង BC (M ∈ AB, N ∈ AC) ។ គេឱ្យ AM = ${amClean} cm, MB = ${mbClean} cm និង AN = ${anClean} cm ។ គណនាប្រវែង NC ។`,
    formulaHint: 'ទ្រឹស្តីបទតាឡែស៖ AM / MB = AN / NC',
    ...q7Opts,
    points: 10,
    topic: 'ទ្រឹស្តីបទពីតាករ និងតាឡែស',
    explanationSteps: [
      `ដោយ MN ∥ BC តាមទ្រឹស្តីបទតាឡែសក្នុងត្រីកោណ ABC គេបានសមាមាត្រ៖`,
      `AM / MB = AN / NC`,
      `ជំនួសលេខ៖ ${amClean} / ${mbClean} = ${anClean} / NC`,
      `ទាញរក NC = (${mbClean} × ${anClean}) / ${amClean} = ${ncClean} cm ។`,
    ],
    keyRule: 'បន្ទាត់ស្របនឹងជ្រុងមួយនៃត្រីកោណ ចែកជ្រុងទាំងពីរទៀតជាអង្កត់សមាមាត្រគ្នា។',
  });

  // Q8: Trigonometry in Right Triangle (10 pts)
  const trigAngles = [
    { deg: 30, fn: 'sin', label: '1/2', hyp: 12, opp: 6 },
    { deg: 60, fn: 'cos', label: '1/2', hyp: 14, opp: 7 },
    { deg: 45, fn: 'tan', label: '1', hyp: 10, opp: 10 },
  ];
  const tPick = trigAngles[paperNumber % trigAngles.length];
  const scaleT = 1 + (paperNumber % 3);
  const givenSide = tPick.hyp * scaleT;
  const resSide = tPick.fn === 'tan' ? givenSide : (givenSide / 2);
  const q8Question =
    tPick.fn === 'sin'
      ? `ត្រីកោណ ABC កែងត្រង់ A មាន BC = ${givenSide} cm និងមុំ ∠C = 30° ។ គណនាប្រវែងជ្រុងឈម AB ។ (sin 30° = 1/2)`
      : tPick.fn === 'cos'
      ? `ត្រីកោណ ABC កែងត្រង់ A មាន BC = ${givenSide} cm និងមុំ ∠B = 60° ។ គណនាប្រវែងជ្រុងជាប់ AB ។ (cos 60° = 1/2)`
      : `ត្រីកោណ ABC កែងត្រង់ A មាន AC = ${givenSide} cm និងមុំ ∠C = 45° ។ គណនាប្រវែងជ្រុង AB ។ (tan 45° = 1)`;
  const q8Correct = `${resSide} cm`;
  const q8Opts = pickUniqueOptions(
    q8Correct,
    [`${resSide + 3} cm`, `${resSide * 2} cm`, `${Math.max(2, resSide - 3)} cm`, `${resSide + 5} cm`],
    rng
  );
  questions.push({
    id: `math-${paperNumber}-q8`,
    partLabel: 'ផ្នែកទី ២៖ ធរណីមាត្រ',
    question: q8Question,
    formulaHint: 'sin α = ជ្រុងឈម / អ៊ីប៉ូតេនុស ; cos α = ជ្រុងជាប់ / អ៊ីប៉ូតេនុស ; tan α = ជ្រុងឈម / ជ្រុងជាប់',
    ...q8Opts,
    points: 10,
    topic: 'ត្រីកោណមាត្រ និងមុំក្នុងរង្វង់',
    explanationSteps: [
      tPick.fn === 'sin'
        ? `ក្នុងត្រីកោណកែង ABC៖ sin(∠C) = AB / BC ⇒ AB = BC × sin 30°`
        : tPick.fn === 'cos'
        ? `ក្នុងត្រីកោណកែង ABC៖ cos(∠B) = AB / BC ⇒ AB = BC × cos 60°`
        : `ក្នុងត្រីកោណកែង ABC៖ tan(∠C) = AB / AC ⇒ AB = AC × tan 45°`,
      `ជំនួសតម្លៃ៖ AB = ${givenSide} × ${tPick.label} = ${resSide} cm ។`,
    ],
    keyRule: 'ចងចាំតម្លៃពិសេស៖ sin 30° = cos 60° = 1/2 និង tan 45° = 1 ។',
  });

  // Q9: Inscribed Angle in a Circle (10 pts)
  const inscribedAngle = 25 + ((paperNumber * 3) % 40);
  const centralAngle = inscribedAngle * 2;
  const q9Correct = `${centralAngle}°`;
  const q9Opts = pickUniqueOptions(
    q9Correct,
    [`${inscribedAngle}°`, `${180 - centralAngle}°`, `${centralAngle + 15}°`, `${inscribedAngle + 45}°`],
    rng
  );
  questions.push({
    id: `math-${paperNumber}-q9`,
    partLabel: 'ផ្នែកទី ២៖ ធរណីមាត្រ',
    question: `ក្នុងរង្វង់ផ្ចិត O មានមុំចារឹកក្នុង ∠AMB = ${inscribedAngle}° ស្កាត់ធ្នូ AB ។ គណនារង្វាស់មុំផ្ចិត ∠AOB ដែលស្កាត់ធ្នូ AB ដូចគ្នា ។`,
    formulaHint: 'មុំផ្ចិត = 2 × មុំចារឹកក្នុង (ស្កាត់ធ្នូរួមគ្នា)',
    ...q9Opts,
    points: 10,
    topic: 'ត្រីកោណមាត្រ និងមុំក្នុងរង្វង់',
    explanationSteps: [
      `តាមទ្រឹស្តីបទមុំក្នុងរង្វង់ មុំផ្ចិតមានរង្វាស់ស្មើពីរដងនៃមុំចារឹកក្នុងដែលស្កាត់ធ្នូតែមួយ៖`,
      `∠AOB = 2 × ∠AMB`,
      `∠AOB = 2 × ${inscribedAngle}° = ${centralAngle}° ។`,
    ],
    keyRule: 'មុំផ្ចិតស្មើពីរដងនៃមុំចារឹកក្នុងដែលស្កាត់ធ្នូដូចគ្នា។',
  });

  // Q10: Probability / Statistics (10 pts)
  const redBalls = 3 + (paperNumber % 5);
  const blueBalls = 4 + ((paperNumber + 1) % 5);
  const greenBalls = 3 + ((paperNumber + 2) % 4);
  const totalBalls = redBalls + blueBalls + greenBalls;
  const g10 = gcd(redBalls, totalBalls);
  const numSimp = redBalls / g10;
  const denSimp = totalBalls / g10;
  const q10Correct = `${numSimp}/${denSimp}`;
  const q10Opts = pickUniqueOptions(
    q10Correct,
    [
      `${blueBalls}/${totalBalls}`,
      `${greenBalls}/${totalBalls}`,
      `${Math.max(1, numSimp + 1)}/${denSimp + 2}`,
      `1/${totalBalls}`,
    ],
    rng
  );
  questions.push({
    id: `math-${paperNumber}-q10`,
    partLabel: 'ផ្នែកទី ៣៖ ស្ថិតិ និងប្រូបាប',
    question: `ក្នុងថង់មួយមានឃ្លីពណ៌ក្រហម ${redBalls} គ្រាប់ ពណ៌ខៀវ ${blueBalls} គ្រាប់ និងពណ៌បៃតង ${greenBalls} គ្រាប់ ។ គេចាប់យកឃ្លី ១ គ្រាប់ដោយចៃដន្យ ។ គណនាប្រូបាបដែលចាប់បានឃ្លីពណ៌ក្រហម ។`,
    formulaHint: 'P(A) = ចំនួនករណីស្រប / ចំនួនករណីអាចទាំងអស់',
    ...q10Opts,
    points: 10,
    topic: 'ស្ថិតិ និងប្រូបាប៊ីលីតេ',
    explanationSteps: [
      `ចំនួនឃ្លីសរុប (ករណីអាចទាំងអស់) = ${redBalls} + ${blueBalls} + ${greenBalls} = ${totalBalls} គ្រាប់ ។`,
      `ចំនួនករណីស្រប (ចាប់បានឃ្លីក្រហម) = ${redBalls} គ្រាប់ ។`,
      `ប្រូបាប P(ក្រហម) = ${redBalls} / ${totalBalls}` + (g10 > 1 ? ` = ${numSimp}/${denSimp} (សម្រួលនឹង ${g10}) ។` : ` ។`),
    ],
    keyRule: 'ប្រូបាបនៃព្រឹត្តិការណ៍មួយស្ថិតនៅចន្លោះ 0 ដល់ 1 ជានិច្ច ហើយត្រូវសម្រួលប្រភាគឱ្យតូចបំផុត។',
  });

  return {
    id: `math-${paperNumber}`,
    subjectId: 'math',
    paperNumber,
    title: `វិញ្ញាសាទី ${String(paperNumber).padStart(2, '0')} — គណិតវិទ្យាថ្នាក់ទី៩`,
    focusTopic: MATH_TOPICS[(paperNumber - 1) % MATH_TOPICS.length],
    difficulty: difficultyForPaper(paperNumber),
    durationMinutes: 90,
    totalPoints: 100,
    questions,
  };
}

// ==========================================
// 2. PHYSICS (30 PAPERS, 8 QUESTIONS, 50 PTS)
// ==========================================
const PHYSICS_TOPICS = [
  'ល្បឿន និងចលនាត្រង់ស្មើ',
  'ម៉ាស ម៉ាសមាឌ និងសម្ពាធ',
  'កម្មន្ត អនុភាព និងថាមពលមេកានិច',
  'ច្បាប់អូម និងសៀគ្វីអគ្គិសនី',
  'អនុភាព និងថាមពលអគ្គិសនី',
  'អុបទិកធរណីមាត្រ និងឡង់ទី',
];

export function generatePhysicsPaper(paperNumber: number): ExamPaper {
  const rng = createRng(20000 + paperNumber * 6551);
  const questions: ExamQuestion[] = [];

  // Q1: Speed & Distance (6 pts)
  const speedKmh = 36 + (paperNumber % 5) * 18; // 36, 54, 72, 90, 108 km/h -> exact m/s!
  const speedMs = speedKmh / 3.6;
  const hours = 2 + (paperNumber % 3);
  const distKm = speedKmh * hours;
  const q1Correct = `${speedMs} m/s`;
  const q1Opts = pickUniqueOptions(
    q1Correct,
    [`${speedMs + 5} m/s`, `${speedMs * 2} m/s`, `${Math.max(5, speedMs - 4)} m/s`, `${speedKmh} m/s`],
    rng
  );
  questions.push({
    id: `physics-${paperNumber}-q1`,
    partLabel: 'ផ្នែកទី ១៖ មេកានិច',
    question: `រថយន្តមួយបើកបរក្នុងចលនាត្រង់ស្មើបានចម្ងាយ ${distKm} km ក្នុងរយៈពេល ${hours} ម៉ោង ។ គណនាល្បឿនរថយន្តគិតជា m/s ។`,
    formulaHint: 'v = d / t និង 1 m/s = 3.6 km/h',
    ...q1Opts,
    points: 6,
    topic: 'ល្បឿន និងចលនាត្រង់ស្មើ',
    explanationSteps: [
      `គណនាល្បឿនគិតជា km/h៖ v = d / t = ${distKm} / ${hours} = ${speedKmh} km/h ។`,
      `បំបែកខ្នាតពី km/h ទៅ m/s ដោយចែកនឹង 3.6៖`,
      `v = ${speedKmh} / 3.6 = ${speedMs} m/s ។`,
    ],
    keyRule: 'ដើម្បីប្តូរល្បឿនពី km/h ទៅ m/s ត្រូវចែកនឹង 3.6 (ឬគុណនឹង 1000 / 3600)។',
  });

  // Q2: Weight & Density (6 pts)
  const massKg = 20 + (paperNumber % 8) * 10;
  const weightN = massKg * 10;
  const q2Correct = `${weightN} N`;
  const q2Opts = pickUniqueOptions(
    q2Correct,
    [`${massKg} N`, `${weightN / 2} N`, `${weightN + 100} N`, `${weightN * 10} N`],
    rng
  );
  questions.push({
    id: `physics-${paperNumber}-q2`,
    partLabel: 'ផ្នែកទី ១៖ មេកានិច',
    question: `វត្ថុមួយមានម៉ាស m = ${massKg} kg ស្ថិតនៅលើផែនដី ដែលមានសំទុះទំនាញដី g = 10 N/kg ។ គណនាទម្ងន់របស់វត្ថុនោះ ។`,
    formulaHint: 'P = m · g',
    ...q2Opts,
    points: 6,
    topic: 'ម៉ាស ម៉ាសមាឌ និងសម្ពាធ',
    explanationSteps: [
      `គេឱ្យ៖ m = ${massKg} kg, g = 10 N/kg ។`,
      `តាមរូបមន្តទម្ងន់ P = m × g ៖`,
      `P = ${massKg} × 10 = ${weightN} N ។`,
    ],
    keyRule: 'ម៉ាសមានខ្នាតជាគីឡូក្រាម (kg) មិនប្រែប្រួលទេ រីឯទម្ងន់ជាកម្លាំងទំនាញមានខ្នាតជានីញូតុន (N)។',
  });

  // Q3: Pressure (6 pts)
  const forceN = (4 + (paperNumber % 6)) * 100;
  const areaM2 = 0.2 * (1 + (paperNumber % 3)); // 0.2, 0.4, 0.6
  const areaClean = Number(areaM2.toFixed(1));
  const pressure = Math.round(forceN / areaClean);
  const q3Correct = `${pressure} Pa`;
  const q3Opts = pickUniqueOptions(
    q3Correct,
    [`${pressure * 2} Pa`, `${Math.round(forceN * areaClean)} Pa`, `${pressure + 250} Pa`, `${Math.round(pressure / 2)} Pa`],
    rng
  );
  questions.push({
    id: `physics-${paperNumber}-q3`,
    partLabel: 'ផ្នែកទី ១៖ មេកានិច',
    question: `កម្លាំងសង្កត់កែង F = ${forceN} N មានអំពើលើផ្ទៃទ្រ S = ${areaClean} m² ។ គណនាសម្ពាធដែលកើតមានលើផ្ទៃនោះ ។`,
    formulaHint: 'p = F / S',
    ...q3Opts,
    points: 6,
    topic: 'ម៉ាស ម៉ាសមាឌ និងសម្ពាធ',
    explanationSteps: [
      `គេឱ្យ៖ F = ${forceN} N, S = ${areaClean} m² ។`,
      `តាមរូបមន្តសម្ពាធ p = F / S ៖`,
      `p = ${forceN} / ${areaClean} = ${pressure} Pa (ឬ N/m²) ។`,
    ],
    keyRule: 'សម្ពាធកើនឡើងកាលណាកម្លាំងសង្កត់កើន ឬផ្ទៃទ្ររងកម្លាំងរួមតូច។',
  });

  // Q4: Work & Power (6 pts)
  const fWork = (2 + (paperNumber % 5)) * 50; // 100..300 N
  const dWork = 10 + (paperNumber % 4) * 5; // 10..25 m
  const tWork = 5 + (paperNumber % 3) * 5; // 5, 10, 15 s
  const workJ = fWork * dWork;
  const powerW = workJ / tWork;
  const q4Correct = `${powerW} W`;
  const q4Opts = pickUniqueOptions(
    q4Correct,
    [`${workJ} W`, `${powerW + 50} W`, `${Math.round(powerW / 2)} W`, `${powerW * 2} W`],
    rng
  );
  questions.push({
    id: `physics-${paperNumber}-q4`,
    partLabel: 'ផ្នែកទី ១៖ មេកានិច',
    question: `កម្មករម្នាក់រុញរទេះដោយកម្លាំង F = ${fWork} N បានចម្ងាយ d = ${dWork} m ក្នុងរយៈពេល t = ${tWork} វិនាទី ។ គណនាអនុភាពមេកានិចរបស់គាត់ ។`,
    formulaHint: 'W = F · d និង P = W / t',
    ...q4Opts,
    points: 6,
    topic: 'កម្មន្ត អនុភាព និងថាមពលមេកានិច',
    explanationSteps: [
      `ជំហានទី១៖ គណនាកម្មន្តមេកានិច W = F × d = ${fWork} × ${dWork} = ${workJ} J ។`,
      `ជំហានទី២៖ គណនាអនុភាព P = W / t = ${workJ} / ${tWork} = ${powerW} W ។`,
    ],
    keyRule: 'អនុភាពបង្ហាញពីល្បឿននៃការបំពេញកម្មន្ត (1 W = 1 J/s)។',
  });

  // Q5: Kinetic / Potential Energy (6 pts)
  const mEnergy = 2 + (paperNumber % 5) * 2;
  const vEnergy = 4 + (paperNumber % 4) * 2;
  const ek = 0.5 * mEnergy * vEnergy * vEnergy;
  const q5Correct = `${ek} J`;
  const q5Opts = pickUniqueOptions(
    q5Correct,
    [`${ek * 2} J`, `${mEnergy * vEnergy} J`, `${ek + 16} J`, `${ek / 2} J`],
    rng
  );
  questions.push({
    id: `physics-${paperNumber}-q5`,
    partLabel: 'ផ្នែកទី ១៖ មេកានិច',
    question: `អង្គធាតុមួយមានម៉ាស m = ${mEnergy} kg ផ្លាស់ទីដោយល្បឿន v = ${vEnergy} m/s ។ គណនាថាមពលស៊ីនេទិចរបស់អង្គធាតុនោះ ។`,
    formulaHint: 'Ec = ½ · m · v²',
    ...q5Opts,
    points: 6,
    topic: 'កម្មន្ត អនុភាព និងថាមពលមេកានិច',
    explanationSteps: [
      `គេឱ្យ៖ m = ${mEnergy} kg, v = ${vEnergy} m/s ។`,
      `តាមរូបមន្តថាមពលស៊ីនេទិច Ec = ½ × m × v² ៖`,
      `Ec = 0.5 × ${mEnergy} × ${vEnergy}² = 0.5 × ${mEnergy} × ${vEnergy * vEnergy} = ${ek} J ។`,
    ],
    keyRule: 'ថាមពលស៊ីនេទិចសមាមាត្រនឹងម៉ាស និងការេនៃល្បឿន (Ec = ½mv²)។',
  });

  // Q6: Ohm's Law & Series Resistors (7 pts)
  const r1 = 4 + (paperNumber % 5) * 2;
  const r2 = 6 + (paperNumber % 4) * 2;
  const rEq = r1 + r2;
  const currentI = 1 + (paperNumber % 3);
  const voltageU = rEq * currentI;
  const q6Correct = `R = ${rEq} Ω និង I = ${currentI} A`;
  const q6Opts = pickUniqueOptions(
    q6Correct,
    [
      `R = ${rEq} Ω និង I = ${currentI + 1} A`,
      `R = ${Math.abs(r2 - r1) + 2} Ω និង I = ${currentI} A`,
      `R = ${rEq + 4} Ω និង I = ${currentI + 2} A`,
      `R = ${r1 * r2} Ω និង I = ${currentI} A`,
    ],
    rng
  );
  questions.push({
    id: `physics-${paperNumber}-q6`,
    partLabel: 'ផ្នែកទី ២៖ អគ្គិសនី',
    question: `គេតរេស៊ីស្តង់ពីរ R₁ = ${r1} Ω និង R₂ = ${r2} Ω ជាស៊េរី រួចភ្ជាប់ទៅនឹងប្រភពតង់ស្យុង U = ${voltageU} V ។ គណនារេស៊ីស្តង់សមមូល R និងអាំងតង់ស៊ីតេចរន្ត I ។`,
    formulaHint: 'ស៊េរី៖ R = R₁ + R₂ និង ច្បាប់អូម៖ I = U / R',
    ...q6Opts,
    points: 7,
    topic: 'ច្បាប់អូម និងសៀគ្វីអគ្គិសនី',
    explanationSteps: [
      `ដោយ R₁ និង R₂ តជាស៊េរី គេបានរេស៊ីស្តង់សមមូល៖ R = R₁ + R₂ = ${r1} + ${r2} = ${rEq} Ω ។`,
      `តាមច្បាប់អូម៖ I = U / R = ${voltageU} / ${rEq} = ${currentI} A ។`,
    ],
    keyRule: 'ក្នុងបង្គុំស៊េរី រេស៊ីស្តង់សមមូលស្មើផលបូករេស៊ីស្តង់នីមួយៗ ហើយអាំងតង់ស៊ីតេចរន្តឆ្លងកាត់ស្មើគ្នាគ្រប់ទីកន្លែង។',
  });

  // Q7: Electrical Power & Energy (7 pts)
  const uLamp = 220;
  const iLamp = 0.5 * (1 + (paperNumber % 4)); // 0.5, 1.0, 1.5, 2.0 A
  const pLamp = uLamp * iLamp; // Watts
  const hoursUse = 2 + (paperNumber % 4);
  const energyWh = pLamp * hoursUse;
  const energyKwh = Number((energyWh / 1000).toFixed(2));
  const q7Correct = `P = ${pLamp} W និង E = ${energyKwh} kWh`;
  const q7Opts = pickUniqueOptions(
    q7Correct,
    [
      `P = ${pLamp} W និង E = ${Number((energyKwh * 2).toFixed(2))} kWh`,
      `P = ${pLamp + 110} W និង E = ${energyKwh} kWh`,
      `P = ${pLamp / 2} W និង E = ${Number((energyKwh / 2).toFixed(2))} kWh`,
      `P = ${pLamp} W និង E = ${energyWh} kWh`,
    ],
    rng
  );
  questions.push({
    id: `physics-${paperNumber}-q7`,
    partLabel: 'ផ្នែកទី ២៖ អគ្គិសនី',
    question: `ឧបករណ៍អគ្គិសនីមួយប្រើតង់ស្យុង U = 220 V និងមានចរន្តឆ្លងកាត់ I = ${iLamp} A ដំណើរការរយៈពេល ${hoursUse} ម៉ោង ។ គណនាអនុភាព P និងថាមពលអគ្គិសនីប្រើប្រាស់គិតជា kWh ។`,
    formulaHint: 'P = U · I និង E = P(kW) · t(h)',
    ...q7Opts,
    points: 7,
    topic: 'អនុភាព និងថាមពលអគ្គិសនី',
    explanationSteps: [
      `អនុភាពអគ្គិសនី៖ P = U × I = 220 × ${iLamp} = ${pLamp} W = ${pLamp / 1000} kW ។`,
      `ថាមពលអគ្គិសនីប្រើប្រាស់៖ E = P(kW) × t(h) = ${pLamp / 1000} × ${hoursUse} = ${energyKwh} kWh ។`,
    ],
    keyRule: '១ គីឡូវ៉ាត់ម៉ោង (1 kWh) ស្មើនឹង 1 000 W ប្រើក្នុងរយៈពេល 1 ម៉ោង (ស្មើ 3 600 000 J)។',
  });

  // Q8: Optics / Thin Lens Power (6 pts)
  const focalCm = [10, 20, 25, 50][paperNumber % 4];
  const focalM = focalCm / 100;
  const diopter = 1 / focalM;
  const q8Correct = `${diopter} δ (ឌីអុបទ្រី)`;
  const q8Opts = pickUniqueOptions(
    q8Correct,
    [
      `${diopter * 2} δ (ឌីអុបទ្រី)`,
      `${focalCm} δ (ឌីអុបទ្រី)`,
      `-${diopter} δ (ឌីអុបទ្រី)`,
      `${diopter / 2} δ (ឌីអុបទ្រី)`,
    ],
    rng
  );
  questions.push({
    id: `physics-${paperNumber}-q8`,
    partLabel: 'ផ្នែកទី ៣៖ អុបទិក',
    question: `ឡង់ទីបង្រួមមួយមានចម្ងាយកំណុំ f = ${focalCm} cm ។ គណនាពន្លឺបង្រួម (វែរហ្សង់ D) នៃឡង់ទីនេះ ។`,
    formulaHint: 'D = 1 / f (ដែល f គិតជាម៉ែត្រ m)',
    ...q8Opts,
    points: 6,
    topic: 'អុបទិកធរណីមាត្រ និងឡង់ទី',
    explanationSteps: [
      `បំបែកខ្នាតចម្ងាយកំណុំពី cm ទៅ m៖ f = ${focalCm} cm = ${focalM} m ។`,
      `ដោយជាឡង់ទីបង្រួម f > 0 នោះពន្លឺបង្រួម D = 1 / f = 1 / ${focalM} = +${diopter} δ ។`,
    ],
    keyRule: 'ឡង់ទីបង្រួមមានចម្ងាយកំណុំ និងវែរហ្សង់វិជ្ជមាន (D > 0) ឯឡង់ទីពង្រីកមានតម្លៃអវិជ្ជមាន (D < 0)។',
  });

  return {
    id: `physics-${paperNumber}`,
    subjectId: 'physics',
    paperNumber,
    title: `វិញ្ញាសាទី ${String(paperNumber).padStart(2, '0')} — រូបវិទ្យាថ្នាក់ទី៩`,
    focusTopic: PHYSICS_TOPICS[(paperNumber - 1) % PHYSICS_TOPICS.length],
    difficulty: difficultyForPaper(paperNumber),
    durationMinutes: 60,
    totalPoints: 50,
    questions,
  };
}

// ==========================================
// 3. CHEMISTRY (30 PAPERS, 8 QUESTIONS, 50 PTS)
// ==========================================
const CHEM_TOPICS = [
  'ម៉ាសម៉ូលេគុល និងចំនួនម៉ូល',
  'កំហាប់សូលុយស្យុង (C_M និង C%)',
  'សមីការគីមី និងស្តូគ្យូម៉ែត្រ',
  'អាស៊ីត បាស អំបិល និង pH',
  'អាតូម និងតារាងខួប',
  'អ៊ីដ្រូកាបួ (អាល់កាន អាល់សែន អាល់គីន)',
];

const MOLECULES = [
  { formula: 'CaCO₃', name: 'កាល់ស្យូមកាបូណាត', mass: 100, breakdown: 'Ca(40) + C(12) + 3×O(16) = 40 + 12 + 48 = 100 g/mol' },
  { formula: 'H₂SO₄', name: 'អាស៊ីតស៊ុលផួរិច', mass: 98, breakdown: '2×H(1) + S(32) + 4×O(16) = 2 + 32 + 64 = 98 g/mol' },
  { formula: 'NaOH', name: 'សូដ្យូមអ៊ីដ្រុកស៊ីត', mass: 40, breakdown: 'Na(23) + O(16) + H(1) = 40 g/mol' },
  { formula: 'MgCl₂', name: 'ម៉ាញ៉េស្យូមក្លរួ', mass: 95, breakdown: 'Mg(24) + 2×Cl(35.5) = 24 + 71 = 95 g/mol' },
  { formula: 'CuSO₄', name: 'ទង់ដែង(II)ស៊ុលផាត', mass: 160, breakdown: 'Cu(64) + S(32) + 4×O(16) = 64 + 32 + 64 = 160 g/mol' },
  { formula: 'Fe₂O₃', name: 'ដែក(III)អុកស៊ីត', mass: 160, breakdown: '2×Fe(56) + 3×O(16) = 112 + 48 = 160 g/mol' },
  { formula: 'NH₄NO₃', name: 'អាម៉ូញ៉ូមនីត្រាត', mass: 80, breakdown: '2×N(14) + 4×H(1) + 3×O(16) = 28 + 4 + 48 = 80 g/mol' },
  { formula: 'Ca(OH)₂', name: 'កាល់ស្យូមអ៊ីដ្រុកស៊ីត', mass: 74, breakdown: 'Ca(40) + 2×(16+1) = 40 + 34 = 74 g/mol' },
];

export function generateChemistryPaper(paperNumber: number): ExamPaper {
  const rng = createRng(30000 + paperNumber * 5233);
  const questions: ExamQuestion[] = [];

  // Q1: Molar mass & Moles (6 pts)
  const mol = MOLECULES[(paperNumber - 1) % MOLECULES.length];
  const nMoles = [0.2, 0.25, 0.5, 1.5, 2][paperNumber % 5];
  const massG = Number((nMoles * mol.mass).toFixed(1));
  const q1Correct = `${nMoles} mol (M = ${mol.mass} g/mol)`;
  const q1Opts = pickUniqueOptions(
    q1Correct,
    [
      `${Number((nMoles * 2).toFixed(2))} mol (M = ${mol.mass} g/mol)`,
      `${nMoles} mol (M = ${mol.mass + 16} g/mol)`,
      `${Number((nMoles / 2).toFixed(2))} mol (M = ${mol.mass} g/mol)`,
      `${nMoles + 1} mol (M = ${mol.mass - 12} g/mol)`,
    ],
    rng
  );
  questions.push({
    id: `chemistry-${paperNumber}-q1`,
    partLabel: 'ផ្នែកទី ១៖ គណនាម៉ូល និងម៉ាស',
    question: `គណនាចំនួនម៉ូលនៃ ${mol.name} (${mol.formula}) ដែលមានម៉ាស m = ${massG} g ។`,
    formulaHint: 'n = m / M',
    ...q1Opts,
    points: 6,
    topic: 'ម៉ាសម៉ូលេគុល និងចំនួនម៉ូល',
    explanationSteps: [
      `ជំហានទី១៖ គណនាម៉ាសម៉ូលេគុល M(${mol.formula}) = ${mol.breakdown} ។`,
      `ជំហានទី២៖ គណនាចំនួនម៉ូល n = m / M = ${massG} / ${mol.mass} = ${nMoles} mol ។`,
    ],
    keyRule: 'ចំនួនម៉ូលស្មើនឹងផលធៀបរវាងម៉ាសសារធាតុ (g) និងម៉ាសម៉ូលរបស់វា (g/mol)។',
  });

  // Q2: Gas Volume at STP (6 pts)
  const nGas = [0.25, 0.5, 1, 1.5, 2][paperNumber % 5];
  const vGas = Number((nGas * 22.4).toFixed(1));
  const q2Correct = `${vGas} L`;
  const q2Opts = pickUniqueOptions(
    q2Correct,
    [`${Number((vGas * 2).toFixed(1))} L`, `${Number((vGas / 2).toFixed(1))} L`, `${Number((nGas * 24).toFixed(1))} L`, `${Number((vGas + 11.2).toFixed(1))} L`],
    rng
  );
  questions.push({
    id: `chemistry-${paperNumber}-q2`,
    partLabel: 'ផ្នែកទី ១៖ គណនាម៉ូល និងម៉ាស',
    question: `នៅលក្ខខណ្ឌធម្មតា (STP, Vm = 22.4 L/mol) តើឧស្ម័ន CO₂ ចំនួន ${nGas} mol មានមាឌប៉ុន្មានលីត្រ?`,
    formulaHint: 'V = n × 22.4 (លីត្រ)',
    ...q2Opts,
    points: 6,
    topic: 'ម៉ាសម៉ូលេគុល និងចំនួនម៉ូល',
    explanationSteps: [
      `នៅលក្ខខណ្ឌធម្មតា (0°C, 1 atm) ឧស្ម័នគ្រប់ប្រភេទ 1 ម៉ូល មានមាឌ 22.4 L ។`,
      `ដូច្នេះ V = n × 22.4 = ${nGas} × 22.4 = ${vGas} L ។`,
    ],
    keyRule: 'មាឌម៉ូលឧស្ម័ននៅលក្ខខណ្ឌធម្មតាគឺ Vm = 22.4 L/mol ជានិច្ច។',
  });

  // Q3: Molar Concentration (6 pts)
  const nSolute = [0.2, 0.4, 0.5, 0.6, 0.8][paperNumber % 5];
  const vSolL = [0.2, 0.4, 0.5, 1, 2][(paperNumber + 1) % 5];
  const cmVal = Number((nSolute / vSolL).toFixed(2));
  const q3Correct = `${cmVal} M`;
  const q3Opts = pickUniqueOptions(
    q3Correct,
    [
      `${Number((cmVal * 2).toFixed(2))} M`,
      `${Number((cmVal / 2).toFixed(2))} M`,
      `${Number((nSolute * vSolL).toFixed(2))} M`,
      `${Number((cmVal + 0.5).toFixed(2))} M`,
    ],
    rng
  );
  questions.push({
    id: `chemistry-${paperNumber}-q3`,
    partLabel: 'ផ្នែកទី ១៖ កំហាប់សូលុយស្យុង',
    question: `គេរំលាយអំបិល NaCl ចំនួន ${nSolute} mol ក្នុងទឹកឱ្យបានសូលុយស្យុងមានមាឌ ${vSolL * 1000} mL ។ គណនាកំហាប់ជាម៉ូល (C_M) នៃសូលុយស្យុងនេះ ។`,
    formulaHint: 'C_M = n / V (V គិតជាលីត្រ L)',
    ...q3Opts,
    points: 6,
    topic: 'កំហាប់សូលុយស្យុង (C_M និង C%)',
    explanationSteps: [
      `បំបែកខ្នាតមាឌពី mL ទៅ L៖ V = ${vSolL * 1000} mL = ${vSolL} L ។`,
      `តាមរូបមន្តកំហាប់ជាម៉ូល៖ C_M = n / V = ${nSolute} / ${vSolL} = ${cmVal} mol/L (ឬ ${cmVal} M) ។`,
    ],
    keyRule: 'ពេលគណនា C_M = n / V ត្រូវបំបែកមាឌសូលុយស្យុង V ទៅជាលីត្រ (L) ជាមុនសិនជានិច្ច។',
  });

  // Q4: Stoichiometry Metal + Acid (7 pts)
  const metals = [
    { sym: 'Zn', name: 'ស័ង្កសី', ar: 65, acid: '2HCl', salt: 'ZnCl₂', coeffM: 1, coeffH2: 1 },
    { sym: 'Mg', name: 'ម៉ាញ៉េស្យូម', ar: 24, acid: 'H₂SO₄', salt: 'MgSO₄', coeffM: 1, coeffH2: 1 },
    { sym: 'Fe', name: 'ដែក', ar: 56, acid: '2HCl', salt: 'FeCl₂', coeffM: 1, coeffH2: 1 },
  ];
  const mPick = metals[paperNumber % metals.length];
  const nM = [0.1, 0.2, 0.25, 0.5][paperNumber % 4];
  const massM = Number((nM * mPick.ar).toFixed(2));
  const vH2 = Number((nM * 22.4).toFixed(2));
  const q4Correct = `${vH2} L`;
  const q4Opts = pickUniqueOptions(
    q4Correct,
    [
      `${Number((vH2 * 2).toFixed(2))} L`,
      `${Number((vH2 / 2).toFixed(2))} L`,
      `${Number((nM * 10).toFixed(2))} L`,
      `${Number((vH2 + 5.6).toFixed(2))} L`,
    ],
    rng
  );
  questions.push({
    id: `chemistry-${paperNumber}-q4`,
    partLabel: 'ផ្នែកទី ២៖ ស្តូគ្យូម៉ែត្រ',
    question: `គេដាក់${mPick.name} (${mPick.sym} = ${mPick.ar}) ចំនួន ${massM} g ឱ្យមានប្រតិកម្មសព្វជាមួយអាស៊ីត ${mPick.acid} លើស ។ គណនាមាឌឧស្ម័នអ៊ីដ្រូសែន (H₂) ភាយចេញនៅ STP ។`,
    formulaHint: `សមីការ៖ ${mPick.sym} + ${mPick.acid} → ${mPick.salt} + H₂↑`,
    ...q4Opts,
    points: 7,
    topic: 'សមីការគីមី និងស្តូគ្យូម៉ែត្រ',
    explanationSteps: [
      `សមីការតុល្យការ៖ ${mPick.sym} + ${mPick.acid} → ${mPick.salt} + H₂↑`,
      `គណនាចំនួនម៉ូល ${mPick.sym}៖ n(${mPick.sym}) = ${massM} / ${mPick.ar} = ${nM} mol ។`,
      `តាមសមាមាត្រម៉ូលក្នុងសមីការ៖ n(H₂) = n(${mPick.sym}) = ${nM} mol ។`,
      `មាឌឧស្ម័ន H₂ នៅ STP៖ V(H₂) = ${nM} × 22.4 = ${vH2} L ។`,
    ],
    keyRule: 'លោហៈសកម្ម (Mg, Al, Zn, Fe) មានប្រតិកម្មជាមួយអាស៊ីតរាវ (HCl, H₂SO₄) បង្កើតជាអំបិល និងឧស្ម័នអ៊ីដ្រូសែន (H₂)។',
  });

  // Q5: Hydrocarbon Formula (6 pts)
  const cCount = 2 + (paperNumber % 5); // 2..6
  const hcType = paperNumber % 3; // 0: Alkane, 1: Alkene, 2: Alkyne
  const hCount = hcType === 0 ? 2 * cCount + 2 : hcType === 1 ? 2 * cCount : 2 * cCount - 2;
  const hcName = hcType === 0 ? 'អាល់កាន' : hcType === 1 ? 'អាល់សែន' : 'អាល់គីន';
  const hcGen = hcType === 0 ? 'CₙH₂ₙ₊₂' : hcType === 1 ? 'CₙH₂ₙ' : 'CₙH₂ₙ₋₂';
  const q5Correct = `C${cCount}H${hCount}`;
  const q5Opts = pickUniqueOptions(
    q5Correct,
    [`C${cCount}H${hCount + 2}`, `C${cCount}H${Math.max(2, hCount - 2)}`, `C${cCount + 1}H${hCount}`, `C${cCount}H${cCount + 2}`],
    rng
  );
  questions.push({
    id: `chemistry-${paperNumber}-q5`,
    partLabel: 'ផ្នែកទី ៣៖ គីមីសរីរាង្គ',
    question: `អ៊ីដ្រូកាបួប្រភេទ${hcName}មួយមានអាតូមកាបូនចំនួន n = ${cCount} ។ តើរូបមន្តម៉ូលេគុលរបស់វាគឺជាអ្វី?`,
    formulaHint: `រូបមន្តទូទៅនៃ${hcName}៖ ${hcGen}`,
    ...q5Opts,
    points: 6,
    topic: 'អ៊ីដ្រូកាបួ (អាល់កាន អាល់សែន អាល់គីន)',
    explanationSteps: [
      `រូបមន្តទូទៅនៃ${hcName}គឺ ${hcGen} ។`,
      `ជំនួស n = ${cCount} ចូលក្នុងរូបមន្ត៖`,
      hcType === 0
        ? `H = 2(${cCount}) + 2 = ${hCount} ⇒ រូបមន្តគឺ C${cCount}H${hCount} ។`
        : hcType === 1
        ? `H = 2(${cCount}) = ${hCount} ⇒ រូបមន្តគឺ C${cCount}H${hCount} ។`
        : `H = 2(${cCount}) - 2 = ${hCount} ⇒ រូបមន្តគឺ C${cCount}H${hCount} ។`,
    ],
    keyRule: 'អាល់កាន៖ CₙH₂ₙ₊₂ (សម្ព័ន្ធទោល), អាល់សែន៖ CₙH₂ₙ (សម្ព័ន្ធឌុប), អាល់គីន៖ CₙH₂ₙ₋₂ (សម្ព័ន្ធត្រី)។',
  });

  // Q6: Acids, Bases, pH Scale (6 pts)
  const phScenarios = [
    {
      q: 'សូលុយស្យុងមួយមានតម្លៃ pH = 2 ។ តើសូលុយស្យុងនេះមានលក្ខណៈដូចម្តេច ហើយប្តូរពណ៌ក្រដាសទួរណឺសុលពណ៌ខៀវទៅជាពណ៌អ្វី?',
      ans: 'មានលក្ខណៈអាស៊ីតខ្លាំង និងប្តូរទួរណឺសុលទៅជាពណ៌ក្រហម',
      wrongs: ['មានលក្ខណៈបាសខ្លាំង និងប្តូរទួរណឺសុលទៅជាពណ៌ខៀវ', 'មានលក្ខណៈណឺត និងមិនប្តូរពណ៌ទេ', 'មានលក្ខណៈបាសខ្សោយ និងប្តូរជាពណ៌ស្វាយ'],
      exp: ['មាត្រដ្ឋាន pH ពី 0 ដល់ 14៖ pH < 7 គឺអាស៊ីត, pH = 7 គឺណឺត, pH > 7 គឺបាស ។', 'ដោយ pH = 2 < 7 ដូច្នេះវាជាអាស៊ីតខ្លាំង ដែលប្តូរពណ៌ក្រដាសទួរណឺសុលខៀវទៅជាក្រហម ។'],
    },
    {
      q: 'សូលុយស្យុងសូដ្យូមអ៊ីដ្រុកស៊ីត (NaOH) មាន pH = 13 ។ តើពេលបន្តក់សារធាតុផេណុលផ្តាលេអ៊ីន វាបង្ហាញពណ៌អ្វី?',
      ans: 'ពណ៌ផ្កាឈូក (ឬក្រហមស្វាយ) ព្រោះជាសូលុយស្យុងបាស',
      wrongs: ['គ្មានពណ៌ ព្រោះជាសូលុយស្យុងអាស៊ីត', 'ពណ៌លឿង ព្រោះជាអំបិលណឺត', 'ពណ៌បៃតងចាស់'],
      exp: ['NaOH គឺជាបាសខ្លាំង (pH = 13 > 7) ។', 'ផេណុលផ្តាលេអ៊ីនគ្មានពណ៌ក្នុងមជ្ឈដ្ឋានអាស៊ីត ឬណឺត ប៉ុន្តែប្រែជាពណ៌ផ្កាឈូកក្នុងមជ្ឈដ្ឋានបាស ។'],
    },
    {
      q: 'ប្រតិកម្មរវាងអាស៊ីតខ្លាំង HCl និងបាសខ្លាំង NaOH បង្កើតបានផលិតផលអ្វី?',
      ans: 'អំបិល NaCl និងទឹក H₂O (ប្រតិកម្មបន្សាប)',
      wrongs: ['អំបិល NaCl និងឧស្ម័ន H₂', 'អំបិល Na₂O និងឧស្ម័ន Cl₂', 'អុកស៊ីតបាស និងអុកស៊ីសែន'],
      exp: ['ប្រតិកម្មរវាងអាស៊ីត និងបាស ហៅថាប្រតិកម្មបន្សាប (Neutralization)៖ HCl + NaOH → NaCl + H₂O ។'],
    },
  ];
  const phPick = phScenarios[paperNumber % phScenarios.length];
  const q6Opts = pickUniqueOptions(phPick.ans, phPick.wrongs, rng);
  questions.push({
    id: `chemistry-${paperNumber}-q6`,
    partLabel: 'ផ្នែកទី ២៖ អាស៊ីត បាស និងអំបិល',
    question: phPick.q,
    ...q6Opts,
    points: 6,
    topic: 'អាស៊ីត បាស អំបិល និង pH',
    explanationSteps: phPick.exp,
    keyRule: 'អាស៊ីត (pH < 7) + បាស (pH > 7) → អំបិល + ទឹក។',
  });

  // Q7: Atomic Structure (6 pts)
  const atoms = [
    { sym: '₁₁Na', name: 'សូដ្យូម', z: 11, a: 23, shells: '2, 8, 1', group: 'លោហៈអាល់កាឡាំង (ក្រុម IA)' },
    { sym: '₁₂Mg', name: 'ម៉ាញ៉េស្យូម', z: 12, a: 24, shells: '2, 8, 2', group: 'លោហៈក្រុម IIA' },
    { sym: '₁₇Cl', name: 'ក្លរ', z: 17, a: 35, shells: '2, 8, 7', group: 'អាឡូសែន (ក្រុម VIIA)' },
    { sym: '₆C', name: 'កាបូន', z: 6, a: 12, shells: '2, 4', group: 'អលោហៈ (ក្រុម IVA)' },
    { sym: '₈O', name: 'អុកស៊ីសែន', z: 8, a: 16, shells: '2, 6', group: 'អលោហៈ (ក្រុម VIA)' },
  ];
  const at = atoms[paperNumber % atoms.length];
  const neutrons = at.a - at.z;
  const q7Correct = `ប្រូតុង = ${at.z}, អេឡិចត្រុង = ${at.z}, ណឺត្រុង = ${neutrons}`;
  const q7Opts = pickUniqueOptions(
    q7Correct,
    [
      `ប្រូតុង = ${at.a}, អេឡិចត្រុង = ${at.z}, ណឺត្រុង = ${at.z}`,
      `ប្រូតុង = ${neutrons}, អេឡិចត្រុង = ${at.z}, ណឺត្រុង = ${at.z}`,
      `ប្រូតុង = ${at.z}, អេឡិចត្រុង = ${neutrons}, ណឺត្រុង = ${at.a}`,
    ],
    rng
  );
  questions.push({
    id: `chemistry-${paperNumber}-q7`,
    partLabel: 'ផ្នែកទី ៣៖ រចនាសម្ព័ន្ធអាតូម',
    question: `អាតូម${at.name} (${at.sym}) មានលេខអាតូម Z = ${at.z} និងលេខម៉ាស A = ${at.a} ។ តើអាតូមនេះមានប្រូតុង អេឡិចត្រុង និងណឺត្រុងប៉ុន្មាន?`,
    formulaHint: 'Z = p = e⁻ និង N = A - Z',
    ...q7Opts,
    points: 6,
    topic: 'អាតូម និងតារាងខួប',
    explanationSteps: [
      `ក្នុងអាតូមណឺត៖ ចំនួនប្រូតុង (p) = ចំនួនអេឡិចត្រុង (e⁻) = Z = ${at.z} ។`,
      `ចំនួនណឺត្រុង N = A - Z = ${at.a} - ${at.z} = ${neutrons} ។`,
      `ការតម្រៀបអេឡិចត្រុងតាមស្រទាប់គឺ (${at.shells}) ស្ថិតក្នុង${at.group} ។`,
    ],
    keyRule: 'លេខអាតូម Z ប្រាប់ពីចំនួនប្រូតុង និងអេឡិចត្រុង ឯលេខម៉ាស A = Z + N ។',
  });

  // Q8: Balancing Equation (7 pts)
  const balEqs = [
    {
      eq: 'a Fe + b O₂ → c Fe₂O₃',
      ans: 'a = 4, b = 3, c = 2',
      wrongs: ['a = 2, b = 3, c = 1', 'a = 3, b = 2, c = 2', 'a = 4, b = 2, c = 2'],
      exp: ['ដើម្បីថ្លឹងអុកស៊ីសែន (O) នៅអង្គទាំងពីរ (2 និង 3) យកពហុគុណរួមតូចបំផុតគឺ 6 ។', 'ដាក់ 3 នៅមុខ O₂ និង 2 នៅមុខ Fe₂O₃ ⇒ ទទួលបាន Fe = 4 ។', 'សមីការត្រឹមត្រូវ៖ 4Fe + 3O₂ → 2Fe₂O₃ ។'],
    },
    {
      eq: 'a Al + b HCl → c AlCl₃ + d H₂',
      ans: 'a = 2, b = 6, c = 2, d = 3',
      wrongs: ['a = 1, b = 3, c = 1, d = 2', 'a = 2, b = 3, c = 2, d = 3', 'a = 1, b = 6, c = 1, d = 3'],
      exp: ['Cl និង H មានក្នុង AlCl₃ (3 Cl) និង H₂ (2 H) ។', 'ថ្លឹងដោយដាក់ 2 មុខ AlCl₃ ⇒ Cl មាន 6 ដូច្នេះដាក់ 6 មុខ HCl និង 3 មុខ H₂ និង 2 មុខ Al ។', 'សមីការត្រឹមត្រូវ៖ 2Al + 6HCl → 2AlCl₃ + 3H₂ ។'],
    },
    {
      eq: 'a CH₄ + b O₂ → c CO₂ + d H₂O',
      ans: 'a = 1, b = 2, c = 1, d = 2',
      wrongs: ['a = 1, b = 1, c = 1, d = 2', 'a = 2, b = 3, c = 2, d = 4', 'a = 1, b = 3, c = 1, d = 2'],
      exp: ['កាបូន C មាន 1 ស្មើគ្នា (c = 1) ។ អ៊ីដ្រូសែន H មាន 4 ⇒ ដាក់ 2 មុខ H₂O (d = 2) ។', 'រាប់អុកស៊ីសែននៅអង្គខាងស្តាំ៖ 2 + 2 = 4 ⇒ ដាក់ 2 មុខ O₂ (b = 2) ។', 'សមីការត្រឹមត្រូវ៖ CH₄ + 2O₂ → CO₂ + 2H₂O ។'],
    },
  ];
  const bPick = balEqs[paperNumber % balEqs.length];
  const q8Opts = pickUniqueOptions(bPick.ans, bPick.wrongs, rng);
  questions.push({
    id: `chemistry-${paperNumber}-q8`,
    partLabel: 'ផ្នែកទី ២៖ សមីការគីមី',
    question: `ចូរថ្លឹងសមីការគីមីខាងក្រោម៖ ${bPick.eq} ។`,
    formulaHint: 'ចំនួនអាតូមនៃធាតុនីមួយៗនៅអង្គខាងឆ្វេងត្រូវស្មើនឹងអង្គខាងស្តាំ',
    ...q8Opts,
    points: 7,
    topic: 'សមីការគីមី និងស្តូគ្យូម៉ែត្រ',
    explanationSteps: bPick.exp,
    keyRule: 'ថ្លឹងសមីការគីមីផ្អែកលើច្បាប់រក្សាម៉ាសរបស់ឡាវ័រស្យេ (ចំនួនអាតូមមុន និងក្រោយប្រតិកម្មស្មើគ្នា)។',
  });

  return {
    id: `chemistry-${paperNumber}`,
    subjectId: 'chemistry',
    paperNumber,
    title: `វិញ្ញាសាទី ${String(paperNumber).padStart(2, '0')} — គីមីវិទ្យាថ្នាក់ទី៩`,
    focusTopic: CHEM_TOPICS[(paperNumber - 1) % CHEM_TOPICS.length],
    difficulty: difficultyForPaper(paperNumber),
    durationMinutes: 60,
    totalPoints: 50,
    questions,
  };
}
