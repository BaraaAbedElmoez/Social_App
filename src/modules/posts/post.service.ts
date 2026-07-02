import type { NextFunction, Request, Response } from "express";
import { CreatePostDto, updatePostDto, updatePostIdDto } from "./post.dto";
import UserRepository from "../../DB/repositories/user.repository";
import userModel from "../../models/user.model";
import tokenService from "../../common/service/token.service";
import { S3Service } from "../../common/service/s3.service";
import notificationService from "../../common/service/notification.service";
import postModel from "../../models/post.model";
import PostRepository from "../../DB/repositories/post.repository";
import { Types } from "mongoose";
import { AppError } from "../../common/utils/global-error-handler";
import { getFcMs } from "../../DB/redis/redis.service";
import { randomUUID } from "node:crypto";
import { Storage_Enum } from "../../common/Enum/multer.enum";
import { successResponse } from "../../common/utils/response.success";
import { Availability_Enum } from "../../common/Enum/post.enum";
import { AvailabilityPost } from "../../common/utils/post.utils";
import CommentRepository from "../../DB/repositories/comment.repository";
import commentModel from "../../models/comment.model";

class PostService{

        private readonly _userModel=new UserRepository(userModel)
        private readonly _commentModel=new CommentRepository(commentModel)
        private readonly _postModel=new PostRepository(postModel) 
        private readonly _s3service=new S3Service()
        private readonly _notificationService=notificationService
    constructor(){}

    createPost=async(req:Request,res:Response,next:NextFunction)=>{
        const {allowComment,availability,content,tags}:CreatePostDto=req.body
        let mentions:Types.ObjectId[]=[]
        let fcmToken:string[]=[]
        if(tags?.length){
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
                path:`users/${req?.user?._id}/posts/${folderId}`,
                storage_type:Storage_Enum.memory
            })
        }
        const post=await this._postModel.create({
            attachments:urls,
            content:content!,
            createdBy:req?.user?._id!,
            tags:mentions,
            folderId,
            availability,
            allowComment
        })
        if(!post)
        {
            await this._s3service.deleteFiles(urls)
            throw new AppError('fail to create post')
        }
        if(fcmToken?.length){
            await this._notificationService.sendNotifications({
                tokens:fcmToken,
                data:{
                    title:`you aye mention on new post`,
                    body:content ||'new post'
                }
            })
        }
        successResponse({res,data:post})
    }


    getPosts=async(req:Request,res:Response,next:NextFunction)=>{
        
        /*const posts=await this._postModel.paginate({
            page: +req?.query?.page!,
            limit: +req?.query?.limit!,
            search:{
                ...AvailabilityPost(req),
                ...(req.query.search?{
                    $or:[
                        {content:{$regex:req.query?.search,$options:"i"}}
                    ]
                }:{})
            }
        })*/

        const posts=await this._postModel.find({
            filter:{
                ...AvailabilityPost(req)
            },
            options:{
                populate:[{
                    path:"comments",
                    match:{
                        commentTd:{$exists:false}
                    },
                    populate:[{
                        path:"replies"
                    }]
                }]
            }
            
        })

        /*let doc=[]

        for (const post of posts) {
           const comments= await this._commentModel.find({filter:{
                postId:post._id
            }})
            doc.push({
                ...post.toObject(),comments
            })
            
        }*/
        

        successResponse({res,data:posts})
    }



    likePost=async(req:Request,res:Response,next:NextFunction)=>{
        
        const {postId}=req.params
        const {flag}=req.query

        let updateQuery :any={
            $addToSet:{likes:req.user?._id}
        }
        if(flag && flag==="dislike"){
            updateQuery={
                $pull:{likes:req.user?._id}
            }
        }
        const posts=await this._postModel.findOneAndUpdate({
            filter:{
                _id:postId,
                ...AvailabilityPost(req)
            },
            update:updateQuery
        })
        if(!posts){
            throw new AppError(`posts not found or not authorized`)
        }
        successResponse({res,data:posts})
    }

    
    updatePost=async(req:Request,res:Response,next:NextFunction)=>{
        const {postId}=req.params 
        const {allowComment,availability,content,tags,removeFiles,removeTags}: updatePostDto =req.body

        const post=await this._postModel.findOne({
            filter:{
                _id:postId,
                createdBy:req?.user?._id !
            }
        })
        if(!post){
            throw new AppError(`post not found or not authorized`)
        }
        if(removeFiles?.length)
        {
            const invalidFile=removeFiles.filter((file:string)=>
            {
                return !post.attachments?.includes(file)
            })
            if(invalidFile?.length){
                throw new AppError(`some of path file you want remove not exist`)
            }
            await this._s3service.deleteFiles(removeFiles)
            post.attachments=post.attachments?.filter((file:string)=>
            {
                return !removeFiles?.includes(file)
            }) as string[]
        }

        const updateTags=new Set(post?.tags?.map(id=>id.toString()))
        removeTags?.forEach((tag:string)=>{
            return updateTags.delete(tag)
        })


        
        let fcmToken:string[]=[]
        if(tags?.length){
            const mentionsTags=await this._userModel.find({
                filter:{
                    _id:{$in:tags}
                }
            })
            if(tags.length!=mentionsTags.length){
                throw new AppError("some person you mention not found")
            }
            for (const tag of mentionsTags) {
                if(tag._id.toString()==req.user?._id.toString()){
                throw new AppError(" you can't mention too your self")   
                }
                updateTags.add(tag._id.toString());
                (await getFcMs(tag._id)).map((token)=>fcmToken.push(token))
            }
            
        }
        post.tags=[...updateTags].map((id:string)=>new Types.ObjectId(id))




        if(req?.files){
            let urls=await this._s3service.uploadFiles({
                files:req.files as Express.Multer.File[],
                path:`users/${req?.user?._id}/posts/${post.folderId}`,
                storage_type:Storage_Enum.memory
            })
            post.attachments?.push(...urls)
        }
    
        if(content)post.content=content
        if(availability)post.availability=availability
        if(allowComment)post.allowComment=allowComment
        await post.save();
        successResponse({res,data:post})
    }



}


export default new PostService();