
import mongoose  from "mongoose";

export const connectDB = async ()=>{
 try{
  return await mongoose.connect(process.env.MONGO_URI).then(res=>console.log("conneted to db"))
 }catch(error){
  console.log(error.message)
  return  error.message;
 }
}

