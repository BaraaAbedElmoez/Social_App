import { Types } from "mongoose"
import * as z from "zod"

export const generalRules={
    id:z.string().refine((value)=>
    {
        return Types.ObjectId.isValid(value)
    },{message:"invalid id"

    }),
    file:z.object({
        fieldName:z.string(),
        originalName:z.string(),
        encoding:z.string(),
        mimetype:z.string(),
        buffer:z.string().optional(),
        path:z.string().optional(),
        size:z.string()
    })
}