/* 阿里云百炼文生图 - 任务提交（Vercel Serverless Function） */
/* 模型：qwen-image-2.1-turbo（新用户有10张免费额度，90天有效） */
/* 密钥只从环境变量读取，绝不写入代码或前端 */
const SUBMIT_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/image-generation/generation';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(JSON.stringify({ error: '仅支持 POST' })); }

  const key = process.env.DASHSCOPE_API_KEY;
  if (!key) {
    res.statusCode = 500;
    return res.end(JSON.stringify({ error: '服务端未配置 DASHSCOPE_API_KEY，请在部署平台的环境变量中添加' }));
  }

  let body = {};
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); } catch (e) {}
  const prompt = String(body.prompt || '').trim();
  if (!prompt) { res.statusCode = 400; return res.end(JSON.stringify({ error: '缺少 prompt' })); }
  if (prompt.length > 2000) { res.statusCode = 400; return res.end(JSON.stringify({ error: '描述过长' })); }

  // 推荐像素风提示词后缀，提升拼豆转换效果
  const styleHint = '8-bit像素艺术风格，规整像素块，纯色块无渐变，纯色背景，主体居中放大，色彩对比鲜明，可爱卡通，复古电子游戏精灵图质感';
  const finalPrompt = body.raw ? prompt : (prompt + '，' + styleHint);

  try {
    const r = await fetch(SUBMIT_URL, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + key,
        'Content-Type': 'application/json',
        'X-DashScope-Async': 'enable'
      },
      body: JSON.stringify({
        model: 'qwen-image-2.1-turbo',
        input: {
          messages: [
            { role: 'user', content: [ { text: finalPrompt } ] }
          ]
        },
        parameters: {
          size: '1024*1024',
          n: 1,
          prompt_extend: true,
          watermark: false
        }
      })
    });
    const data = await r.json();
    if (!r.ok) {
      res.statusCode = r.status;
      return res.end(JSON.stringify({ error: (data && (data.message || data.error)) || '提交失败' }));
    }
    const taskId = data && data.output && data.output.task_id;
    if (!taskId) {
      res.statusCode = 502;
      return res.end(JSON.stringify({ error: '未拿到任务 ID：' + JSON.stringify(data).slice(0, 300) }));
    }
    res.end(JSON.stringify({ taskId: taskId }));
  } catch (e) {
    res.statusCode = 502;
    res.end(JSON.stringify({ error: '请求失败：' + (e && e.message ? e.message : String(e)) }));
  }
};
