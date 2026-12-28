// node server.js: открывает схему на http://localhost:3000
const http = require('http'), fs = require('fs'), path = require('path');
const files = { '/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'], '/cube.js': ['cube.js', 'text/javascript'] };
const port = process.env.PORT || 3000;
http.createServer((req, res) => {
  const f = files[req.url.split('?')[0]];
  if (!f) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': f[1] + '; charset=utf-8' });
  fs.createReadStream(path.join(__dirname, 'public', f[0])).pipe(res);
}).listen(port, () => console.log('Схема: http://localhost:' + port));
