import mongoose from "mongoose";
import { MONGO_URL } from "../config/config.service";


export const checkConnection=async()=>
{
    try {
        await mongoose.connect(MONGO_URL,{serverSelectionTimeoutMS:5000})
        console.log(`DB connected successfully`);
    } catch (error) {
        console.log(error);
    }
}