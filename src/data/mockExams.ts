import { MockExamModel } from '../types/mcq';

/**
 * 5 Distinct Deterministic Mock Exam Models (Zero Overlap — 100 Unique MCQs Total)
 * Every model contains exactly 20 MCQs:
 *   - 5 from Lab 1 (Characteristics)
 *   - 5 from Lab 2 (Basic Circuits)
 *   - 6 from Lab 3 (Nonlinear)
 *   - 4 from Simulations & Traps
 * Every model has an exact balanced answer key: 5 A, 5 B, 5 C, 5 D,
 * ordered so no correct letter ever repeats consecutively.
 */
export const MOCK_EXAMS: MockExamModel[] = [
  {
    id: 'model-1',
    title: 'Mock Exam — Model 1',
    subtitle: 'Foundations: 741 Stages, Pinout, Active Diode & LTspice Basics',
    durationMinutes: 20,
    questionIds: [
      3,   // Lab1 A
      41,  // Lab2 B
      78,  // Lab3 C
      119, // Sim  D
      1,   // Lab1 B
      37,  // Lab2 C
      77,  // Lab3 D
      118, // Sim  A
      4,   // Lab1 C
      39,  // Lab2 D
      79,  // Lab3 A
      121, // Sim  B
      2,   // Lab1 D
      36,  // Lab2 A
      76,  // Lab3 B
      120, // Sim  C
      5,   // Lab1 A
      38,  // Lab2 B
      83,  // Lab3 C
      80,  // Lab3 D
    ],
  },
  {
    id: 'model-2',
    title: 'Mock Exam — Model 2',
    subtitle: 'Active Loading, Impedance Pairs, Comparator & Summing Amp',
    durationMinutes: 20,
    questionIds: [
      8,   // Lab1 B
      40,  // Lab2 C
      86,  // Lab3 D
      123, // Sim  A
      6,   // Lab1 C
      42,  // Lab2 D
      81,  // Lab3 A
      124, // Sim  B
      7,   // Lab1 D
      43,  // Lab2 A
      82,  // Lab3 B
      122, // Sim  C
      10,  // Lab1 A
      44,  // Lab2 B
      85,  // Lab3 C
      125, // Sim  D
      11,  // Lab1 B
      47,  // Lab2 C
      91,  // Lab3 D
      84,  // Lab3 A
    ],
  },
  {
    id: 'model-3',
    title: 'Mock Exam — Model 3',
    subtitle: 'Bias Current, Converters, Active Rectifier & Transient Pulse',
    durationMinutes: 20,
    questionIds: [
      9,   // Lab1 C
      45,  // Lab2 D
      90,  // Lab3 A
      131, // Sim  B
      12,  // Lab1 D
      46,  // Lab2 A
      87,  // Lab3 B
      126, // Sim  C
      16,  // Lab1 A
      51,  // Lab2 B
      88,  // Lab3 C
      128, // Sim  D
      13,  // Lab1 B
      50,  // Lab2 C
      93,  // Lab3 D
      127, // Sim  A
      14,  // Lab1 C
      48,  // Lab2 D
      98,  // Lab3 A
      89,  // Lab3 B
    ],
  },
  {
    id: 'model-4',
    title: 'Mock Exam — Model 4',
    subtitle: 'Offset Voltage, Electronic Meters, Peak Detector & Traps',
    durationMinutes: 20,
    questionIds: [
      17,  // Lab1 D
      49,  // Lab2 A
      92,  // Lab3 B
      130, // Sim  C
      20,  // Lab1 A
      53,  // Lab2 B
      94,  // Lab3 C
      132, // Sim  D
      15,  // Lab1 B
      55,  // Lab2 C
      95,  // Lab3 D
      129, // Sim  A
      18,  // Lab1 C
      54,  // Lab2 D
      101, // Lab3 A
      133, // Sim  B
      19,  // Lab1 D
      52,  // Lab2 A
      97,  // Lab3 B
      96,  // Lab3 C
    ],
  },
  {
    id: 'model-5',
    title: 'Mock Exam — Model 5',
    subtitle: 'Power Bandwidth, Current Amp, Limiter, Clamper & Final Traps',
    durationMinutes: 20,
    questionIds: [
      28,  // Lab1 A
      59,  // Lab2 B
      99,  // Lab3 C
      134, // Sim  D
      22,  // Lab1 B
      56,  // Lab2 C
      100, // Lab3 D
      135, // Sim  A
      23,  // Lab1 C
      57,  // Lab2 D
      109, // Lab3 A
      137, // Sim  B
      21,  // Lab1 D
      58,  // Lab2 A
      102, // Lab3 B
      136, // Sim  C
      32,  // Lab1 A
      61,  // Lab2 B
      104, // Lab3 C
      105, // Lab3 D
    ],
  },
];
