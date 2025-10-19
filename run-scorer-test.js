try {
  require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'commonjs' } });
} catch (e) {
  console.error('ts-node not installed. Run: npm i -D ts-node typescript');
  process.exit(1);
}
require('./src/utils/__tests__/scorer-demo.test.ts');
