import React from 'react';
import { MathText } from './MathText';

const KEY_VALUES = [
  { param: 'Input Bias Current ($I_B$)', value: '500 nA max', note: 'Average of base currents' },
  { param: 'Input Offset Current ($I_{OS}$)', value: '20 nA max', note: 'Difference of base currents' },
  { param: 'Input Offset Voltage ($V_{OS}$)', value: '5 mV max', note: 'Input needed to null output' },
  { param: 'CMRR', value: '≈ 30,000', note: 'Differential / common-mode gain' },
  { param: 'Slew Rate ($S_R$)', value: '0.5 V/µs typical', note: '0 → +10 V takes 20 µs' },
  { param: 'Compensation Cap ($C_C$)', value: '≈ 30 pF', note: 'Stabilizes; limits slew rate' },
  { param: 'Offset-Null Pot / Limiter Pot', value: '5 kΩ / 1 kΩ', note: 'Pins 1 & 5 (to −15 V) / $V_{REF}$' },
  { param: 'Peak Detector Cap / Lab Supply', value: '100 µF / ±15 V', note: 'Bypass caps: 1 µF; Filter: 100 kΩ + 10 µF' },
];

const MASTER_FORMULAS = [
  { topic: 'Input Bias Current', eq: '$I_B = \\dfrac{I_{B1} + I_{B2}}{2}$' },
  { topic: 'Input Offset Current', eq: '$I_{OS} = |I_{B1} - I_{B2}|$' },
  { topic: 'Offset Measurement (Gain = 1000)', eq: '$V_{OS} \\approx \\dfrac{V_{out}}{1000}$' },
  { topic: 'Common-Mode Rejection Ratio', eq: '$\\text{CMRR} = \\dfrac{A_{DM}}{A_{CM}}$' },
  { topic: 'Slew Rate', eq: '$S_R = \\dfrac{\\Delta V_{out}}{\\Delta t} \\; (\\text{V}/\\mu\\text{s})$' },
  { topic: 'Power Bandwidth', eq: '$f_{\\max} = \\dfrac{S_R}{2\\pi V_p} \\; (\\text{Hz})$' },
  { topic: 'Noninverting / Inverting Gain', eq: '$A_v = 1 + \\dfrac{R_2}{R_1} \\; / \\; -\\dfrac{R_F}{R_{in}}$' },
  { topic: 'V-to-I / I-to-V Converters', eq: '$I_{out} = \\dfrac{V_{in}}{R} \\; / \\; V_{out} = R \\cdot I_{in}$' },
  { topic: 'Current Amplifier Gain', eq: '$A_i = \\dfrac{I_{out}}{I_{in}} = 1 + \\dfrac{R_2}{R_1}$' },
  { topic: 'Active Diode Turn-On', eq: '$V_{in(\\text{on})} = \\dfrac{0.7\\text{ V}}{A_{OL}} = 7\\ \\mu\\text{V}$' },
];

const INTERNAL_STAGES = [
  { stage: 'Input Stage', devices: '$Q_1, Q_2$', role: 'Differential amplifier input pair' },
  { stage: 'Input Bias', devices: '$Q_{14}$', role: 'Constant-current source biasing $Q_1, Q_2$' },
  { stage: 'Input Load', devices: '$Q_3, Q_4$', role: 'Active load for diff amp → high gain & impedance' },
  { stage: '2nd Stage', devices: '$Q_5$', role: 'Emitter follower → steps up $Q_6$ input impedance by $\\beta$' },
  { stage: '3rd Stage', devices: '$Q_6$', role: 'Common-emitter (CE) driver for output stage' },
  { stage: 'Driver Load', devices: '$Q_{11}$', role: 'Active load (current source) forcing current into $Q_9/Q_{10}$' },
  { stage: 'Output Stage', devices: '$Q_9, Q_{10}$', role: 'Class-B push-pull emitter follower (NOT CE)' },
  { stage: 'Output Bias', devices: '$Q_7, Q_8$', role: 'Compensating diodes → small idle current kills crossover distortion & tracks temp' },
];

const IMPEDANCE_MATRIX = [
  { circuit: 'Voltage Amplifier', conv: 'V → V', zin: '∞', zout: '0', load: 'Grounded', app: 'Stable gain ($0^\\circ$ shift); $A_{OL}/A_{CL} > 1000$' },
  { circuit: 'Voltage-to-Current', conv: 'V → I', zin: '∞', zout: '∞', load: 'Floating', app: 'Electronic Voltmeter; constant $I_{out}$' },
  { circuit: 'Current-to-Voltage', conv: 'I → V', zin: '0', zout: '0', load: 'Grounded', app: 'Electronic Ammeter (virtual ground)' },
  { circuit: 'Current Amplifier', conv: 'I → I', zin: '0', zout: '∞', load: 'Floating', app: 'Current gain ($A_i = 11$; 741 limits ~25 mA)' },
];

