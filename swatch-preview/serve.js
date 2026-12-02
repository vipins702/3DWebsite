// Zero-dependency static server for dist/  ->  http://localhost:4300
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, 'dist');
const types = { '.html': 'text/html', '.svg': 'image/svg+xml', '.css': 'text/css', '.js': 'text/javascript' };
http.createServer((req, res) => {
  const f = path.join(root, req.url === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.statusCode = 404; return res.end('not found'); }
  res.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream');
  res.end(fs.readFileSync(f));
}).listen(process.env.PORT || 4300, () => console.log('preview on http://localhost:' + (process.env.PORT || 4300)));
