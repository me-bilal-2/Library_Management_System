const http = require('http');
http.get('http://localhost:3000/api/reports/members', res => {
  let data = ''; res.on('data', c => data += c); res.on('end', () => { console.log('STATUS', res.statusCode); console.log('BODY', data); });
}).on('error', e => console.error(e));
