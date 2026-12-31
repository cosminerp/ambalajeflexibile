const fs = require('fs');
const s = fs.readFileSync(require('path').join(__dirname, '..', 'src', 'd1_config.js'), 'utf8');
const a = s.indexOf('const DEF = '), b = s.indexOf('const ANG = ');
const DEF = eval('(' + s.slice(a + 12, b).trim().replace(/;$/, '') + ')');
fs.writeFileSync(process.argv[2], JSON.stringify(DEF, null, 1));
console.log(Object.keys(DEF).join(','));
