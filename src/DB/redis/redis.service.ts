import { Types } from "mongoose";
import { redis_client } from "./redis.connection.js";
import { EventEnum } from "../../common/Enum/email.enum.js";


export const revoked_key=({userId,jti}:{userId:Types.ObjectId,jti:string})=>
{
    return `revoke_token::${userId}::${jti}`
}

export const get_key=(userId:Types.ObjectId)=>
{
    `revoke_token::${userId}`
}

export const otp_key=({email,subject=EventEnum.confirmEmail}:{email:string,subject?:EventEnum})=>
{
    return `otp::${email}::${subject}`
}
export const max_otp_key=(email:string)=>
{
    return `${otp_key({email})}::max`
}
export const block_otp_key=(email:string)=>
{
    return `${otp_key({email})}::blocked`
}


export const setValue=async({key,value,ttl}:{key:string,value:string|object,ttl:number})=>
{
    try {
        const data= typeof value=="string"?value:JSON.stringify(value)

        return ttl? await redis_client.set(key,data,{EX:ttl}): await redis_client.set(key,data)
    } catch (error) {
        console.log(`fail to set Operation`,error);
    }
}


export const update=async({key,value,ttl}:{key:string,value:string,ttl:number})=>
{
    try {
        if(!await redis_client.exists(key)) return 0
        return await setValue({key,value,ttl})
    } catch (error) {
        console.log(`fail to update Operation`);
    }
}


export const getValue = async (key: string) => {
    try {
        const data = await redis_client.get(key);

        if (!data) return null;

        try {
            return JSON.parse(data);
        } catch {
            return data;
        }
    } catch (error) {
        console.log("fail to get Operation", error);
        return null;
    }
};

export const ttl=async(key:string)=>
{
    try {
        return await redis_client.ttl(key)
    } catch (error) {
        console.log(error,`fail to get ttl Operation`);
    }
}
export const exists=async(key:string)=>
{
    try {
        return await redis_client.exists(key)
    } catch (error) {
        console.log(error,`fail to get exists Operation`);
    }
}
export const expire=async({key,ttl}:{key:string,ttl:number})=>
{
    try {
        return await redis_client.expire(key,ttl)
    } catch (error) {
        console.log(error,`fail to expire Operation`);
    }
}
export const deleteKey=async(key:string|string[])=>
{
    try {
        if(!key.length) return 0 
        return await redis_client.del(key)
    } catch (error) {
        console.log(error,`fail to delete Operation`);
    }
}
export const Keys=async(pattern:string)=>
{
    try {
        return await redis_client.keys(`${pattern}*`)
    } catch (error) {
        console.log(error,`fail to get keys Operation`);
    }
}


export const incr=async(key:string)=>
{
    try {
        return await redis_client.incr(key)
    } catch (error) {
         console.log(error,`fail to inc Operation`);
    }
}



export const key=(userId:Types.ObjectId)=>{

    return `user:FCM:${userId}`
   
}

export const addFCM=async({userId,FCMToken}:{userId:Types.ObjectId,FCMToken:string})=>{
    try {
         return await redis_client.sAdd(key(userId),FCMToken)
    } catch (error) {
         console.log(error,`fail to addFCM Operation`,error);
         throw error;
    }
}

export const removeFCM=async({userId,FCMToken}:{userId:Types.ObjectId,FCMToken:string})=>{
    try {
         return await redis_client.sRem(key(userId),FCMToken)
    } catch (error) {
         console.log(error,`fail to removeFCM Operation`,error);
         throw error;
    }
}

export const getFcMs = async (
  userId: Types.ObjectId
): Promise<string[]> => {
  try {
    return await redis_client.sMembers(key(userId));
  } catch (error) {
    console.log(error, "fail to getFcMs Operation");
    return [];
  }
};


export const hasFcMs=async(userId:Types.ObjectId)=>{
    try {
         return await redis_client.sCard(key(userId))
    } catch (error) {
         console.log(error,`fail to hasFcMs Operation`,error);
    }
}
export const removeFCMUser=async(userId:Types.ObjectId)=>{
    try {
         return await redis_client.del(key(userId))
    } catch (error) {
         console.log(error,`fail to removeFCMUser Operation`,error);
    }
}
//------------------
export const socketKey=(userId:Types.ObjectId)=>{

    return `user:socket:${userId}`
   
}

export const addSocket=async({userId,socketId}:{userId:Types.ObjectId,socketId:string})=>{
    try {
         return await redis_client.sAdd(socketKey(userId),socketId)
    } catch (error) {
         console.log(error,`fail to addSocket Operation`,error);
         throw error;
    }
}

export const removeSocket=async({userId,socketId}:{userId:Types.ObjectId,socketId:string})=>{
    try {
         return await redis_client.sRem(socketKey(userId),socketId)
    } catch (error) {
         console.log(error,`fail to removeSocket Operation`,error);
         throw error;
    }
}

export const getSocket = async (
  userId: Types.ObjectId
): Promise<string[]> => {
  try {
    return await redis_client.sMembers(socketKey(userId));
  } catch (error) {
    console.log(error, "fail to getSocket Operation");
    return [];
  }
};


export const hasSocket=async(userId:Types.ObjectId)=>{
    try {
         return await redis_client.sCard(socketKey(userId))
    } catch (error) {
         console.log(error,`fail to hasSocket Operation`,error);
    }
}
export const removeSocketUser=async(userId:Types.ObjectId)=>{
    try {
         return await redis_client.del(socketKey(userId))
    } catch (error) {
         console.log(error,`fail to removeSocketUser Operation`,error);
    }
}




