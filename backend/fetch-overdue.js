const http = require('http');
http.get('http://localhost:3000/api/reports/overdue', res => {
  let data = ''; res.on('data', c => data += c); res.on('end', () => { console.log('OVERDUE', res.statusCode); console.log(data); });
}).on('error', e => console.error(e));
