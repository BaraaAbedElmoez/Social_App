import { createClient } from "redis";
import { REDIS_URL } from "../../config/config.service";



export const redis_client=createClient({
    url:REDIS_URL!
})





export const redis_connection=async()=>
{
    try {
        await redis_client.connect();
        console.log(`redis connected successfully`);
    } catch (error :any) {
        console.log(`redis failed connected`,error);
    }
}