# SUBJECT PROMPT: Mathematics (Part B) — AAI JE (ATC)

30 of 120 questions in our pattern (Part B is 60 combined with Physics; official text does not fix the split).
10+2 NCERT Class XI-XII, concept and application: a value, a derivative, a determinant, a probability — one or two steps.
No B.Sc. real analysis, no proof, no long integration by parts of a product of three functions.

What 13 shifts (2021-2025) show, 382 Mathematics questions:

- **Five chapters give almost half**: Trigonometric Functions 40, 3D Geometry 39, Probability 36, Relations & Functions 32,
  Vector Algebra 31 = 178 of 382.
- Calculus is spread thin but constant: Limits & Derivatives 23, Integrals 19, Application of Integrals 8, Application of
  Derivatives 7, Continuity 7, Differential Equations 5.
- Algebra block: P&C 23, Determinants 20, Matrices 11, Complex 11, Sets 11, Sequence 16, Binomial — no counted row in the source.
- **Dec 2023 broke the pattern**: 7 Linear Inequalities and 6 Linear Programming. Both are tier B by override, and their bank
  items matter even though a pattern paper gives them 0-1 slots.
- Trigonometry and 3D geometry are where a prepared student earns fastest: formula + substitution. Probability items are
  NCERT-level (dice, cards, two events), not conditional-probability monsters.

How to write:

1. State the value asked for in the stem (or a clean "find" with unique answer); no options that need two readings.
2. Put the formula and the substitution in `short_trick`, ending with the answer letter.
3. Matrices/determinants: keep integer entries; verify the determinant by row expansion **and** by an independent method
   (property check) in code.
4. Probability: enumerate the sample space in code, not mentally. Report the count in `detailed` so a student can repeat it.
5. Trigonometry: prefer standard angles and identities over heavy manipulation; `$...$` for every expression.
6. 3D geometry: direction ratios, angle, shortest distance, plane equation — all one-line formulas in NCERT. Draw no figure
   if the coordinates tell the story.

Must-know sheet: `sin²+cos²=1`, `1+tan²=sec²` · compound and multiple-angle forms, `sin(A±B)`, `tan2A`, `sin3A` ·
general solutions `sinθ=sinα → θ=nπ+(-1)ⁿα`, `cosθ=cosα → θ=2nπ±α` · `d/dx` of the standard ten, product/quotient/chain ·
`∫xⁿ`, `∫1/x`, `∫eˣ`, `∫sin`, `∫cos`, by parts order ILATE · definite integral properties (`∫₀ᵃ f(x)=∫₀ᵃ f(a-x)`) ·
area `∫y dx` · AP `aₙ=a+(n-1)d`, `Sₙ=n/2[2a+(n-1)d]`; GP `aₙ=ar^{n-1}`, `Sₙ=a(rⁿ-1)/(r-1)`, `S∞=a/(1-r)` ·
`|A|` properties, `A⁻¹=adj A/|A|`, Cramer · matrices multiplication non-commutative, `(AB)ᵀ=BᵀAᵀ` ·
`|a×b|=ab sinθ`, `a·b=ab cosθ`, scalar triple = volume · line `(r-a)·n=0`, plane `ax+by+cz=d`, shortest distance formula ·
`P(A∪B)=P(A)+P(B)-P(A∩B)`, conditional `P(A|B)`, Bayes, binomial distribution mean `np`, variance `npq` ·
mean/median/mode, variance `σ²=Σx²/n-(x̄)²` · `nPr`, `nCr`, `nCr=nC(n-r)` · binomial general term `T_{r+1}=nCr a^{n-r}b^r` ·
quadratic roots, discriminant, `|z|`, `z̄`, argument · sets: `n(A∪B)`, De Morgan · `lim sinx/x=1`, `lim (1+1/n)ⁿ=e`,
L'Hôpital · linear inequalities: solve and test a point; LP: corner-point method.

## Mock chapter sets (Phase 2)

Each chapter here gets **80 questions = 4 sets x 20**, new items only (no PYQ repeat), pattern-based at
10+2 NCERT Class XI-XII level (no B.Sc. depth). Two sets (40 Q) are written per batch.
Mock items carry the label `Mock — <chapter> set N`, never a PYQ tag, never a source. Coverage rule:
every concept of the chapter must appear across the 80 questions of its four sets.

