# AI-Enabled Diabetes & BP Monitoring and Recommendation System

A complete full-stack web application for monitoring diabetes and blood pressure readings with AI-powered recommendations.

## 🚀 Features

- **User Authentication**: Secure registration and login with JWT tokens
- **Health Data Tracking**: Record and monitor blood sugar and blood pressure readings
- **Interactive Charts**: Visualize health trends using Chart.js
- **AI Recommendations**: Rule-based AI system that provides personalized health recommendations
- **Responsive Design**: Modern, mobile-friendly UI

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
- **MySQL** (v5.7 or higher) - [Download](https://dev.mysql.com/downloads/)
- **npm** (comes with Node.js)

## 🗄️ Database Setup

1. **Start MySQL Server**
   - Make sure your MySQL server is running

2. **Create the Database**
   ```bash
   mysql -u root -p < database.sql
   ```
   Or manually:
   - Open MySQL command line or MySQL Workbench
   - Run the SQL script: `database.sql`

3. **Verify Database Creation**
   ```sql
   USE diabetes_bp_monitoring;
   SHOW TABLES;
   ```
   You should see: `users`, `patients`, `readings`, `recommendations`

## ⚙️ Backend Setup

1. **Navigate to Backend Directory**
   ```bash
   cd backend
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   - Copy `.env.example` to `.env`:
     ```bash
     copy .env.example .env
     ```
   - Edit `.env` and update the following values:
     ```
     DB_HOST=localhost
     DB_USER=root
     DB_PASS=your_mysql_password
     DB_NAME=diabetes_bp_monitoring
     JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
     PORT=3000
     ```

4. **Start the Backend Server**
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

   The server will start on `http://localhost:3000`

## 🎨 Frontend Setup

The frontend is a static HTML/CSS/JavaScript application. You can serve it in several ways:

### Option 1: Using a Simple HTTP Server (Recommended)

1. **Install a simple HTTP server globally** (if not already installed):
   ```bash
   npm install -g http-server
   ```

2. **Navigate to Frontend Directory**
   ```bash
   cd frontend
   ```

3. **Start the Server**
   ```bash
   http-server -p 8080
   ```

4. **Open in Browser**
   - Navigate to `http://localhost:8080/login.html`

### Option 2: Using Python (if installed)

```bash
cd frontend
python -m http.server 8080
```

### Option 3: Using Node.js http-server (local)

```bash
cd frontend
npx http-server -p 8080
```

### Option 4: Using VS Code Live Server Extension

- Install the "Live Server" extension in VS Code
- Right-click on `login.html` and select "Open with Live Server"

## 📁 Project Structure

```
project-2/
│
├── database.sql                 # Database schema
├── README.md                    # This file
│
├── backend/
│   ├── server.js               # Main Express server
│   ├── db.js                   # MySQL connection pool
│   ├── authMiddleware.js       # JWT authentication middleware
│   ├── aiService.js            # AI recommendation service
│   ├── package.json            # Backend dependencies
│   ├── .env.example            # Environment variables template
│   └── routes/
│       ├── auth.js             # Authentication routes
│       └── data.js             # Protected data routes
│
└── frontend/
    ├── css/
    │   └── style.css           # Main stylesheet
    ├── js/
    │   └── api.js              # API utility functions
    ├── login.html              # Login page (default)
    ├── register.html           # Registration page
    ├── dashboard.html          # Main dashboard with charts
    ├── entry.html              # Add new reading form
    └── recommendations.html    # View AI recommendations
```

## 🔐 API Endpoints

### Authentication (`/api/auth`)

- **POST `/api/auth/register`**
  - Register a new user
  - Body: `{ name, email, password, age?, gender?, contact? }`
  - Returns: JWT token and user data

- **POST `/api/auth/login`**
  - Login with email and password
  - Body: `{ email, password }`
  - Returns: JWT token and user data

### Protected Routes (`/api/data`) - Requires JWT Token

- **GET `/api/data/patients/:id/readings`**
  - Get all readings for a patient
  - Headers: `Authorization: Bearer <token>`

- **POST `/api/data/patients/:id/readings`**
  - Add a new reading
  - Body: `{ blood_sugar?, systolic_bp?, diastolic_bp? }`
  - Headers: `Authorization: Bearer <token>`
  - Automatically triggers AI recommendation generation

- **GET `/api/data/patients/:id/recommendations`**
  - Get all recommendations for a patient
  - Headers: `Authorization: Bearer <token>`

## 🤖 AI Recommendation Logic

The system uses rule-based AI to generate recommendations:

1. **Calculates averages** from all historical readings
2. **Applies rules**:
   - If average blood sugar > 140: "Recommend 'Low-sugar diet and 30 mins exercise daily.'"
   - If average systolic BP > 130: "Recommend 'Reduce salt intake and monitor BP twice daily.'"
   - Otherwise: "Recommend 'Maintain balanced diet and routine checkups.'"
3. **Saves recommendation** only if different from the most recent one

## 🧪 Testing the Application

1. **Start Backend**: `cd backend && npm start`
2. **Start Frontend**: `cd frontend && http-server -p 8080`
3. **Register a new account** at `http://localhost:8080/register.html`
4. **Login** at `http://localhost:8080/login.html`
5. **Add readings** and view charts on the dashboard
6. **View recommendations** generated by the AI system

## 🔒 Security Features

- Password hashing with bcrypt
- JWT token-based authentication
- SQL injection prevention with parameterized queries
- CORS enabled for cross-origin requests
- Input validation and sanitization

## 🛠️ Troubleshooting

### Database Connection Issues
- Verify MySQL is running
- Check `.env` file has correct database credentials
- Ensure database `diabetes_bp_monitoring` exists

### Port Already in Use
- Change `PORT` in `.env` file
- Or kill the process using the port

### CORS Errors
- Ensure backend is running on port 3000
- Check `API_BASE_URL` in `frontend/js/api.js` matches your backend URL

### JWT Token Errors
- Clear localStorage: `localStorage.clear()` in browser console
- Login again to get a new token

## 📝 Notes

- The frontend uses Chart.js CDN for charts
- JWT tokens expire after 7 days
- All timestamps are stored in UTC
- The application uses a connection pool for database efficiency

## 👨‍💻 Development

To run in development mode with auto-reload:

```bash
cd backend
npm run dev
```

## 📄 License

This project is created for educational purposes.

---

**Happy Monitoring! 🏥💚**

