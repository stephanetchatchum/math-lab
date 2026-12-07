import type { CompareTable } from '../types';

const tables: CompareTable[] = [
  {
    id: 'derivative-how',
    title: 'Three ways to get a derivative',
    intro: 'Same mathematical object, three very different computations. Pick by what you have: a formula, only function values, or a program.',
    head: ['Method', 'You need', 'Accuracy', 'Cost', 'Use it when'],
    rows: [
      [
        '**Symbolic** (by hand, sympy)',
        'A formula for {{f|f}}',
        'Exact',
        'Expressions can blow up in size',
        'You want a formula to reason with: find where {{f\'(x)=0|f prime of x equals zero}}, check units, simplify.',
      ],
      [
        '**Finite differences**',
        'Only values {{f(x)|f of x}}',
        'Forward {{O(h)|order h}}, central {{O(h^2)|order h squared}}; limited by rounding',
        '1–2 extra evaluations per derivative',
        'You have a black-box function or measured data. Choose {{h|h}} carefully.',
      ],
      [
        '**Automatic differentiation**',
        'The program that computes {{f|f}}',
        'Exact up to rounding',
        'A small constant times the cost of {{f|f}}',
        'Gradients of big simulations and machine-learning models (JAX, PyTorch). Covered in Numerical methods.',
      ],
    ],
  },
  {
    id: 'fd-which',
    title: 'Which finite difference?',
    intro: 'All three approximate {{f\'(x)|f prime of x}}. They differ in error order and in which values they need.',
    head: ['Formula', 'Error', 'Best step in double precision', 'Typical best error'],
    rows: [
      ['Forward {{\\frac{f(x+h)-f(x)}{h}|f of x plus h minus f of x, over h}}', '{{O(h)|order h}}', 'about {{10^{-8}|ten to the minus eight}}', 'about {{10^{-8}|ten to the minus eight}}'],
      ['Backward {{\\frac{f(x)-f(x-h)}{h}|f of x minus f of x minus h, over h}}', '{{O(h)|order h}}', 'about {{10^{-8}|ten to the minus eight}}', 'about {{10^{-8}|ten to the minus eight}}'],
      ['Central {{\\frac{f(x+h)-f(x-h)}{2h}|f of x plus h minus f of x minus h, over 2 h}}', '{{O(h^2)|order h squared}}', 'about {{10^{-5}|ten to the minus five}}', 'about {{10^{-10}|ten to the minus ten}} to {{10^{-11}|ten to the minus eleven}}'],
    ],
  },
  {
    id: 'integrate-how',
    title: 'How to compute an integral',
    intro: 'Most integrals in practice are computed numerically. Pick by what you know about the integrand and how many dimensions there are.',
    head: ['Method', 'Error as points grow', 'Needs', 'Use it when'],
    rows: [
      ['**Antiderivative** (by hand, sympy)', 'Exact', 'A closed form, which often does not exist', 'You want a formula: to see how the answer depends on parameters, or to check a code.'],
      ['**Trapezoid / midpoint**', '{{O(h^2)|order h squared}}', 'Values on a grid, or sampled data', 'Data from a sensor or simulation; periodic functions over a full period (then very accurate).'],
      ['**Simpson**', '{{O(h^4)|order h to the fourth}}', 'Smooth f on an even number of strips', 'Smooth integrands where you choose the points.'],
      ['**Adaptive quadrature** (scipy quad)', 'Error estimate supplied', 'A function you can evaluate anywhere', 'The default for 1D integrals, including infinite limits and mild singularities.'],
      ['**Monte Carlo**', '{{O(1/\\sqrt N)|order 1 over root N}}, any dimension', 'Random samples of the region', 'Many dimensions (more than about 4), or awkward regions.'],
    ],
  },
  {
    id: 'optimise-how',
    title: 'Which optimisation method?',
    intro: 'All of these look for a point where the gradient vanishes. They differ in what they need and how fast they converge.',
    head: ['Method', 'Needs', 'Convergence', 'Use it when'],
    rows: [
      ['**Closed form** (set ∇f = 0 and solve)', 'Formulas for the derivatives', 'Exact', 'Small textbook problems; checking numerical results.'],
      ['**Golden section / bisection**', 'Only values; one variable; a bracket', 'Linear, guaranteed', 'One variable, noisy or non-smooth f.'],
      ['**Gradient descent**', '∇f', 'Linear; slow when curvatures differ widely', 'Huge numbers of variables (machine learning), with tuned step sizes.'],
      ['**Newton**', '∇f and the Hessian', 'Quadratic near the minimum', 'Few variables, second derivatives available, a good start.'],
      ['**Quasi-Newton** (BFGS, scipy minimize)', '∇f (or finite differences)', 'Superlinear', 'The default for smooth problems with up to thousands of variables.'],
    ],
  },
  {
    id: 'theorems',
    title: 'The fundamental theorems, side by side',
    intro: 'Each says: integrating a derivative over the inside equals evaluating the original on the boundary.',
    head: ['Theorem', 'Inside', 'Boundary'],
    rows: [
      ['Fundamental Theorem (1.5)', "{{\\int_a^bF'(x)\\,dx|the integral of F prime from a to b}}", '{{F(b)-F(a)|F of b minus F of a}}'],
      ['Gradient theorem (1.11)', '{{\\int_C\\nabla\\varphi\\cdot d\\mathbf r|the line integral of grad phi}}', '{{\\varphi(\\mathbf b)-\\varphi(\\mathbf a)|phi at the end minus phi at the start}}'],
      ['Green (1.11)', '{{\\iint_D(Q_x-P_y)\\,dA|the integral of the curl over D}}', '{{\\oint_{\\partial D}\\mathbf F\\cdot d\\mathbf r|the circulation round the boundary}}'],
      ['Divergence theorem (1.11)', '{{\\iiint_E\\nabla\\cdot\\mathbf F\\,dV|the integral of the divergence over E}}', '{{\\iint_{\\partial E}\\mathbf F\\cdot\\mathbf n\\,dS|the outward flux}}'],
      ['Stokes (1.11)', '{{\\iint_S(\\nabla\\times\\mathbf F)\\cdot\\mathbf n\\,dS|the flux of the curl through S}}', '{{\\oint_{\\partial S}\\mathbf F\\cdot d\\mathbf r|the circulation round the edge}}'],
    ],
  },
];
export default tables;
