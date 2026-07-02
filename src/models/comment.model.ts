import mongoose, { Types } from "mongoose";
import { onModel_Enum } from "../common/Enum/post.enum";




export interface IComment{
    content?:string,
    attachments?:string[],
    createdBy:Types.ObjectId,
    tags?:Types.ObjectId[]
    likes?:Types.ObjectId[],
    folderId:string,
    refId:Types.ObjectId,
    onModel:onModel_Enum
}




const commentSchema=new mongoose.Schema<IComment>({
    content:{
        type:String,
        minLength:1,
        required:function(this){
            return !this.attachments?.length
        }
    },
    attachments:[String],
    createdBy:{
        type:Types.ObjectId,
        ref:"User",
        required:true
    },
    tags:[{
        type:Types.ObjectId,
        ref:"User"
    }],
    likes:[{
        type:Types.ObjectId,
        ref:"User",
    }],
    folderId:String,
    refId:{type:Types.ObjectId,refPath:"onModel",required:true},
    onModel:{type:String,enum:onModel_Enum,required:true}

},{
    timestamps:true,
    toJSON:{virtuals:true},
    toObject:{virtuals:true},
    strict:true,
    strictQuery:true
})

commentSchema.virtual("replies",{
    ref:"Comment",
    localField:"_id",
    foreignField:"commentId"
})


const commentModel=mongoose.models.comment||mongoose.model<IComment>("comment",commentSchema)
export default commentModel;