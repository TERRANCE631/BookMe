import express from "express";
import "dotenv/config";
import cors from "cors";
import http from "http";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import serviceRoutes from './routes/serviceRoutes.js'

const app = express();
const PORT = process.env.PORT || 5001;

//MIDDLEWARE

app.use(cors());
app.use(express.json());

//DB

connectDB();

//ROUTES

app.get("/", (req, res) => {
    res.send("API is running...");
});

app.use('/api/auth', authRoutes)
app.use('/api/services', serviceRoutes)

const server = http.createServer(app);

server.on("error", (error) => {
 if(error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use.`);
    process.exit(1);
  }

  throw error;
});

server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
