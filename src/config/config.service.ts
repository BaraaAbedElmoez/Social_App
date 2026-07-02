import{resolve} from "path"
import { config } from "dotenv"


const NODE_ENV=process.env.NODE_ENV
config({
    path:resolve(__dirname,`../../.env.${NODE_ENV}`)

})


export const PORT:number=Number(process.env.PORT)||7000
export const MONGO_URL:string=process.env.mongooseUrl || ""
export const SALT_ROUNDS=Number(process.env.SALT_ROUNDS)
export const EMAIL=process.env.EMAIL
export const PASSWORD=process.env.PASSWORD
export const REDIS_URL=process.env.REDIS_URL

export const SECRET_ACCESS_KEY_USER =process.env.ACCESS_SECRET_KEY_USER
export const SECRET_ACCESS_KEY_ADMIN =process.env.ACCESS_SECRET_KEY_ADMIN
export const REFRESH_ACCESS_KEY_USER=process.env.REFRESH_SECRET_KEY_USER
export const REFRESH_ACCESS_KEY_ADMIN=process.env.REFRESH_SECRET_KEY_ADMIN


export const PREFIX_USER=process.env.PREFIX_USER
export const PREFIX_ADMIN=process.env.PREFIX_ADMIN

export const CLIENT_ID=process.env.CLIENT_ID


export const AWS_REGION=process.env.AWS_REGION!
export const AWS_BUCKET_NAME=process.env.AWS_BUCKET_NAME!
export const AWS_ACCESS_KEY=process.env.AWS_ACCESS_KEY!
export const AWS_SECRET_ACCESS_KEY=process.env.AWS_SECRET_ACCESS_KEY!



