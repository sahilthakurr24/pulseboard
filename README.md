# Pulseboard

A modern, real-time web application built with TypeScript, React, and Express. Pulseboard provides a responsive interface with real-time updates powered by Socket.io, combining a robust backend with a sleek frontend experience.

## 🚀 Features

- **Real-time Communication**: Socket.io integration for live updates
- **Modern UI**: Built with React, Tailwind CSS, and Radix UI components
- **Type-Safe**: Full TypeScript implementation across frontend and backend
- **Authentication**: Clerk integration for secure user authentication
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Responsive Design**: Mobile-friendly interface using Tailwind CSS
- **Development Tools**: Hot-reload development experience with optimized build process

## 📋 Tech Stack

### Frontend
- **Framework**: React 19.2.6
- **Routing**: TanStack React Router
- **Styling**: Tailwind CSS 4.3.0 + Radix UI
- **HTTP Client**: Axios
- **Real-time**: Socket.io Client
- **Build Tool**: Vite
- **Auth**: Clerk
- **UI Icons**: Lucide React

### Backend
- **Runtime**: Node.js
- **Framework**: Express 5.2.1
- **Database**: PostgreSQL with Drizzle ORM
- **Real-time**: Socket.io
- **Authentication**: Clerk Express
- **Validation**: Zod
- **Type Checking**: TypeScript

## 📁 Project Structure

```
pulseboard/
├── frontend/          # React application
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
├── backend/           # Express server
│   ├── src/
│   ├── package.json
│   └── drizzle.config.ts
└── README.md
```

## 🛠️ Getting Started

### Prerequisites
- Node.js (v18+)
- pnpm (v10.33.2+)
- PostgreSQL database

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/sahilthakurr24/pulseboard.git
   cd pulseboard
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

### Backend Setup

1. Navigate to the backend directory
   ```bash
   cd backend
   ```

2. Create a `.env` file with required environment variables:
   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/pulseboard
   CLERK_SECRET_KEY=your_clerk_secret_key
   PORT=3001
   ```

3. Set up the database
   ```bash
   pnpm db:push
   ```

4. Start the development server
   ```bash
   pnpm dev
   ```

### Frontend Setup

1. Navigate to the frontend directory
   ```bash
   cd ../frontend
   ```

2. Create a `.env` file with required environment variables:
   ```env
   VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
   VITE_API_URL=http://localhost:3001
   ```

3. Start the development server
   ```bash
   pnpm dev
   ```

## 📜 Available Scripts

### Backend Commands
- `pnpm dev` - Start development server with hot reload
- `pnpm build` - Compile TypeScript to JavaScript
- `pnpm start` - Start production server
- `pnpm db:generate` - Generate database migrations
- `pnpm db:migrate` - Run database migrations
- `pnpm db:push` - Push schema changes to database
- `pnpm db:studio` - Open Drizzle Studio for database management

### Frontend Commands
- `pnpm dev` - Start Vite development server
- `pnpm build` - Build for production
- `pnpm lint` - Run ESLint
- `pnpm preview` - Preview production build

## 🔐 Authentication

This project uses **Clerk** for authentication. Configure your Clerk application keys in the environment variables:

- **Backend**: `CLERK_SECRET_KEY`
- **Frontend**: `VITE_CLERK_PUBLISHABLE_KEY`

Visit [Clerk Documentation](https://clerk.com/docs) for setup instructions.

## 🗄️ Database

Drizzle ORM is used for type-safe database operations with PostgreSQL. Schema migrations are managed through drizzle-kit.

**Useful commands:**
- Generate migrations after schema changes: `pnpm db:generate`
- Apply pending migrations: `pnpm db:migrate`
- Sync schema with database: `pnpm db:push`

## 🌐 Real-time Updates

Socket.io is integrated for real-time communication between client and server. The connection is established automatically when the frontend connects to the backend.

## 📦 Deployment

### Backend Deployment
1. Build the project: `pnpm build`
2. Set production environment variables
3. Start with: `pnpm start`

### Frontend Deployment
1. Build the project: `pnpm build`
2. Deploy the `dist/` folder to your hosting provider (Vercel, Netlify, etc.)

## 📝 License

ISC

## 👤 Author

**Sahil Thakur**

## 🤝 Contributing

Contributions are welcome! Feel free to open issues and submit pull requests.

## 📞 Support

For questions or issues, please create an issue on the [GitHub repository](https://github.com/sahilthakurr24/pulseboard/issues).

---

**Happy coding!** 🎉
