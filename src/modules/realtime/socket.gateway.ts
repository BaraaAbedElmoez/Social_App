import {Server} from "socket.io"
import{Server as HttpServer} from "http"
import { decodeToken_and_fetchUser } from "../../common/middleware/authentication"
import { addSocket, removeSocket } from "../../DB/redis/redis.service"
import chatGateway from "../chat/realtime/chat.gateway"


class SocketGeteway
{
    constructor(){}

    initIo=async(http_server:HttpServer)=>{
        const io=new Server(http_server,{
        cors:{
            origin:"*"
        }
    })

    io.use(async(socket,next)=>{
        try {
        console.log("socket");
        const {user}=await decodeToken_and_fetchUser(
            socket.handshake.auth.authorization||socket.handshake.headers.authorization
        )
        socket.data.user=user
        next()
        
        } catch (error:any) {
            next(error);
            
        }
    })

    io.on("connection",async(socket)=>
    {
        addSocket({userId:socket.data.user._id, socketId:socket.id})

        await chatGateway.registerEvent(socket,io)
       
        socket.on("disconnect",async()=>{
            await removeSocket({userId:socket.data.user._id, socketId:socket.id})
        })
    })
    
    }
}

export default new SocketGeteway();