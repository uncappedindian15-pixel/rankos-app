# MOCK SUBJECT PROMPT: Physics (Part B) — AAI JE (ATC) chapter mocks

30 of 120 questions in our pattern (Part B is 60 combined with Maths; official text does not fix the split).
**10+2 NCERT Class XI-XII only. B.Sc. level is banned**: formula, substitution, one unit conversion, one graph or
one order. No derivations, no olympiad depth, no engineering physics.

3-year PYQ trend (2022/2023/2025, 10 stored papers) and 5-year corpus counts come from
`content-engine/aatc/mock-trends.json`. Tiers from `evidence.json`.

How to write a mock set of 20:

1. One chapter only. Spread its concepts across the chapter's four sets (80 questions): Set 1 foundation,
   Set 2 exam-level PYQ-pattern variants, Set 3 speed & application, Set 4 traps & concept checks.
2. Numerical items dominate. Solve every number and every distractor with code. Clean numbers, ~70 second solves.
3. Distractors come from the three real mistakes in the chapter card, not from random wrong numbers.
4. One concept-only item per set is fine (spectrum order, why a diode conducts, what a graph shows) — 30 second solves.
5. Sign conventions, rms/peak, series vs parallel, unit prefixes: the recurring traps. Put them in `exam_trap`.

Must-know sheet (every chapter draws from this): `v=u+at`, `s=ut+½at²`, `v²=u²+2as` · `F=ma`, `f=μN`, `p=mv` ·
`W=Fs cosθ`, `KE=½mv²`, `P=Fv` · `R=u²sin2θ/g` · `a_c=v²/r` · `τ=Iα`, `L=Iω` · `F=Gm₁m₂/r²`, `v_e=√(2gR)` ·
`Y=stress/strain` · `P+½ρv²+ρgh=const`, `v_t=2r²(ρ-σ)g/9η`, `h=2T cosθ/rρg` · `Q=mcΔT`, `H=kAΔT/L`, `E=σT⁴` ·
`n₁sin i=n₂sin r`, `1/f=1/v-1/u`, `P=1/f`, `m=-v/u` (mirror), `m=v/u` (lens) · `β=λD/d`, `μ=tan i_p` ·
`T=2π√(l/g)`, `T=2π√(m/k)` · `v_rms=√(3RT/M)`, `C_p-C_v=R` · `ΔQ=ΔU+ΔW`, `η=1-T₂/T₁` · `hf=φ+K_max`, `λ=h/p` ·
`r_n=0.529n²/Z Å`, `E_n=-13.6Z²/n² eV` · `N=N₀(½)^{t/T}` · `F=qvB sinθ`, `r=mv/qB`, `B=μ₀nI` · `Φ=BA cosθ`,
`ε=-dΦ/dt`, `ε=Blv` · `X_L=ωL`, `X_C=1/ωC`, `Z=√(R²+(X_L-X_C)²)`, `I_rms=I₀/√2` · diode/rectifier/zener/
transistor/gates truth tables · `C=ε₀A/d`, `U=½CV²`, `V=W/q`, `E=F/q`, `τ=pE sinθ`, `∮E·dA=q/ε₀`.

## Chapter concept checklists (cover every concept across the chapter's 80 questions)

