import { LabCategory, McqQuestion } from '../types/mcq';
import { LAB1_MCQS } from './lab1Mcqs';
import { LAB2_MCQS } from './lab2Mcqs';
import { LAB3_MCQS } from './lab3Mcqs';
import { SIM_TRAPS_MCQS } from './simTrapsMcqs';

export const LAB_CATEGORIES: LabCategory[] = [
  'Lab 1: Characteristics',
  'Lab 2: Basic Circuits',
  'Lab 3: Nonlinear',
  'Simulations & Traps',
];

export const MCQS: McqQuestion[] = [
  ...LAB1_MCQS,
  ...LAB2_MCQS,
  ...LAB3_MCQS,
  ...SIM_TRAPS_MCQS,
];

export const MCQ_BY_ID: Record<number, McqQuestion> = Object.fromEntries(
  MCQS.map((q) => [q.id, q])
);
