# MOCK SUBJECT PROMPT: Mathematics (Part B) — AAI JE (ATC) chapter mocks

30 of 120 questions in our pattern (Part B is 60 combined with Physics; official text does not fix the split).
**10+2 NCERT Class XI-XII only. B.Sc. level is banned**: a value, a derivative, a determinant, a probability —
one or two steps. No real analysis, no proofs, no long integration by parts of a product of three functions.

3-year PYQ trend (2022/2023/2025, 10 stored papers) and 5-year corpus counts come from
`content-engine/aatc/mock-trends.json`. Tiers from `evidence.json`.

How to write a mock set of 20:

1. One chapter only. Spread its concepts across the chapter's four sets (80 questions): Set 1 foundation,
   Set 2 exam-level PYQ-pattern variants, Set 3 speed & application, Set 4 traps & concept checks.
2. State the value asked for in the stem; no option needs two readings. `$...$` for every expression.
3. Matrices/determinants: integer entries; verify the determinant by row expansion **and** by an independent
   property check in code.
4. Probability: enumerate the sample space in code, not mentally. Report the count in `detailed`.
5. Trigonometry: standard angles and identities over heavy manipulation. 3D geometry: one-line NCERT formulas.

Must-know sheet: `sin²+cos²=1`, `1+tan²=sec²` · compound & multiple-angle forms, `sin(A±B)`, `tan2A`, `sin3A` ·
general solutions `sinθ=sinα → θ=nπ+(-1)ⁿα`, `cosθ=cosα → θ=2nπ±α` · `d/dx` of the standard ten, product/
quotient/chain · `∫xⁿ`, `∫1/x`, `∫eˣ`, `∫sin`, `∫cos`, by parts ILATE · definite integral properties ·
area `∫y dx` · AP `aₙ=a+(n-1)d`, `Sₙ=n/2[2a+(n-1)d]`; GP `aₙ=ar^{n-1}`, `Sₙ=a(rⁿ-1)/(r-1)`, `S∞=a/(1-r)` ·
`|A|` properties, `A⁻¹=adj A/|A|`, Cramer · `(AB)ᵀ=BᵀAᵀ` · `|a×b|=ab sinθ`, `a·b=ab cosθ`, scalar triple = volume ·
line `(r-a)·n=0`, plane `ax+by+cz=d`, shortest distance · `P(A∪B)=P(A)+P(B)-P(A∩B)`, conditional `P(A|B)`,
Bayes, binomial mean `np`, variance `npq` · mean/median/mode, `σ²=Σx²/n-(x̄)²` · `nPr`, `nCr`, `nCr=nC(n-r)` ·
general term `T_{r+1}=nCr a^{n-r}b^r` · quadratic roots, discriminant, `|z|`, `z̄`, argument · sets: `n(A∪B)`,
De Morgan · `lim sinx/x=1`, `lim (1+1/n)ⁿ=e`, L'Hôpital · linear inequalities: solve & test a point;
LP: corner-point method.

## Chapter concept checklists (cover every concept across the chapter's 80 questions)

| slug | tier | 3-yr Qs | concepts to cover (all of them) |
|---|---|---|---|
| trigonometric-functions | A | 26 | standard angle values; identities (sin²+cos², 1+tan²); compound & multiple angles; sum-to-product; general solutions; domain/range; radian-degree |
| three-dimensional-geometry | A | 25 | direction cosines/ratios; angle between lines; shortest distance between lines; plane through points; distance of a point from a plane; line & plane equations |
| probability | A | 17 | single-event counting (dice/cards/balls); addition & multiplication rules; conditional probability; Bayes' theorem; independent events; binomial distribution |
| relations-and-functions | A | 30 | domain & range; types of relations; one-one/onto/into; number of relations/functions; composition; inverse of a simple function |
| vector-algebra | A | 16 | dot & cross product; angle between vectors; projection; unit vector; area of triangle; scalar triple product |
| permutations-and-combinations | B | 9 | fundamental principle of counting; arrangements with/without repetition; selections; circular arrangement; letters of a word |
| limits-and-derivatives | B | 21 | standard limit values; L'Hôpital once; derivative of a composite; tangent slope; rate of change |
| determinants | B | 16 | 2×2 & 3×3 evaluation; properties (row operation, zero row); area of triangle; solving a 2-variable system; adjoint & inverse |
| integrals-indefinite-and-definite | B | 19 | standard integrals; substitution; by parts once; partial fractions; definite integral properties |
| sequence-and-series | B | 12 | AP nth term & sum; GP sum & infinite sum; AM-GM; sum of first n naturals/squares/cubes |
| matrices | B | 13 | order & element; addition/multiplication feasibility; transpose; symmetric/skew-symmetric; `A²`; inverse via adjoint |
| complex-numbers-and-quadratics | B | 11 | modulus, argument, conjugate; `i` powers; quadratic with complex roots; nature of roots; `|z₁z₂|` |
| sets | B | 10 | union/intersection counts; subset & power set count; Venn with two/three sets; De Morgan's laws |
| straight-lines | B | 11 | slope & angle; forms of a line; parallel/perpendicular condition; distance of a point from a line; intersection |
| linear-inequalities | B | 6 | solve a two-step inequality; graph the region; integer solutions; interval notation |
| linear-programming | B | 7 | feasible region from constraints; corner-point evaluation; maximum/minimum of Z |
| application-of-integrals | C | 8 | area under a line/parabola/circle in the first quadrant; area between two curves |
| intro-to-3d-geometry | C | 2 | distance & section formula in space; octants; coordinates of a point on an axis |
| application-of-derivatives | C | 8 | rate of change; increasing/decreasing from f'; maxima & minima of a simple function; tangent/normal |
| continuity-and-differentiability | C | 10 | continuity at a point; value of k; differentiability implies continuity; chain rule; implicit & logarithmic differentiation |
| differential-equations | C | 5 | order & degree; variable separable; linear DE with integrating factor; solution of dy/dx=f(x) |
| inverse-trigonometric-functions | C | 2 | principal values; `sin⁻¹+cos⁻¹=π/2`; simplification with a triangle; domain |
| conic-sections | C | 3 | standard equations; focus/eccentricity/directrix of parabola, ellipse, hyperbola; latus rectum |
| statistics-and-mathematical-reasoning | C | 12 | mean, variance & SD of raw data; mean deviation; negation, converse, contrapositive of a statement |
| binomial-theorem | S | 1 | general term; a specific coefficient; middle term; `(1+x)ⁿ` expansion |

Tiers are priority, not permission: every chapter gets its full 80 questions. Dec 2023 showed cold chapters
(Linear Inequalities 6, Linear Programming 7) can return — cover their concepts even at tier B/C.
