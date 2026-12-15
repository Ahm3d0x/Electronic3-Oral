import { MockExamModel } from '../types/mcq';

/**
 * 5 Distinct Deterministic Mock Exam Models (Zero Overlap — 100 Unique MCQs Total)
 * Every model contains exactly 20 MCQs:
 *   - 5 from Lab 1 (Characteristics)
 *   - 5 from Lab 2 (Basic Circuits)
 *   - 6 from Lab 3 (Nonlinear)
 *   - 4 from Simulations & Traps
 * Every model has an exact balanced answer key: 5 A, 5 B, 5 C, 5 D,
 * ordered so no correct letter ever repeats 3 times in a row.
 */
export const MOCK_EXAMS: MockExamModel[] = [
  {
    id: 'model-1',
    title: 'Mock Exam — Model 1',
    subtitle: 'Foundations: 741 Stages, Pinout, Active Diode & LTspice Basics',
    durationMinutes: 20,
    questionIds: [
      3,   // Lab1 A
      42,  // Lab2 C
      81,  // Lab3 B
      127, // Sim  D
      4,   // Lab1 C
      41,  // Lab2 A
      82,  // Lab3 D
      129, // Sim  B
      1,   // Lab1 B
      44,  // Lab2 D
      84,  // Lab3 A
      128, // Sim  C
      2,   // Lab1 D
      43,  // Lab2 B
      83,  // Lab3 C
      126, // Sim  A
      5,   // Lab1 A
      85,  // Lab3 D
      46,  // Lab2 B
      88,  // Lab3 C
    ],
  },
  {
    id: 'model-2',
    title: 'Mock Exam — Model 2',
    subtitle: 'DC Characteristics, Impedance Pairs, Comparator & Summing Amp',
    durationMinutes: 20,
    questionIds: [
      8,   // Lab1 B
      47,  // Lab2 D
      86,  // Lab3 A
      130, // Sim  C
      10,  // Lab1 A
      45,  // Lab2 C
      87,  // Lab3 B
      133, // Sim  D
      6,   // Lab1 C
      48,  // Lab2 A
      91,  // Lab3 D
      132, // Sim  B
      7,   // Lab1 D
      49,  // Lab2 B
      90,  // Lab3 C
      131, // Sim  A
      11,  // Lab1 B
      89,  // Lab3 A
      52,  // Lab2 C
      96,  // Lab3 D
    ],
  },
  {
    id: 'model-3',
    title: 'Mock Exam — Model 3',
    subtitle: 'Offset Nulling, Converters, Active Rectifier & Transient Pulse',
    durationMinutes: 20,
    questionIds: [
      9,   // Lab1 C
      51,  // Lab2 A
      99,  // Lab3 D
      134, // Sim  B
      12,  // Lab1 D
      56,  // Lab2 B
      93,  // Lab3 C
      137, // Sim  A
      16,  // Lab1 A
      55,  // Lab2 C
      92,  // Lab3 B
      136, // Sim  D
      14,  // Lab1 B
      50,  // Lab2 D
      95,  // Lab3 A
      135, // Sim  C
      15,  // Lab1 C
      94,  // Lab3 B
      53,  // Lab2 D
      98,  // Lab3 A
    ],
  },
  {
    id: 'model-4',
    title: 'Mock Exam — Model 4',
    subtitle: 'CMRR, Slew Rate, Electronic Meters, Peak Detector & Traps',
    durationMinutes: 20,
    questionIds: [
      13,  // Lab1 D
      58,  // Lab2 B
      100, // Lab3 C
      140, // Sim  A
      18,  // Lab1 A
      60,  // Lab2 C
      97,  // Lab3 B
      138, // Sim  D
      17,  // Lab1 B
      59,  // Lab2 D
      104, // Lab3 A
      141, // Sim  C
      20,  // Lab1 C
      54,  // Lab2 A
      101, // Lab3 D
      139, // Sim  B
      19,  // Lab1 D
      102, // Lab3 C
      57,  // Lab2 A
      103, // Lab3 B
    ],
  },
  {
    id: 'model-5',
    title: 'Mock Exam — Model 5',
    subtitle: 'Power Bandwidth, Current Amp, Limiter, Clamper & Final Traps',
    durationMinutes: 20,
    questionIds: [
      23,  // Lab1 A
      61,  // Lab2 C
      106, // Lab3 D
      144, // Sim  B
      24,  // Lab1 B
      62,  // Lab2 D
      107, // Lab3 A
      143, // Sim  C
      22,  // Lab1 C
      63,  // Lab2 A
      108, // Lab3 B
      145, // Sim  D
      21,  // Lab1 D
      64,  // Lab2 B
      105, // Lab3 C
      142, // Sim  A
      25,  // Lab1 A
      111, // Lab3 C
      66,  // Lab2 B
      112, // Lab3 D
    ],
  },
];
