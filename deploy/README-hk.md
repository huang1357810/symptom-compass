# 香港轻量服务器部署（从买服务器到 HTTPS）

> 目标：让国内手机 4G、不开 VPN 也能打开站点。占位符：`<server-ip>`、`<your-domain>`、`<worker-host>`。
> 不在此文档写真实 IP、域名、密钥。

## 0. 前置

- 一台香港轻量服务器（1 核 1G 起，Ubuntu 22.04 或 openEuler 22.03）
- 一个域名，A 记录解析到 `<server-ip>`
- 本地能 `ssh` 登录服务器

## 1. 初始化服务器

```bash
ssh root@<server-ip>

# Ubuntu
apt update && apt install -y nginx rsync certbot python3-certbot-nginx

# openEuler / CentOS
# dnf install -y nginx rsync certbot python3-certbot-nginx

systemctl enable nginx && systemctl start nginx
mkdir -p /var/www/mingbian
```

安全组放行 80 / 443（香港服务器无需 ICP 备案）。

## 2. 安装 Nginx 配置

把 `deploy/nginx-hk.conf` 传到服务器并替换占位符：

```bash
scp deploy/nginx-hk.conf root@<server-ip>:/etc/nginx/conf.d/mingbian-hk.conf
ssh root@<server-ip>
sed -i 's/<your-domain>/你的域名/g; s/<worker-host>/你的worker域名/g' /etc/nginx/conf.d/mingbian-hk.conf
nginx -t && systemctl reload nginx
```

`/api/` 必须反代到 Worker 域名，否则对话自查、NLU、反馈都会降级为本地能力（页面仍能打开，但云端功能不可用）。

## 3. 上传静态文件

在仓库根目录（Linux/macOS/WSL）：

```bash
DEPLOY_HOST=root@<server-ip> DEPLOY_PATH=/var/www/mingbian ./deploy/deploy-hk.sh
```

若本地没有 rsync（Windows git-bash），改用 WSL，或手工：

```bash
scp -r site/* root@<server-ip>:/var/www/mingbian/
ssh root@<server-ip> "chown -R www-data:www-data /var/www/mingbian && nginx -t && systemctl reload nginx"
```

## 4. 申请 HTTPS

```bash
ssh root@<server-ip>
certbot --nginx -d <your-domain>
```

certbot 会自动改写 443 与证书。续期检查：

```bash
systemctl status certbot.timer
certbot renew --dry-run
```

## 5. 冒烟

```bash
./deploy/smoke-check.sh https://<your-domain>
```

四项（`/`、`/chronic.html`、`/sw.js`、`/api/health`）必须全部 OK 且 < 2s。

> `/api/health` 依赖交付修复任务 D 的接口；若尚未上线会返回 404，冒烟会失败——先上线 D 再验收。

## 6. 手机验收

手机 4G、不开 VPN、无痕模式：

- 首页 3 秒内出首屏
- 隐私页、慢病随访页可打开
- 对话自查能出结果（云端失败会回退本地，属正常）
- 添加到桌面后，已缓存页面可离线打开

## 7. 回滚

- 域名解析改回原地址（或学校目录）
- 静态文件是纯前端、无数据库，回滚无需迁移数据
- 参赛材料用短链跳转时只改跳转目标

## 8. 常见问题

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 502 | `/api/` 反代地址或协议错 | 确认 `<worker-host>` 可访问，`proxy_pass https://` |
| 证书失败 | 域名未解析或 80 未放行 | 先 `curl -I http://<your-domain>` 确认 |
| 页面旧 | 浏览器缓存 | `index.html` 与 `sw.js` 已设 no-cache，仍旧则清站点数据 |
| 国内仍打不开 | 节点被墙 | 换节点，见 `docs/hosting-options.md` 退路 |