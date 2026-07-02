import * as z from "zod";
import { createPostSchema, updatePostSchema } from "./post.validation";



export type CreatePostDto=z.infer<typeof createPostSchema.body>
export type updatePostDto=z.infer<typeof updatePostSchema.body>
export type updatePostIdDto=z.infer<typeof updatePostSchema.params>