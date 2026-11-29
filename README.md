# 拼豆图纸工作台 · AI 版

文字描述生成精细像素图 → 自动转拼豆图纸。支持标准 29×29 / 高清 58×58 / 进阶 78×78，含施工图、钉板拆分、材料清单、商家打板单、逐格精修。

## 安全说明

- **API 密钥不写在代码里**：后端只从环境变量 `DASHSCOPE_API_KEY` 读取
- **密钥不进 GitHub**：代码中没有真实密钥，仓库里也不会有
- **前端看不到密钥**：浏览器只调用自己的 `/api/generate` 和 `/api/result`，由后端代理转发

---

## 一、本地测试（无需密钥）

```bash
cd perler-studio-ai
node server.js
```

打开 http://localhost:3000 ，此时是 **MOCK 模式**，接口返回假数据，仅验证界面和链路，不会生成真实图片。

---

## 二、部署到 Vercel（正式使用）

### 第 1 步：准备 GitHub 仓库

1. 在 GitHub 新建仓库，例如 `perler-studio-ai`
2. 把本项目文件全部上传：`index.html`、`api/generate.js`、`api/result.js`、`server.js`、`README.md`
3. 提交（commit）

### 第 2 步：申请 API 密钥

1. 打开 **bailian.console.aliyun.com**（阿里云百炼），用淘宝/支付宝账号登录
2. 完成**实名认证**（支付宝刷脸，几分钟）
3. 控制台点「开通服务」，同意协议
4. 新用户有免费额度，可在「用量统计」查看
5. 左侧「API Key 管理」→「创建 API Key」→ 填备注名 → 创建
6. **立刻复制完整密钥**（关闭弹窗后无法再查看，只能重置）
7. 自己妥善保存，不要发给任何人，不要提交到 GitHub

### 第 3 步：导入 Vercel

1. 打开 **vercel.com**，用 GitHub 账号登录
2. 点 **Add New → Project**，导入刚才的 GitHub 仓库
3. Framework Preset 选 **Other**，其余保持默认，先不要点 Deploy

### 第 4 步：配置环境变量（关键）

在导入页面展开 **Environment Variables**，添加一条：

| 字段 | 值 |
|------|-----|
| Name | `DASHSCOPE_API_KEY` |
| Value | 你在百炼复制的密钥（sk- 开头） |

点 Add 保存。**这一步就是"提供密钥"的全部操作——只有你自己的 Vercel 项目能看到，我不会接触。**

### 第 5 步：部署

点 **Deploy**，等待 1-2 分钟。部署完成后会得到一个 `https://xxx.vercel.app` 的链接，打开即可使用。

### 第 6 步（可选）：限制密钥权限

在百炼控制台的 API Key 管理里，给这个密钥设置**权限限制**（只开放文生图模型）和 **IP 白名单**（如支持）。万一泄露可一键禁用/重置。

---

## 三、费用说明

- 阿里云百炼新用户有免费额度（图像生成若干张，90 天有效，以官网为准）
- 用完后按量计费，通义万相约 **0.04–0.20 元/张**
- 在「用量统计」可实时查看消耗

---

## 四、常见问题

**Q：为什么不能像之前那样传 GitHub Pages？**
A：GitHub Pages 只能托管静态文件，不能运行后端。API 密钥必须藏在后端，所以要用 Vercel 这类支持 Serverless 的平台。GitHub 仓库照常放源码备份。

**Q：生成的图转拼豆效果如何？**
A：像素艺术风格（纯色块、无渐变）转拼豆效果最好，29/58/78 格都能清晰辨认。写实照片转拼豆效果较差，建议用像素风提示词。

**Q：AI 生成要多久？**
A：通义万相 Turbo 约 15–30 秒。页面会显示进度。

**Q：想换其他模型？**
A：编辑 `api/generate.js` 里的 `model` 字段（如 `wanx2.1-t2i-plus` 更精细但更慢）。

---

## 文件结构

```
perler-studio-ai/
├── index.html          # 前端页面（单文件，CSS/JS 内联）
├── api/
│   ├── generate.js     # 提交文生图任务
│   └── result.js       # 查询结果并转 base64
├── server.js           # 本地开发服务器（含 MOCK 模式）
└── README.md           # 本文档
```
