import type { NextFunction, Request, Response } from "express";
import UserRepository from "../../DB/repositories/user.repository";
import userModel from "../../models/user.model";
import { AppError } from "../../common/utils/global-error-handler";
import ChatRepository from "../../DB/repositories/chat.repository";
import chatModel from "../../models/chat.model";
import { successResponse } from "../../common/utils/response.success";
import { Socket,Server } from "socket.io";
import { getSocket } from "../../DB/redis/redis.service";
import { Types } from "mongoose";
import { S3Service } from "../../common/service/s3.service";
import { v4 as uuidv4 } from "uuid";


class ChatService{
    private readonly _userModel=new UserRepository(userModel)
    private readonly _chatModel=new ChatRepository(chatModel)
    private readonly _s3service=new S3Service()
    constructor(){}

    //rest apis

    getChat=async(req:Request,res:Response,next:NextFunction)=>{
        const {userId}=req.params
        let {page,limit=5}=req.query as unknown as{page:number,limit:number}
        if(page<0||!page)page=1
        page=page*1 || 1
        limit=limit*1||5

            const chat = await this._chatModel.findOne({
            filter: {
                participants: {
                $all: [req.user?._id!, userId],
                },
                group: {
                $exists: false,
                },
            },
            projection: {
                message: {
                $slice: [-(page*limit), limit],
                },
            },
            options: {
                populate: [
                {
                    path: "participants",
                },
                ],
            },
            });
       if(!chat){
        throw new AppError('chat not found')
       }
       successResponse({res,message:"done",data:chat})

    }


    getGroupChat=async(req:Request,res:Response,next:NextFunction)=>{
        const {groupId}=req.params
        /*let {page,limit=5}=req.query as unknown as{page:number,limit:number}
        if(page<0||!page)page=1
        page=page*1 || 1
        limit=limit*1||5*/

            const chat = await this._chatModel.findOne({
            filter: {
                _id:groupId,
                participants: {
                $in: [req.user?._id!],
                },
                group: {
                $exists: true
                },
            },
            options: {
                populate: [
                {
                    path: "message.createdBy",
                },
                ],
            }
            });
       if(!chat){
        throw new AppError('chat not found')
       }
       successResponse({res,message:"done",data:chat})


    }


    createGroupChat=async(req:Request,res:Response,next:NextFunction)=>
    {
        let {group,groupImage,participants} =req.body;
        const createdBy=req.user?._id as Types.ObjectId;
        const dbparticipants = participants.map((participant: string) =>Types.ObjectId.createFromHexString(participant));

        const user= await this._userModel.find({
            filter:{
                _id:{$in:dbparticipants},
                friends:{
                    $in:[createdBy!]
                }
            }
        })
        if(user.length!==participants.length){
            throw new AppError('some users not found')
        }
       const roomId = group?.replaceAll(/\s+/g, "-") + "_" + uuidv4();
        if(req.file){
            groupImage=await this._s3service.uploadFile({
                path:`chat/${roomId}`,
                file:req.file as Express.Multer.File
            })
        }

        dbparticipants.push(createdBy)
        const chat=await this._chatModel.create({
            group,
            groupImage,
            participants,
            createdBy,
            roomId,
            message:[]
        })

        if(!chat){
            if(groupImage){
                await this._s3service.deleteFile(groupImage)
            }
            throw new AppError('chat not created',404);
        }

        successResponse({res,message:"success",data:chat})
    }

    //----------------------------socket.io----------------------------


    sayHi=async(data:any)=>{
        console.log(data);
        
    }
    sendMessage=async(data:any,socket:Socket,io:Server)=>{
        const {sendTo,content}=data
        const createdBy=socket.data.user._id
        const user=await this._userModel.findOne({
            filter:{
                _id:sendTo
            }
        })
        if(!user)
        {
            throw new AppError('user not found')
        }
        const chat=await this._chatModel.findOneAndUpdate({
            filter:{
                participants:{$all:[sendTo,createdBy]},
                group:{$exists:false}
            },
            update:{
                $push:{
                    message:{
                        content,createdBy
                    }
                }
            }
        })
        if(!chat){
            await this._chatModel.create({
                createdBy,
                message:[{content,createdBy}],
                participants:[sendTo,createdBy]
            })
        }

        io.to(await getSocket(createdBy)).emit("successMessage",{content})
        io.to(await getSocket(sendTo)).emit("newMessage",{content,from:socket.data.user})
        
    }


    join_room=async(data:any,socket:Socket,io:Server)=>{
        const {roomId}=data
        const chat=await this._chatModel.findOne({
            filter:{roomId,
                participants:{$in:[socket.data.user._id]},
                group:{$exists:true}
            }
        })
        if(!chat)
        {
            throw new AppError("chat not found",404)
        }
        socket.join(chat?.roomId!)
    }


    sendGroupMessage=async(data:any,socket:Socket,io:Server)=>{
        const {content,groupId}=data
        const createdBy=socket.data.user._id
        
        const chat=await this._chatModel.findOneAndUpdate({
            filter:{
                _id:groupId,
                participants:{$all:[createdBy]},
                group:{$exists:true}
            },
            update:{
                $push:{
                    message:{
                        content,createdBy
                    }
                }
            }
        })
        if(!chat){
            throw new AppError('chat not found',404)
        }
        io.to(await getSocket(createdBy)).emit("successMessage",{content})
        io.to(chat?.roomId!).emit("newMessage",{content,from:socket.data.user,groupId})

    }


}



export default new ChatService();