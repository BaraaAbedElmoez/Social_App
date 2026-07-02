import { Router } from "express";
import { authentication } from "../../common/middleware/authentication";
import multerCloud from "../../common/middleware/multer.cloud";
import { Storage_Enum } from "../../common/Enum/multer.enum";
import { validation } from "../../common/middleware/validation";
import * as postValidation from "./post.validation";
import postService from "./post.service";
import commentRouter from "../comments/comments.controller";


const postRouter=Router();
postRouter.use("/:postId/comments{/:commentId/replies}",commentRouter)

postRouter.post("/",
    authentication,
    multerCloud({storage_type:Storage_Enum.memory}).array("attachments"),
    validation(postValidation.createPostSchema),
    postService.createPost
)


postRouter.get("/",authentication,postService.getPosts)

postRouter.patch("/:postId",authentication,validation(postValidation.likePostSchema),postService.likePost)


postRouter.put("/update/:postId",
    authentication,
    multerCloud({storage_type:Storage_Enum.memory}).array("attachments"),
    validation(postValidation.updatePostSchema),
    postService.updatePost
)

export default postRouter;