const NONLINEAR_SUMMARY = [
  {
    circuit: 'Comparator (Go–No-Go)',
    topology: 'Open-loop (no feedback)',
    behavior: '$V_1 > V_2 \\to +V_{SAT}$ (GREEN); $V_1 < V_2 \\to -V_{SAT}$ (RED); $\\pm V_{SAT} \\approx 1\\text{–}2\\text{ V}$ below rails',
  },
  {
    circuit: 'Active Half-Wave Rectifier',
    topology: 'Diode in feedback loop ($10\\text{ k}\\Omega$ load)',
    behavior: 'Passes $+V_p$ cleanly ($100\\text{ mV}$ in $\\to 100\\text{ mV}$ out); reverse diode → negative half-wave',
  },
  {
    circuit: 'Active Peak Detector',
    topology: '$100\\ \\mu\\text{F}$ cap across $10\\text{ k}\\Omega$ load',
    behavior: 'Steady DC output $V_{dc} \\approx V_p$ (zero diode drop); reverse diode → $-V_p$ DC',
  },
  {
    circuit: 'Active Positive Limiter',
    topology: '$2.2\\text{ k}\\Omega$ series $R$, $1\\text{ k}\\Omega$ $V_{REF}$ pot',
    behavior: 'Clips peaks above $V_{REF}$ ($V_{in}>V_{REF} \\to$ diode ON); does NOT shift DC; reverse → negative limiter',
  },
  {
    circuit: 'Active Positive Clamper',
    topology: 'Series input capacitor $C$',
    behavior: 'Shifts entire wave upward ($0 \\to +2V_p$); preserves peak-to-peak $V_{pp}$',
  },
];

const MCQ_TRAPS = [
  'Bias vs. Offset Current: $I_B$ is the AVERAGE ($500\\text{ nA}$ max); $I_{OS}$ is the DIFFERENCE ($20\\text{ nA}$ max).',
  'Input Offset Voltage ($V_{OS}$): The differential INPUT voltage needed to null output — NOT the output offset voltage itself.',
  '741 Output Stage: Class-B push-pull EMITTER FOLLOWER ($Q_9, Q_{10}$), NOT common-emitter ($Q_6$ is the CE driver).',
  'Compensation Cap ($C_C \\approx 30\\text{ pF}$): Prevents oscillations and stabilizes frequency response, but directly limits Slew Rate.',
  'Units & Trade-offs: $S_R$ is in $\\text{V}/\\mu\\text{s}$; $f_{\\max}$ is in $\\text{Hz}$. Lower $V_p$ (10×) $\\to$ higher $f_{\\max}$ (10×); higher $S_R$ $\\to$ higher $f_{\\max}$.',
  'Impedance Pairs: Voltage Amp ($\\infty/0$) · V-to-I ($\\infty/\\infty$) · I-to-V ($0/0$) · Current Amp ($0/\\infty$).',
  'Clipper vs. Clamper: Clipper (limiter) cuts amplitude at $V_{REF}$ without DC shift; Clamper shifts DC level ($0 \\to +2V_p$) and preserves $V_{pp}$.',
  'Max Undistorted Swing (LTspice): Fixed by supply saturation ($\\pm V_{SAT} \\approx \\pm 13\\text{–}14\\text{ V}$) and $S_R$, NOT closed-loop gain.',
];

