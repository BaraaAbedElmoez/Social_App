import nodemailer from "nodemailer"
import Mail from "nodemailer/lib/mailer";
import { EMAIL, PASSWORD } from "../../../config/config.service";


const transport=nodemailer.createTransport({
        service:"gmail",
        auth:{
            user:EMAIL,
            pass:PASSWORD
        }
    })

export const sendEmail=async(mailOptions: Mail.Options)=>
{
    
    const info=await transport.sendMail({
        from :`my mohap ${EMAIL}`,
        ...mailOptions
    })
    console.log(`message`,info.messageId);
    return info.accepted.length>0 ?true :false
}


export const generateOtp=()=>
{
    return Math.floor(Math.random() * 900000) + 100000
}