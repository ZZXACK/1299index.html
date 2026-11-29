/* 本地开发服务器：静态托管 + API 代理 + 无密钥 mock 模式 */
/* 用法：node server.js  然后打开 http://localhost:3000 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const MOCK = process.env.MOCK === '1' || !process.env.DASHSCOPE_API_KEY;
const generate = require('./api/generate');
const result = require('./api/result');

function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise(function (resolve) {
    let s = '';
    req.on('data', function (c) { s += c; });
    req.on('end', function () { resolve(s); });
  });
}

// 用内置 1x1 像素 PNG 作为 mock 图（仅验证链路，不代表真实效果）
const MOCK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const server = http.createServer(async function (req, res) {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/api/generate') {
    if (MOCK) {
      let body = {};
      try { body = JSON.parse(await readBody(req)); } catch (e) {}
      if (!body.prompt) return sendJson(res, 400, { error: '缺少 prompt' });
      console.log('[MOCK] generate:', body.prompt.slice(0, 60));
      return sendJson(res, 200, { taskId: 'mock-task-1' });
    }
    req.body = await readBody(req);
    return generate(req, res);
  }

  if (url.pathname === '/api/result') {
    if (MOCK) {
      console.log('[MOCK] result:', url.searchParams.get('taskId'));
      return sendJson(res, 200, { status: 'succeeded', image: MOCK_PNG });
    }
    req.query = Object.fromEntries(url.searchParams);
    return result(req, res);
  }

  // 静态文件
  let file = url.pathname === '/' ? '/index.html' : url.pathname;
  const safe = path.normalize(file).replace(/^(\.\.[/\\])+/, '');
  const full = path.join(ROOT, safe);
  if (!full.startsWith(ROOT)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(full, function (err, data) {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(full).toLowerCase();
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, function () {
  console.log('拼豆工作台 AI 版已启动：http://localhost:' + PORT);
  console.log(MOCK ? '当前为 MOCK 模式（未配置密钥，接口返回假数据用于验证链路）' : '当前为真实 API 模式');
});
