import * as z from "zod"
import { generalRules } from "../../common/utils/generalRules"
import { onModel_Enum } from "../../common/Enum/post.enum"


export const createCommentSchema={
    body:z.object({
        content:z.string().optional(),
        attachments:z.array(generalRules.file).optional(),
        tags:z.array(generalRules.id).optional(),
        onModel:z.enum(onModel_Enum),
    }).superRefine((args,ctx)=>
    {
        if(!args.content&&!args.attachments?.length){
            ctx.addIssue({
                code:"custom",
                path:["content"],
                message:"content is required"
            })
        }
        if(args?.tags){
            const uniqueTags=new Set(args.tags)
            if(args.tags.length!==uniqueTags.size){
                ctx.addIssue({
                code:"custom",
                path:["tags"],
                message:"Duplicated tags"
            })
            }
        }
    }),
    params:z.strictObject({
        postId:generalRules.id,
        commentId:generalRules.id.optional()
    })

}
