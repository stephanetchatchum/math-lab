import type { CompareTable } from '../types';

const tables: CompareTable[] = [
  {
    id: 'distributions',
    title: 'Which distribution?',
    intro: 'Pick the distribution from the mechanism that produces the data, then check it against a plot.',
    head: ['Distribution', 'Mechanism', 'Mean', 'Variance', 'Topic'],
    rows: [
      ['Binomial(n, p)', 'Successes in n independent trials', '{{np|n p}}', '{{np(1-p)|n p times 1 minus p}}', '4.3'],
      ['Poisson(λ)', 'Count of rare independent events', '{{\\lambda|lambda}}', '{{\\lambda|lambda}}', '4.3'],
      ['Uniform(a, b)', 'Every value in an interval equally likely', '{{\\tfrac{a+b}2|a plus b over 2}}', '{{\\tfrac{(b-a)^2}{12}|b minus a squared over 12}}', '4.3'],
      ['Exponential(λ)', 'Waiting time at a constant rate; memoryless', '{{1/\\lambda|1 over lambda}}', '{{1/\\lambda^2|1 over lambda squared}}', '4.3'],
      ['Normal(μ, σ²)', 'Sum of many small independent effects (CLT)', '{{\\mu|mu}}', '{{\\sigma^2|sigma squared}}', '4.3, 4.5'],
      ['Beta(a, b)', 'Uncertainty about a probability (prior or posterior)', '{{\\tfrac{a}{a+b}|a over a plus b}}', '{{\\tfrac{ab}{(a+b)^2(a+b+1)}|a b over a plus b squared times a plus b plus 1}}', '4.9'],
    ],
  },
  {
    id: 'inference',
    title: 'Ways to learn from data',
    intro: 'Confidence intervals, tests and Bayesian posteriors answer related but different questions.',
    head: ['Approach', 'Question it answers', 'Output', 'Watch out for'],
    rows: [
      ['Point estimate (MLE)', 'What single value fits the data best?', 'θ̂ with a standard error', 'Bias in small samples; no uncertainty without the SE (4.6).'],
      ['Confidence interval', 'Which values are consistent with the data?', 'An interval that covers θ in 95% of repeated samples', 'It is not P(θ in interval) = 0.95 (4.6).'],
      ['Hypothesis test', 'Would the data be surprising if there were no effect?', 'A p-value; reject if p < α', 'p ≠ P(H₀); multiple testing; significance ≠ importance (4.7).'],
      ['Regression', 'How does y depend on x?', 'Coefficients with standard errors, residuals', 'Overfitting; correlation ≠ causation (4.8).'],
      ['Bayesian posterior', 'What should I believe about θ now?', 'A full distribution and credible intervals', 'Prior choice must be stated; MCMC must converge (4.9).'],
    ],
  },
  {
    id: 'error-rules',
    title: 'Error propagation at a glance',
    intro: 'For independent inputs with small errors. For large errors or strong nonlinearity, use Monte Carlo (4.10).',
    head: ['Result', 'Uncertainty', 'Example'],
    rows: [
      ['{{x\\pm y|x plus or minus y}}', 'Absolute errors in quadrature: {{\\sqrt{\\sigma_x^2+\\sigma_y^2}|root of sigma x squared plus sigma y squared}}', '(3 mm, 4 mm) → 5 mm'],
      ['{{xy|x y}} or {{x/y|x over y}}', 'Relative errors in quadrature', '(2%, 3%) → 3.6%'],
      ['{{x^a|x to the a}}', 'Relative error times |a|', 'r² with r to 1% → 2%'],
      ['{{f(x_1,\\dots,x_n)|f of x 1 to x n}}', '{{\\sqrt{\\sum(\\partial f/\\partial x_i)^2\\sigma_i^2}|root of the sum of squared partials times sigma i squared}}', 'g = 4π²L/T² → 1.1%'],
      ['Average of n readings', '{{\\sigma/\\sqrt n|sigma over root n}} (random error only)', '25 readings → 5 times better'],
      ['Correlated inputs', '{{\\nabla f^{\\mathsf T}\\Sigma\\nabla f|grad f transpose Sigma grad f}}', 'A shared offset cancels in x − y'],
    ],
  },
];
export default tables;
