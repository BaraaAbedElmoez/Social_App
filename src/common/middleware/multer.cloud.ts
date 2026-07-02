import multer from"multer"
import { multer_enum, Storage_Enum } from "../Enum/multer.enum"
import { tmpdir } from "node:os"
import type { Request } from "express"

const multerCloud = ({
    storage_type = Storage_Enum.memory,
    custom_type = multer_enum.image,
    maxFileSize = 5 * 1024 * 1024
}: {
    storage_type?: Storage_Enum;
    custom_type?: string[];
    maxFileSize?: number;
} = {})=>{
    const storage=storage_type===Storage_Enum.memory?multer.memoryStorage():multer.diskStorage({
        destination:tmpdir(),
        filename:(req:Request,file:Express.Multer.File,cb:Function)=>
        {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
            cb(null,uniqueSuffix+"_"+file.originalname)
        }
    })
    function fileFilter (req:Request,file:Express.Multer.File,cb:Function)
    {
        if(!custom_type.includes(file.mimetype))
        {
            return cb(new Error("invalid file"))
        }
        cb(null,true)
    }

    const upload=multer({storage,fileFilter,limits:{fieldSize:maxFileSize}})
    return upload
}

export default multerCloud;