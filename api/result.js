/* 阿里云百炼文生图 - 查询结果（Vercel Serverless Function） */
/* 返回图片 base64，前端转成拼豆图纸 */
const TASK_URL = 'https://dashscope.aliyuncs.com/api/v1/tasks/';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const taskId = (req.query && req.query.taskId) || '';
  if (!taskId) { res.statusCode = 400; return res.end(JSON.stringify({ error: '缺少 taskId' })); }

  const key = process.env.DASHSCOPE_API_KEY;
  if (!key) { res.statusCode = 500; return res.end(JSON.stringify({ error: '服务端未配置 DASHSCOPE_API_KEY' })); }

  try {
    const r = await fetch(TASK_URL + encodeURIComponent(taskId), {
      headers: { 'Authorization': 'Bearer ' + key }
    });
    const data = await r.json();
    if (!r.ok) {
      res.statusCode = r.status;
      return res.end(JSON.stringify({ status: 'failed', error: (data && data.message) || '查询失败' }));
    }
    const out = data && data.output || {};
    const status = out.task_status;

    if (status === 'SUCCEEDED') {
      const url = out.results && out.results[0] && out.results[0].url;
      if (!url) return res.end(JSON.stringify({ status: 'failed', error: '无图片结果' }));
      // 后端代理下载图片，避免跨域问题
      const imgRes = await fetch(url);
      const buf = Buffer.from(await imgRes.arrayBuffer());
      const type = imgRes.headers.get('content-type') || 'image/png';
      res.end(JSON.stringify({ status: 'succeeded', image: 'data:' + type + ';base64,' + buf.toString('base64') }));
    } else if (status === 'FAILED' || status === 'CANCELLED') {
      res.end(JSON.stringify({ status: 'failed', error: (out.message || out.error_code || '生成失败') }));
    } else {
      res.end(JSON.stringify({ status: 'pending' }));
    }
  } catch (e) {
    res.end(JSON.stringify({ status: 'failed', error: '查询异常：' + (e && e.message ? e.message : String(e)) }));
  }
};
