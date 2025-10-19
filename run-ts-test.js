// Programmatically register ts-node then require the TS test
try {
  require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'commonjs' } });
} catch (e) {
  console.error('ts-node is not installed. Install with: npm i -D ts-node typescript');
  process.exit(1);
}

require('./src/utils/__tests__/solver-demo.test.ts');
