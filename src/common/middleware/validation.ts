import type{Request,Response,NextFunction}from "express"
import { ZodType } from "zod";
import { AppError } from "../utils/global-error-handler";
import { error } from "node:console";
import da from "zod/v4/locales/da.js";

type reqType=keyof Request
type schemaType=Partial<Record<string,ZodType>>
export const validation=(schema:schemaType)=>
{
    return(req:Request,res:Response,next:NextFunction)=>
    {
        const validationError=[]
        for (const key of Object.keys(schema)as []) {
            if(!schema[key])continue
            if(req?.file){
                req.body.attachment=req.file
            }
            if(req?.files){
                req.body.attachments=req.files
            }
            const result=schema[key].safeParse(req[key])
            if(!result.success){
                validationError.push(result.error.message)
            }
            if(validationError.length>0)
            {
             throw new AppError(JSON.parse(validationError as unknown as string),400)
            }
        }
        next()
    }
    
}



export const validation_gql=async(schema:ZodType,data:any)=>
{
    
    const validationError=[]
    const result=await schema.safeParseAsync(data)
          

            if(!result?.success){
                const errors=result.error.issues.map((err:any)=>
                {
                    return{
                        path:err.path[0],
                        message:err.message
                    }
                })
                validationError.push(...errors)
            }
            if(validationError.length)
            {
             throw new AppError(JSON.parse(validationError as unknown as string),400)
            }
        
     
    
}