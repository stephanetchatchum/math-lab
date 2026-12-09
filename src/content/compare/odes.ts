import type { CompareTable } from '../types';

const tables: CompareTable[] = [
  {
    id: 'first-order-methods',
    title: 'Solving a first-order ODE: which method?',
    intro: 'Look at the form of the equation first. Most real equations fit none of the exact methods, and then a numerical solver is the answer.',
    head: ['Form', 'Method', 'Example', 'Topic'],
    rows: [
      ['{{y\'=g(t)h(y)|y prime equals g of t times h of y}}', 'Separate and integrate both sides', 'Logistic growth, Newton cooling', '3.2'],
      ['{{y\'+p(t)y=q(t)|y prime plus p y equals q}}', 'Integrating factor {{e^{\\int p}|e to the integral of p}}', 'RC circuits, mixing tanks', '3.2'],
      ['{{y\'=f(y)|y prime equals f of y}} (autonomous)', 'Phase line: equilibria and their stability, no formula needed', 'Population models, bifurcations', '3.1, 3.5'],
      ['Anything else', 'Numerical: solve_ivp (RK45; BDF or Radau if stiff)', 'Almost every real model', '3.1, 6.10–6.11'],
    ],
  },
  {
    id: 'equilibria',
    title: 'Equilibria of 2D linear systems',
    intro: 'For x′ = Ax (or the Jacobian at a fixed point of a nonlinear system), the trace and determinant decide the picture.',
    head: ['Type', 'Eigenvalues', 'Trace / determinant', 'Stable?'],
    rows: [
      ['Saddle', 'Real, opposite signs', '{{\\det<0|det negative}}', 'No (one direction escapes)'],
      ['Node', 'Real, same sign', '{{\\det>0,\\ \\tau^2>4\\det|det positive, tau squared above 4 det}}', 'Yes if both negative ({{\\tau<0|tau negative}})'],
      ['Spiral', 'Complex, real part ≠ 0', '{{\\tau^2<4\\det,\\ \\tau\\ne0|tau squared below 4 det, tau non-zero}}', 'Yes if {{\\tau<0|tau negative}}'],
      ['Centre', 'Purely imaginary', '{{\\tau=0,\\ \\det>0|tau zero, det positive}}', 'Neutral (closed orbits); fragile for nonlinear systems'],
    ],
  },
  {
    id: 'pde-types',
    title: 'The three model PDEs',
    intro: 'The type of a second-order PDE decides how it behaves, what conditions it needs and how to compute it.',
    head: ['', 'Heat (parabolic)', 'Wave (hyperbolic)', 'Laplace (elliptic)'],
    rows: [
      ['Equation', '{{u_t=\\alpha u_{xx}|u t equals alpha u x x}}', '{{u_{tt}=c^2u_{xx}|u t t equals c squared u x x}}', '{{u_{xx}+u_{yy}=0|u x x plus u y y equals 0}}'],
      ['Describes', 'Diffusion, cooling', 'Vibrations, sound, light', 'Steady states, potentials'],
      ['Needs', 'Initial value + boundary conditions', 'Initial value and velocity + boundary conditions', 'Boundary conditions only'],
      ['Modes on [0, L]', 'Decay like {{e^{-\\alpha(n\\pi/L)^2t}|e to the minus alpha n pi over L squared t}}', 'Oscillate at {{\\omega_n=n\\pi c/L|omega n equals n pi c over L}}', 'Grow or fall like sinh away from an edge'],
      ['Behaviour', 'Smooths at once; infinite speed; irreversible', 'Finite speed c; sharp fronts persist; energy conserved', 'Smooth; mean value property; max on the boundary'],
      ['Explicit time step', '{{\\Delta t\\le h^2/(2\\alpha)|delta t at most h squared over 2 alpha}}: use implicit (Crank–Nicolson)', '{{\\Delta t\\le h/c|delta t at most h over c}}: explicit leapfrog is fine', 'No time: one large sparse solve (CG, multigrid)'],
      ['Topic', '3.7', '3.8', '3.9'],
    ],
  },
];
export default tables;
