import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { App, cert, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
class NotificationService {
  private readonly client: App;

  constructor() {
    const serviceAccount = JSON.parse(
      readFileSync(
        resolve(
        __dirname,
        "../../config/social-app-b7064-firebase-adminsdk-fbsvc-841ab9cd2b.json"),"utf-8"))

    this.client = initializeApp({
      credential: cert(serviceAccount),
    });
  }


  async sendNotification({token,data}:{
    token:string,
    data:{title:string,body:string}
}){
    const message={
        token,
        data
    }
    return getMessaging(this.client).send(message)
  }



  async sendNotifications({tokens,data}:{
    tokens:string[],
    data:{title:string,body:string}
}){
    await Promise.all(tokens.map((token)=>
    {
      return this.sendNotification({token,data})
    }))
  }
}

export default new NotificationService();


