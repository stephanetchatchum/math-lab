# Progress

Resume here: **Courses 0–5 are done and pushed, each with practice skills** (see Practice section below) (Foundations, Calculus, Linear algebra, Differential equations, Probability and statistics, Complex numbers and Fourier analysis). Next is **Course 6** (Numerical methods, 16 topics), then Course 7; build a whole course per run. Write each topic in `src/content/topics/<course>/`, following the existing topics. For each topic run `scripts/check-topic.sh <id>` (fixes raw strings, type-checks, runs verify, builds, runs that topic's browser tests and captures its frames into `screenshots/frames/`); look at a few frames with `python3 scripts/montage.py out.png <frames…>`, then commit and push. Helpers: `src/content/lib.ts` (scenes, `sayNum`/`texNum` for small numbers), `src/content/linalg.ts` (grids, matrix TeX, rref, small SVD), `src/content/ode.ts` (RK4 paths and systems, slope and phase fields), `src/content/prob.ts` (seeded RNG, normal/t/beta/binomial/Poisson functions, histograms), `src/content/complex.ts` (complex arithmetic, small DFT), 3D scenes via `view3d` (see `calc-partials`), 2D level curves via the `contour` item, pixel images via stroke-less rects (see `la-svd`). Cross-references use the topic numbers in `curriculum.ts`. The full browser suite now takes about 12 minutes: run it in the background (`npx playwright test > /tmp/e2e.log`) then poll the log; sharding does not help because most tests are in one file (`all-topics.spec.ts`). It took 13.8 min at 51 topics.

## Milestones

- [x] 1. Framework + sample topic (Calculus 1.2 The derivative)
- [x] 2. Course 0 Foundations (6 topics, pushed 2026-11-23)
- [x] 3. Course 1 Calculus (11 topics, pushed 2026-12-07)
- [x] 4. Courses 2–3 (Linear algebra 10 topics, pushed 2026-12-08; Differential equations 9 topics, pushed 2026-12-09)
- [x] 5. Courses 4–5 (Probability 10 topics, pushed 2026-12-10; Fourier 5 topics, pushed 2026-12-11)
- [x] 5b. Practice section (Learn | Practice switch; diagnostics, per-skill mastery, adaptive path, AI teacher) with 181 skills for Courses 0–5, pushed 2026-12-14
- [ ] 6. Course 6 Numerical methods (paused 2026-12-12 for the practice section; resume next)
- [ ] 7. Course 7 Physics (two halves)
- [ ] 8. Courses 8–9
- [ ] 9. Course 10 Machine learning (added 2026-11-23 at your request)
- [ ] 10. Course 11 Learning agents and scientific ML (added 2026-11-23)

## Framework (Milestone 1)

- [x] Content model, course registry, step switches per course/topic
- [x] All 13 step types
- [x] SVG scenes, animation player (Play/Step/Back/Speed, narrated captions)
- [x] Sandbox with sliders/choices/draggable points + cost/accuracy meter; canvas simulations
- [x] KaTeX bundled locally; quantity colours via \Q / \R macros
- [x] Reader engine + reader bar (line + word highlight, keyboard, double-click, quirk handling)
- [x] Pyodide worker (numpy/scipy/sympy/matplotlib, timeout, restart, inline plots)
- [x] Answer checking: numeric with units, symbolic (JS then sympy), multiple choice, ordering
- [x] Progress store (localStorage), export/import, streak, spaced-repetition review
- [x] Dashboard, prerequisite map, review, compare, formula sheet, glossary, settings, focus mode, 3 themes
- [x] PWA offline (core precache + Python download with progress), offline indicator
- [x] `npm run verify`, unit tests, Playwright e2e (steps, Python, audio quirks, offline, mobile)
- [ ] 3D projection component (with Calculus 1.8)
- [ ] Supabase store (deferred by agreement)
- [ ] Before Course 10: add `scikit-learn` to `PY_PACKAGES` in `src/py/version.ts` (Pyodide ships it; PyTorch/JAX are not available in the browser)

## Practice section

- Two sections in one site: **Learn** (the lessons, unchanged) and **Practice** (`/practice`).
- Skills live in `src/practice/skills/<course>.ts` (ids `<topic>.<name>`, a seeded generator `gen(r)` returning an exercise with a sympy `truth`, typed answer, hint, worked lines and targeted mistakes). Register each file in `SKILLS` in `src/practice/index.ts`.
- Counts: Foundations 25, Calculus 45, Linear algebra 34, ODEs 27, Probability 32, Fourier 18.
- `npm run verify` checks every skill on seeds 1–12 (TeX renders, typed answer accepted, mistakes rejected, value equals the sympy truth, at least 3 distinct prompts).
- Mastery: `src/engine/mastery.ts` (recency-weighted accuracy; mastered = estimate ≥ 0.7, ≥ 3 attempts, last two right; review at 3/7/21/60 days). Path order: weak, shaky, due review, new; skills behind a tested, unmastered prerequisite wait.
- AI teacher: `src/engine/ai.ts`, set in Settings (Gemini key online or Ollama locally). The key is stored apart from progress and never exported.
- **When adding a new course, add its practice skills file too.**

## Notes for the next session

- The 3D projection component is still to be built, needed from Calculus 1.8 (partial derivatives).
- Authoring helpers: `scripts/fix-raw-strings.py` repairs String.raw literals that contain escaped backticks; `scripts/montage.py` tiles review screenshots.
- Every topic needs: a hook with a visual, 3 learn parts of 3–5 sections, 3 animations, 2–3 recall questions, a sandbox, a predict step, a worked example, 3–5 hand problems (each with a `truth`), a compute problem, a fill-the-gap, 3+ uses, 3 code problems, real outside practice, and a recap with a 3-question quiz.

## Topics

### 0. Foundations
- [x] `f-algebra` Numbers, algebra and equations
- [x] `f-functions` Functions and graphs
- [x] `f-explog` Exponentials and logarithms
- [x] `f-trig` Trigonometry and the unit circle
- [x] `f-units` Units, dimensions and estimation
- [x] `f-logic` Logic, sets and proof

### 1. Calculus
- [x] `calc-limits` Limits and continuity
- [x] `calc-derivative` The derivative — built in Milestone 1 (sample)
- [x] `calc-rules` Differentiation rules
- [x] `calc-applications` Applications of derivatives
- [x] `calc-integral` The integral
- [x] `calc-techniques` Integration techniques
- [x] `calc-series` Sequences and series
- [x] `calc-partials` Multivariable functions and partial derivatives
- [x] `calc-gradient` Gradient, directional derivatives, Hessian
- [x] `calc-multiple` Multiple integrals
- [x] `calc-vectorcalc` Vector calculus

### 2. Linear algebra
- [x] `la-vectors` Vectors
- [x] `la-transformations` Matrices as transformations
- [x] `la-systems` Solving linear systems
- [x] `la-determinants` Determinants
- [x] `la-spaces` Vector spaces and the four subspaces
- [x] `la-orthogonality` Orthogonality
- [x] `la-eigen` Eigenvalues and eigenvectors
- [x] `la-symmetric` Symmetric and positive definite matrices
- [x] `la-svd` Singular value decomposition
- [x] `la-computation` Linear algebra in computation

### 3. Differential equations
- [x] `de-intro` What a differential equation is
- [x] `de-first` First-order ODEs
- [x] `de-second` Second-order linear ODEs
- [x] `de-systems` Systems of ODEs and phase portraits
- [x] `de-nonlinear` Nonlinear dynamics
- [x] `de-pdeintro` Introduction to PDEs
- [x] `de-heat` The heat equation
- [x] `de-wave` The wave equation
- [x] `de-laplace` Laplace and Poisson equations

### 4. Probability and statistics
- [x] `ps-basics` Probability basics
- [x] `ps-rv` Random variables and distributions
- [x] `ps-distributions` Key distributions
- [x] `ps-joint` Joint distributions and correlation
- [x] `ps-clt` Law of large numbers and the CLT
- [x] `ps-estimation` Estimation and confidence intervals
- [x] `ps-testing` Hypothesis testing and p-values
- [x] `ps-regression` Regression and model fitting
- [x] `ps-bayes` Bayesian inference
- [x] `ps-errors` Uncertainty and error propagation

### 5. Complex numbers and Fourier analysis
- [x] `fo-complex` Complex numbers
- [x] `fo-phasors` Complex exponentials and phasors
- [x] `fo-series` Fourier series
- [x] `fo-transform` The Fourier transform
- [x] `fo-dft` The DFT and the FFT

### 6. Numerical methods
- [ ] `nm-float` Floating-point arithmetic
- [ ] `nm-stability` Error, stability and conditioning
- [ ] `nm-roots` Root finding
- [ ] `nm-interp` Interpolation and approximation
- [ ] `nm-diff` Numerical differentiation
- [ ] `nm-quad` Numerical integration
- [ ] `nm-direct` Direct methods for linear systems
- [ ] `nm-iterative` Iterative methods for linear systems
- [ ] `nm-eigalg` Eigenvalue algorithms
- [ ] `nm-ode1` ODE solvers I
- [ ] `nm-ode2` ODE solvers II
- [ ] `nm-fdpde` Finite differences for PDEs
- [ ] `nm-fem` Finite volume and finite element ideas
- [ ] `nm-optim` Optimisation
- [ ] `nm-montecarlo` Monte Carlo methods
- [ ] `nm-vv` Verification and validation

### 7. Physics
- [ ] `ph-kinematics` Kinematics
- [ ] `ph-newton` Newton’s laws and forces
- [ ] `ph-energy` Work, energy and power
- [ ] `ph-momentum` Momentum and collisions
- [ ] `ph-rotation` Rotation
- [ ] `ph-oscillations` Oscillations
- [ ] `ph-gravity` Gravitation and orbits
- [ ] `ph-lagrange` Lagrangian and Hamiltonian mechanics
- [ ] `ph-waves` Waves
- [ ] `ph-fluids` Fluids
- [ ] `ph-thermo` Thermodynamics
- [ ] `ph-statmech` Statistical mechanics
- [ ] `ph-electrostatics` Electrostatics
- [ ] `ph-circuits` Circuits
- [ ] `ph-em` Magnetism and electromagnetism
- [ ] `ph-optics` Optics
- [ ] `ph-relativity` Special relativity
- [ ] `ph-quantum` Quantum mechanics
- [ ] `ph-continuum` Continuum mechanics

### 8. Science for modelling
- [ ] `sc-method` The scientific method and modelling cycle
- [ ] `sc-chemistry` Chemistry essentials
- [ ] `sc-kinetics` Reaction kinetics
- [ ] `sc-md` Molecular dynamics
- [ ] `sc-ecology` Population and ecology models
- [ ] `sc-epidemics` Epidemiology models
- [ ] `sc-biology` Biology essentials for modelling
- [ ] `sc-climate` Earth and climate basics
- [ ] `sc-transport` Diffusion and transport in nature
- [ ] `sc-scaling` Scale and nondimensionalisation

### 9. Capstone simulations
- [ ] `cap-projectile` Projectile with air drag
- [ ] `cap-nbody` Solar system / n-body
- [ ] `cap-heat2d` 2D heat diffusion in a plate
- [ ] `cap-membrane` Wave on a string / membrane
- [ ] `cap-sir` SIR epidemic fitted to data
- [ ] `cap-ising` Ising model
- [ ] `cap-schrodinger` Quantum particle in a box / tunnelling
- [ ] `cap-fluid` Simple fluid flow

### 10. Machine learning
- [ ] `ml-intro` What learning from data means
- [ ] `ml-linear` Linear and logistic regression as learning
- [ ] `ml-generalisation` Generalisation and regularisation
- [ ] `ml-classic` Classic methods
- [ ] `ml-unsupervised` Unsupervised learning
- [ ] `ml-nn` Neural networks from scratch
- [ ] `ml-backprop` Backpropagation and automatic differentiation
- [ ] `ml-training` Training deep networks
- [ ] `ml-cnn` Convolutional networks
- [ ] `ml-sequence` Sequence models and transformers
- [ ] `ml-generative` Generative models
- [ ] `ml-probabilistic` Probabilistic machine learning
- [ ] `ml-practice` Machine learning in practice

### 11. Learning agents and scientific ML
- [ ] `ag-evolution` Evolutionary algorithms and neuroevolution
- [ ] `ag-rl` Reinforcement learning basics
- [ ] `ag-deeprl` Deep reinforcement learning
- [ ] `ag-environments` Building learning environments
- [ ] `ag-multiagent` Multi-agent learning and emergence
- [ ] `ag-surrogates` Surrogate models for simulations
- [ ] `ag-pinns` Physics-informed neural networks
- [ ] `ag-learned-sims` Learned simulators
- [ ] `ag-cap-arena` Capstone: agents learn in your physics arena
- [ ] `ag-cap-surrogate` Capstone: a neural surrogate for heat flow
