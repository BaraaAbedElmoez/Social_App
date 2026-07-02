import { Router } from "express";
import { authentication } from "../../common/middleware/authentication";
import multerCloud from "../../common/middleware/multer.cloud";
import { Storage_Enum } from "../../common/Enum/multer.enum";
import { validation } from "../../common/middleware/validation";
import * as commentValidation from "./comment.validation";
import commentsService from "./comments.service";
const commentRouter=Router({mergeParams:true});


commentRouter.post("/",
    authentication,
    multerCloud({storage_type:Storage_Enum.memory}).array("attachments"),
    validation(commentValidation.createCommentSchema),
    commentsService.createComment

)



export default commentRouter;