
import dotenv from 'dotenv';
dotenv.config();
import express from "express";
import {createServer} from 'http';
import cors from 'cors';
import {connectDB} from './src/config/db.js';
import { initSocket } from './src/socket/socket.js';
import userRoutes from './src/routes/users.routes.js' 
connectDB();

const app = express();
app.use(cors({
  origin : process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true,
}));
app.use(express.urlencoded({extended : true}));
app.use(express.json());
const server = createServer(app);
const io = initSocket(server)
 

app.use('/api/v1/users',userRoutes)
app.get('/',(req,res)=>{
  res.json({"hello" : "world"})
})



server.listen(process.env.PORT,()=>{
  console.log(`your server is running PORT ${process.env.PORT}`)
})



