import * as z from "zod"
import { GenderEnum } from "../../common/Enum/user.enum"


export const signUpSchema={
    body:z.object({
        firstName:z.string({error:"username is required"}).min(3).max(25),
        lastName:z.string({error:"username is required"}).min(3).max(25),
        email:z.string().email(),
        password:z.string().min(6),
        cPassword:z.string().min(6),
        age:z.number().min(18).max(60),
        gender:z.enum(GenderEnum).optional(),
        address:z.string().min(3).max(25).optional(),
        phone:z.string().min(3).max(25).optional()
    }).refine((data)=>
    {
        return data.password===data.cPassword
    },{
        message:"passwords do not match",
        path:["cPassword"]
    })


}


export const confirmEmailSchema:any={
    body:z.object({
        email:z.string().email(),
        code:z.string().regex(/^\d{6}$/),
        
    })
}
export const signInSchema:any={
    body:z.object({
        email:z.string().email(),
        password:z.string().min(6),
        fcm:z.string()
    })
}
export const resendOtpSchema:any={
    body:z.object({
        email:z.string().email()
    })
}
export const getUserSchema=z.strictObject({
    token:z.string()
})