Answer letters are printed by `node content-engine/aatc-mock.mjs <slug>` and must be copied exactly.
The full mock prompt, concept checklists and this subject's must-know sheet live in
`content-engine/aatc/mock-subjects/maths.md`; type rules in `content-engine/aatc/types/mock.md`.

| Chapter | mock sets | tier |
|---|---|---|
| relations and functions | 4 | A |
| relations and functions | 4 | A |
| relations and functions | 4 | A |
| relations and functions | 4 | A |
| trigonometric functions | 4 | A |
| trigonometric functions | 4 | A |
| trigonometric functions | 4 | A |
| trigonometric functions | 4 | A |
| three dimensional geometry | 4 | A |
| three dimensional geometry | 4 | A |
| three dimensional geometry | 4 | A |
| three dimensional geometry | 4 | A |
| probability | 4 | A |
| probability | 4 | A |
| probability | 4 | A |
| probability | 4 | A |
| vector algebra | 4 | A |
| vector algebra | 4 | A |
| vector algebra | 4 | A |
| vector algebra | 4 | A |
| limits and derivatives | 4 | B |
| limits and derivatives | 4 | B |
| limits and derivatives | 4 | B |
| limits and derivatives | 4 | B |
| integrals indefinite and definite | 4 | B |
| integrals indefinite and definite | 4 | B |
| integrals indefinite and definite | 4 | B |
| integrals indefinite and definite | 4 | B |
| determinants | 4 | B |
| determinants | 4 | B |
| determinants | 4 | B |
| determinants | 4 | B |
| matrices | 4 | B |
| matrices | 4 | B |
| matrices | 4 | B |
| matrices | 4 | B |
| sequence and series | 4 | B |
| sequence and series | 4 | B |
| sequence and series | 4 | B |
| sequence and series | 4 | B |
| complex numbers and quadratics | 4 | B |
| complex numbers and quadratics | 4 | B |
| complex numbers and quadratics | 4 | B |
| complex numbers and quadratics | 4 | B |
| straight lines | 4 | B |
| straight lines | 4 | B |
| straight lines | 4 | B |
| straight lines | 4 | B |
| sets | 4 | B |
| sets | 4 | B |
| sets | 4 | B |
| sets | 4 | B |
| permutations and combinations | 4 | B |
| permutations and combinations | 4 | B |
| permutations and combinations | 4 | B |
| permutations and combinations | 4 | B |
| linear programming | 4 | B |
| linear programming | 4 | B |
| linear programming | 4 | B |
| linear programming | 4 | B |
| linear inequalities | 4 | B |
| linear inequalities | 4 | B |
| linear inequalities | 4 | B |
| linear inequalities | 4 | B |
| statistics and mathematical reasoning | 4 | C |
| statistics and mathematical reasoning | 4 | C |
| statistics and mathematical reasoning | 4 | C |
| statistics and mathematical reasoning | 4 | C |
| continuity and differentiability | 4 | C |
| continuity and differentiability | 4 | C |
| continuity and differentiability | 4 | C |
| continuity and differentiability | 4 | C |
| application of derivatives | 4 | C |
| application of derivatives | 4 | C |
| application of derivatives | 4 | C |
| application of derivatives | 4 | C |
| application of integrals | 4 | C |
| application of integrals | 4 | C |
| application of integrals | 4 | C |
| application of integrals | 4 | C |
| differential equations | 4 | C |
| differential equations | 4 | C |
| differential equations | 4 | C |
| differential equations | 4 | C |
| conic sections | 4 | C |
| conic sections | 4 | C |
| conic sections | 4 | C |
| conic sections | 4 | C |
| intro to 3d geometry | 4 | C |
| intro to 3d geometry | 4 | C |
| intro to 3d geometry | 4 | C |
| intro to 3d geometry | 4 | C |
| inverse trigonometric functions | 4 | C |
| inverse trigonometric functions | 4 | C |
| inverse trigonometric functions | 4 | C |
| inverse trigonometric functions | 4 | C |
| binomial theorem | 4 | S |
| binomial theorem | 4 | S |
| binomial theorem | 4 | S |
| binomial theorem | 4 | S |

## Chapter cards

