import coreWebVitals from 'eslint-config-next/core-web-vitals';

export default [
  ...coreWebVitals,
  { ignores: ['.next/**', 'next-env.d.ts'] },
];
