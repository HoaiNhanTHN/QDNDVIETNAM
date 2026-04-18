import { readFileSync, writeFileSync } from 'fs';
import { transformSync } from 'esbuild';

const code = readFileSync('src/modules/SoldierModule.jsx', 'utf8');
try {
  transformSync(code, { loader: 'jsx', jsx: 'automatic' });
  writeFileSync('syntax_result.txt', 'PASS: no syntax error\n');
} catch (e) {
  const err = e.errors?.[0];
  writeFileSync('syntax_result.txt', `FAIL: ${err?.text}\nLine: ${err?.location?.line}\nCol: ${err?.location?.column}\nLineText: ${err?.location?.lineText}\n`);
}