| slug | tier | 3-yr Qs | concepts to cover (all of them) |
|---|---|---|---|
| electromagnetic-waves | A | 24 | displacement current; EM spectrum order by λ/ν; `E₀=cB₀`; energy density & intensity; uses of each band; Maxwell's prediction |
| ray-optics-optical-instruments | A | 22 | mirror formula & sign convention; lens formula; power & magnification; total internal reflection & critical angle; prism deviation; microscope & telescope magnification |
| current-electricity | A | 29 | Ohm's law; resistance combinations series/parallel; resistivity & temperature; Kirchhoff's laws; Wheatstone bridge; potentiometer; drift velocity; electric power; internal resistance |
| laws-of-motion | A | 15 | Newton's three laws; friction on incline; apparent weight in a lift; impulse & momentum; recoil; banking of road; tension in a connected system |
| electric-charges-and-fields | A | 16 | Coulomb's law in a medium; field of point charge, dipole, line, sheet, sphere; electric flux & Gauss's law applications; torque on a dipole; field inside a conductor; superposition |
| atoms | B | 27 | Bohr model; radius/energy/velocity with n; spectral series (Lyman, Balmer, Paschen) & limits; ionisation energy; de Broglie link to Bohr orbits |
| semiconductor-electronics | B | 16 | p-n junction forward/reverse bias; half & full-wave rectifier output frequency; zener regulation; transistor α/β; logic gates truth tables; intrinsic/extrinsic |
| moving-charges-and-magnetism | B | 13 | `F=qvB sinθ`; radius & time period of circular path; solenoid & loop field; force between parallel wires; galvanometer to ammeter/voltmeter conversion |
| alternating-current | B | 18 | rms & peak values; average over half cycle; `X_L`, `X_C`; impedance; resonance frequency; power factor; transformer turns ratio |
| motion-in-a-plane | B | 11 | projectile range/height/time; relative velocity (rain, boat); centripetal acceleration; angular velocity; vector addition |
| nuclei | B | 14 | mass defect & binding energy; BE/nucleon curve; half-life & activity; fission vs fusion; nuclear radius; decay equations |
| motion-in-a-straight-line | B | 8 | three equations of motion; free fall; v-t and x-t graph reading; relative motion of two bodies |
| mechanical-properties-of-fluids | B | 3 | continuity equation; Bernoulli's theorem; venturi; Torricelli; viscosity & terminal velocity; surface tension & capillary rise |
| electric-potential-and-capacitance | B | 9 | potential & work; potential of point charge & dipole axis; equipotential surfaces; capacitor networks; dielectric effect; energy stored |
| units-and-measurements | B | 11 | SI units; dimensional formulae; checking an equation; percentage error combination; significant figures |
| electromagnetic-induction | B | 11 | Faraday's law with flux change; Lenz's direction; motional emf `Blv`; self & mutual inductance; energy in an inductor; eddy currents |
| work-energy-and-power | B | 14 | work-energy theorem with friction; spring potential energy; power at constant speed; elastic vs inelastic collision |
| thermal-properties-of-matter | C | 1 | linear/areal/volume expansion; calorimetry with phase change; latent heat; conduction rate; Stefan & Wien laws |
| wave-optics | C | 9 | YDSE fringe width & shift; path difference & intensity; single-slit diffraction; polarisation & Brewster angle |
| oscillations | C | 7 | SHM equation; time period of spring & pendulum; energy split; phase between x and v |
| kinetic-theory-of-gases | C | 7 | rms/average/most probable speed; degrees of freedom; `C_p/C_v`; mean free path; ideal gas law |
| thermodynamics | C | 6 | first law sign convention; isothermal vs adiabatic work; `PV^γ`; Carnot efficiency; second law statements |
| dual-nature-of-radiation-and-matter | C | 3 | photoelectric equation; threshold frequency; stopping potential vs intensity/frequency; de Broglie wavelength |
| mechanical-properties-of-solids | C | 3 | stress-strain curve; Young's modulus from a wire; elastic potential energy; Poisson ratio; breaking stress |
| gravitation | S | 2 | `g` at height/depth; escape & orbital velocity; Kepler's third law; gravitational potential energy |
| waves | S | 1 | progressive wave equation; speed on a string; standing waves in open/closed pipes; beats; Doppler shift |
| system-of-particles-and-rotational-motion | S | 0 | centre of mass of simple shapes; torque & equilibrium; moment of inertia; angular momentum conservation; rolling KE |
| magnetism-and-matter | S | 0 | bar magnet field & torque; earth's magnetism (dip, declination); dia/para/ferro behaviour; Curie law; hysteresis |

Tiers are priority, not permission: a tier S chapter still gets its full 80 questions with formula revision and
its own traps. The 3-year count tells you where AAI asked most — weight the sets that way, but cover every concept.
