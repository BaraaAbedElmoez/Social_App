import { Router } from "express";
import UserService from "./auth.service";
import { validation } from "../../common/middleware/validation";
import * as UV from "./auth.validation";
import { authentication } from "../../common/middleware/authentication";
import multerCloud from "../../common/middleware/multer.cloud";
import { Storage_Enum } from "../../common/Enum/multer.enum";
import chatRouter from "../chat/chat.controller";
const authRouter=Router();

authRouter.use("/:userId/chat",chatRouter)

authRouter.post("/signup",validation(UV.signUpSchema),UserService.signup)
authRouter.patch("/confirm-Email",validation(UV.confirmEmailSchema),UserService.confirmEmail)

authRouter.post("/signin",validation(UV.signInSchema),UserService.Signin)
authRouter.get("/getProfile",authentication,UserService.getProfile)

authRouter.patch("/resend-otp",validation(UV.resendOtpSchema),UserService.resendOtp)

authRouter.patch("/forget-password",UserService.forgetPassword)
authRouter.patch("/reset-password",UserService.resetPassword)

authRouter.post("/signup/gmail",UserService.SignupGmail)

authRouter.post("/upload",authentication,
    //multerCloud({storage_type:Storage_Enum.memory}).array("attachment"),
    UserService.uploadImage)




export default authRouter