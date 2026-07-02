import express from "express"
import type {Request,Response,NextFunction}from "express"
import cors from "cors"
import helmet from "helmet";
import {rateLimit} from "express-rate-limit"
import { PORT } from "./config/config.service";
import { AppError, globalErrorHandler } from "./common/utils/global-error-handler";
import authRouter from "./modules/auth/auth.controller";
import { checkConnection } from "./DB/connectionDB";
import {  redis_connection } from "./DB/redis/redis.connection";
import postRouter from "./modules/posts/post.controller";
import commentRouter from "./modules/comments/comments.controller";
import { createHandler } from "graphql-http/lib/use/express";
import { gql_schema } from "./modules/Graphql/graph.schema";
import socketGetway from "./modules/realtime/socket.gateway";
import chatRouter from "./modules/chat/chat.controller";
const app=express();
const port=PORT



const bootStrap=async()=>
{
    const limiter=rateLimit({
        windowMs:15*60*1000,
        //max:2,
        message:"Too many requests from this IP,please try again later",
        handler:(req:Request,res:Response,next:NextFunction)=>
        {
            throw new AppError(`Too many requests from this IP,please try again later`,429)
        },
        legacyHeaders:false
    })
    app.use(express.json())
    app.use(cors(),helmet(),limiter)

    checkConnection();
    redis_connection();

    app.get("/",(req:Request,res:Response,next:NextFunction)=>
    {
        res.status(201).json({message:"welcome social_App................😍"})
    })



    
    




    app.use("/auth",authRouter)
    app.use("/posts",postRouter)
    app.use("/chat",chatRouter)
    app.use("/graph",createHandler({schema:gql_schema,context:(req)=>({req})}))


    
    app.use("{/*demo}",(req:Request,res:Response,next:NextFunction)=>
    {
        throw new AppError(`URL ${req.originalUrl} with method ${req.method} not found`,405)
    })


    app.use(globalErrorHandler)
    const http_server=app.listen(port,()=>
    {
        console.log(`server is running on port ${port}`);
    })
    

    socketGetway.initIo(http_server)
    
}
export default bootStrap;