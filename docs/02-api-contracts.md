# API Contracts

> **المسؤول:** Mohamed Barakat
> **القاعدة:** أي Endpoint جديد أو تغيير يُوثّق هنا أولاً قبل الكود.

## Convention
- Base URL: `https://api.platform.com/v1`
- Auth: `Authorization: Bearer <jwt>`
- Tenancy: `X-Store-Subdomain: store1` (أو من subdomain)
- Response: `{ success, data, error, meta }`
- Errors: `{ success: false, error: { code, message, details } }`

## Auth
### POST /auth/register
### POST /auth/login
### POST /auth/refresh
### POST /auth/logout
### POST /auth/forgot-password
### POST /auth/reset-password

## Stores
### GET /stores
### POST /stores
### GET /stores/:id
### PATCH /stores/:id
### DELETE /stores/:id
### GET /stores/check-subdomain?subdomain=xxx

## Store Staff
### GET /stores/:storeId/staff
### POST /stores/:storeId/staff/invite
### PATCH /stores/:storeId/staff/:userId
### DELETE /stores/:storeId/staff/:userId

## Products
### GET /stores/:storeId/products
### POST /stores/:storeId/products
### GET /stores/:storeId/products/:id
### PATCH /stores/:storeId/products/:id
### DELETE /stores/:storeId/products/:id

## Categories
### GET /stores/:storeId/categories
### POST /stores/:storeId/categories
### PATCH /stores/:storeId/categories/:id
### DELETE /stores/:storeId/categories/:id

## Orders
### GET /stores/:storeId/orders
### GET /stores/:storeId/orders/:id
### PATCH /stores/:storeId/orders/:id/status

## Themes
### GET /themes
### GET /stores/:storeId/theme
### PATCH /stores/:storeId/theme

## Wallet
### GET /stores/:storeId/wallet
### POST /stores/:storeId/wallet/topup-requests
### GET /stores/:storeId/wallet/topup-requests
### GET /stores/:storeId/wallet/transactions

## Payment Gateways
### GET /stores/:storeId/payment-gateways
### POST /stores/:storeId/payment-gateways
### PATCH /stores/:storeId/payment-gateways/:id
### DELETE /stores/:storeId/payment-gateways/:id

## Admin
### GET /admin/merchants
### PATCH /admin/merchants/:id
### GET /admin/stores
### GET /admin/wallet/topup-requests
### PATCH /admin/wallet/topup-requests/:id
### GET /admin/audit-logs
### GET /admin/pricing
### PATCH /admin/pricing

## Storefront (Public)
### GET /storefront/:subdomain/products
### GET /storefront/:subdomain/products/:slug
### POST /storefront/:subdomain/orders
### GET /storefront/:subdomain/orders/:id (auth customer)

## Geo
### GET /geo/countries
### GET /geo/countries/:id/governorates
### GET /geo/governorates/:id/cities

## i18n
### GET /i18n/:locale
### GET /stores/:storeId/i18n/:locale

## Rate Limits
- Auth: 10 req/min
- API: 100 req/min per user
- Storefront: 300 req/min per store

## Webhooks
### POST /webhooks/payment/:provider
### POST /webhooks/shipping/:provider

(كل Endpoint يُفصّل لاحقاً: method, path, params, body, response, errors, permissions)