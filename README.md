# cn-seller

B 端商家后台（Vue 3 + Vite）。充值、订单查询、密钥管理；集包不在本系统开放，由 ERP 处理。

## 本地启动

```bash
cd cn-seller
cp .env.example .env
npm install
npm run dev
```

默认 `http://localhost:5176`，接口前缀 `/api/merchant-portal/v1`。

## 功能

- 中英文切换
- 余额充值：面额 500 / 1000 / 5000 元，或自定义（最低 100 元）；微信扫码 / 支付宝
- 订单、集运单只读查询
- 密钥重置：邮箱验证码
