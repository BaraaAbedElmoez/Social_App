import type { Request,Response,NextFunction } from "express";
import { AppError } from "../utils/global-error-handler";
import { PREFIX_ADMIN,PREFIX_USER, SECRET_ACCESS_KEY_ADMIN, SECRET_ACCESS_KEY_USER } from "../../config/config.service";
import tokenService from "../service/token.service";
import UserRepository from "../../DB/repositories/user.repository";
import { getValue, revoked_key } from "../../DB/redis/redis.service";
const user_Model= new UserRepository();


export const decodeToken_and_fetchUser=async(authorization:string)=>
{
    if(!authorization)
    {
        throw new AppError("token is required");
    }

    const[prefix,token]:string[]=authorization.split(" ")
    
    if(!token)
    {
        throw new AppError("token not found")
    }

    let SECRET_ACCESS_KEY='';
    if(prefix==PREFIX_USER)
    {
        SECRET_ACCESS_KEY=SECRET_ACCESS_KEY_USER!
        
    }else if(prefix==PREFIX_ADMIN)
    {
        SECRET_ACCESS_KEY=SECRET_ACCESS_KEY_ADMIN!
    }
    else
    {
        throw new AppError('prefix invalid key')
    }
    

    const decoded=tokenService.verifyToken({token,secret_key:SECRET_ACCESS_KEY!})
    if(!decoded || !decoded?.id)
    {
        throw new AppError("invalid token payload");
    }

    const user=await user_Model.findOne({
    
        filter:{_id:decoded.id}
    })
    if(!user)
    {
        throw new AppError("user not found",400);
    }
    if(!user?.confirmed)
    {
        throw new AppError("user not confirmed",400);
    }
   /* if(user?.changeCredential?.getTime()>decoded.iat*1000)
    {
        throw new AppError("invalid token");
    }*/

   const revokeToken=await getValue(revoked_key({ userId:user._id, jti:decoded.jti! }))
    if(revokeToken)
    {
        throw new AppError("inValid token revoked");
    }
    return {user,decoded}
}


export const authentication=async(req:Request,res:Response,next:NextFunction)=>
{
    const {authorization}=req.headers;
    const {user,decoded}=await decodeToken_and_fetchUser(authorization!)
    
    req.user=user;
    req.decoded=decoded
    next();
}



export const authentication_gql=async(authorization:string)=>
{
    

    if(!authorization)
    {
        throw new AppError("token is required");
    }

    const[prefix,token]:string[]=authorization.split(" ")
    
    if(!token)
    {
        throw new AppError("token not found")
    }

    let SECRET_ACCESS_KEY='';
    if(prefix==PREFIX_USER)
    {
        SECRET_ACCESS_KEY=SECRET_ACCESS_KEY_USER!
        
    }else if(prefix==PREFIX_ADMIN)
    {
        SECRET_ACCESS_KEY=SECRET_ACCESS_KEY_ADMIN!
    }
    else
    {
        throw new AppError('prefix invalid key')
    }
    

    const decoded=tokenService.verifyToken({token,secret_key:SECRET_ACCESS_KEY!})
    if(!decoded || !decoded?.id)
    {
        throw new AppError("invalid token payload");
    }

    const user=await user_Model.findOne({
    
        filter:{_id:decoded.id}
    })
    if(!user)
    {
        throw new AppError("user not found",400);
    }
    if(!user?.confirmed)
    {
        throw new AppError("user not confirmed",400);
    }
   /* if(user?.changeCredential?.getTime()>decoded.iat*1000)
    {
        throw new AppError("invalid token");
    }*/

   /*const revokeToken=await getValue(revoked_key({ userId:user._id, jti:decoded.jti! }))
    if(revokeToken)
    {
        throw new AppError("inValid token revoked");
    }*/
    return {
        user,decoded
    }
}

