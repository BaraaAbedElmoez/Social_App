import mongoose, { Types } from "mongoose";


interface IMessage{
    createdBy:Types.ObjectId,
    content:string
}

export interface IChat{
   
    createdBy:Types.ObjectId,
    participants:Types.ObjectId[],
    message:IMessage[],
    group:string,
    groupImage:string,
    roomId:string

}


const messageSchema=new mongoose.Schema<IMessage>({
    content:{type:String,required:true},
    createdBy:{type:Types.ObjectId,ref:"User",required:true}

},{
    timestamps:true,
    toJSON:{virtuals:true},
    toObject:{virtuals:true},
    strict:true,
    strictQuery:true
})


const chatSchema=new mongoose.Schema<IChat>({
    participants:[{type:Types.ObjectId,ref:"User",required:true}],
    createdBy:{type:Types.ObjectId,ref:"User",required:true},
    message:[messageSchema],
    group:String,
    groupImage:String,
    roomId:String,
    


},{
    timestamps:true,
    toJSON:{virtuals:true},
    toObject:{virtuals:true},
    strict:true,
    strictQuery:true
})



const chatModel=mongoose.models.chat||mongoose.model<IChat>("char",chatSchema)
export default chatModel;