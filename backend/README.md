# Betting App — Backend

Node.js + TypeScript Express API.

## Structure

```
backend/
├── src/
│   ├── config/                 # Env & database config
│   ├── modules/                # Feature modules (empty for now)
│   │   ├── auth/
│   │   ├── users/
│   │   └── bets/
│   ├── routes/                 # API route aggregator
│   ├── shared/
│   │   ├── constants/          # HTTP status, enums
│   │   ├── errors/             # AppError
│   │   ├── middlewares/        # errorHandler, notFoundHandler
│   │   ├── responses/          # Global sendSuccess / sendError
│   │   └── utils/              # logger, asyncHandler
│   ├── app.ts
│   └── server.ts
├── tests/
├── scripts/
├── package.json
└── tsconfig.json
```

## Response format

**Success**
```json
{
  "success": true,
  "message": "Success",
  "data": {}
}
```

**Error**
```json
{
  "success": false,
  "message": "Error message",
  "details": {}
}
```

## Getting started

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Health check: `GET http://localhost:3000/health`
