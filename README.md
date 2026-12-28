# EventSphere – Event Management System

## Project Overview

EventSphere is a MERN Stack-based Event Management System developed as an ADSE semester end project. It provides a centralized platform for managing expos, booths, registrations, schedules, exhibitors, attendees and feedback.

## Technologies Used

- MongoDB – Database
- Express.js – Backend framework
- React.js – Frontend library
- Node.js – JavaScript runtime
- Vite – Frontend development tool
- CSS – Styling

## User Roles

- **Admin:** Manages the overall event management system.
- **Attendee:** Accesses expo information, registrations and schedules.
- **Exhibitor:** Manages exhibitor profile, booth-related activities and applications.

## Main Features

- User authentication and role-based access
- Admin dashboard
- Expo management
- Booth management
- Attendee management
- Exhibitor management and portal
- Registration management
- Application management
- Schedule management
- Feedback management

## Project Structure

```text
EventSphere/
├── client/       # React frontend
├── server/       # Express backend
└── README.md
```

## Requirements

- Node.js and npm
- MongoDB
- Git

## Installation and Setup

### 1. Clone Repository

```bash
git clone https://github.com/laraibanusha/EventSphere-MERN-Project.git
cd EventSphere-MERN-Project
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the server folder using `.env.example` as a template.

Configure the following environment variables:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/eventsphere
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:5173

EMAIL_USER=
EMAIL_APP_PASSWORD=

ADMIN_NAME=
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

Fill in the required values according to your local setup. Keep credentials private.

Start the backend:

```bash
npm start
```

Backend runs on `http://localhost:5000`.

### 3. Frontend Setup

Open a separate terminal at the project root:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Important Notes

- Make sure MongoDB is running before starting the backend.
- Both frontend and backend must be running simultaneously.
- Each developer should create their own `.env` file.
- Never upload `.env` or private credentials to GitHub.
- Install dependencies separately in the `client` and `server` folders.

## Project Information

**Project:** EventSphere
**Type:** ADSE Semester Project
**Stack:** MERN
**Repository:** [EventSphere on GitHub](https://github.com/laraibanusha/EventSphere-MERN-Project)
