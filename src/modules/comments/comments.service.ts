import type { NextFunction, Request, Response } from "express";
import { CreateCommentDto } from "./comment.dto";
import UserRepository from "../../DB/repositories/user.repository";
import userModel from "../../models/user.model";
import postModel, { IPost } from "../../models/post.model";
import PostRepository from "../../DB/repositories/post.repository";
import { S3Service } from "../../common/service/s3.service";
import notificationService from "../../common/service/notification.service";
import commentModel, { IComment } from "../../models/comment.model";
import CommentRepository from "../../DB/repositories/comment.repository";
import { AvailabilityPost } from "../../common/utils/post.utils";
import { Allow_Comment_Enum, onModel_Enum } from "../../common/Enum/post.enum";
import { AppError } from "../../common/utils/global-error-handler";
import { HydratedDocument, Types } from "mongoose";
import { randomUUID } from "node:crypto";
import { getFcMs } from "../../DB/redis/redis.service";
import { Storage_Enum } from "../../common/Enum/multer.enum";
import { successResponse } from "../../common/utils/response.success";


class CommentService{
        private readonly _userModel=new UserRepository(userModel)
        private readonly _commentModel=new CommentRepository(commentModel)
        private readonly _postModel=new PostRepository(postModel) 
        private readonly _s3service=new S3Service()
        private readonly _notificationService=notificationService
    constructor(){}
    
    createComment=async(req:Request,res:Response,next:NextFunction)=>
    {
        const {content,tags,onModel}:CreateCommentDto=req.body
        const {postId,commentId}=req.params

        let doc:HydratedDocument<IPost|IComment>|null=null

        if(onModel==onModel_Enum.post &&!commentId){
            doc=await this._postModel.findOne({
            filter:{
                _id:postId,
                ...AvailabilityPost(req),
                allowComment:Allow_Comment_Enum.allow
                
            }
        })
        if(!doc)
        {
            throw new AppError('post not found or you are not allowed to comment on this post',404);
        }
        }
        else if(onModel===onModel_Enum.comment&&commentId){
            let comment=await this._commentModel.findOne({
            filter:{
                _id:commentId,
                refId:postId!,  
            },
            options:{
                populate:[
                    {
                        path:"refId",
                        match:{
                            ...AvailabilityPost(req),
                            allowComment:Allow_Comment_Enum.allow
                        }
                    }
                ]
            }
        })
        if(!comment?.refId)
        {
            throw new AppError('comments not found or you are not allowed to comment on this post',404);
           
        }
        doc=comment
        }
        
        let mentions:Types.ObjectId[]=[]
        let fcmToken:string[]=[]
        if(tags?.length)
        {
        const mentionsTags=await this._userModel.find({
                    filter:{
                        _id:{$in:tags}
                    }
                })
                if(tags.length!=mentionsTags.length){
                    throw new AppError("Invalid tag ID")
                }
                for (const tag of mentionsTags) {
                    if(tag._id.toString()==req.user?._id.toString()){
                    throw new AppError(" you can't mention too your self")   
                    }
                    mentions.push(tag._id);
                    (await getFcMs(tag._id)).map((token)=>fcmToken.push(token))
                }
            }
            let urls:string[]=[]
            let folderId=randomUUID()
            if(req?.files){
                urls=await this._s3service.uploadFiles({
                    files:req.files as Express.Multer.File[],
                    path:`users/${req?.user?._id}/posts/${doc?.folderId}/comments`,
                    storage_type:Storage_Enum.memory
            })
        }
        const comment=await this._commentModel.create({
            attachments:urls,
            content:content||"",
            createdBy:req.user?._id!,
            folderId,
            tags:mentions,
            refId:doc?._id!,
            onModel
        })
        if(!comment)
        {
            await this._s3service.deleteFiles(urls);
            throw new AppError('fail to create comment',404);   
        }
        if(fcmToken?.length){
                    await this._notificationService.sendNotifications({
                        tokens:fcmToken,
                        data:{
                            title:`you have mention on new post`,
                            body:content ||'new mention'
                        }
                    })
                }
                successResponse({res,data:comment})
        
    }

    


}



export default new CommentService();