export const CheatSheetView: React.FC = () => {
  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 py-4 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#E6E2D8]">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#1E293B]">
            Op-Amp Labs 1–3 &amp; Simulation Quick Cheat-Sheet
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
            LM741 specs (±15 V lab supply), master formulas, pinout, impedance matrix, and exam traps
          </p>
        </div>
      </div>

      {/* Row 1: 741 Key Values + Master Formulas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-xl border border-[#E6E2D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
          <h2 className="text-sm font-semibold text-[#1E293B] mb-2.5">
            1. 741 Values to Memorize (Lab Handout)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6E2D8] text-[#475569]">
                  <th className="py-1.5 pr-2 font-semibold">Parameter</th>
                  <th className="py-1.5 px-2 font-semibold">Value</th>
                  <th className="py-1.5 pl-2 font-semibold">Key Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE4]">
                {KEY_VALUES.map((row) => (
                  <tr key={row.param}>
                    <td className="py-1.5 pr-2 font-medium text-[#1E293B]">
                      <MathText text={row.param} />
                    </td>
                    <td className="py-1.5 px-2 font-mono font-semibold text-[#0F766E] whitespace-nowrap tabular-nums">
                      {row.value}
                    </td>
                    <td className="py-1.5 pl-2 text-[#475569]">
                      <MathText text={row.note} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-[#E6E2D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
          <h2 className="text-sm font-semibold text-[#1E293B] mb-2.5">2. Master Formula Sheet</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6E2D8] text-[#475569]">
                  <th className="py-1.5 pr-2 font-semibold">Topic</th>
                  <th className="py-1.5 pl-2 font-semibold">Equation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE4]">
                {MASTER_FORMULAS.map((row) => (
                  <tr key={row.topic}>
                    <td className="py-1.5 pr-2 font-medium text-[#1E293B]">{row.topic}</td>
                    <td className="py-1.5 pl-2 text-[#0F766E]">
                      <MathText text={row.eq} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Row 2: LM741 8-Pin DIP Pinout + Internal Stages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-5 rounded-xl border border-[#E6E2D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
          <h2 className="text-sm font-semibold text-[#1E293B] mb-3">
            3. LM741 8-Pin DIP Pinout (Dual ±15 V)
          </h2>
          <div className="flex items-center justify-center py-1">
            <svg
              viewBox="0 0 340 190"
              className="w-full max-w-[320px] h-auto"
              role="img"
              aria-label="LM741 8-Pin DIP Package Pinout Diagram"
            >
              {/* IC Body */}
              <rect
                x="110"
                y="14"
                width="120"
                height="162"
                rx="8"
                fill="#FAF8F5"
                stroke="#1E293B"
                strokeWidth="1.75"
              />
              {/* Notch */}
              <path
                d="M 156 14 A 14 14 0 0 0 184 14"
                fill="#FFFFFF"
                stroke="#1E293B"
                strokeWidth="1.5"
              />
              <text
                x="170"
                y="92"
                textAnchor="middle"
                fill="#1E293B"
                fontSize="14"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                LM741
              </text>
              <text
                x="170"
                y="110"
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
                fontFamily="Inter, sans-serif"
              >
                8-Pin DIP
              </text>

              {/* Left Pins 1-4 */}
              {[
                { num: '1', label: 'Offset Null', y: 40 },
                { num: '2', label: 'Inverting (−)', y: 78 },
                { num: '3', label: 'Noninv. (+)', y: 116 },
                { num: '4', label: '−VEE (−15 V)', y: 154 },
              ].map((pin) => (
                <g key={pin.num}>
                  <rect x="92" y={pin.y - 9} width="18" height="18" rx="3" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.2" />
                  <text x="101" y={pin.y + 4} textAnchor="middle" fill="#0F766E" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                    {pin.num}
                  </text>
                  <text x="86" y={pin.y + 4} textAnchor="end" fill="#1E293B" fontSize="11" fontFamily="Inter, sans-serif">
                    {pin.label}
                  </text>
                </g>
              ))}

              {/* Right Pins 8-5 */}
              {[
                { num: '8', label: 'NC', y: 40 },
                { num: '7', label: '+VCC (+15 V)', y: 78 },
                { num: '6', label: 'Output', y: 116 },
                { num: '5', label: 'Offset Null', y: 154 },
              ].map((pin) => (
                <g key={pin.num}>
                  <rect x="230" y={pin.y - 9} width="18" height="18" rx="3" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.2" />
                  <text x="239" y={pin.y + 4} textAnchor="middle" fill="#0F766E" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                    {pin.num}
                  </text>
                  <text x="254" y={pin.y + 4} textAnchor="start" fill="#1E293B" fontSize="11" fontFamily="Inter, sans-serif">
                    {pin.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-[#475569] text-center">
            Power Bandwidth (741, <MathText text="$S_R = 0.5\text{ V}/\mu\text{s}$" />):{' '}
            <span className="font-mono text-[#1E293B]">10 V → 7.96 kHz</span> ·{' '}
            <span className="font-mono text-[#1E293B]">1 V → 79.6 kHz</span> ·{' '}
            <span className="font-mono text-[#1E293B]">0.5 V → 159 kHz</span>
          </p>
        </section>

        <section className="lg:col-span-7 rounded-xl border border-[#E6E2D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
          <h2 className="text-sm font-semibold text-[#1E293B] mb-2.5">
            4. 741 Internal Architecture (Fig. 31-1)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6E2D8] text-[#475569]">
                  <th className="py-1.5 pr-2 font-semibold">Stage</th>
                  <th className="py-1.5 px-2 font-semibold">Devices</th>
                  <th className="py-1.5 pl-2 font-semibold">Function &amp; MCQ Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE4]">
                {INTERNAL_STAGES.map((row) => (
                  <tr key={row.stage}>
                    <td className="py-1.5 pr-2 font-medium text-[#1E293B] whitespace-nowrap">{row.stage}</td>
                    <td className="py-1.5 px-2 font-mono font-semibold text-[#0F766E] whitespace-nowrap">
                      <MathText text={row.devices} />
                    </td>
                    <td className="py-1.5 pl-2 text-[#475569]">
                      <MathText text={row.role} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Row 3: Four Basic Circuits Matrix */}
      <section className="rounded-xl border border-[#E6E2D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
          <h2 className="text-sm font-semibold text-[#1E293B]">
            5. Basic Op-Amp Circuits — Ideal <MathText text="$Z_{in} / Z_{out}$" /> Matrix (Lab 2)
          </h2>
          <span className="font-mono text-[11px] text-[#0F766E]">
            V-Amp (∞/0) · V-to-I (∞/∞) · I-to-V (0/0) · I-Amp (0/∞)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6E2D8] text-[#475569]">
                <th className="py-1.5 pr-3 font-semibold">Circuit</th>
                <th className="py-1.5 px-2 font-semibold">Type</th>
                <th className="py-1.5 px-2 font-semibold">Ideal <MathText text="$Z_{in}$" /></th>
                <th className="py-1.5 px-2 font-semibold">Ideal <MathText text="$Z_{out}$" /></th>
                <th className="py-1.5 px-2 font-semibold">Load</th>
                <th className="py-1.5 pl-2 font-semibold">Application &amp; Key Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EDE4]">
              {IMPEDANCE_MATRIX.map((row) => (
                <tr key={row.circuit}>
                  <td className="py-2 pr-3 font-semibold text-[#1E293B] whitespace-nowrap">{row.circuit}</td>
                  <td className="py-2 px-2 font-mono text-[#475569] whitespace-nowrap">{row.conv}</td>
                  <td className="py-2 px-2 font-mono font-bold text-[#0F766E]">{row.zin}</td>
                  <td className="py-2 px-2 font-mono font-bold text-[#0F766E]">{row.zout}</td>
                  <td className="py-2 px-2 text-[#475569]">{row.load}</td>
                  <td className="py-2 pl-2 text-[#475569]">
                    <MathText text={row.app} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Row 4: Nonlinear Summary + LTspice & Traps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-xl border border-[#E6E2D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
          <h2 className="text-sm font-semibold text-[#1E293B] mb-2.5">
            6. Nonlinear Circuits Summary (Lab 3)
          </h2>
          <div className="divide-y divide-[#F1EDE4] text-xs">
            {NONLINEAR_SUMMARY.map((item) => (
              <div key={item.circuit} className="py-2 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="font-semibold text-[#1E293B]">{item.circuit}</span>
                  <span className="text-[11px] text-[#0F766E] font-medium">
                    <MathText text={item.topology} />
                  </span>
                </div>
                <p className="mt-0.5 text-[#475569] leading-relaxed">
                  <MathText text={item.behavior} />
                </p>
              </div>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t border-[#E6E2D8] text-xs space-y-1 text-[#475569]">
            <div className="font-semibold text-[#1E293B]">LTspice Simulation Labs Quick Facts</div>
            <p>
              • <span className="font-medium text-[#1E293B]">Lab 1 DC/AC Inv:</span>{' '}
              <MathText text="$R_{in}=1\text{ k}\Omega, R_F=2\text{ k}\Omega \Rightarrow A_v=-2$ ($+5\text{ V} \to -10\text{ V}$; $3\text{ V}_p \to 6\text{ V}_p, 180^\circ$)." />
            </p>
            <p>
              • <span className="font-medium text-[#1E293B]">Lab 1 3-Input Summer:</span>{' '}
              <MathText text="Equal $1\text{ k}\Omega$, three $3\text{ V}_p \to -9\text{ V}_p$; mixed ($30\text{ kHz}$ + two $1\text{ kHz}$) contains all 3 components; subtractor when opposite-polarity or differential." />
            </p>
            <p>
              • <span className="font-medium text-[#1E293B]">Lab 2 Pulse / Slew:</span>{' '}
              <span className="font-mono text-[#1E293B]">1 kΩ/10 kΩ (Gain −10)</span>, <span className="font-mono">1 µF</span> bypass,{' '}
              <span className="font-mono">PULSE(0 1 0 0n 0n 5u 10u)</span>, <span className="font-mono">.tran 30u</span>{' '}
              <MathText text="$\to$ linear ramp due to finite $S_R$." />
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-[#F59E0B]/80 bg-[#FFFBEB] p-4 shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
          <h2 className="text-sm font-semibold text-[#92400E] mb-2.5">
            7. Common Exam Traps to Watch Out For
          </h2>
          <ul className="space-y-2 text-xs leading-relaxed text-[#78350F]">
            {MCQ_TRAPS.map((trap, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#D97706] mt-0.5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>
                  <MathText text={trap} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
