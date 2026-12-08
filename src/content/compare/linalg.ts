import type { CompareTable } from '../types';

const tables: CompareTable[] = [
  {
    id: 'factorisations',
    title: 'Which factorisation?',
    intro: 'Most linear-algebra computations start by factoring the matrix once. Pick the cheapest one that fits the matrix and the question.',
    head: ['Factorisation', 'Works for', 'Cost (n × n)', 'Use it for'],
    rows: [
      ['**LU** with pivoting, {{PA=LU|P A equals L U}}', 'Any square, invertible matrix', '{{\\tfrac23n^3|two thirds n cubed}}', 'Solving Ax = b, many right-hand sides, determinants (2.3, 2.4).'],
      ['**Cholesky**, {{A=LL^{\\mathsf T}|A equals L L transpose}}', 'Symmetric positive definite', '{{\\tfrac13n^3|one third n cubed}}', 'Energy and covariance matrices; testing positive definiteness (2.8).'],
      ['**QR**, {{A=QR|A equals Q R}}', 'Any shape', '{{\\approx2mn^2|about 2 m n squared}}', 'Least squares, orthonormal bases, eigenvalue algorithms (2.6).'],
      ['**Eigendecomposition**, {{A=V\\Lambda V^{-1}|A equals V Lambda V inverse}}', 'Square, diagonalisable', '{{\\approx10n^3|about 10 n cubed}}', 'Powers, dynamics, stability, vibration modes (2.7). Symmetric: use eigh.'],
      ['**SVD**, {{A=U\\Sigma V^{\\mathsf T}|A equals U Sigma V transpose}}', 'Any matrix', '{{\\approx mn^2|about m n squared}}, larger constant', 'Rank, condition number, low-rank approximation, PCA, pseudoinverse (2.9).'],
    ],
  },
  {
    id: 'solve-which',
    title: 'Solving Ax = b: which tool?',
    intro: 'The right solver depends on the size and structure of A, not just on the equation.',
    head: ['Situation', 'Tool', 'Why'],
    rows: [
      ['Small or medium dense, square', 'np.linalg.solve (LU with pivoting)', 'Backward stable; error about κ times 10⁻¹⁶.'],
      ['Symmetric positive definite', 'Cholesky (scipy.linalg.cho_factor / cho_solve)', 'Half the work, no pivoting needed.'],
      ['More equations than unknowns', 'np.linalg.lstsq or QR', 'Least squares without squaring the condition number.'],
      ['Tridiagonal or banded', 'Thomas algorithm, scipy.linalg.solve_banded', 'O(n) instead of O(n³).'],
      ['Large and sparse', 'scipy.sparse.linalg.spsolve, or CG / GMRES (6.8)', 'Work and memory scale with the number of non-zeros.'],
      ['Nearly singular (huge κ)', 'Reformulate, or regularise (truncated SVD)', 'No solver can recover digits the problem does not determine.'],
      ['Never', 'np.linalg.inv(A) @ b', 'Slower, less accurate, and destroys sparsity.'],
    ],
  },
  {
    id: 'matrix-kinds',
    title: 'Special matrices at a glance',
    intro: 'Recognising the kind of matrix tells you its eigenvalues, its determinant and the fastest way to compute with it.',
    head: ['Kind', 'Defining property', 'Eigenvalues', 'Why it helps'],
    rows: [
      ['Diagonal / triangular', 'Zeros off (or below) the diagonal', 'The diagonal entries', 'Solve by substitution in n² (or n) work.'],
      ['Orthogonal', '{{Q^{\\mathsf T}Q=I|Q transpose Q equals I}}', 'Size 1 (on the unit circle)', 'Preserves lengths; κ = 1; inverse is the transpose.'],
      ['Symmetric', '{{A=A^{\\mathsf T}|A equals A transpose}}', 'Real, with orthonormal eigenvectors', 'Spectral theorem; use eigh.'],
      ['Positive definite', 'xᵀAx > 0 for x ≠ 0', 'All positive', 'Cholesky; a bowl-shaped energy; CG converges.'],
      ['Projection', '{{P^2=P|P squared equals P}}', '0 and 1', 'Splits vectors into kept and discarded parts.'],
      ['Markov', 'Non-negative, columns sum to 1', '1 is the largest', 'The eigenvector for 1 is the long-run steady state.'],
    ],
  },
];
export default tables;
