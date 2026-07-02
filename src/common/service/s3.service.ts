import { DeleteObjectCommand, DeleteObjectsCommand, GetObjectCommand, ListObjectsCommand, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { AWS_ACCESS_KEY, AWS_BUCKET_NAME, AWS_REGION, AWS_SECRET_ACCESS_KEY } from "../../config/config.service";
import { randomUUID } from "node:crypto";
import { Storage_Enum } from "../Enum/multer.enum";
import  fs  from "node:fs";
import { AppError } from "../utils/global-error-handler";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export class S3Service{

    private client:S3Client
    constructor(){
        this.client=new S3Client({
            region: AWS_REGION,
            credentials:{
                accessKeyId:AWS_ACCESS_KEY,
                secretAccessKey:AWS_SECRET_ACCESS_KEY
            }
        })
    }

    async uploadFile({
        file,
        storage_type = Storage_Enum.memory,
        path="General",
        ACL=ObjectCannedACL.private
    }:{
        file:Express.Multer.File,
        storage_type?:Storage_Enum.memory,
        path?:string
        ACL?:ObjectCannedACL
    }):Promise<string>{
        const commend=new PutObjectCommand({
            Bucket:AWS_BUCKET_NAME,
            ACL,
            Key:`social_media_app_2/${path}/${randomUUID()}__${file.originalname}`,
            Body:storage_type===Storage_Enum.memory?file.buffer:fs.createReadStream(file.path) ,
            ContentType:file.mimetype
        })
        if(!commend.input.Key){
            throw new AppError("fail to upload file")
        }
        await this.client.send(commend)
        return commend.input.Key
    }


    async uploadLargeFile({
        file,
        storage_type = Storage_Enum.disk,
        path="General",
        ACL=ObjectCannedACL.private
    }:{
        file:Express.Multer.File,
        storage_type?:Storage_Enum,
        path?:string
        ACL?:ObjectCannedACL
    }):Promise<string>{
        const commend=new Upload({
            client:this.client,
            params:{
            Bucket:AWS_BUCKET_NAME,
            ACL,
            Key:`social_media_app_2/${path}/${randomUUID()}__${file.originalname}`,
            Body:storage_type===Storage_Enum.memory?file.buffer:fs.createReadStream(file.path) ,
            ContentType:file.mimetype
            }

        })
        
        const result=await commend.done();
        commend.on("httpUploadProgress",(progress)=>
        {
            console.log(progress);
            
        })
        return result.Key as string
    }



    async uploadFiles({
        files,
        storage_type = Storage_Enum.memory,
        path="General",
        ACL=ObjectCannedACL.private,
        isLarge=false
    }:{
        files:Express.Multer.File[],
        storage_type?:Storage_Enum.memory,
        path?:string
        ACL?:ObjectCannedACL,
        isLarge?:boolean
    }){
        let urls:string[]=[]
        if(isLarge){
            await Promise.all(files.map((file)=>
        {
            return this.uploadLargeFile({file,storage_type,path,ACL})
        }))
        }else{
            await Promise.all(files.map((file)=>
        {
            return this.uploadFile({file,storage_type,path,ACL})
        }))
        }
        return urls;
        
    }


    async createPerSignedUrl({
        path,
        fileName,
        ContentType,
        expiresIn=60
    }:{
        path:string
        fileName:string,
        ContentType:string,
        expiresIn?:number
    }){
        const key=`social_media_app_2/${path}/${randomUUID()}__${fileName}`
        const commend=new PutObjectCommand({
            Bucket:AWS_BUCKET_NAME,
            Key:key!,
            ContentType
        })
        const urls=await getSignedUrl(this.client,commend,{expiresIn})
        return {urls,key}
    }



    async getFile(Key:string){
        const commend=new GetObjectCommand({
            Bucket:AWS_BUCKET_NAME,
            Key
        })
        return await this.client.send(commend)
    }



    async getPreSignedUrl({
        Key,
        expiresIn=60,
        download="true"
    }:{
        Key:string
        expiresIn?:number,
        download:string|undefined
    }){
        const commend=new GetObjectCommand({
            Bucket:AWS_BUCKET_NAME,
            Key,
            ResponseContentDisposition:download?`attachment;fileName="${Key.split("/").pop()}"`:undefined
        })
        const urls=await getSignedUrl(this.client,commend,{expiresIn})
        return urls
    }

    
    async getFiles(folderName:string){
        const commend=new ListObjectsCommand({
            Bucket:AWS_BUCKET_NAME,
            Prefix:`social_media_app_2/${folderName}`
        })
        return await this.client.send(commend)
    }


    async deleteFile(Key:string){
        const commend=new DeleteObjectCommand({
            Bucket:AWS_BUCKET_NAME,
            Key
        })
        return await this.client.send(commend)
    }


    async deleteFiles(Keys:string[]){
        const keyMap=Keys.map((k)=>
        {
            return {Key:k}
        })
        const commend=new DeleteObjectsCommand({
            Bucket:AWS_BUCKET_NAME,
            Delete:{
                Objects:keyMap
            }
        })
        return await this.client.send(commend)
    }


    async deleteFolder(folderName:string){
        const data=await this.getFiles(folderName)
        const keyMap=data?.Contents?.map((k)=>
        {
            return k.Key
        })
        return await this.deleteFiles(keyMap as string[])
    }



}