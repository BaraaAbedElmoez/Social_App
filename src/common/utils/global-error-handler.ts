import type{Request,Response,NextFunction} from "express"

export class AppError extends Error{
    constructor(public message:any,public statusCode?:number){
        super(message)
        this.message=message
        this.statusCode=statusCode
    }
}

export const globalErrorHandler=(err:AppError,req:Request,res:Response,next:NextFunction)=>
{
    console.log(err.statusCode);
    res.status(500).json({
        message:err.message,
        status:err.statusCode,
        stack:err.stack

    })
}