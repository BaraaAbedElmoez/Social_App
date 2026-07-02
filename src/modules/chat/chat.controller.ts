
import { Router } from "express";
import chatService from "./chat.service";
import { authentication } from "../../common/middleware/authentication";
import multerCloud from "../../common/middleware/multer.cloud";
import { Storage_Enum } from "../../common/Enum/multer.enum";

const chatRouter=Router({mergeParams:true});

chatRouter.get("/",authentication,chatService.getChat)
chatRouter.get("/group/:groupId",authentication,chatService.getGroupChat)


chatRouter.post("/group",authentication,
    multerCloud({storage_type:Storage_Enum.disk}).single("attachments"),
    chatService.createGroupChat
)

export default chatRouter;