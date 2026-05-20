# Real Estate Web Application

Real Estate Web Application is a full-stack web project that allows users to browse, search, and view property listings such as houses, flats, apartments, and commercial properties. The system helps users find properties based on location, price, category, and property details. It also includes an admin/property owner side to manage property listings.

## Features

### User Features
- User registration and login
- Browse available properties
- Search properties by location, price, and category
- View property details
- View property images
- Contact property owner / agent
- Save or shortlist favorite properties
- Responsive design for mobile and desktop

### Admin / Owner Features
- Add new property listings
- Update property details
- Delete property listings
- Upload property images
- Manage users
- Manage inquiries
- View dashboard statistics

## Tech Stack

### Frontend
- React.js
- HTML5
- CSS3
- JavaScript
- Bootstrap / Tailwind CSS
- Axios
- React Router

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication

## Project Structure

```txt
RealEstate/
│
├── backend/
│   ├── models/
│   ├── routes/
│   ├── controllers/
│   ├── middleware/
│   ├── uploads/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── README.md
│
└── README.md

Environment Variables

Create a .env file inside the backend folder and add:

PORT=5000
MONGO_URI=mongodb://localhost:27017/realestate
JWT_SECRET=your_jwt_secret_here
Installation and Setup
1. Clone the repository
git clone https://github.com/your-username/real-estate-web-app.git
cd real-estate-web-app
2. Backend Setup
cd backend
npm install
npm start

Backend will run on:

http://localhost:5000
3. Frontend Setup

Open a new terminal:

cd frontend
npm install
npm start

Frontend will run on:

http://localhost:3000
API Modules
Authentication API
Property API
User API
Inquiry API
Favorite / Wishlist API
Admin Dashboard API
Screenshots

Below are some screenshots of the Real Estate Web Application showing user and admin features.
```
### Home Page
<img width="100%" alt="Home Page" src="https://github.com/user-attachments/assets/63d34ebe-b978-409b-97a5-477d8dc7520c" />


### Property Listing Page
<img width="100%" alt="Property Listing Page" src="https://github.com/user-attachments/assets/d1f7d89b-a330-4cf6-8e88-8862341d5032" />


### Admin Dashboard
<img width="100%" alt="Admin Dashboard" src="https://github.com/user-attachments/assets/3dfda64f-7769-4586-bad3-e097caa29957" />


### Add Property Page
<img width="100%" alt="Add Property Page" src="https://github.com/user-attachments/assets/f5da83c0-7017-4d5a-a0b9-394ed026c7b8" />


Author

Adnan Mansuri

GitHub: Adnan1478

