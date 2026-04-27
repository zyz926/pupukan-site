# 微信配置：零基础操作指南

本站把 **公众号能力**（网页授权、JS-SDK、分享）和 **微信支付 API v3**（JSAPI 付款）配置在环境变量中。后台 **「微信生态自检」** 页面只做检查，不能在线填密钥；密钥请写在项目根目录的 `.env` 或 `.env.local`。

- 参考模板：根目录 [`.env.example`](../.env.example)
- 自检页面（需管理员登录）：`https://你的域名/admin/wechat`（开发环境示例：`http://localhost:3000/admin/wechat`）

---

## 一、先弄清三件事

1. **正式环境需要公网 HTTPS 域名**  
   支付回调 `WECHAT_NOTIFY_URL` 必须是 `https://` 开头。网页授权的站点根来自 `NEXTAUTH_URL`，OAuth 回调路径固定为 `/api/wechat/oauth/callback`。本地 `http://localhost:3000` 不能作为微信支付的合法回调域名；本地可继续用 `PAYMENT_PROVIDER=mock`，真实联调需 HTTPS 域名或内网穿透提供的 HTTPS 域名。

2. **密钥只放在服务器上的 `.env` / `.env.local`**  
   修改后需 **重启** `npm run dev` 或重新部署，再刷新后台自检页。

3. **自检入口**  
   管理员登录后打开：**站点地址 + `/admin/wechat`**。可使用「复制微信相关环境变量模板」和「测试公众平台连通」。

---

## 二、从「微信公众平台」获取并配置（服务号）

登录 [微信公众平台](https://mp.weixin.qq.com/)。本项目使用 `snsapi_userinfo` 拉取昵称与头像，一般需要 **已认证服务号**。

### 2.1 复制到 `.env` 的字段

| 环境变量 | 在微信哪里查看 |
|----------|----------------|
| `WECHAT_APP_ID` | **开发** → **基本配置** → 开发者ID（AppID） |
| `WECHAT_APP_SECRET` | **开发** → **基本配置** → AppSecret（生成后只显示一次，请妥善保存） |

AppID 需与微信支付绑定的公众号 **一致**（同一主体）。

### 2.2 在微信后台填写域名（只填域名，不要 `https://` 和路径）

1. **网页授权域名**  
   **设置与开发** → **公众号设置** → **功能设置** → **网页授权域名**  
   填写与 `NEXTAUTH_URL` **一致**的域名（例如 `shop.example.com`）。  
   实际回调 URL 为：`{NEXTAUTH_URL 去掉末尾斜杠}/api/wechat/oauth/callback`。

2. **JS 接口安全域名**（分享、wx.config 等）  
   **设置与开发** → **公众号设置** → **功能设置** → **JS接口安全域名**  
   填写用户访问前台页面的同一域名。

**自检（本节目标）：** 在 `/admin/wechat` 中「公众号」两项显示已配置，且「测试公众平台连通」成功。

---

## 三、从「微信支付商户平台」获取并配置

登录 [微信支付商户平台](https://pay.weixin.qq.com/)，完成进件并将 **JSAPI 支付** 等与上述 **同一 AppID** 绑定。

### 3.1 复制到 `.env` 的字段

| 环境变量 | 说明 |
|----------|------|
| `WECHAT_MCH_ID` | **账户中心** → **商户信息** → 商户号 |
| `WECHAT_API_V3_KEY` | **账户中心** → **API安全** → 设置 APIv3 密钥（**必须正好 32 位**） |
| `WECHAT_MCH_SERIAL_NO` | 申请商户 API 证书后，在 **API安全** 中查看 **证书序列号** |
| `WECHAT_PRIVATE_KEY_PEM` | 申请证书时得到的 **商户私钥**（如 `apiclient_key.pem`）。粘贴进 `.env` 时可用 `\n` 表示换行 |
| `WECHAT_NOTIFY_URL` | 自行填写，须为 **公网 HTTPS**，且与商户平台配置的回调 **完全一致**：  
  `https://你的域名/api/payment/wechat/notify` |

### 3.2 在商户平台填写支付回调

在 **产品中心** → **开发配置** → **支付配置**（或同类入口）中，将 **支付回调链接** 设为与 `WECHAT_NOTIFY_URL` **完全相同** 的 URL。

**自检（本节目标）：** `/admin/wechat` 中「微信支付 API v3」各项均为已配置，且 `WECHAT_NOTIFY_URL` 为 https。

---

## 四、在项目里填写并重启（操作步骤）

1. 复制 [`.env.example`](../.env.example) 为 `.env` 或 `.env.local`（若已有则直接编辑）。
2. 至少配置：
   - `NEXTAUTH_URL`：生产填 `https://你的域名`；本地开发可暂用 `http://localhost:3000`（真实 OAuth/支付需 HTTPS 域名）。
   - `AUTH_SECRET`：足够长的随机字符串（勿泄露）。
   - 第二节、第三节中的全部 `WECHAT_*` 变量。
3. **支付方式：**
   - 开发调试：`PAYMENT_PROVIDER="mock"`（模拟支付，不调用微信）。
   - 上线真实扣款：配齐 `WECHAT_*` 后设 `PAYMENT_PROVIDER="wechat"`。
4. 可选：本地调试 JSAPI 时填写 `WECHAT_JSAPI_OPENID_DEV`（仅开发环境）。
5. 保存文件 → **重启** Next.js 进程 → 打开 `/admin/wechat` 复查。

**自检（本节目标）：** 环境变量已保存且服务已重启，自检页刷新后状态更新。

---

## 五、分享卡片（微信内分享）

在 `.env` 中配置（需以 `NEXT_PUBLIC_` 开头，修改后需重启开发服务或重新构建）：

| 变量 | 说明 |
|------|------|
| `NEXT_PUBLIC_SITE_URL` | 站点根 URL |
| `NEXT_PUBLIC_WECHAT_SHARE_TITLE` | 分享标题 |
| `NEXT_PUBLIC_WECHAT_SHARE_DESC` | 分享描述 |
| `NEXT_PUBLIC_WECHAT_SHARE_IMG` | 分享缩略图，须为 **https 完整地址** |
| `NEXT_PUBLIC_WECHAT_SHARE_LINK` | 可选，自定义分享链接 |

---

## 六、推荐验收顺序

1. `/admin/wechat`：公众号 AppID、AppSecret 已配置 → 「测试公众平台连通」通过。
2. 同一页：微信支付 API v3 六项齐全（含 https 的 `WECHAT_NOTIFY_URL`）。
3. 在微信内用 **HTTPS 域名** 打开站点，测试授权登录/绑定与下单流程。
4. 将 `PAYMENT_PROVIDER` 设为 `wechat`，用 **小额** 做一次真实支付验证。

---

## 七、没有公网域名时

- 继续用 `PAYMENT_PROVIDER=mock` 在本地跑通下单与页面。
- 需要真实微信能力时：使用 **内网穿透** 等方案获得 **HTTPS 域名**，将该域名写入 `NEXTAUTH_URL` 与微信后台各域名配置，并将 `WECHAT_NOTIFY_URL` 设为 `https://该域名/api/payment/wechat/notify`。

---

## 附：退款回调

`WECHAT_REFUND_NOTIFY_URL` 在环境模板中预留；若业务需要退款结果回调，请与开发人员确认服务端路由是否已实现后再在商户平台配置。
