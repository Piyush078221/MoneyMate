# MoneyMate – Personal Finance Management PWA

MoneyMate is a full-stack personal finance management application designed to help users manage their finances in one place. Users can track income and expenses, manage financial accounts, monitor balances, and analyze spending patterns through interactive visualizations.

Built with React, Node.js, Express, and PostgreSQL, MoneyMate features secure authentication, a responsive interface, and Progressive Web App (PWA) support for an app-like experience across supported devices.

## Features

- **User Authentication:** Secure user registration and login using JWT authentication and bcryptjs password hashing.
- **Dashboard:** View opening balances, current balances, total income, and total expenses through a centralized financial overview.
- **Account Management:** Create, update, deactivate, and reactivate financial accounts.
- **Transaction Management:** Add, edit, delete, search, sort, and filter income and expense transactions.
- **Category Management:** Manage income and expense categories.
- **Category Analytics:** Visualize category-wise expenses through an interactive donut chart.
- **Date-Based Filtering:** Analyze financial activity across different time periods.
- **Settings:** Manage profile information, appearance, preferences, and security settings.
- **Progressive Web App:** Install MoneyMate on supported devices with standalone display and service-worker update support.
- **Responsive Interface:** Designed to work across desktop and mobile screen sizes.
- **Performance Optimization:** Uses React lazy loading and Suspense for page-level code splitting.

## Technology Stack

### Frontend
- React
- Vite
- Tailwind CSS
- React Router
- Axios
- Framer Motion
- Lucide React
- vite-plugin-pwa

### Backend
- Node.js
- Express.js
- Prisma ORM
- PostgreSQL (Neon)
- JWT (JSON Web Tokens)
- bcryptjs
- Zod

## Project Structure

```text
MoneyMate/
├── backend/
│   ├── constants/
│   │   └── defaultCategories.js
│   ├── controllers/
│   │   ├── analytics.controller.js
│   │   └── transaction.controller.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── 20261103090621_init/
│   │   │   └── 20261130175412_add_user_preferences/
│   │   └── schema.prisma
│   ├── routes/
│   │   ├── accountRoutes.js
│   │   ├── analyticsRoutes.js
│   │   ├── authRoutes.js
│   │   ├── categoryRoutes.js
│   │   └── transactionRoutes.js
│   ├── scripts/
│   │   └── seedDefaultCategories.js
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── prisma.config.ts
│   ├── prismaClient.js
│   ├── server.js
│   └── test-db.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
├── screenshots/
│   ├── dashboard.png
│   ├── transactions.png
│   ├── accounts.png
│   ├── category-analytics.png
│   ├── categories.png
│   └── settings.png
└── README.md
```

The generated Prisma Client and installed dependencies are created locally and are not included in the repository.

## Getting Started

Follow these instructions to run MoneyMate locally.

### Prerequisites

- Node.js and npm
- PostgreSQL database (Neon can be used)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Piyush078221/MoneyMate.git
cd MoneyMate
```

### 2. Configure the Backend

Navigate to the backend directory and install dependencies:

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` directory using `.env.example` as a template:

```env
PORT=5000
CLIENT_URL=http://localhost:5173

DATABASE_URL="your-postgresql-connection-string"
DIRECT_URL="your-direct-postgresql-connection-string"

JWT_SECRET=your_long_random_secret
```

Configure the environment variables:

- `PORT`: Port on which the backend server runs.
- `CLIENT_URL`: Frontend URL allowed by the backend.
- `DATABASE_URL`: PostgreSQL connection string used by the application.
- `DIRECT_URL`: Direct PostgreSQL connection string used by Prisma for database migrations.
- `JWT_SECRET`: A strong, private random secret used for signing authentication tokens.

**Important:** Replace the placeholder values with your own database credentials and a secure JWT secret. Never commit actual environment files or credentials.

Generate the Prisma Client:

```bash
npm run build
```

This command runs Prisma Client generation using the project's Prisma configuration.

Apply the database migrations:

```bash
npx prisma migrate deploy
```

Start the backend development server:

```bash
npm run dev
```

The backend will run at:

`http://localhost:5000`

Available health-check endpoints:

- `GET /api/health`
- `GET /api/health/db`

### 3. Configure the Frontend

Open a second terminal from the project root and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env` file in the `frontend` directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

The frontend will run at:

`http://localhost:5173`

### 4. Production Build

From the frontend directory, run:

```bash
npm run build
```

The optimized production build is generated in:

`frontend/dist`

## Screenshots

### Dashboard

![MoneyMate Dashboard](screenshots/dashboard.png)

### Transactions

![MoneyMate Transactions](screenshots/transactions.png)

### Accounts

![MoneyMate Accounts](screenshots/accounts.png)

### Category Analytics

![MoneyMate Category Analytics](screenshots/category-analytics.png)

### Categories

![MoneyMate Categories](screenshots/categories.png)

### Settings

![MoneyMate Settings](screenshots/settings.png)

## Repository

[View MoneyMate on GitHub](https://github.com/Piyush078221/MoneyMate)

## Author

**Piyush Choudhari**

- GitHub: [Piyush078221](https://github.com/Piyush078221)

---

MoneyMate was developed as a full-stack portfolio project to demonstrate practical skills in frontend development, REST API design, authentication, database integration, financial data management, responsive UI development, and Progressive Web App implementation.