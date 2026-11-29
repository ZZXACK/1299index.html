/* 阿里云百炼文生图 - 查询结果（Vercel Serverless Function） */
/* 模型：qwen-image-2.1-turbo，异步任务结果查询 */
/* 返回图片 base64，前端转成拼豆图纸 */
const TASK_URL = 'https://dashscope.aliyuncs.com/api/v1/tasks/';

// 从任务输出里提取图片地址，兼容新旧两种返回结构
function extractImageUrl(out) {
  // 新模型 qwen-image 系列：output.choices[].message.content[].image
  var choices = out.choices || [];
  for (var i = 0; i < choices.length; i++) {
    var content = (choices[i] && choices[i].message && choices[i].message.content) || [];
    for (var j = 0; j < content.length; j++) {
      if (content[j] && content[j].image) return content[j].image;
    }
  }
  // 旧模型 wanx 系列：output.results[].url
  var results = out.results || [];
  if (results[0] && results[0].url) return results[0].url;
  return null;
}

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
      const url = extractImageUrl(out);
      if (!url) return res.end(JSON.stringify({ status: 'failed', error: '无图片结果：' + JSON.stringify(out).slice(0, 300) }));
      // 后端代理下载图片，避免跨域问题
      const imgRes = await fetch(url);
      const buf = Buffer.from(await imgRes.arrayBuffer());
      const type = imgRes.headers.get('content-type') || 'image/png';
      res.end(JSON.stringify({ status: 'succeeded', image: 'data:' + type + ';base64,' + buf.toString('base64') }));
    } else if (status === 'FAILED' || status === 'CANCELLED' || status === 'UNKNOWN') {
      res.end(JSON.stringify({ status: 'failed', error: (out.message || out.error_code || '生成失败') }));
    } else {
      res.end(JSON.stringify({ status: 'pending' }));
    }
  } catch (e) {
    res.end(JSON.stringify({ status: 'failed', error: '查询异常：' + (e && e.message ? e.message : String(e)) }));
  }
};
