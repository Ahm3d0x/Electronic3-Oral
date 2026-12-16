import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MCQS, MCQ_BY_ID, LAB_CATEGORIES } from '../data/mcqs';
import { MOCK_EXAMS } from '../data/mockExams';
import {
  clearAnswersForIds,
  computePracticeStats,
  filterQuestions,
  findNextUnansweredIndex,
  formatTimer,
  getIncorrectQuestionIds,
  gradeMockExam,
  shuffleIds,
} from './examEngine';
import { OptionLetter } from '../types/mcq';

function maxConsecutiveStreak(letters: OptionLetter[]): number {
  let max = 0;
  let current = 0;
  let prev: OptionLetter | null = null;
  for (const letter of letters) {
    if (letter === prev) {
      current += 1;
    } else {
      current = 1;
      prev = letter;
    }
    if (current > max) max = current;
  }
  return max;
}

function countLetters(letters: OptionLetter[]): Record<OptionLetter, number> {
  const counts: Record<OptionLetter, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const l of letters) counts[l] += 1;
  return counts;
}

test('Curated MCQ bank has 137 unique, strictly lab-grounded questions with valid figure assets', () => {
  assert.equal(MCQS.length, 137);

  const ids = new Set(MCQS.map((q) => q.id));
  assert.equal(ids.size, 137);

  const byLab: Record<string, number> = {};
  let figureCount = 0;

  for (const q of MCQS) {
    byLab[q.lab] = (byLab[q.lab] ?? 0) + 1;
    assert.ok(q.question.trim().length > 10, `Q${q.id} question text too short`);
    assert.ok(q.explanation.trim().length > 10, `Q${q.id} explanation too short`);
    for (const letter of ['A', 'B', 'C', 'D'] as OptionLetter[]) {
      assert.ok(q.options[letter].trim().length > 0, `Q${q.id} option ${letter} is empty`);
    }

    // Verify no professor/doctor names, rote handout-quote trivia, or raw "Experiment 31/33/34" labels remain
    const blob = `${q.question} ${q.explanation} ${q.trapNote ?? ''} ${Object.values(q.options).join(' ')}`;
    assert.equal(/\b(dr\.|prof\.|professor|doctor)\b/i.test(blob), false, `Q${q.id} contains forbidden title`);
    assert.equal(/\bexperiment\s*\d+/i.test(blob), false, `Q${q.id} contains raw "Experiment N" label instead of Lab number`);
    assert.equal(
      /quoted.*handout|worst-case maximum|materials required list/i.test(q.question),
      false,
      `Q${q.id} looks like rote handout-quote trivia`
    );

    if (q.figure) {
      figureCount += 1;
      const diskPath = path.resolve(process.cwd(), 'public', q.figure.replace(/^\//, ''));
      assert.equal(fs.existsSync(diskPath), true, `Missing figure file for Q${q.id}: ${diskPath}`);
      assert.ok(q.figureCaption && q.figureCaption.trim().length > 3, `Q${q.id} missing figureCaption`);
    } else {
      assert.equal(
        /\bFig\.|diagram above|schematic above|figure above/i.test(q.question),
        false,
        `Non-figure Q${q.id} references a figure`
      );
    }
  }

  assert.equal(figureCount, 26, `Expected exactly 26 figure-dependent questions, got ${figureCount}`);
  assert.equal(byLab['Lab 1: Characteristics'], 35);
  assert.equal(byLab['Lab 2: Basic Circuits'], 40);
  assert.equal(byLab['Lab 3: Nonlinear'], 42);
  assert.equal(byLab['Simulations & Traps'], 20);

  // Verify every unique MCQ figure is covered in public/sw.js persistent cache list
  const swPath = path.resolve(process.cwd(), 'public', 'sw.js');
  assert.equal(fs.existsSync(swPath), true, 'Missing public/sw.js');
  const swSource = fs.readFileSync(swPath, 'utf8');
  const uniqueFigures = new Set(MCQS.flatMap((q) => (q.figure ? [q.figure] : [])));
  for (const figUrl of uniqueFigures) {
    assert.equal(
      swSource.includes(`'${figUrl}'`),
      true,
      `Figure ${figUrl} is missing from public/sw.js FIGURE_URLS`
    );
  }
});

test('Strict answer distribution: balanced overall (34-35 each), balanced per lab, no 3-in-a-row', () => {
  const allLetters = MCQS.map((q) => q.correct);
  const globalCounts = countLetters(allLetters);

  for (const letter of ['A', 'B', 'C', 'D'] as OptionLetter[]) {
    assert.ok(
      globalCounts[letter] >= 34 && globalCounts[letter] <= 35,
      `Global count for ${letter} is ${globalCounts[letter]}, expected 34 or 35`
    );
  }

  assert.ok(
    maxConsecutiveStreak(allLetters) < 3,
    `Found 3+ identical consecutive answers in full MCQ bank`
  );

  for (const lab of LAB_CATEGORIES) {
    const labLetters = MCQS.filter((q) => q.lab === lab).map((q) => q.correct);
    const labCounts = countLetters(labLetters);
    const min = Math.min(...Object.values(labCounts));
    const max = Math.max(...Object.values(labCounts));
    assert.ok(max - min <= 1, `Unbalanced options in ${lab}: ${JSON.stringify(labCounts)}`);
    assert.ok(maxConsecutiveStreak(labLetters) < 3, `3-in-a-row streak in ${lab}`);
  }
});

test('5 Mock Exams have 20 unique MCQs each, zero overlap (100 total), balanced labs & exact 5/5/5/5 options', () => {
  assert.equal(MOCK_EXAMS.length, 5);
  const seenIds = new Set<number>();

  for (const exam of MOCK_EXAMS) {
    assert.equal(exam.questionIds.length, 20, `${exam.id} must have 20 questions`);
    assert.equal(exam.durationMinutes, 20);

    const letters: OptionLetter[] = [];
    const labCounts: Record<string, number> = {};

    for (const id of exam.questionIds) {
      assert.equal(seenIds.has(id), false, `Overlap detected for question ID ${id} in ${exam.id}`);
      seenIds.add(id);
      const q = MCQ_BY_ID[id];
      assert.ok(q, `Question ID ${id} missing from MCQS`);
      letters.push(q.correct);
      labCounts[q.lab] = (labCounts[q.lab] ?? 0) + 1;
    }

    const counts = countLetters(letters);
    assert.deepEqual(counts, { A: 5, B: 5, C: 5, D: 5 }, `${exam.id} must have exact 5/5/5/5 option balance`);
    assert.ok(maxConsecutiveStreak(letters) < 3, `3-in-a-row streak in ${exam.id}`);

    assert.equal(labCounts['Lab 1: Characteristics'], 5);
    assert.equal(labCounts['Lab 2: Basic Circuits'], 5);
    assert.equal(labCounts['Lab 3: Nonlinear'], 6);
    assert.equal(labCounts['Simulations & Traps'], 4);
  }

  assert.equal(seenIds.size, 100);
});

test('Practice stats, filtering, shuffle, timer formatting, and exam grading work accurately', () => {
  const answers: Record<number, OptionLetter> = {
    1: MCQS[0].correct, // correct
    2: MCQS[1].correct === 'A' ? 'B' : 'A', // incorrect
  };

  const stats = computePracticeStats(MCQS, answers);
  assert.equal(stats.total, 137);
  assert.equal(stats.answered, 2);
  assert.equal(stats.correct, 1);
  assert.equal(stats.incorrect, 1);
  assert.equal(stats.accuracyPercent, 50);

  const incorrectOnly = filterQuestions(MCQS, {
    labFilter: 'All',
    statusFilter: 'incorrect',
    searchQuery: '',
    answers,
    bookmarks: [1],
    shuffledOrder: null,
  });
  assert.deepEqual(
    incorrectOnly.map((q) => q.id),
    [2]
  );

  const bookmarkedOnly = filterQuestions(MCQS, {
    labFilter: 'All',
    statusFilter: 'bookmarked',
    searchQuery: '',
    answers,
    bookmarks: [1],
    shuffledOrder: null,
  });
  assert.deepEqual(
    bookmarkedOnly.map((q) => q.id),
    [1]
  );

  const shuffled = shuffleIds([1, 2, 3, 4, 5], () => 0.42);
  assert.equal(shuffled.length, 5);
  assert.deepEqual([...shuffled].sort((a, b) => a - b), [1, 2, 3, 4, 5]);

  assert.equal(formatTimer(1200), '20:00');
  assert.equal(formatTimer(65), '01:05');
  assert.equal(formatTimer(-5), '00:00');

  const model1 = MOCK_EXAMS[0];
  const examAnswers: Record<number, OptionLetter> = {};
  // Answer first 10 correctly, leave last 10 unanswered
  for (let i = 0; i < 10; i++) {
    const qId = model1.questionIds[i];
    examAnswers[qId] = MCQ_BY_ID[qId].correct;
  }
  const graded = gradeMockExam(model1, examAnswers);
  assert.equal(graded.score, 10);
  assert.equal(graded.total, 20);
  assert.equal(graded.percent, 50);
  assert.equal(graded.answeredCount, 10);
  assert.equal(graded.unansweredCount, 10);
  assert.equal(graded.labBreakdown.length, 4);
});

test('Retry missed queue clears only wrong answers while preserving correct ones and finds next unanswered', () => {
  const answers: Record<number, OptionLetter> = {
    1: MCQS[0].correct === 'A' ? 'B' : 'A', // wrong (Q1)
    2: MCQS[1].correct, // correct (Q2)
    3: MCQS[2].correct === 'A' ? 'B' : 'A', // wrong (Q3)
  };

  const wrongIds = getIncorrectQuestionIds(MCQS, answers);
  assert.deepEqual(wrongIds, [1, 3]);

  const cleared = clearAnswersForIds(answers, wrongIds);
  assert.equal(cleared[1], undefined);
  assert.equal(cleared[2], MCQS[1].correct);
  assert.equal(cleared[3], undefined);

  const retryQuestions = filterQuestions(MCQS, {
    labFilter: 'All',
    statusFilter: 'all',
    searchQuery: '',
    answers: cleared,
    bookmarks: [],
    shuffledOrder: null,
    retryQueueIds: wrongIds,
  });
  assert.deepEqual(
    retryQuestions.map((q) => q.id),
    [1, 3]
  );

  const nextIdx = findNextUnansweredIndex(MCQS, answers, 0);
  assert.equal(nextIdx, 3); // index 3 is Q4 (first unanswered after Q1..Q3)
});