| slug | tier | what AAI asks | usual trap |
|---|---|---|---|
| trigonometric-functions | A | value of an expression with standard angles, identity simplification, general solution, sum-to-product, domain/range | sign by quadrant; `sin⁻¹` confused with `1/sin`; degree-radian mix |
| three-dimensional-geometry | A | direction cosines/ratios, angle between lines, shortest distance, plane through points, distance of a point from a plane | using unnormalised DR as direction cosines; shortest-distance formula with sign errors |
| probability | A | single-event counting with dice/cards/balls, addition and multiplication rules, conditional probability, Bayes, binomial | without-replacement treated as independent; `P(A∩B)` added instead of multiplied |
| relations-and-functions | A | domain/range, one-one and onto checks, composition, inverse of a simple function, number of relations | counting relations as functions; `f∘g` order reversed |
| vector-algebra | A | dot and cross product, angle, projection, unit vector, area of triangle, scalar triple product | projection taken as vector; `a×b` sign order; forgetting `|a|` in the unit vector |
| limits-and-derivatives | B | standard limit values, L'Hôpital once, derivative of a composite, tangent slope, rate of change | applying L'Hôpital where the form is not indeterminate; chain rule skipped |
| permutations-and-combinations | B | arrangements with/without repetition, selecting a committee, letters of a word, circular arrangement | using `nPr` where order does not matter; repeated letters not divided |
| determinants | B | 2×2 and 3×3 evaluation, properties (row operation, zero row), area of triangle, solving a 2-variable system | sign of the middle term; area taken negative without modulus |
| integrals-indefinite-and-definite | B | standard integrals, substitution, by parts once, definite integral with a property, area link | forgetting `+C` in indefinite; limits not changed after substitution |
| sequence-and-series | B | AP nth term and sum, GP sum and infinite sum, AM-GM, sum of first n naturals/squares | `r=1` case missed in `Sₙ`; infinite GP used with `|r|≥1` |
| complex-numbers-and-quadratics | B | modulus, argument, conjugate, `i` powers, quadratic with complex roots, nature of roots | `|z₁z₂|` computed as `|z₁|+|z₂|`; discriminant sign |
| matrices | B | order and element, addition/multiplication feasibility, transpose and symmetry, `A²`, inverse via adjoint | multiplying in the wrong order; assuming `AB=BA` |
| sets | B | union/intersection counts, subset count, power set, Venn with two or three sets, De Morgan | `n(A∪B)` without subtracting the intersection; empty set counted as element |
| straight-lines | B | slope and angle, forms of a line, parallel/perpendicular condition, distance of a point from a line, intersection | slope of a vertical line; distance formula without modulus/denominator |
| linear-inequalities | B | solve a two-step inequality, graph the region, integer solutions, interval notation | sign flips when multiplying by a negative; boundary included wrongly |
| linear-programming | B | feasible region from two constraints, corner-point evaluation, maximum/minimum of `Z` | optimum assumed at origin; a corner missed after plotting |
| application-of-integrals | C | area under a line/parabola/circle in the first quadrant, area between two curves | area taken negative; wrong intersection limits |
| application-of-derivatives | C | increasing/decreasing from `f'`, maxima-minima of a simple function, tangent/normal | second-derivative test applied blindly at an endpoint |
| continuity-and-differentiability | C | continuity at a point, value of `k`, differentiability implies continuity, derivative of an implicit function | continuity assumed from differentiability the wrong way; left/right limits mixed |
| intro-to-3d-geometry | C | distance and section formula in space, octants, coordinates of a point on an axis | sign of coordinates in an octant; midpoint formula with a factor 2 missed |
| differential-equations | C | order and degree, variable separable, linear DE with integrating factor, solution of `dy/dx=f(x)` | order vs degree swapped; `e^{∫P dx}` exponent sign |
| inverse-trigonometric-functions | C | principal values, `sin⁻¹+cos⁻¹=π/2`, simplification with a triangle, domain | principal range of `tan⁻¹` taken as `[0,π]` |
| conic-sections | C | standard equation, focus/eccentricity/directrix of parabola, ellipse, hyperbola, latus rectum | `a` and `b` swapped in ellipse; eccentricity formula with a plus sign |
| statistics-and-mathematical-reasoning | C | mean, variance and SD of raw data, mean deviation; negation, converse, contrapositive of a statement | `σ` from variance not square-rooted; converse and inverse swapped |
| binomial-theorem | S | general term, a specific coefficient, middle term, `(1+x)ⁿ` expansion | `nCr` with the wrong `r`; middle term for even `n` taken as two terms |

Tiers come from `evidence.json` (`node content-engine/aatc-trends.mjs maths`). Binomial has no counted row in the source; it
still gets its bank and formula revision, but no pattern slot until a paper shows it.

