/* 极简 lint：零第三方依赖，用 node --check 做语法检查。
 * 足够 CI 使用；如需更严格可替换为 eslint。
 */
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const files = [];
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (name === 'data' && dir.endsWith('server')) continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p);
    else if (name.endsWith('.js')) files.push(p);
  }
}
walk(__dirname + '/..');
let failed = 0;
for (const f of files) {
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
    console.log('  ok  ' + path.relative(path.join(__dirname, '..'), f));
  } catch (e) {
    failed++;
    console.error(' FAIL  ' + path.relative(path.join(__dirname, '..'), f));
    console.error(String(e.stderr || e));
  }
}
if (failed) {
  console.error(`\n${failed} 个文件语法检查失败`);
  process.exit(1);
}
console.log(`\n语法检查通过：${files.length} 个文件`);
